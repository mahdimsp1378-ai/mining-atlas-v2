FROM python:3.14-slim
WORKDIR /srv/atlas
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY atlas atlas
COPY manage.py seed.py companies.json index.html ./
COPY assets assets
COPY ui ui
RUN DJANGO_SECRET_KEY=build-only python manage.py collectstatic --noinput
USER 10001
CMD ["sh","-c","python manage.py migrate --noinput && gunicorn atlas.wsgi --bind 0.0.0.0:8000"]
