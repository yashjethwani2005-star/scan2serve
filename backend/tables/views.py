import io
import qrcode
from django.conf import settings
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import serializers, viewsets
from rest_framework.decorators import action
from rest_framework.generics import RetrieveAPIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from accounts.permissions import IsRestaurantAdmin, profile_of
from .models import RestaurantTable


def table_url(t):
    return f'{settings.FRONTEND_BASE_URL}/r/{t.restaurant.slug}/table/{t.token}'


class TableSerializer(serializers.ModelSerializer):
    label = serializers.CharField(read_only=True)
    url = serializers.SerializerMethodField()

    class Meta:
        model = RestaurantTable
        fields = ['id', 'number', 'label', 'is_active', 'url']

    def get_url(self, t):
        return table_url(t)

    def validate_number(self, value):
        r = profile_of(self.context['request']).restaurant
        qs = RestaurantTable.objects.filter(restaurant=r, number=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('This table number already exists.')
        return value


class TableViewSet(viewsets.ModelViewSet):
    serializer_class = TableSerializer
    http_method_names = ['get', 'post', 'patch', 'head', 'options']  # deactivate instead of delete

    # Table URLs contain the secret QR token, so every table endpoint is admin-only.
    permission_classes = [IsRestaurantAdmin]

    def get_queryset(self):
        return RestaurantTable.objects.filter(restaurant=profile_of(self.request).restaurant).select_related('restaurant')

    def perform_create(self, serializer):
        serializer.save(restaurant=profile_of(self.request).restaurant)

    @action(detail=True, methods=['get'], permission_classes=[IsRestaurantAdmin])
    def qr(self, request, pk=None):
        t = self.get_object()
        img = qrcode.make(table_url(t), box_size=10, border=4)
        buf = io.BytesIO()
        img.save(buf, format='PNG')
        resp = HttpResponse(buf.getvalue(), content_type='image/png')
        if request.query_params.get('download'):
            resp['Content-Disposition'] = f'attachment; filename="{t.label.replace(" ", "-")}-qr.png"'
        return resp

    @action(detail=True, methods=['post'], url_path='regenerate-token', permission_classes=[IsRestaurantAdmin])
    def regenerate_token(self, request, pk=None):
        t = self.get_object()
        t.regenerate_token()  # old printed QR stops working
        return Response(TableSerializer(t, context={'request': request}).data)


class ResolveTable(RetrieveAPIView):
    """Public: validates a scanned QR token on the server."""
    permission_classes = [AllowAny]

    def retrieve(self, request, slug, token):
        t = get_object_or_404(RestaurantTable, restaurant__slug=slug, token=token, is_active=True)
        return Response({'table_number': t.number, 'label': t.label, 'restaurant': slug})
