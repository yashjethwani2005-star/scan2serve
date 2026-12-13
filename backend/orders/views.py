from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from accounts.permissions import IsStaff, profile_of
from .models import Order
from .serializers import OrderCreateSerializer, OrderSerializer, TrackSerializer


class OrderListCreate(APIView):
    throttle_scope = 'orders'

    def get_permissions(self):
        return [AllowAny()] if self.request.method == 'POST' else [IsStaff()]

    def get_throttles(self):
        return [ScopedRateThrottle()] if self.request.method == 'POST' else []

    def post(self, request):
        ser = OrderCreateSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        order = ser.save()
        data = TrackSerializer(order).data
        data['access_token'] = order.access_token  # customer keeps this to track the order
        return Response(data, status=status.HTTP_201_CREATED)

    def get(self, request):
        qs = Order.objects.filter(restaurant=profile_of(request).restaurant).select_related('table').prefetch_related('items')
        p = request.query_params
        if p.get('status'):
            qs = qs.filter(status__in=p['status'].split(','))
        if p.get('table'):
            qs = qs.filter(table__number=p['table'])
        if p.get('q'):
            qs = qs.filter(Q(order_number__icontains=p['q']) | Q(customer_name__icontains=p['q']))
        return Response(OrderSerializer(qs[:200], many=True).data)


class OrderDetail(RetrieveAPIView):
    permission_classes = [IsStaff]
    serializer_class = OrderSerializer

    def get_queryset(self):
        return Order.objects.filter(restaurant=profile_of(self.request).restaurant)


class OrderStatus(APIView):
    permission_classes = [IsStaff]

    def patch(self, request, pk):
        p = profile_of(request)
        order = get_object_or_404(Order, pk=pk, restaurant=p.restaurant)
        new = request.data.get('status')
        if new not in dict(Order.STATUSES):
            return Response({'status': 'Unknown status.'}, status=400)
        if new not in Order.TRANSITIONS[order.status]:
            return Response({'status': f'Cannot move from {order.status} to {new}.'}, status=400)
        if p.role == 'kitchen' and new not in Order.KITCHEN_ALLOWED:
            return Response({'detail': 'Kitchen staff cannot set this status.'}, status=403)
        order.status = new
        order.save(update_fields=['status', 'updated_at'])
        return Response(OrderSerializer(order).data)


class OrderTrack(RetrieveAPIView):
    """Public, but only with the unguessable access token."""
    permission_classes = [AllowAny]
    serializer_class = TrackSerializer
    lookup_field = 'access_token'
    queryset = Order.objects.all()
