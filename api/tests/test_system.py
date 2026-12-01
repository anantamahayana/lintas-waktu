def test_system_status_needs_admin_and_warns_without_backups(client, admin):
    assert client.get("/api/admin/system").status_code in (401, 403)
    d = client.get("/api/admin/system", headers=admin).json()
    assert d["database"] == "ok" and d["disk_free_mb"] > 0
    assert any("off-server" in w for w in d["warnings"])


def test_backup_export_is_admin_only_and_holds_the_database(client, admin):
    import io
    import tarfile

    assert client.get("/api/admin/backup/export").status_code in (401, 403)
    r = client.get("/api/admin/backup/export", headers=admin)
    assert r.status_code == 200
    names = tarfile.open(fileobj=io.BytesIO(r.content), mode="r:gz").getnames()
    assert "photo_platform.db" in names
    assert client.post("/api/admin/backup/offsite", headers=admin).status_code == 204
    d = client.get("/api/admin/system", headers=admin).json()
    assert d["offsite_age_days"] is not None and d["offsite_age_days"] < 0.01
