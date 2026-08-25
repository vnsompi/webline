from decimal import Decimal
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from shop.models import Category, Product, Order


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
