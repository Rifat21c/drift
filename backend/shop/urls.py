from django.urls import path

from . import views


urlpatterns = [
    path("health/", views.health),
    path("products/", views.products),
    path("products/<slug:product_id>/", views.product_detail),
    path("auth/register/", views.register),
    path("auth/login/", views.login),
    path("auth/logout/", views.logout),
    path("orders/", views.orders),
    path("admin/orders/", views.admin_orders),
    path("admin/stats/", views.admin_stats),
]
