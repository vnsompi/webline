from django.db import migrations


PRODUCTS = [
    ("SilkSculpt Serum", "silksculpt-serum", "Skin Care", "A luminous daily serum.", "35.00", 12, "4.90", "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=700&q=85"),
    ("SilkSkin Serum", "silkskin-serum", "Skin Care", "A soft hydrating serum.", "48.00", 8, "4.80", "https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=700&q=85"),
    ("Argan Glow", "argan-glow", "Hair Care", "Nourishing care for radiant hair.", "63.00", 10, "5.00", "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=700&q=85"),
    ("Nephrolepis Exaltata", "nephrolepis-exaltata", "Body Care", "A gentle body essential.", "45.00", 5, "5.00", "https://images.unsplash.com/photo-1556229010-6c3f2c9ca5f8?auto=format&fit=crop&w=700&q=85"),
    ("Smooth Foundation", "smooth-foundation", "Makeup", "Buildable, natural-looking coverage.", "20.00", 16, "5.00", "https://images.unsplash.com/photo-1631214524020-7e18db9a8f92?auto=format&fit=crop&w=700&q=85"),
    ("Smooth Body Cream", "smooth-body-cream", "Body Care", "A rich cream for soft skin.", "30.00", 11, "5.00", "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=700&q=85"),
    ("Aqua Wellness", "aqua-wellness", "Body Care", "A refreshing self-care ritual.", "30.00", 7, "4.80", "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=700&q=85"),
    ("Velvet Rose", "velvet-rose", "Makeup", "A soft rose finish.", "10.00", 20, "4.90", "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=700&q=85"),
    ("Herbal Haven", "herbal-haven", "Body Care", "Botanical care for every day.", "10.00", 18, "5.00", "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=700&q=85"),
]


def seed_catalog(apps, schema_editor):
    Category = apps.get_model("shop", "Category")
    Product = apps.get_model("shop", "Product")
    categories = {}
    for name in ["Skin Care", "Hair Care", "Body Care", "Makeup", "Sport", "Informatique", "Parfum d'interieur"]:
        category, _ = Category.objects.get_or_create(name=name, defaults={"slug": name.lower().replace(" ", "-")})
        categories[name] = category
    for name, slug, category, description, price, stock, rating, image_url in PRODUCTS:
        Product.objects.get_or_create(slug=slug, defaults={"category": categories[category], "name": name, "description": description, "price": price, "stock": stock, "rating": rating, "image_url": image_url})


class Migration(migrations.Migration):
    dependencies = [("shop", "0002_order_tracking_number_returnrequest_favorite_review")]
    operations = [migrations.RunPython(seed_catalog, migrations.RunPython.noop)]
