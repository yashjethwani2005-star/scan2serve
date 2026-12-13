from django.urls import path
from .dashboard import DashboardOrders, DashboardSummary
from .views import OrderDetail, OrderListCreate, OrderStatus, OrderTrack

urlpatterns = [
    path('orders/', OrderListCreate.as_view()),
    path('orders/track/<str:access_token>/', OrderTrack.as_view()),
    path('orders/<int:pk>/', OrderDetail.as_view()),
    path('orders/<int:pk>/status/', OrderStatus.as_view()),
    path('dashboard/summary/', DashboardSummary.as_view()),
    path('dashboard/orders/', DashboardOrders.as_view()),
]
