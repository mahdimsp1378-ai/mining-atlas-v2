from django.contrib import admin
from .models import Company,Location

class AddressInline(admin.StackedInline):
    model=Location
    extra=0

@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display=("name","status","published")
    search_fields=("name","locations__city","locations__address")
    list_filter=("published","status","relation")
    inlines=[AddressInline]

