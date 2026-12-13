from django.db.models import ProtectedError
from django.shortcuts import get_object_or_404
from rest_framework import viewsets
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from accounts.permissions import PublicReadAdminWrite, profile_of
from restaurants.models import Restaurant
from .models import Category, FoodItem
from .serializers import CategorySerializer, FoodSerializer


class RestaurantScopedMixin:
    """Staff are scoped to their own restaurant; the public must pass ?restaurant=<slug>."""
    permission_classes = [PublicReadAdminWrite]

    def get_restaurant(self):
        p = profile_of(self.request)
        if p:
            return p.restaurant
        slug = self.request.query_params.get('restaurant')
        if not slug:
            raise ValidationError({'restaurant': 'Required.'})
        return get_object_or_404(Restaurant, slug=slug)

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        if self.request and self.request.user.is_authenticated or self.request.query_params.get('restaurant'):
            ctx['restaurant'] = self.get_restaurant()
        return ctx


class CategoryViewSet(RestaurantScopedMixin, viewsets.ModelViewSet):
    serializer_class = CategorySerializer

    def get_queryset(self):
        return Category.objects.filter(restaurant=self.get_restaurant())

    def perform_create(self, serializer):
        serializer.save(restaurant=self.get_restaurant())

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response({'detail': 'This category still has food items. Move or delete them first.'}, status=409)


class FoodViewSet(RestaurantScopedMixin, viewsets.ModelViewSet):
    serializer_class = FoodSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_queryset(self):
        return FoodItem.objects.filter(category__restaurant=self.get_restaurant()).select_related('category')
