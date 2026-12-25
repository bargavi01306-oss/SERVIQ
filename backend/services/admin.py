
from django.contrib import admin
from .models import Category, Service, Booking

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'is_active', 'created_at')
    list_filter = ('is_active',)
    search_fields = ('name',)

@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = (
        'name',
        'category',
        'price',
        'location',
        'is_available',
    )
    list_filter = ('category', 'is_available')
    search_fields = ('name', 'location')

@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = (
        'customer_name',
        'service',
        'booking_date',
        'booking_time',
        'status',
    )
    list_filter = ('status', 'booking_date')
    search_fields = (
        'customer_name',
        'customer_email',
        'customer_phone',
    )