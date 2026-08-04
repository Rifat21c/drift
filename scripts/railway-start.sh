#!/usr/bin/env bash
set -euo pipefail

python backend/manage.py migrate --noinput
python backend/manage.py seed_catalog
python backend/manage.py create_owner

cd backend
gunicorn backend.wsgi:application --bind "0.0.0.0:${PORT:-8000}"
