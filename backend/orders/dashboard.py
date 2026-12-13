from django.db.models import Count, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView
from accounts.permissions import IsRestaurantAdmin, profile_of
from menu.models import FoodItem
from tables.models import RestaurantTable
from .models import Order


def _revenue(qs):
    return qs.exclude(status=Order.CANCELLED).aggregate(s=Sum('total'))['s'] or 0


class DashboardSummary(APIView):
    permission_classes = [IsRestaurantAdmin]

    def get(self, request):
        r = profile_of(request).restaurant
        orders = Order.objects.filter(restaurant=r)
        today = orders.filter(created_at__date=timezone.localdate())
        return Response({
            'total_orders': orders.count(),
            'pending_orders': orders.filter(status=Order.PENDING).count(),
            'completed_orders': orders.filter(status=Order.SERVED).count(),
            'menu_items': FoodItem.objects.filter(category__restaurant=r).count(),
            'active_tables': RestaurantTable.objects.filter(restaurant=r, is_active=True).count(),
            'today_orders': today.count(),
            'today_revenue': _revenue(today),
            'total_revenue': _revenue(orders),
        })


class DashboardOrders(APIView):
    """Daily order counts and revenue (cancelled orders excluded from revenue)."""
    permission_classes = [IsRestaurantAdmin]

    def get(self, request):
        r = profile_of(request).restaurant
        rows = (Order.objects.filter(restaurant=r).exclude(status=Order.CANCELLED)
                .annotate(day=TruncDate('created_at')).values('day')
                .annotate(orders=Count('id'), revenue=Sum('total')).order_by('-day')[:14])
        return Response(list(rows))
