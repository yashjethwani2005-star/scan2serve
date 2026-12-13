import io
import tempfile
from decimal import Decimal
from PIL import Image
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.contrib.auth.models import User
from django.core.cache import cache
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIClient, APITestCase
from accounts.models import UserProfile
from menu.models import Category, FoodItem
from restaurants.models import Restaurant
from tables.models import RestaurantTable
from .models import Order, OrderItem


class Base(APITestCase):
    def setUp(self):
        cache.clear()
        self.r = Restaurant.objects.create(name='R', slug='r', tax_percent=Decimal('5.00'))
        self.other = Restaurant.objects.create(name='O', slug='o')
        self.table = RestaurantTable.objects.create(restaurant=self.r, number=1)
        cat = Category.objects.create(restaurant=self.r, name='Main')
        self.dal = FoodItem.objects.create(category=cat, name='Dal', price=Decimal('220.00'))
        self.sold = FoodItem.objects.create(category=cat, name='Gone', price=Decimal('100.00'), is_available=False)
        ocat = Category.objects.create(restaurant=self.other, name='X')
        self.foreign = FoodItem.objects.create(category=ocat, name='Foreign', price=Decimal('50.00'))
        self.admin = self.mkuser('admin', 'admin')
        self.kitchen = self.mkuser('kitchen', 'kitchen')

    def mkuser(self, name, role, restaurant=None):
        u = User.objects.create_user(name, password='pw-12345-xyz')
        UserProfile.objects.create(user=u, restaurant=restaurant or self.r, role=role)
        return u

    def payload(self, **kw):
        d = {'restaurant': 'r', 'table_token': self.table.token, 'customer_name': 'Asha',
             'items': [{'food_id': self.dal.id, 'quantity': 2}]}
        d.update(kw)
        return d

    def place(self, **kw):
        return self.client.post('/api/orders/', self.payload(**kw), format='json')


class OrderCreationTests(Base):
    def test_server_computes_totals_and_ignores_client_prices(self):
        res = self.place(total='1.00', price='1.00')
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Decimal(res.data['subtotal']), Decimal('440.00'))
        self.assertEqual(Decimal(res.data['tax']), Decimal('22.00'))
        self.assertEqual(Decimal(res.data['total']), Decimal('462.00'))

    def test_snapshot_survives_price_change(self):
        self.place()
        self.dal.price = Decimal('999.00'); self.dal.save()
        self.assertEqual(Order.objects.get().items.get().price, Decimal('220.00'))

    def test_bad_table_token_rejected(self):
        self.assertEqual(self.place(table_token='nope').status_code, 400)

    def test_inactive_table_rejected(self):
        self.table.is_active = False; self.table.save()
        self.assertEqual(self.place().status_code, 400)

    def test_regenerated_token_invalidates_old_qr(self):
        old = self.table.token
        self.table.regenerate_token()
        self.assertEqual(self.place(table_token=old).status_code, 400)

    def test_unavailable_item_rejected(self):
        self.assertEqual(self.place(items=[{'food_id': self.sold.id, 'quantity': 1}]).status_code, 400)

    def test_other_restaurants_item_rejected(self):
        self.assertEqual(self.place(items=[{'food_id': self.foreign.id, 'quantity': 1}]).status_code, 400)

    def test_empty_cart_and_bad_quantity_rejected(self):
        self.assertEqual(self.place(items=[]).status_code, 400)
        self.assertEqual(self.place(items=[{'food_id': self.dal.id, 'quantity': 0}]).status_code, 400)

    def test_name_required(self):
        self.assertEqual(self.place(customer_name='').status_code, 400)


class TrackingAndAccessTests(Base):
    def test_track_with_token_hides_phone(self):
        res = self.place(phone='+919876543210')
        t = self.client.get(f"/api/orders/track/{res.data['access_token']}/")
        self.assertEqual(t.status_code, 200)
        self.assertNotIn('phone', t.data)

    def test_track_with_wrong_token_404(self):
        self.assertEqual(self.client.get('/api/orders/track/wrong/').status_code, 404)

    def test_public_cannot_list_orders_or_dashboard(self):
        self.assertEqual(self.client.get('/api/orders/').status_code, 401)
        self.assertEqual(self.client.get('/api/dashboard/summary/').status_code, 401)

    def test_kitchen_cannot_see_dashboard_summary(self):
        self.client.force_authenticate(self.kitchen)
        self.assertEqual(self.client.get('/api/dashboard/summary/').status_code, 403)

    def test_staff_of_other_restaurant_cannot_see_order(self):
        oid = self.place().data['order_number'] and Order.objects.get().id
        self.client.force_authenticate(self.mkuser('rival', 'admin', self.other))
        self.assertEqual(self.client.get(f'/api/orders/{oid}/').status_code, 404)


class StatusTests(Base):
    def setUp(self):
        super().setUp()
        self.place()
        self.oid = Order.objects.get().id

    def patch(self, user, status):
        self.client.force_authenticate(user)
        return self.client.patch(f'/api/orders/{self.oid}/status/', {'status': status}, format='json')

    def test_kitchen_flow(self):
        for s in ('confirmed', 'preparing', 'ready'):
            self.assertEqual(self.patch(self.kitchen, s).status_code, 200)

    def test_kitchen_cannot_cancel_or_serve(self):
        self.assertEqual(self.patch(self.kitchen, 'cancelled').status_code, 403)

    def test_invalid_jump_rejected(self):
        self.assertEqual(self.patch(self.admin, 'ready').status_code, 400)

    def test_admin_can_cancel_and_cancelled_is_final(self):
        self.assertEqual(self.patch(self.admin, 'cancelled').status_code, 200)
        self.assertEqual(self.patch(self.admin, 'confirmed').status_code, 400)

    def test_dashboard_revenue_excludes_cancelled(self):
        self.patch(self.admin, 'cancelled')
        res = self.client.get('/api/dashboard/summary/')
        self.assertEqual(res.data['total_orders'], 1)
        self.assertEqual(res.data['total_revenue'], 0)


class MenuAndTableTests(Base):
    def test_public_menu_needs_restaurant_param(self):
        self.assertEqual(self.client.get('/api/foods/').status_code, 400)
        res = self.client.get('/api/foods/?restaurant=r')
        self.assertEqual(res.status_code, 200)
        self.assertEqual({f['name'] for f in res.data}, {'Dal', 'Gone'})

    def test_food_write_is_admin_only(self):
        body = {'category': Category.objects.get(restaurant=self.r).id, 'name': 'New', 'price': '10.00'}
        self.assertEqual(self.client.post('/api/foods/', body, format='json').status_code, 401)
        self.client.force_authenticate(self.kitchen)
        self.assertEqual(self.client.post('/api/foods/', body, format='json').status_code, 403)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.post('/api/foods/', body, format='json').status_code, 201)

    def test_cannot_use_other_restaurants_category(self):
        self.client.force_authenticate(self.admin)
        cid = Category.objects.get(restaurant=self.other).id
        res = self.client.post('/api/foods/', {'category': cid, 'name': 'X', 'price': '10'}, format='json')
        self.assertEqual(res.status_code, 400)

    def test_zero_price_rejected(self):
        self.client.force_authenticate(self.admin)
        cid = Category.objects.get(restaurant=self.r).id
        self.assertEqual(self.client.post('/api/foods/', {'category': cid, 'name': 'Z', 'price': '0'}, format='json').status_code, 400)

    def test_qr_png_admin_only_and_resolve(self):
        url = f'/api/tables/{self.table.id}/qr/'
        self.assertEqual(self.client.get(url).status_code, 401)
        self.client.force_authenticate(self.admin)
        res = self.client.get(url)
        self.assertEqual((res.status_code, res['Content-Type']), (200, 'image/png'))
        self.assertTrue(res.content.startswith(b'\x89PNG'))
        self.client.force_authenticate(None)
        ok = self.client.get(f'/api/tables/resolve/r/{self.table.token}/')
        self.assertEqual(ok.data['label'], 'Table 01')
        self.assertEqual(self.client.get('/api/tables/resolve/r/bad/').status_code, 404)

    def test_login_and_profile(self):
        res = self.client.post('/api/auth/login/', {'username': 'admin', 'password': 'pw-12345-xyz'}, format='json')
        self.assertEqual(res.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
        self.assertEqual(self.client.get('/api/auth/profile/').data['role'], 'admin')
        self.assertEqual(self.client.post('/api/auth/login/', {'username': 'admin', 'password': 'bad'}, format='json').status_code, 401)


class AdminManagementTests(Base):
    def test_category_with_foods_cannot_be_deleted(self):
        self.client.force_authenticate(self.admin)
        cat = Category.objects.get(restaurant=self.r)
        self.assertEqual(self.client.delete(f'/api/categories/{cat.id}/').status_code, 409)
        empty = Category.objects.create(restaurant=self.r, name='Empty')
        self.assertEqual(self.client.delete(f'/api/categories/{empty.id}/').status_code, 204)

    def test_availability_toggle_reaches_public_menu(self):
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.patch(f'/api/foods/{self.dal.id}/', {'is_available': False}, format='json').status_code, 200)
        self.client.force_authenticate(None)
        res = self.client.get('/api/foods/?restaurant=r')
        self.assertFalse({f['name']: f['is_available'] for f in res.data}['Dal'])

    def test_deleting_food_keeps_order_history(self):
        self.client.post('/api/orders/', self.payload(), format='json')
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.delete(f'/api/foods/{self.dal.id}/').status_code, 204)
        item = OrderItem.objects.get()
        self.assertEqual((item.name, item.food), ('Dal', None))

    def test_order_search_and_status_filter(self):
        self.client.post('/api/orders/', self.payload(), format='json')
        self.client.force_authenticate(self.admin)
        self.assertEqual(len(self.client.get('/api/orders/?q=Asha').data), 1)
        self.assertEqual(len(self.client.get('/api/orders/?q=Nobody').data), 0)
        self.assertEqual(len(self.client.get('/api/orders/?status=ready').data), 0)
        self.assertEqual(len(self.client.get('/api/orders/?status=pending,ready').data), 1)

    def test_food_image_upload(self):
        buf = io.BytesIO()
        Image.new('RGB', (4, 4), 'red').save(buf, 'PNG')
        cid = Category.objects.get(restaurant=self.r).id
        with tempfile.TemporaryDirectory() as tmp, override_settings(MEDIA_ROOT=tmp):
            self.client.force_authenticate(self.admin)
            res = self.client.post('/api/foods/', {'category': cid, 'name': 'Pic', 'price': '50.00',
                'image': SimpleUploadedFile('p.png', buf.getvalue(), 'image/png')}, format='multipart')
            self.assertEqual(res.status_code, 201)
            self.assertIn('/media/foods/', res.data['image_display'])

    def test_non_image_upload_rejected(self):
        cid = Category.objects.get(restaurant=self.r).id
        self.client.force_authenticate(self.admin)
        res = self.client.post('/api/foods/', {'category': cid, 'name': 'Bad', 'price': '50.00',
            'image': SimpleUploadedFile('x.png', b'not an image', 'image/png')}, format='multipart')
        self.assertEqual(res.status_code, 400)


class KitchenAccessTests(Base):
    def test_kitchen_lists_active_orders_but_cannot_serve(self):
        self.client.post('/api/orders/', self.payload(), format='json')
        oid = Order.objects.get().id
        self.client.force_authenticate(self.kitchen)
        res = self.client.get('/api/orders/?status=pending,confirmed,preparing,ready')
        self.assertEqual(len(res.data), 1)
        for s in ('confirmed', 'preparing', 'ready'):
            self.assertEqual(self.client.patch(f'/api/orders/{oid}/status/', {'status': s}, format='json').status_code, 200)
        self.assertEqual(self.client.patch(f'/api/orders/{oid}/status/', {'status': 'served'}, format='json').status_code, 403)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.patch(f'/api/orders/{oid}/status/', {'status': 'served'}, format='json').status_code, 200)


class SecurityTests(Base):
    def login(self, username='admin', password='pw-12345-xyz'):
        return self.client.post('/api/auth/login/', {'username': username, 'password': password}, format='json')

    def test_login_is_rate_limited(self):
        for _ in range(10):
            self.assertEqual(self.login(password='wrong').status_code, 401)
        self.assertEqual(self.login(password='wrong').status_code, 429)

    def test_refresh_token_rotates_and_old_one_dies(self):
        old = self.login().data['refresh']
        res = self.client.post('/api/auth/refresh/', {'refresh': old}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertNotEqual(res.data['refresh'], old)
        self.assertEqual(self.client.post('/api/auth/refresh/', {'refresh': old}, format='json').status_code, 401)

    def test_logout_blacklists_refresh_token(self):
        refresh = self.login().data['refresh']
        self.assertEqual(self.client.post('/api/auth/logout/', {'refresh': refresh}, format='json').status_code, 204)
        self.assertEqual(self.client.post('/api/auth/refresh/', {'refresh': refresh}, format='json').status_code, 401)
        self.assertEqual(self.client.post('/api/auth/logout/', {}, format='json').status_code, 204)

    def test_anonymous_cannot_use_staff_endpoints(self):
        for url in ('/api/orders/', '/api/tables/', '/api/dashboard/summary/', '/api/dashboard/orders/', '/api/auth/profile/'):
            self.assertEqual(self.client.get(url).status_code, 401, url)
        self.assertEqual(self.client.post('/api/categories/', {'name': 'X'}, format='json').status_code, 401)
        self.assertEqual(self.client.patch('/api/orders/1/status/', {'status': 'confirmed'}, format='json').status_code, 401)

    def test_kitchen_blocked_from_admin_endpoints(self):
        self.client.force_authenticate(self.kitchen)
        self.assertEqual(self.client.get('/api/tables/').status_code, 403)
        self.assertEqual(self.client.post('/api/tables/', {'number': 9}, format='json').status_code, 403)
        self.assertEqual(self.client.post(f'/api/tables/{self.table.id}/regenerate-token/').status_code, 403)
        self.assertEqual(self.client.get(f'/api/tables/{self.table.id}/qr/').status_code, 403)
        self.assertEqual(self.client.get('/api/dashboard/orders/').status_code, 403)
        self.assertEqual(self.client.delete(f'/api/foods/{self.dal.id}/').status_code, 403)

    def test_other_restaurants_admin_cannot_touch_our_data(self):
        self.client.post('/api/orders/', self.payload(), format='json')
        oid = Order.objects.get().id
        cat = Category.objects.get(restaurant=self.r)
        self.client.force_authenticate(self.mkuser('rival', 'admin', self.other))
        j = {'format': 'json'}
        self.assertEqual(self.client.patch(f'/api/orders/{oid}/status/', {'status': 'confirmed'}, **j).status_code, 404)
        self.assertEqual(self.client.patch(f'/api/foods/{self.dal.id}/', {'name': 'Hacked'}, **j).status_code, 404)
        self.assertEqual(self.client.delete(f'/api/categories/{cat.id}/').status_code, 404)
        self.assertEqual(self.client.patch(f'/api/tables/{self.table.id}/', {'is_active': False}, **j).status_code, 404)
        self.assertEqual(self.client.get(f'/api/tables/{self.table.id}/qr/').status_code, 404)
        self.assertEqual(self.client.post(f'/api/tables/{self.table.id}/regenerate-token/').status_code, 404)

    def test_oversized_image_rejected(self):
        buf = io.BytesIO()
        Image.new('RGB', (4, 4), 'red').save(buf, 'PNG')
        big = buf.getvalue() + b'0' * (5 * 1024 * 1024 + 1)
        cid = Category.objects.get(restaurant=self.r).id
        with tempfile.TemporaryDirectory() as tmp, override_settings(MEDIA_ROOT=tmp):
            self.client.force_authenticate(self.admin)
            res = self.client.post('/api/foods/', {'category': cid, 'name': 'Big', 'price': '5.00',
                'image': SimpleUploadedFile('b.png', big, 'image/png')}, format='multipart')
            self.assertEqual(res.status_code, 400)


class FullFlowTests(Base):
    def test_scan_to_served_flow(self):
        customer = APIClient()
        self.assertEqual(customer.get(f'/api/tables/resolve/r/{self.table.token}/').data['label'], 'Table 01')
        self.assertEqual(len(customer.get('/api/foods/?restaurant=r').data), 2)
        placed = customer.post('/api/orders/', self.payload(), format='json')
        self.assertEqual(placed.status_code, 201)
        track = f"/api/orders/track/{placed.data['access_token']}/"
        oid = Order.objects.get().id
        self.client.force_authenticate(self.kitchen)
        for s in ('confirmed', 'preparing', 'ready'):
            self.assertEqual(self.client.patch(f'/api/orders/{oid}/status/', {'status': s}, format='json').status_code, 200)
            self.assertEqual(customer.get(track).data['status'], s)
        self.client.force_authenticate(self.admin)
        self.client.patch(f'/api/orders/{oid}/status/', {'status': 'served'}, format='json')
        summary = self.client.get('/api/dashboard/summary/').data
        self.assertEqual((summary['total_orders'], summary['completed_orders'], summary['pending_orders']), (1, 1, 0))
        self.assertEqual(Decimal(str(summary['total_revenue'])), Decimal('462.00'))
        self.table.regenerate_token()  # reprinting the QR must not break an existing customer's tracking link
        self.assertEqual(customer.get(f'/api/tables/resolve/r/{self.table.token}/').status_code, 200)
        self.assertEqual(customer.get(track).data['status'], 'served')

    def test_order_list_query_count_does_not_grow(self):
        self.place()
        self.client.force_authenticate(self.admin)
        with CaptureQueriesContext(connection) as one:
            self.client.get('/api/orders/')
        for _ in range(4):
            self.place()
        with CaptureQueriesContext(connection) as five:
            self.client.get('/api/orders/')
        self.assertEqual(len(one), len(five))
