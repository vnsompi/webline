from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import RegisterViewSet, CategoryViewSet, ProductViewSet, CartViewSet, OrderViewSet, ReviewViewSet, FavoriteViewSet, ReturnRequestViewSet, stripe_webhook

router = DefaultRouter()
router.register("auth/register", RegisterViewSet, basename="register")
router.register("categories", CategoryViewSet)
router.register("products", ProductViewSet)
router.register("cart", CartViewSet, basename="cart")
router.register("orders", OrderViewSet, basename="orders")
router.register("reviews", ReviewViewSet, basename="reviews")
router.register("favorites", FavoriteViewSet, basename="favorites")
router.register("returns", ReturnRequestViewSet, basename="returns")
urlpatterns = [path("", include(router.urls)), path("payments/webhook/", stripe_webhook, name="stripe-webhook")]
