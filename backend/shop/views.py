import logging
import random
from decimal import Decimal

import stripe
from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import F
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated, SAFE_METHODS
from rest_framework.response import Response
from .models import Category, Product, Cart, CartItem, Order, OrderItem, Review, Favorite, ReturnRequest
from .serializers import RegisterSerializer, CategorySerializer, ProductSerializer, CartSerializer, CartItemSerializer, OrderSerializer, ReviewSerializer, FavoriteSerializer, ReturnRequestSerializer

User = get_user_model()


class RegisterViewSet(viewsets.GenericViewSet):
    permission_classes = [AllowAny]
    serializer_class = RegisterSerializer

    def create(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        code_sent = send_verification_code_email(user)
        return Response({
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "code_sent": code_sent,
        }, status=status.HTTP_201_CREATED)


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all().order_by("name")
    serializer_class = CategorySerializer

    def get_permissions(self):
        if self.request.method in SAFE_METHODS:
            return [AllowAny()]
        return [IsAdminUser()]


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.filter(is_active=True).select_related("category").order_by("-created_at")
    serializer_class = ProductSerializer
    filterset_fields = ("category", "category__slug", "price", "rating", "is_active")
    search_fields = ("name", "description", "category__name")
    ordering_fields = ("price", "rating", "created_at", "name")

    def get_permissions(self):
        if self.request.method in SAFE_METHODS:
            return [AllowAny()]
        return [IsAdminUser()]


class CartViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def _cart(self, user):
        cart, _ = Cart.objects.get_or_create(user=user)
        return cart

    def list(self, request):
        return Response(CartSerializer(self._cart(request.user)).data)

    def create(self, request):
        serializer = CartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart = self._cart(request.user)
        product = serializer.validated_data["product"]
        quantity = serializer.validated_data["quantity"]
        if quantity > product.stock:
            return Response({"detail": "Stock insuffisant."}, status=400)
        item, created = CartItem.objects.get_or_create(cart=cart, product=product, defaults={"quantity": quantity})
        if not created:
            if item.quantity + quantity > product.stock:
                return Response({"detail": "Stock insuffisant."}, status=400)
            item.quantity += quantity
            item.save(update_fields=["quantity"])
        return Response(CartSerializer(cart).data, status=status.HTTP_201_CREATED)

    def update(self, request, pk=None):
        item = CartItem.objects.get(pk=pk, cart__user=request.user)
        quantity = int(request.data.get("quantity", 0))
        if quantity < 1 or quantity > item.product.stock:
            return Response({"detail": "Quantité invalide ou stock insuffisant."}, status=400)
        item.quantity = quantity
        item.save(update_fields=["quantity"])
        return Response(CartSerializer(item.cart).data)

    partial_update = update

    def destroy(self, request, pk=None):
        item = CartItem.objects.get(pk=pk, cart__user=request.user)
        cart = item.cart
        item.delete()
        return Response(CartSerializer(cart).data)


class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = OrderSerializer

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related("items").order_by("-created_at")

    @action(detail=False, methods=["post"])
    def checkout(self, request):
        with transaction.atomic():
            cart = Cart.objects.select_for_update().filter(user=request.user).first()
            if not cart or not cart.items.exists():
                return Response({"detail": "Le panier est vide."}, status=400)
            items = list(cart.items.select_related("product"))
            if any(item.quantity > item.product.stock for item in items):
                return Response({"detail": "Stock insuffisant pour un article."}, status=400)
            subtotal = sum(item.subtotal for item in items)
            shipping = Decimal("0.00") if subtotal >= Decimal("50.00") else Decimal("5.00")
            tax = (subtotal * Decimal("0.20")).quantize(Decimal("0.01"))
            total = subtotal + shipping + tax
            order = Order.objects.create(user=request.user, subtotal=subtotal, shipping=shipping, tax=tax, total=total)
            OrderItem.objects.bulk_create([OrderItem(order=order, product=item.product, product_name=item.product.name, unit_price=item.product.price, quantity=item.quantity) for item in items])
            cart.items.all().delete()
        return Response(OrderSerializer(order).data, status=201)

    @action(detail=True, methods=["post"])
    def pay(self, request, pk=None):
        order = self.get_object()
        if order.payment_status == "PAID":
            return Response({"detail": "Commande déjà payée."}, status=400)
        if not settings.STRIPE_SECRET_KEY:
            return Response({"detail": "Stripe n'est pas configuré."}, status=503)
        stripe.api_key = settings.STRIPE_SECRET_KEY
        try:
            intent = stripe.PaymentIntent.create(amount=int(order.total * 100), currency="eur", metadata={"order_id": str(order.id)})
        except stripe.error.StripeError as error:
            return Response({"detail": f"Stripe a refusé la transaction: {error.user_message or str(error)}"}, status=502)
        order.stripe_payment_intent_id = intent.id
        order.save(update_fields=["stripe_payment_intent_id"])
        return Response({"order_id": order.id, "client_secret": intent.client_secret, "payment_intent_id": intent.id})


logger = logging.getLogger(__name__)


def generate_verification_code():
    return str(random.randint(100000, 999999))


def send_verification_code_email(user):
    if not user.email:
        return False
    code = generate_verification_code()
    cache_key = f"email_verification:{user.email.lower()}"
    cache.set(cache_key, code, timeout=600)
    subject = "Votre code de vérification Webline"
    message = (
        f"Bonjour {user.username},\n\n"
        f"Votre code de vérification est : {code}\n\n"
        "Ce code expire dans 10 minutes.\n"
        "Merci pour votre confiance."
    )
    try:
        send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=False)
        return True
    except Exception:
        logger.exception("Échec de l'envoi du code de vérification pour %s", user.email)
        return False


@api_view(["POST"])
@permission_classes([AllowAny])
def verify_email(request):
    email = (request.data.get("email") or "").strip().lower()
    code = str(request.data.get("code") or "").strip()
    if not email or not code:
        return Response({"detail": "Email et code requis."}, status=400)

    stored_code = cache.get(f"email_verification:{email}")
    if stored_code is None:
        return Response({"detail": "Code invalide ou expiré."}, status=400)

    if str(stored_code) != code:
        return Response({"detail": "Code invalide."}, status=400)

    user = User.objects.filter(email__iexact=email).first()
    if user is None:
        return Response({"detail": "Utilisateur introuvable."}, status=404)

    cache.delete(f"email_verification:{email}")
    return Response({"verified": True, "user_id": user.id, "email": user.email}, status=200)


def send_order_confirmation_email(order):
    if not order.user.email:
        return False

    subject = f"Votre commande #{order.id} a bien été confirmée"
    message = (
        f"Bonjour {order.user.username},\n\n"
        f"Votre commande #{order.id} a été payée avec succès.\n"
        f"Montant total : {order.total} EUR\n"
        f"Statut : {order.payment_status}\n\n"
        "Merci pour votre achat sur Webline.\n"
        "Vous recevrez bientôt les détails de livraison."
    )
    try:
        send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [order.user.email], fail_silently=False)
        return True
    except Exception as exc:
        logger.exception("Echec d'envoi du mail de confirmation de commande %s", order.id)
        return False


@api_view(["POST"])
@permission_classes([AllowAny])
def stripe_webhook(request):
    try:
        event = stripe.Webhook.construct_event(request.body, request.headers.get("Stripe-Signature"), settings.STRIPE_WEBHOOK_SECRET)
    except (ValueError, stripe.error.SignatureVerificationError):
        return Response({"detail": "Webhook invalide."}, status=400)
    if event["type"] == "payment_intent.succeeded":
        intent = event["data"]["object"]
        with transaction.atomic():
            order = Order.objects.select_for_update().get(id=intent["metadata"]["order_id"])
            if order.payment_status != "PAID":
                for item in order.items.select_related("product"):
                    product = Product.objects.select_for_update().get(id=item.product_id)
                    if product.stock < item.quantity:
                        transaction.set_rollback(True)
                        order.payment_status = "FAILED"
                        return Response({"detail": "Stock insuffisant."}, status=409)
                    product.stock = F("stock") - item.quantity
                    product.save(update_fields=["stock"])
                order.payment_status = "PAID"
                order.status = Order.Status.CONFIRMED
                order.save(update_fields=["payment_status", "status"])
                send_order_confirmation_email(order)
    elif event["type"] == "payment_intent.payment_failed":
        Order.objects.filter(stripe_payment_intent_id=event["data"]["object"]["id"]).update(payment_status="FAILED")
    return Response({"received": True})


class UserOwnedViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class ReviewViewSet(UserOwnedViewSet):
    serializer_class = ReviewSerializer

    def get_queryset(self):
        return Review.objects.filter(user=self.request.user)


class FavoriteViewSet(UserOwnedViewSet):
    serializer_class = FavoriteSerializer

    def get_queryset(self):
        return Favorite.objects.filter(user=self.request.user)


class ReturnRequestViewSet(UserOwnedViewSet):
    serializer_class = ReturnRequestSerializer

    def get_queryset(self):
        return ReturnRequest.objects.filter(user=self.request.user).select_related("order")
