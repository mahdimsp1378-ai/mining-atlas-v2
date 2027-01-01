from django.contrib import admin
from django.urls import path
from rest_framework import serializers,generics
from .models import Company, Location

class PlaceSerializer(serializers.ModelSerializer):
    class Meta:
        model=Location
        exclude=("id","company","extra")
    def to_representation(self,obj):
        return {**obj.extra,**super().to_representation(obj)}

class CompanySerializer(serializers.ModelSerializer):
    locations=PlaceSerializer(many=True)
    class Meta:
        model=Company
        exclude=("published",)

class Directory(generics.ListAPIView):
    serializer_class=CompanySerializer
    queryset=Company.objects.filter(published=True).prefetch_related("locations").order_by("id")

urlpatterns=[path("admin/",admin.site.urls),path("api/companies/",Directory.as_view())]

from django.conf import settings
from django.http import HttpResponse

def home(request):
    html=(settings.ROOT/"index.html").read_text(encoding="utf8")
    return HttpResponse(html.replace("./ui/","/static/ui/").replace("./assets/","/static/assets/").replace('href="assets/','href="/static/assets/'))

urlpatterns += [path("",home),path("companies.json",Directory.as_view())]
