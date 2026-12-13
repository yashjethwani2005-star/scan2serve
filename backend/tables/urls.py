from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import ResolveTable, TableViewSet
router = DefaultRouter()
router.register('tables', TableViewSet, basename='table')
urlpatterns = [path('tables/resolve/<slug:slug>/<str:token>/', ResolveTable.as_view())] + router.urls
