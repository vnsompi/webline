from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import override_settings
from rest_framework.test import APITestCase
from shop.models import Category, Product, Order, OrderItem


class ShopApiTests(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(username="client", password="strong-pass-123")
        self.category = Category.objects.create(name="Audio", slug="audio")
        self.product = Product.objects.create(category=self.category, name="Casque", slug="casque", description="Un casque", price=Decimal("25.00"), stock=4, rating=Decimal("4.50"))
        self.client.force_authenticate(self.user)

    def test_products_are_searchable_and_return_rating(self):
        response = self.client.get("/api/products/?search=casque")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[0]["rating"], "4.50")

    def test_cart_add_update_and_checkout(self):
        response = self.client.post("/api/cart/", {"product_id": self.product.id, "quantity": 2}, format="json")
        self.assertEqual(response.status_code, 201)
        item_id = response.data["items"][0]["id"]
        self.assertEqual(self.client.patch(f"/api/cart/{item_id}/", {"quantity": 3}, format="json").status_code, 200)
        checkout = self.client.post("/api/orders/checkout/", format="json")
        self.assertEqual(checkout.status_code, 201)
        self.assertEqual(checkout.data["total"], "90.00")
        self.assertEqual(Order.objects.get().payment_status, "PENDING")

    def test_only_admin_can_create_products(self):
        payload = {"category": self.category.id, "name": "Admin Product", "slug": "admin-product", "description": "Created by admin", "price": "15.00", "stock": 5, "rating": "4.00"}
        self.assertEqual(self.client.post("/api/products/", payload, format="json").status_code, 403)
        admin = get_user_model().objects.create_user(username="admin", password="strong-pass-123", is_staff=True, is_superuser=True)
        self.client.force_authenticate(admin)
        response = self.client.post("/api/products/", payload, format="json")
        self.assertEqual(response.status_code, 201)

    def test_admin_can_create_category(self):
        admin = get_user_model().objects.create_user(username="admin_cat", password="strong-pass-123", is_staff=True, is_superuser=True)
        self.client.force_authenticate(admin)
        payload = {"name": "Cyclisme", "slug": "cyclisme", "description": "Produits pour le cyclisme"}
        response = self.client.post("/api/categories/", payload, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Category.objects.get(slug="cyclisme").name, "Cyclisme")

    @override_settings(EMAIL_HOST_USER="no-reply@webline.test")
    @patch("shop.views.send_mail")
    def test_register_sends_email_verification_code(self, mock_send_mail):
        payload = {"username": "otp_user", "email": "otp_user@example.com", "password": "strong-pass-123"}
        response = self.client.post("/api/auth/register/", payload, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data["code_sent"])
        mock_send_mail.assert_called_once()
        self.assertIn("otp_user@example.com", mock_send_mail.call_args[0][3])

    @override_settings(EMAIL_HOST_USER="no-reply@webline.test")
    @patch("shop.views.send_mail")
    @patch("shop.views.stripe.Webhook.construct_event")
    def test_payment_webhook_sends_order_confirmation_email(self, mock_construct_event, mock_send_mail):
        self.user.email = "client@example.com"
        self.user.save(update_fields=["email"])

        order = Order.objects.create(
            user=self.user,
            subtotal=Decimal("25.00"),
            shipping=Decimal("0.00"),
            tax=Decimal("0.00"),
            total=Decimal("25.00"),
        )
        OrderItem.objects.create(
            order=order,
            product=self.product,
            product_name=self.product.name,
            unit_price=self.product.price,
            quantity=1,
        )

        mock_construct_event.return_value = {
            "type": "payment_intent.succeeded",
            "data": {"object": {"id": "pi_123", "metadata": {"order_id": str(order.id)}}},
        }

        response = self.client.post(
            "/api/payments/webhook/",
            data=b"{}",
            content_type="application/json",
            HTTP_STRIPE_SIGNATURE="fake-signature",
        )

        self.assertEqual(response.status_code, 200)
        mock_send_mail.assert_called_once()
        self.assertIn(self.user.email, mock_send_mail.call_args[0][3])
