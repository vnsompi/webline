# Webline Shop API

API e-commerce en Django REST Framework avec JWT, catalogue, panier, commandes et paiement Stripe.

## Démarrage local

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Documentation interactive: `http://127.0.0.1:8000/docs/` (Swagger) ou `/redoc/`.

Pour activer Stripe en local, ajoute une clé secrète de test dans `backend/.env` avec `STRIPE_SECRET_KEY=sk_test_...`. Le frontend doit aussi recevoir la clé publique dans `front_end/.env` avec `VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...`, puis Vite doit être redémarré. Utilise les cartes de test Stripe, jamais une clé live en développement.

## Endpoints principaux

- `POST /api/auth/register/`, `POST /api/auth/token/`, `POST /api/auth/token/refresh/`
- `GET /api/categories/`
- `GET /api/products/` avec `search`, `category`, `category__slug`, `ordering`, `price` et `rating`
- `POST/PUT/PATCH/DELETE /api/products/` sont réservés aux utilisateurs administrateurs (`is_staff=True`)
- `GET /api/cart/`, `POST /api/cart/`, `PATCH/DELETE /api/cart/{item_id}/`
- `POST /api/orders/checkout/`, `GET /api/orders/`, `POST /api/orders/{id}/pay/`
- `POST /api/payments/webhook/`
- `GET/POST /api/reviews/`, `GET/POST /api/favorites/`, `GET/POST /api/returns/`

Le checkout vérifie le stock et calcule `subtotal + shipping + tax`. Stripe crée un PaymentIntent; le webhook `payment_intent.succeeded` confirme la commande et diminue le stock de façon transactionnelle.

## Render

Le fichier `../render.yaml` décrit le service Docker et PostgreSQL depuis la racine du dépôt. Dans Render, crée un Blueprint depuis `vnsompi/webline`, puis renseigne `ALLOWED_HOSTS` (par exemple `webline-shop-api.onrender.com`), `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `CORS_ALLOWED_ORIGINS` et `CSRF_TRUSTED_ORIGINS`. Configure Stripe pour appeler `https://<domaine-render>/api/payments/webhook/`.
