
from django.urls import path

from .views import (
    CategoryListView,
    ServiceListView,
    BookingCreateView,
    BookingListView,
    RegisterView,
    LoginView,
    LogoutView,
)

urlpatterns = [
    # Category and Service APIs
    path('categories/', CategoryListView.as_view(), name='category-list'),
    path('services/', ServiceListView.as_view(), name='service-list'),

    # Authentication APIs
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('auth/login/', LoginView.as_view(), name='login'),
    path('auth/logout/', LogoutView.as_view(), name='logout'),

    # Booking APIs
    path('bookings/', BookingListView.as_view(), name='booking-list'),
    path('bookings/create/', BookingCreateView.as_view(), name='booking-create'),
]
