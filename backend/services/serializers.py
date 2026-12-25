from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from rest_framework import serializers
from .models import Category, Service, Booking


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'


class ServiceSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source='category.get_name_display',
        read_only=True
    )

    class Meta:
        model = Service
        fields = '__all__'


class BookingSerializer(serializers.ModelSerializer):
    service_name = serializers.CharField(
        source='service.name',
        read_only=True
    )
    service_type = serializers.CharField(
        source='service.category.get_name_display',
        read_only=True
    )
    service_price = serializers.DecimalField(
        source='service.price',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    class Meta:
        model = Booking
        fields = '__all__'
        read_only_fields = ('user', 'status', 'created_at')

    def validate_service(self, value):
        if not value.is_available:
            raise serializers.ValidationError(
                "This service is currently unavailable for booking."
            )
        return value

    def validate_booking_date(self, value):
        if value < timezone.localdate():
            raise serializers.ValidationError(
                "Booking date cannot be in the past."
            )
        return value

    def validate_customer_phone(self, value):
        phone = value.strip()
        if not phone.isdigit() or len(phone) != 10:
            raise serializers.ValidationError(
                "Enter a valid 10-digit phone number."
            )
        return phone

    def validate_number_of_people(self, value):
        if value < 1:
            raise serializers.ValidationError(
                "Number of people must be at least 1."
            )
        return value


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    def validate_full_name(self, value):
        name = value.strip()
        if not name:
            raise serializers.ValidationError("Full name cannot be empty.")
        return name

    def validate_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value

    def validate_email(self, value):
        value = value.lower().strip()

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )

        return value

    def create(self, validated_data):
        email = validated_data["email"]

        user = User.objects.create_user(
            username=email,
            email=email,
            password=validated_data["password"],
            first_name=validated_data["full_name"]
        )

        return user