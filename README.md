# اطلس شرکت‌های معدنی ایران

[نسخهٔ عمومی](https://mahdimsp1378-ai.github.io/mining-atlas-v2/)

برای توسعه React و TypeScript از npm ci و npm run dev و برای انتشار از npm run build استفاده کنید. فایل page.html ورودی توسعه است. خروجی index.html و فایل‌های ui را همراه تغییرات شاخه main ثبت کنید. فایل companies.json تصویر ثابت داده‌های عمومی است. لایهٔ معابر از assets/citymaps نسخهٔ نخست در GitHub Pages خوانده می‌شود. مجوزهای نقشه در assets قرار دارند.

## اجرای سرویس

کلید تصادفی DJANGO_SECRET_KEY و رمز PGPASSWORD را خارج از مخزن در محیط قرار دهید. برای راه‌اندازی محلی Docker با PostGIS و پنل مدیریت اجرا کنید.

    docker compose up -d --build
    docker compose exec web python manage.py shell -c "exec(open('seed.py').read())"
    docker compose exec web python manage.py createsuperuser

دستور ورود داده را فقط هنگام راه‌اندازی اولیه اجرا کنید. پنل در /admin/ و دادهٔ عمومی در /api/companies/ روی http://localhost:8000 قرار دارد. در اجرای Django صفحهٔ React از همان API با نام companies.json استفاده می‌کند. در Pages سرویس پایتون اجرا نمی‌شود. تغییرات پنل تا زمان به‌روزرسانی فایل داده و ثبت دوبارهٔ آن در مخزن به Pages نمی‌رسند.

برای تست بدون Docker از Python 3.14، نصب requirements.txt، تنظیم DJANGO_SECRET_KEY و دستورهای python manage.py migrate و python manage.py collectstatic --noinput و python manage.py test استفاده کنید. وقتی PGHOST تنظیم نشده باشد SQLite به کار می‌رود. برای استقرار خارجی از HTTPS و تنظیم صریح DJANGO_HOSTS و پراکسی مناسب استفاده کنید.
