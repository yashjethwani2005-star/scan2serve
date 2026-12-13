import secrets
from django.core.validators import MinValueValidator
from django.db import models


def new_access_token():
    return secrets.token_urlsafe(24)


class Order(models.Model):
    PENDING, CONFIRMED, PREPARING, READY, SERVED, CANCELLED = 'pending', 'confirmed', 'preparing', 'ready', 'served', 'cancelled'
    STATUSES = [(s, s.title()) for s in (PENDING, CONFIRMED, PREPARING, READY, SERVED, CANCELLED)]
    TRANSITIONS = {
        PENDING: {CONFIRMED, CANCELLED}, CONFIRMED: {PREPARING, CANCELLED},
        PREPARING: {READY, CANCELLED}, READY: {SERVED}, SERVED: set(), CANCELLED: set(),
    }
    KITCHEN_ALLOWED = {CONFIRMED, PREPARING, READY}

    restaurant = models.ForeignKey('restaurants.Restaurant', on_delete=models.PROTECT, related_name='orders')
    table = models.ForeignKey('tables.RestaurantTable', on_delete=models.PROTECT, related_name='orders')
    order_number = models.CharField(max_length=20, unique=True, blank=True)
    access_token = models.CharField(max_length=64, unique=True, default=new_access_token, editable=False)
    customer_name = models.CharField(max_length=80)
    phone = models.CharField(max_length=20, blank=True)
    instructions = models.CharField(max_length=300, blank=True)
    status = models.CharField(max_length=10, choices=STATUSES, default=PENDING)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    tax = models.DecimalField(max_digits=10, decimal_places=2)
    total = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['restaurant', 'status']), models.Index(fields=['created_at'])]

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if not self.order_number:
            self.order_number = f'S2S-{self.pk:05d}'
            super().save(update_fields=['order_number'])


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    food = models.ForeignKey('menu.FoodItem', on_delete=models.SET_NULL, null=True, blank=True)
    name = models.CharField(max_length=120)              # snapshot at order time
    price = models.DecimalField(max_digits=8, decimal_places=2)  # snapshot at order time
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])
