import json
from pathlib import Path
from django.db import transaction
from atlas.models import Company,Location
from atlas.urls import CompanySerializer
from django.core.management import call_command

data=json.loads(Path("companies.json").read_text(encoding="utf8"))
with transaction.atomic():
    for entry in data:
        row=entry.copy()
        locations=row.pop("locations")
        c,created=Company.objects.get_or_create(pk=row.pop("id"),defaults={k:v for k,v in row.items() if v is not None})
        if created:
            for p in locations:
                keys={f.name for f in Location._meta.fields}-{"id","company","extra"}
                Location.objects.create(company=c,extra={k:v for k,v in p.items() if k not in keys},**{k:v for k,v in p.items() if k in keys and v is not None})
print(Company.objects.count(),Location.objects.count())


