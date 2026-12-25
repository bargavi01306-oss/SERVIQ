from django.db import models
from django.conf import settings
class Category(models.Model):

    CATEGORY_CHOICES = [
        ('barber', 'Barber Shop'),
        ('hotel', 'Hotels'),
        ('function_hall', 'Function Halls'),
    ]

    name = models.CharField(
        max_length=100,
        choices=CATEGORY_CHOICES,
        unique=True
    )

    description = models.TextField(blank=True, null=True)

    image = models.URLField(blank=True, null=True)

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.get_name_display()

class Service(models.Model):

    category = models.ForeignKey(
        Category,
        on_delete=models.CASCADE,
        related_name='services'
    )

    name = models.CharField(max_length=200)

    description = models.TextField()

    price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    image = models.URLField(blank=True, null=True)

    location = models.CharField(max_length=255)

    is_available = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name

class Booking(models.Model):

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('cancelled', 'Cancelled'),
        ('completed', 'Completed'),
    ]
    user = models.ForeignKey(
    settings.AUTH_USER_MODEL,
    on_delete=models.CASCADE,
    related_name='bookings',
    null=True,
    blank=True
)

    service = models.ForeignKey(
        Service,
        on_delete=models.CASCADE,
        related_name='bookings'
    )

    customer_name = models.CharField(max_length=150)

    customer_email = models.EmailField()

    customer_phone = models.CharField(max_length=15)

    booking_date = models.DateField()

    booking_time = models.TimeField()

    number_of_people = models.PositiveIntegerField(default=1)

    special_request = models.TextField(blank=True, null=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.customer_name} - {self.service.name}"