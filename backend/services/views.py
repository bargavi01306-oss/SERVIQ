
from django.contrib.auth import authenticate
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.authtoken.models import Token

from .models import Category, Service, Booking
from .serializers import (
    CategorySerializer,
    ServiceSerializer,
    BookingSerializer,
    RegisterSerializer
)


# Health Check API
class HealthCheckView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({
            'status': 'ok',
            'service': 'serviq-api',
        }, status=status.HTTP_200_OK)


# Category API
class CategoryListView(generics.ListAPIView):
    queryset = Category.objects.filter(is_active=True)
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]


# Service API
class ServiceListView(generics.ListAPIView):
    serializer_class = ServiceSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = Service.objects.select_related('category').filter(is_available=True)
        category = self.request.query_params.get('category')

        if category:
            queryset = queryset.filter(category__name=category)

        return queryset


# Signup API
class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()
            token, created = Token.objects.get_or_create(user=user)

            return Response({
                'message': 'Account created successfully.',
                'token': token.key,
                'user': {
                    'id': user.id,
                    'full_name': user.first_name,
                    'email': user.email
                }
            }, status=status.HTTP_201_CREATED)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# Login API
class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        raw_email = request.data.get('email', '')
        raw_password = request.data.get('password', '')

        if not isinstance(raw_email, str) or not isinstance(raw_password, str):
            return Response({
                'message': 'Email and password must be valid text values.'
            }, status=status.HTTP_400_BAD_REQUEST)

        email = raw_email.strip().lower()
        password = raw_password

        if not email or not password:
            return Response({
                'message': 'Email and password are required.'
            }, status=status.HTTP_400_BAD_REQUEST)

        user = authenticate(
            request,
            username=email,
            password=password
        )

        if user is None:
            return Response({
                'message': 'Invalid email or password.'
            }, status=status.HTTP_401_UNAUTHORIZED)

        token, created = Token.objects.get_or_create(user=user)

        return Response({
            'message': 'Login successful.',
            'token': token.key,
            'user': {
                'id': user.id,
                'full_name': user.first_name,
                'email': user.email
            }
        }, status=status.HTTP_200_OK)


# Logout API
class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()

        return Response({
            'message': 'Logged out successfully.'
        }, status=status.HTTP_200_OK)


# Booking Create API
class BookingCreateView(generics.CreateAPIView):
    queryset = Booking.objects.all()
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# Booking List API
class BookingListView(generics.ListAPIView):
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Booking.objects.select_related(
            'service',
            'service__category',
        ).filter(user=self.request.user)