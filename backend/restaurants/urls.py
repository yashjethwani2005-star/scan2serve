from django.urls import path
from .views import RestaurantDetail
urlpatterns = [path('restaurants/<slug:slug>/', RestaurantDetail.as_view())]
