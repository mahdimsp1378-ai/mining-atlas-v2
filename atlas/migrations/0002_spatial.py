from django.db import migrations

def spatial(apps, editor):
    if editor.connection.vendor=="postgresql":
        editor.execute("CREATE EXTENSION IF NOT EXISTS postgis")
        editor.execute("CREATE INDEX atlas_point_idx ON atlas_location USING gist (ST_SetSRID(ST_MakePoint(lon,lat),4326)) WHERE lon IS NOT NULL AND lat IS NOT NULL")

def undo(apps,editor):
    if editor.connection.vendor=="postgresql":
        editor.execute("DROP INDEX IF EXISTS atlas_point_idx")

class Migration(migrations.Migration):
    dependencies=[("atlas","0001_initial")]
    operations=[migrations.RunPython(spatial,undo)]

