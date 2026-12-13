from decimal import ROUND_HALF_UP, Decimal
from django.db import transaction
from rest_framework import serializers
from menu.models import FoodItem
from restaurants.models import Restaurant
from tables.models import RestaurantTable
from .models import Order, OrderItem

CENT = Decimal('0.01')


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['name', 'price', 'quantity']


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    table_label = serializers.CharField(source='table.label', read_only=True)

    class Meta:
        model = Order
        fields = ['id', 'order_number', 'table_label', 'customer_name', 'phone', 'instructions', 'status',
                  'subtotal', 'tax', 'total', 'items', 'created_at']


class TrackSerializer(OrderSerializer):
    """What a customer may see: no phone number."""
    class Meta(OrderSerializer.Meta):
        fields = [f for f in OrderSerializer.Meta.fields if f not in ('id', 'phone')]


class CartLineSerializer(serializers.Serializer):
    food_id = serializers.IntegerField()
    quantity = serializers.IntegerField(min_value=1, max_value=50)


class OrderCreateSerializer(serializers.Serializer):
    restaurant = serializers.SlugField()
    table_token = serializers.CharField(max_length=64)
    customer_name = serializers.CharField(max_length=80)
    phone = serializers.RegexField(r'^[+\d][\d\s-]{7,14}$', required=False, allow_blank=True)
    instructions = serializers.CharField(max_length=300, required=False, allow_blank=True)
    items = CartLineSerializer(many=True, allow_empty=False, max_length=50)
    # Any price/total sent by the browser is ignored: unknown fields are not read.

    def validate(self, data):
        try:
            restaurant = Restaurant.objects.get(slug=data['restaurant'])
            table = RestaurantTable.objects.get(restaurant=restaurant, token=data['table_token'], is_active=True)
        except (Restaurant.DoesNotExist, RestaurantTable.DoesNotExist):
            raise serializers.ValidationError({'table_token': 'Invalid or inactive table. Please scan the QR code again.'})
        wanted = {}
        for line in data['items']:
            wanted[line['food_id']] = wanted.get(line['food_id'], 0) + line['quantity']
        foods = {f.id: f for f in FoodItem.objects.filter(id__in=wanted, category__restaurant=restaurant)}
        problems = []
        for fid in wanted:
            f = foods.get(fid)
            if f is None:
                problems.append(f'Item {fid} is not on this menu.')
            elif not f.is_available:
                problems.append(f'{f.name} is currently unavailable.')
        if problems:
            raise serializers.ValidationError({'items': problems})
        data.update(restaurant_obj=restaurant, table_obj=table, foods=foods, wanted=wanted)
        return data

    @transaction.atomic
    def create(self, data):
        r, foods = data['restaurant_obj'], data['foods']
        subtotal = sum((foods[i].price * q for i, q in data['wanted'].items()), Decimal('0'))
        tax = (subtotal * r.tax_percent / 100).quantize(CENT, ROUND_HALF_UP)
        order = Order.objects.create(
            restaurant=r, table=data['table_obj'], customer_name=data['customer_name'].strip(),
            phone=data.get('phone', ''), instructions=data.get('instructions', ''),
            subtotal=subtotal, tax=tax, total=subtotal + tax)
        OrderItem.objects.bulk_create(
            OrderItem(order=order, food=foods[i], name=foods[i].name, price=foods[i].price, quantity=q)
            for i, q in data['wanted'].items())
        return order
