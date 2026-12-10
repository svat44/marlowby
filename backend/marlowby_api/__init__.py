"""The Marlowby API: accounts, a mock checkout, city claim codes and challenge progress. A student demo; no real payments."""

from __future__ import annotations

import os
import secrets
from datetime import timedelta
from pathlib import Path

from flask import Flask, jsonify, request
from flask_wtf.csrf import CSRFError
from sqlalchemy import event
from sqlalchemy.engine import Engine

from .extensions import csrf, db, login_manager


@event.listens_for(Engine, "connect")
def _sqlite_pragmas(dbapi_connection, _record):  # pragma: no cover - trivial
    """SQLite ignores foreign keys unless asked."""
    if dbapi_connection.__class__.__module__.startswith("sqlite3"):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def _secret_key(instance_path: Path, production: bool) -> str:
    key = os.environ.get("MARLOWBY_SECRET_KEY")
    if key:
        return key
    if production:
        raise RuntimeError("Set MARLOWBY_SECRET_KEY before running in production.")
    # Development: make one once and keep it, so signing in survives a server restart.
    instance_path.mkdir(parents=True, exist_ok=True)
    file = instance_path / "dev-secret-key"
    if not file.exists():
        file.write_text(secrets.token_hex(32))
    return file.read_text().strip()


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__, instance_relative_config=True, instance_path=str(Path(__file__).resolve().parent.parent / "instance"))
    production = os.environ.get("MARLOWBY_ENV") == "production"
    instance = Path(app.instance_path)

    app.config.update(
        SECRET_KEY=None,
        SQLALCHEMY_DATABASE_URI=os.environ.get("MARLOWBY_DATABASE_URL", f"sqlite:///{(instance / 'marlowby.sqlite3').as_posix()}"),
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_SECURE=production,
        PERMANENT_SESSION_LIFETIME=timedelta(days=14),
        REMEMBER_COOKIE_DURATION=timedelta(days=14),
        REMEMBER_COOKIE_HTTPONLY=True,
        REMEMBER_COOKIE_SAMESITE="Lax",
        REMEMBER_COOKIE_SECURE=production,
        WTF_CSRF_TIME_LIMIT=None,
        WTF_CSRF_HEADERS=["X-CSRFToken"],
        MAX_CONTENT_LENGTH=64 * 1024,
        LOGIN_MAX_FAILURES=8,
        LOGIN_WINDOW_SECONDS=600,
    )
    if test_config:
        app.config.update(test_config)
    if not app.config.get("SECRET_KEY"):
        app.config["SECRET_KEY"] = _secret_key(instance, production)
    instance.mkdir(parents=True, exist_ok=True)

    db.init_app(app)
    csrf.init_app(app)
    login_manager.init_app(app)

    from . import models  # noqa: F401  (registers the tables)
    from .auth import bp as auth_bp
    from .cities import bp as cities_bp
    from .checkout import bp as checkout_bp
    from .cli import register as register_cli

    app.register_blueprint(auth_bp, url_prefix="/api")
    app.register_blueprint(checkout_bp, url_prefix="/api")
    app.register_blueprint(cities_bp, url_prefix="/api")
    register_cli(app)

    @login_manager.user_loader
    def load_user(user_id: str):
        return db.session.get(models.User, int(user_id)) if user_id.isdigit() else None

    @login_manager.unauthorized_handler
    def unauthorized():
        return jsonify(error="not_signed_in", message="Sign in to continue."), 401

    @app.errorhandler(CSRFError)
    def csrf_error(error):
        return jsonify(error="csrf", message="Your session expired. Reload the page and try again."), 400

    for code, name, message in (
        (400, "bad_request", "That request wasn't understood."),
        (404, "not_found", "Not found."),
        (405, "method_not_allowed", "That method isn't allowed here."),
        (413, "too_large", "That request is too large."),
    ):
        app.register_error_handler(code, lambda _e, c=code, n=name, m=message: (jsonify(error=n, message=m), c))

    @app.errorhandler(500)
    def server_error(_error):
        db.session.rollback()
        return jsonify(error="server_error", message="Something went wrong on our side."), 500

    @app.after_request
    def secure_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "same-origin")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        if production:
            response.headers.setdefault("Strict-Transport-Security", "max-age=31536000")
        if request.path != "/api/cities":
            response.headers["Cache-Control"] = "no-store"  # account data is never cached
        return response

    return app
