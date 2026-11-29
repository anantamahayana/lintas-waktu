import logging
import threading
from pathlib import Path
from contextlib import asynccontextmanager
from datetime import timedelta

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .database import SessionLocal, migrate
from .models import PhotoSession, SessionStatus, utcnow
from .routers import admin, gallery, system
from .content import router_admin as content_admin, router_public as content_public
from .content import bookings as content_bookings
from .content import invoices as content_invoices
from .content import site_images as content_site_images
from .content import proofs as content_proofs
from .content import activity as content_activity
from .content import clients as content_clients
from .content import models as content_models  # noqa: F401  (registers tables)
from .services import backup, drive_service

settings = get_settings()
log = logging.getLogger("uvicorn.error")


def cleanup_cache() -> None:
    """Keep image cache for: sessions that are pending or recently completed, every portfolio
    project (published or not — they are the website), and the site-images folder."""
    from .content.models import Project
    from .content import site_images

    cutoff = utcnow() - timedelta(days=settings.cache_retention_days)
    with SessionLocal() as db:
        keep = {
            s.drive_folder_id
            for s in db.query(PhotoSession).all()
            if s.status == SessionStatus.pending or (s.submitted_at and s.submitted_at.replace(tzinfo=cutoff.tzinfo) > cutoff)
        }
        keep |= {p.drive_folder_id for p in db.query(Project).all() if p.drive_folder_id}
        if site_images.folder_id(db):
            keep.add(site_images.folder_id(db))
    removed = drive_service.purge_except(keep)
    if removed:
        log.info("cache cleanup: removed %d folder cache(s)", removed)


def resume_warming() -> None:
    """Warming runs in memory, so a restart or redeploy mid-way stops it. Pick up every open
    gallery whose images are not all on disk yet — one folder at a time, the server is small."""
    try:
        with SessionLocal() as db:
            folders = list(dict.fromkeys(s.drive_folder_id for s in db.query(PhotoSession).filter(PhotoSession.status == SessionStatus.pending)))
        for folder in folders:
            st = drive_service.cache_status(folder)
            if st["total"] and (st["thumb"] < st["total"] or st["full"] < st["total"]):
                log.info("cache: resuming warm-up of %s (%d/%d thumbnails)", folder, st["thumb"], st["total"])
                drive_service.warm_cache(folder)
    except Exception:
        log.exception("cache: resuming warm-up failed")


def warn_insecure_defaults() -> None:
    if settings.admin_password in {"admin123", "changeme123"}:
        log.warning("!! ADMIN_PASSWORD masih default. Ganti di backend/.env sebelum dibuka ke internet.")
    if settings.secret_key.startswith(("dev-secret", "your-super-secret")):
        log.warning("!! SECRET_KEY masih default. (Catatan: menggantinya membuat PIN sesi lama tidak berlaku.)")
    elif len(settings.secret_key) < 32:
        log.warning("!! SECRET_KEY lebih pendek dari 32 karakter; sebaiknya diganti dengan yang lebih panjang (PIN sesi lama ikut berubah).")


def daily_backups() -> None:
    """The server runs for weeks between deploys: keep making the day's database copy (once a day; checked every 3 h)."""
    import time

    while True:
        time.sleep(3 * 3600)
        try:
            backup.backup_db()
        except Exception:
            log.exception("daily backup failed")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # A full volume stops SQLite from starting at all: free cache space before touching the DB.
    try:
        drive_service.make_room()
        log.info("storage: %s", drive_service.disk_report())
    except Exception:
        log.exception("storage: could not check disk space")
    backup.backup_db()
    warn_insecure_defaults()
    migrate()
    if settings.admin_password_reset:
        from .models import Setting

        with SessionLocal() as db:
            n = db.query(Setting).filter(Setting.key == "admin_password").delete()
            db.commit()
        log.warning("ADMIN_PASSWORD_RESET: panel password cleared (%d) — ADMIN_PASSWORD applies. Remove the flag now.", n)
    cleanup_cache()
    try:
        n = content_proofs.purge_old_files()
        if n:
            log.info("proofs: removed the files of %d old proof(s)", n)
    except Exception:
        log.exception("proofs: cleanup failed")
    threading.Thread(target=resume_warming, daemon=True).start()
    threading.Thread(target=daily_backups, daemon=True).start()
    yield


app = FastAPI(
    title="Lintas Waktu API",
    description="Website content (projects, inquiries, settings) + client proofing (sessions, gallery, XMP export) + album proofs.",
    version="3.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    # The album app (Tauri) calls the API from its own origin to send proofs.
    allow_origins=[settings.frontend_url, "http://localhost:3000", "http://127.0.0.1:3000", "http://tauri.localhost", "https://tauri.localhost", "tauri://localhost", "http://localhost:1420"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin.router)
app.include_router(gallery.router)
app.include_router(system.router)
app.include_router(content_activity.router)
app.include_router(content_clients.router)
app.include_router(content_admin.router)
app.include_router(content_public.router)
app.include_router(content_invoices.router)
app.include_router(content_invoices.public)
app.include_router(content_bookings.router)
app.include_router(content_site_images.router)
app.include_router(content_proofs.router)
app.include_router(content_proofs.public)


@app.get("/api/health")
def health():
    """Server health: database, Google Drive mode, last backup, active sessions."""
    info: dict = {"status": "ok", "drive_mode": drive_service.mode()}
    try:
        with SessionLocal() as db:
            info["sessions_pending"] = db.query(PhotoSession).filter(PhotoSession.status == SessionStatus.pending).count()
            info["sessions_total"] = db.query(PhotoSession).count()
        info["database"] = "ok"
    except Exception as e:  # an unreadable database is serious — still report it
        info["database"] = f"error: {e}"
        info["status"] = "degraded"
    if settings.database_url.startswith("sqlite:///"):
        backups = sorted((Path(settings.database_url.removeprefix("sqlite:///")).parent / "backups").glob("*.db"), key=lambda f: f.stat().st_mtime)
        info["last_backup"] = backups[-1].name if backups else None
        if not backups:
            info["status"] = "degraded"  # the daily backup has never run
    return info
