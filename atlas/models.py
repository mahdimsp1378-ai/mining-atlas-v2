from django.db import models

class Company(models.Model):
    name = models.CharField("شرکت",max_length=400)
    website = models.URLField(blank=True,max_length=1000)
    cats = models.JSONField("گرایش‌ها",default=list,blank=True)
    status = models.CharField(max_length=150,blank=True)
    relation = models.CharField(max_length=150,blank=True)
    industry = models.TextField(blank=True)
    field = models.TextField(blank=True)
    desc = models.TextField(blank=True)
    address_research = models.JSONField(null=True,blank=True)
    published = models.BooleanField(default=True)
    def __str__(self):
        return self.name

class Location(models.Model):
    company = models.ForeignKey(Company,related_name="locations",on_delete=models.CASCADE)
    city = models.CharField(max_length=120,blank=True)
    province = models.CharField(max_length=120,blank=True)
    address = models.TextField(blank=True)
    type = models.CharField(max_length=150,blank=True)
    precision = models.CharField(max_length=300,blank=True)
    precision_code = models.CharField(max_length=60,default="unknown")
    lat = models.FloatField(null=True,blank=True)
    lon = models.FloatField(null=True,blank=True)
    source_url = models.URLField(blank=True,max_length=2000)
    extra = models.JSONField(default=dict,blank=True)

