import os
import ssl
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from config import settings
from .models import Booking, Category, Service


class ServiqAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.barber_cat = Category.objects.create(name='barber', is_active=True)
        self.hotel_cat = Category.objects.create(name='hotel', is_active=True)
        self.inactive_cat = Category.objects.create(name='function_hall', is_active=False)

        self.active_service = Service.objects.create(
            category=self.barber_cat,
            name='Classic Haircut',
            description='Modern haircut and styling',
            price=Decimal('350.00'),
            location='Chennai',
            is_available=True,
        )
        self.hotel_service = Service.objects.create(
            category=self.hotel_cat,
            name='Grand Stay Suite',
            description='Comfortable stay',
            price=Decimal('2500.00'),
            location='Bengaluru',
            is_available=True,
        )
        self.unavailable_service = Service.objects.create(
            category=self.barber_cat,
            name='Paused Service',
            description='Temporarily unavailable',
            price=Decimal('500.00'),
            location='Chennai',
            is_available=False,
        )

    def _register_and_auth(self, email='alice@example.com', password='StrongPassword!92', name='Alice User'):
        res = self.client.post(
            reverse('register'),
            {'full_name': name, 'email': email, 'password': password},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        token = res.data['token']
        auth_client = APIClient()
        auth_client.credentials(HTTP_AUTHORIZATION=f'Token {token}')
        return auth_client, res.data

    def test_health_endpoint(self):
        res = self.client.get(reverse('health-check'))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data, {'status': 'ok', 'service': 'serviq-api'})

    def test_categories_lists_active_only(self):
        res = self.client.get(reverse('category-list'))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        names = [item['name'] for item in res.data]
        self.assertEqual(set(names), {'barber', 'hotel'})

    def test_services_lists_available_and_filters_by_category(self):
        res = self.client.get(reverse('service-list'))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 2)

        filtered = self.client.get(reverse('service-list') + '?category=barber')
        self.assertEqual(filtered.status_code, status.HTTP_200_OK)
        self.assertEqual(len(filtered.data), 1)
        self.assertEqual(filtered.data[0]['name'], 'Classic Haircut')

    def test_register_validations(self):
        weak = self.client.post(
            reverse('register'),
            {'full_name': 'Bob', 'email': 'bob@example.com', 'password': 'password'},
            format='json',
        )
        self.assertEqual(weak.status_code, status.HTTP_400_BAD_REQUEST)

        blank_name = self.client.post(
            reverse('register'),
            {'full_name': '   ', 'email': 'bob2@example.com', 'password': 'StrongPassword!92'},
            format='json',
        )
        self.assertEqual(blank_name.status_code, status.HTTP_400_BAD_REQUEST)

        self._register_and_auth(email='dup@example.com')
        dup = self.client.post(
            reverse('register'),
            {'full_name': 'Dup', 'email': 'DUP@example.com', 'password': 'StrongPassword!92'},
            format='json',
        )
        self.assertEqual(dup.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_and_logout_flow(self):
        self._register_and_auth(email='login@example.com', password='StrongPassword!92')

        bad_type = self.client.post(
            reverse('login'),
            {'email': 12345, 'password': None},
            format='json',
        )
        self.assertEqual(bad_type.status_code, status.HTTP_400_BAD_REQUEST)

        wrong_pw = self.client.post(
            reverse('login'),
            {'email': 'login@example.com', 'password': 'WrongPassword!1'},
            format='json',
        )
        self.assertEqual(wrong_pw.status_code, status.HTTP_401_UNAUTHORIZED)

        ok = self.client.post(
            reverse('login'),
            {'email': 'LOGIN@example.com', 'password': 'StrongPassword!92'},
            format='json',
        )
        self.assertEqual(ok.status_code, status.HTTP_200_OK)
        token = ok.data['token']

        # Unauthenticated logout rejected
        self.assertEqual(
            self.client.post(reverse('logout')).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        # Authenticated logout deletes token
        auth_client = APIClient()
        auth_client.credentials(HTTP_AUTHORIZATION=f'Token {token}')
        out = auth_client.post(reverse('logout'))
        self.assertEqual(out.status_code, status.HTTP_200_OK)
        self.assertFalse(Token.objects.filter(key=token).exists())

    def test_booking_auth_isolation_and_security(self):
        self.assertEqual(
            self.client.get(reverse('booking-list')).status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
        self.assertEqual(
            self.client.post(reverse('booking-create'), {}, format='json').status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

        alice_client, _ = self._register_and_auth(email='alice@example.com')
        bob_client, _ = self._register_and_auth(email='bob@example.com')
        today = timezone.localdate().isoformat()
        yesterday = (timezone.localdate() - timedelta(days=1)).isoformat()

        # Client attempting to spoof status='confirmed' must still get 'pending'
        created = alice_client.post(
            reverse('booking-create'),
            {
                'service': self.active_service.id,
                'customer_name': 'Alice User',
                'customer_email': 'alice@example.com',
                'customer_phone': '9876543210',
                'booking_date': today,
                'booking_time': '11:00',
                'number_of_people': 2,
                'special_request': 'Window seat',
                'status': 'confirmed',
            },
            format='json',
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        self.assertEqual(created.data['status'], 'pending')
        self.assertEqual(created.data['service_name'], 'Classic Haircut')
        self.assertEqual(created.data['service_type'], 'Barber Shop')
        self.assertEqual(created.data['service_price'], '350.00')

        # Isolation: Alice sees 1 booking, Bob sees 0
        self.assertEqual(len(alice_client.get(reverse('booking-list')).data), 1)
        self.assertEqual(len(bob_client.get(reverse('booking-list')).data), 0)

        # Validation failures
        past_res = alice_client.post(
            reverse('booking-create'),
            {
                'service': self.active_service.id,
                'customer_name': 'Alice',
                'customer_email': 'alice@example.com',
                'customer_phone': '9876543210',
                'booking_date': yesterday,
                'booking_time': '11:00',
            },
            format='json',
        )
        self.assertEqual(past_res.status_code, status.HTTP_400_BAD_REQUEST)

        unavail_res = alice_client.post(
            reverse('booking-create'),
            {
                'service': self.unavailable_service.id,
                'customer_name': 'Alice',
                'customer_email': 'alice@example.com',
                'customer_phone': '9876543210',
                'booking_date': today,
                'booking_time': '11:00',
            },
            format='json',
        )
        self.assertEqual(unavail_res.status_code, status.HTTP_400_BAD_REQUEST)

        bad_phone = alice_client.post(
            reverse('booking-create'),
            {
                'service': self.active_service.id,
                'customer_name': 'Alice',
                'customer_email': 'alice@example.com',
                'customer_phone': '12345',
                'booking_date': today,
                'booking_time': '11:00',
            },
            format='json',
        )
        self.assertEqual(bad_phone.status_code, status.HTTP_400_BAD_REQUEST)

        zero_people = alice_client.post(
            reverse('booking-create'),
            {
                'service': self.active_service.id,
                'customer_name': 'Alice',
                'customer_email': 'alice@example.com',
                'customer_phone': '9876543210',
                'booking_date': today,
                'booking_time': '11:00',
                'number_of_people': 0,
            },
            format='json',
        )
        self.assertEqual(zero_people.status_code, status.HTTP_400_BAD_REQUEST)

        self.assertEqual(Booking.objects.count(), 1)
        self.assertEqual(User.objects.count(), 2)


class DatabaseConfigTests(TestCase):
    def test_tidb_cloud_ssl_hostname_verification(self):
        orig = dict(os.environ)
        try:
            for k in ('DATABASE_URL', 'DB_ENGINE', 'DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_SSL', 'DB_SSL_CA', 'DB_SSL_VERIFY'):
                os.environ.pop(k, None)
            os.environ.update({
                'DB_ENGINE': 'django_tidb',
                'DB_HOST': 'gateway01.ap-south-1.prod.aws.tidbcloud.com',
                'DB_PORT': '4000',
                'DB_NAME': 'serviq_db',
                'DB_USER': 'prefix.root',
                'DB_SSL': 'True',
                'DB_SSL_VERIFY': 'True',
            })
            cfg = settings._build_mysql_database_config()
            self.assertEqual(cfg['ENGINE'], 'django_tidb')
            self.assertEqual(cfg['HOST'], 'gateway01.ap-south-1.prod.aws.tidbcloud.com')
            self.assertEqual(cfg['PORT'], '4000')
            ctx = cfg['OPTIONS']['ssl']
            self.assertIsInstance(ctx, ssl.SSLContext)
            self.assertTrue(ctx.check_hostname)
            self.assertEqual(ctx.verify_mode, ssl.CERT_REQUIRED)
        finally:
            os.environ.clear()
            os.environ.update(orig)

    def test_aiven_mysql_ssl_config(self):
        orig = dict(os.environ)
        try:
            for k in ('DATABASE_URL', 'DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_SSL', 'DB_SSL_CA', 'DB_SSL_VERIFY'):
                os.environ.pop(k, None)
            os.environ.update({
                'DB_HOST': 'mysql-demo.aivencloud.com',
                'DB_PORT': '25060',
                'DB_NAME': 'defaultdb',
                'DB_USER': 'avnadmin',
                'DB_SSL': 'True',
                'DB_SSL_CA': '/etc/secrets/ca.pem',
                'DB_SSL_VERIFY': 'True',
            })
            cfg = settings._build_mysql_database_config()
            self.assertEqual(cfg['ENGINE'], 'django.db.backends.mysql')
            self.assertEqual(cfg['HOST'], 'mysql-demo.aivencloud.com')
            self.assertEqual(cfg['PORT'], '25060')
            self.assertEqual(cfg['OPTIONS']['ssl'], {'ca': '/etc/secrets/ca.pem', 'check_hostname': True})
        finally:
            os.environ.clear()
            os.environ.update(orig)

    def test_database_url_ssl_mode_parsing(self):
        orig = dict(os.environ)
        try:
            for k in ('DATABASE_URL', 'DB_SSL', 'DB_SSL_CA', 'DB_SSL_VERIFY'):
                os.environ.pop(k, None)
            os.environ['DATABASE_URL'] = 'mysql://avnadmin:pass@db.example.com:25060/defaultdb?ssl-mode=REQUIRED'
            cfg = settings._build_mysql_database_config()
            self.assertEqual(cfg['HOST'], 'db.example.com')
            self.assertEqual(cfg['PORT'], '25060')
            self.assertEqual(cfg['NAME'], 'defaultdb')
            self.assertEqual(cfg['OPTIONS']['ssl'], {'verify_mode': False})
        finally:
            os.environ.clear()
            os.environ.update(orig)
