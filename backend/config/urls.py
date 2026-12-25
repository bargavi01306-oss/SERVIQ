
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),

    # SERVIQ API URLs
    path('api/', include('services.urls')),
]
