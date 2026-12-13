# Scan2Serve

QR-based restaurant ordering. Each table has its own QR code. Customers scan it, browse the menu in their phone browser (no app), place an order, and follow its status. Staff manage the menu, tables and orders from a dashboard, and the kitchen works from its own screen.

**Stack:** React 18, Vite, Tailwind CSS, React Router 7, Axios, Framer Motion, Lucide · Django 5, Django REST Framework, SimpleJWT · SQLite (models are MySQL-compatible, MySQL itself is untested).

## Features
- **Customer:** menu with categories, search, veg filter, price sort, available-only; cart saved in `localStorage`; checkout without an account; order confirmation and status tracking by polling every 5 seconds (not real-time).
- **QR system:** one unguessable token per table, validated by the backend on every scan and order. Admin can download PNGs, print one or all, deactivate a table, and regenerate a token (the old printed QR stops working).
- **Admin:** dashboard numbers, orders (search, filter, status changes, cancel), food items (photo upload, price, availability), categories (order, rename, delete), tables and QR codes.
- **Kitchen:** order cards with items, quantities, notes and age. Accept, start preparing, mark ready. Kitchen staff cannot cancel or serve orders.
- **Security:** JWT with refresh rotation and server-side logout, login rate limit, role checks on every endpoint, per-restaurant data isolation, server-side pricing, 5 MB image limit. See `backend/orders/tests.py` for what is covered.

## Project structure
```
scan2serve/
├── backend/            Django project
│   ├── config/         settings, root URLs
│   ├── accounts/       staff profile + roles, auth views, permissions
│   ├── restaurants/    Restaurant model, public detail, seed_demo command
│   ├── menu/           Category, FoodItem, CRUD APIs
│   ├── tables/         RestaurantTable, QR PNG, token regeneration
│   └── orders/         Order, OrderItem, tracking, dashboard, tests
└── frontend/src/
    ├── pages/          menu, checkout, order status, login, admin/*, kitchen/*
    ├── components/     header, hero, food card, filter bar, cart drawer
    ├── layouts/        CustomerLayout (loads menu + validates table), StaffLayout (roles)
    ├── context/        cart, customer data, auth
    ├── hooks/          menu filters
    └── services/       api.js (all HTTP calls)
```

## Run locally (Windows PowerShell; on macOS/Linux use `source venv/bin/activate`)
Backend (terminal 1):
```powershell
cd backend
python -m venv venv
venv\Scripts\activate
python -m pip install -r requirements.txt
copy .env.example .env        # then set DJANGO_SECRET_KEY to a long random string
python manage.py migrate
python manage.py seed_demo    # prints demo_admin / demo_kitchen passwords once
python manage.py runserver
```
Frontend (terminal 2):
```powershell
cd frontend
copy .env.example .env
npm install                   # Node 20 or newer
npm run dev -- --port 5173 --strictPort
```
Staff login: `http://localhost:5173/login`. To get a table's customer link:
```powershell
python manage.py shell -c "from tables.models import RestaurantTable as T; [print(t.label, 'http://localhost:5173/r/'+t.restaurant.slug+'/table/'+t.token) for t in T.objects.all()]"
```
Set `DEMO_PASSWORD` before `seed_demo` to choose the demo passwords yourself. The QR codes contain `FRONTEND_BASE_URL`; to scan with a phone on the same Wi-Fi, set it (and `CORS_ALLOWED_ORIGINS`, `DJANGO_ALLOWED_HOSTS`) to your computer's LAN address and run Vite with `--host`.

## Tests
```powershell
cd backend ; python manage.py test      # 41 tests: pricing, tokens, permissions, tenancy, auth, uploads, full order flow
cd frontend ; npm test                  # 7 tests: cart maths and persistence, menu filters
```

## API
| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/login/` · `POST /api/auth/refresh/` · `POST /api/auth/logout/` · `GET /api/auth/profile/` |
| Public menu | `GET /api/restaurants/<slug>/` · `GET /api/categories/?restaurant=<slug>` · `GET /api/foods/?restaurant=<slug>` |
| Table scan | `GET /api/tables/resolve/<slug>/<token>/` |
| Customer orders | `POST /api/orders/` · `GET /api/orders/track/<access_token>/` |
| Menu admin (admin) | `POST/PATCH/DELETE /api/categories/<id>/` · `POST/PATCH/PUT/DELETE /api/foods/<id>/` |
| Tables (admin) | `GET/POST /api/tables/` · `PATCH /api/tables/<id>/` · `GET /api/tables/<id>/qr/` · `POST /api/tables/<id>/regenerate-token/` |
| Orders (staff) | `GET /api/orders/?status=&q=&table=` · `GET /api/orders/<id>/` · `PATCH /api/orders/<id>/status/` |
| Dashboard (admin) | `GET /api/dashboard/summary/` · `GET /api/dashboard/orders/` |

## Known limitations
- No payments. Revenue means the total of non-cancelled orders.
- Status updates use polling, not WebSockets.
- Access and refresh tokens live in `localStorage`, so an XSS bug would expose them. Httponly cookies would be safer.
- The login rate limit is per IP; behind a proxy set `DJANGO_BEHIND_PROXY=True` so IPs are read correctly.
- Restaurants and staff accounts are created in Django admin (`/django-admin/`, needs `createsuperuser`); there is no sign-up screen.
- Uploaded photos are stored on the server disk. Many hosts wipe the disk on redeploy (see DEPLOYMENT.md).
- No automated browser (end-to-end UI) tests and no formal accessibility or load testing.

See `DEPLOYMENT.md` for putting it online.
