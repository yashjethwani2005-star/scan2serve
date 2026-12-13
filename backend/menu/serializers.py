from rest_framework import serializers
from .models import Category, FoodItem


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'sort_order']

    def validate_name(self, value):
        r = self.context['restaurant']
        qs = Category.objects.filter(restaurant=r, name__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('A category with this name already exists.')
        return value


class FoodSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    image_display = serializers.SerializerMethodField()

    class Meta:
        model = FoodItem
        fields = ['id', 'category', 'category_name', 'name', 'description', 'price', 'image', 'image_url', 'image_display',
                  'is_veg', 'is_available', 'is_featured']

    def get_image_display(self, obj):
        if obj.image:
            req = self.context.get('request')
            return req.build_absolute_uri(obj.image.url) if req else obj.image.url
        return obj.image_url or None

    def validate_image(self, value):
        if value and value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError('Image must be 5 MB or smaller.')
        return value

    def validate_category(self, value):
        if value.restaurant_id != self.context['restaurant'].id:
            raise serializers.ValidationError('Category belongs to another restaurant.')
        return value
