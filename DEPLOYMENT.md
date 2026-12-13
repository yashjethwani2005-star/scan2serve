# Deployment guide

> This guide describes what the app needs to run online. It has **not** been tested on any hosting provider. Expect to adjust names and menus for your host.

## What you are deploying
- **Backend:** a Django app served by `gunicorn`, with static files served by WhiteNoise (already configured).
- **Frontend:** a static site built with `npm run build` (output in `frontend/dist`).
- **Database:** SQLite works for a demo, but many hosts reset the disk on redeploy, which would erase it. Use a persistent disk or a managed database. The code has no `DATABASE_URL` support yet, so a database change means editing `DATABASES` in `config/settings.py` (add `dj-database-url` or MySQL/PostgreSQL settings) and installing its driver.

## Backend environment variables
| Variable | Value |
|---|---|
| `DJANGO_SECRET_KEY` | long random string (the app refuses to start in production without one) |
| `DJANGO_DEBUG` | `False` |
| `DJANGO_ALLOWED_HOSTS` | your backend domain, e.g. `api.example.com` |
| `CORS_ALLOWED_ORIGINS` | your frontend origin, e.g. `https://app.example.com` (no trailing slash) |
| `FRONTEND_BASE_URL` | the same frontend origin. QR codes are built from it |
| `DJANGO_BEHIND_PROXY` | `True` if the host terminates HTTPS in front of Django |
| `DJANGO_HSTS_SECONDS` | start at `3600`; raise to `31536000` once HTTPS is confirmed everywhere |

Generate a key with `python -c "import secrets; print(secrets.token_urlsafe(50))"`.

## Backend steps
```
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
python manage.py seed_demo            # optional demo data (set DEMO_PASSWORD first)
gunicorn config.wsgi --bind 0.0.0.0:$PORT
```
Create your own staff users in Django admin (`python manage.py createsuperuser`, then add a `UserProfile` with a restaurant and role), or use `seed_demo`.

## Frontend steps
1. Set `VITE_API_BASE_URL=https://api.example.com/api` (build-time variable) and run `npm ci && npm run build`.
2. Publish `frontend/dist` as a static site.
3. Add a rewrite so every path serves `index.html` (`/* -> /index.html`, status 200). Without it, scanning a QR link or refreshing `/admin/orders` returns 404 because the routes live in the browser.

## Uploaded food photos
Django does not serve `/media/` when `DEBUG=False`, and a host's disk may be wiped on deploy. Pick one:
- Serve `/media/` from a persistent disk through your web server, or
- Store photos in object storage (S3, Cloudinary and similar). This needs `django-storages` or similar and is **not implemented**, or
- Use the `image_url` field with an externally hosted image (the demo seed does this).

## Checklist before sharing the link
- [ ] `DJANGO_DEBUG=False` and a real secret key
- [ ] HTTPS works on both domains
- [ ] `FRONTEND_BASE_URL` is the public frontend URL, then **download the QR codes again** (old ones point at the old address)
- [ ] Demo passwords changed or demo users removed
- [ ] `python manage.py check --deploy` shows no warnings you care about
- [ ] Scan a printed QR with a real phone and place an order
