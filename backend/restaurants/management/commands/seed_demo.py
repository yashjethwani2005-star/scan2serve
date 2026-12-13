import os
import secrets
from decimal import Decimal
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from accounts.models import UserProfile
from menu.models import Category, FoodItem
from restaurants.models import Restaurant
from tables.models import RestaurantTable

U = lambda i: f'https://images.unsplash.com/{i}?auto=format&fit=crop&w=600&q=70'
IMG = {
    'Paneer Tikka': 'photo-1567188040759-fb8a883dc6d8', 'Chicken Malai Tikka': 'photo-1599487488170-d11ec9c172f0',
    'Dal Makhani': 'photo-1546833999-b9f581a1996d', 'Butter Chicken': 'photo-1603894584373-5ac82b2ae398',
    'Margherita Pizza': 'photo-1513104890138-7c749659a591', 'Pepperoni Pizza': 'photo-1628840042765-356cda07504e',
    'Veg Crunch Burger': 'photo-1568901346375-23c9450c58cd', 'Smoky Chicken Burger': 'photo-1550547660-d9450f859349',
    'Hyderabadi Chicken Biryani': 'photo-1563379091339-03b21ab4a4f8', 'Veg Dum Biryani': 'photo-1589302168068-964664d93dc0',
    'Masala Chaas': 'photo-1544145945-f90425340c7e', 'Fresh Lime Soda': 'photo-1556679343-c7306c1976bc',
    'Gulab Jamun': 'photo-1666190092689-e3968aa0c32c', 'Chocolate Brownie': 'photo-1606313564200-e75d5e30476c',
}
FEATURED = {'Paneer Tikka', 'Butter Chicken', 'Hyderabadi Chicken Biryani'}
SOLD_OUT = {'Pepperoni Pizza'}

MENU = {
    'Starters': [('Paneer Tikka', 240, True), ('Chicken Malai Tikka', 290, False)],
    'Main Course': [('Dal Makhani', 220, True), ('Butter Chicken', 340, False)],
    'Pizza': [('Margherita Pizza', 299, True), ('Pepperoni Pizza', 399, False)],
    'Burgers': [('Veg Crunch Burger', 169, True), ('Smoky Chicken Burger', 219, False)],
    'Biryani': [('Hyderabadi Chicken Biryani', 330, False), ('Veg Dum Biryani', 250, True)],
    'Beverages': [('Masala Chaas', 60, True), ('Fresh Lime Soda', 80, True)],
    'Desserts': [('Gulab Jamun', 90, True), ('Chocolate Brownie', 160, True)],
}


class Command(BaseCommand):
    help = 'Create the demo restaurant, 5 tables, menu, and admin/kitchen users (idempotent).'

    def handle(self, *args, **opts):
        r, _ = Restaurant.objects.get_or_create(slug='demo-restaurant', defaults={
            'name': 'Scan2Serve Demo Restaurant', 'address': '12 Alkapuri Main Road, Vadodara',
            'opening_hours': '11:00 AM - 11:00 PM'})
        for n in range(1, 6):
            RestaurantTable.objects.get_or_create(restaurant=r, number=n)
        for i, (cat, foods) in enumerate(MENU.items()):
            c, _ = Category.objects.get_or_create(restaurant=r, name=cat, defaults={'sort_order': i})
            for name, price, veg in foods:
                FoodItem.objects.update_or_create(category=c, name=name, defaults={
                    'price': Decimal(price), 'is_veg': veg, 'image_url': U(IMG[name]),
                    'is_featured': name in FEATURED, 'is_available': name not in SOLD_OUT})
        for username, role in (('demo_admin', 'admin'), ('demo_kitchen', 'kitchen')):
            if not User.objects.filter(username=username).exists():
                pw = os.getenv('DEMO_PASSWORD') or secrets.token_urlsafe(10)
                u = User.objects.create_user(username, password=pw)
                UserProfile.objects.create(user=u, restaurant=r, role=role)
                self.stdout.write(f'Created {username} / {pw}  (save this now)')
        self.stdout.write(self.style.SUCCESS('Seed complete.'))
