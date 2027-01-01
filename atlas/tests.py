from django.test import TestCase
from .models import Company,Location

class PublicAPI(TestCase):
    def test_public_only(self):
        Company.objects.create(name="private",published=False)
        c=Company.objects.create(name="public")
        Location.objects.create(company=c,city="تهران")
        result=self.client.get("/api/companies/").json()
        self.assertEqual([item["name"] for item in result],["public"])
        self.assertEqual(result[0]["locations"][0]["city"],"تهران")
        self.assertEqual(self.client.post("/api/companies/",{}).status_code,405)
        self.assertEqual(self.client.get("/admin/").status_code,302)

