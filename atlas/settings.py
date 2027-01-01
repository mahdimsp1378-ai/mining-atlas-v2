import os
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]
ALLOWED_HOSTS = os.getenv("DJANGO_HOSTS","localhost,127.0.0.1").split(",")
ROOT_URLCONF = "atlas.urls"
INSTALLED_APPS = ["django.contrib."+name for name in ("admin","auth","contenttypes","sessions","messages","staticfiles")] + ["rest_framework","atlas"]
MIDDLEWARE = ["django.middleware.security.SecurityMiddleware","whitenoise.middleware.WhiteNoiseMiddleware","django.contrib.sessions.middleware.SessionMiddleware","django.middleware.common.CommonMiddleware","django.middleware.csrf.CsrfViewMiddleware","django.contrib.auth.middleware.AuthenticationMiddleware","django.contrib.messages.middleware.MessageMiddleware","django.middleware.clickjacking.XFrameOptionsMiddleware"]
TEMPLATES = [{"BACKEND":"django.template.backends.django.DjangoTemplates","APP_DIRS":True,"OPTIONS":{"context_processors":["django.template.context_processors.request","django.contrib.auth.context_processors.auth","django.contrib.messages.context_processors.messages"]}}]
DATABASES={"default":{"ENGINE":"django.db.backends.sqlite3","NAME":ROOT/"local.sqlite3"}}
if os.getenv("PGHOST"):
    DATABASES["default"]={"ENGINE":"django.db.backends.postgresql","NAME":os.environ["PGDATABASE"],"USER":os.environ["PGUSER"],"HOST":os.environ["PGHOST"],"PASSWORD":os.environ["PGPASSWORD"]}
LANGUAGE_CODE="fa"
TIME_ZONE="Asia/Tehran"
STATIC_URL="/static/"
STATIC_ROOT=ROOT/"staticfiles"
REST_FRAMEWORK={"DEFAULT_RENDERER_CLASSES":["rest_framework.renderers.JSONRenderer"]}

STATICFILES_DIRS=[("assets",ROOT/"assets"),("ui",ROOT/"ui")]
