"""Register, sign in, sign out and 'who am I'. Passwords are hashed by werkzeug; sessions are signed cookies."""

from __future__ import annotations

from flask import Blueprint, current_app, g, jsonify, request, session
from flask_login import current_user, login_user, logout_user
from flask_wtf.csrf import generate_csrf
from sqlalchemy.exc import IntegrityError
from werkzeug.security import check_password_hash, generate_password_hash

from . import ratelimit
from . import validators as v
from .extensions import db
from .models import User
from .serializers import field_errors, user_json

bp = Blueprint("auth", __name__)

# A real hash to compare against when the account doesn't exist, so a miss takes as long as a hit.
_DUMMY_HASH = generate_password_hash("not-a-real-password")


def body() -> dict:
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def reset_rate_limits() -> None:
    ratelimit.reset()


def _sign_in(user: User, remember: bool = False) -> dict:
    """Start a fresh session for this user (nothing from the anonymous one survives) and hand back a new CSRF token."""
    session.clear()
    g.pop("csrf_token", None)
    login_user(user, remember=remember)
    session.permanent = True
    return {"user": user_json(user), "csrf": generate_csrf()}


@bp.get("/csrf")
def csrf_token():
    return jsonify(token=generate_csrf())


@bp.get("/me")
def me():
    if current_user.is_authenticated:
        return jsonify(user=user_json(current_user))
    return jsonify(user=None)


@bp.post("/register")
def register():
    data = body()
    window = current_app.config["LOGIN_WINDOW_SECONDS"]
    ip = request.remote_addr or "?"
    if ratelimit.blocked("register", ip, 10, window):
        return jsonify(error="rate_limited", message="Too many accounts from here. Wait a few minutes."), 429
    ratelimit.record("register", ip, window)
    username = data.get("username")
    email = data.get("email")
    password = data.get("password")

    errors: dict[str, str] = {}
    if msg := v.check_username(username):
        errors["username"] = msg
    if msg := v.check_email(email):
        errors["email"] = msg
    if not errors.get("username") and not errors.get("email"):
        if msg := v.check_password(password, username, email):
            errors["password"] = msg
    elif not isinstance(password, str) or not 8 <= len(password) <= 128:
        errors["password"] = "Use 8 to 128 characters."
    if errors:
        return field_errors(errors)

    username = username.strip()
    email = email.strip().lower()
    if User.query.filter_by(username_key=username.lower()).first():
        return field_errors({"username": "That username is taken."}, 409)
    if User.query.filter_by(email=email).first():
        return field_errors({"email": "That email already has an account. Try signing in."}, 409)

    user = User(username=username, username_key=username.lower(), email=email)
    user.set_password(password)
    db.session.add(user)
    try:
        db.session.commit()
    except IntegrityError:  # two people registering the same name at the same moment
        db.session.rollback()
        return field_errors({"username": "That username or email is already in use."}, 409)

    return jsonify(_sign_in(user)), 201


@bp.post("/login")
def login():
    data = body()
    identifier = data.get("identifier")
    password = data.get("password")
    if not isinstance(identifier, str) or not isinstance(password, str) or not identifier.strip() or not password:
        return field_errors({"identifier": "Enter your username or email.", "password": "Enter your password."} if not identifier else {"password": "Enter your password."})

    window = current_app.config["LOGIN_WINDOW_SECONDS"]
    limit = current_app.config["LOGIN_MAX_FAILURES"]
    ident = identifier.strip().lower()
    user = User.query.filter((User.username_key == ident) | (User.email == ident)).first()
    # One bucket per account (however it was typed) and a wider one per address.
    account = user.username_key if user else ident
    ip = request.remote_addr or "?"
    if ratelimit.blocked("login", account, limit, window) or ratelimit.blocked("login-ip", ip, limit * 5, window):
        return jsonify(error="rate_limited", message="Too many tries. Wait a few minutes and try again."), 429

    # One message for 'no such account' and 'wrong password', so the form never confirms which accounts exist.
    if user is None:
        check_password_hash(_DUMMY_HASH, password)
    if user is None or not user.check_password(password):
        ratelimit.record("login", account, window)
        ratelimit.record("login-ip", ip, window)
        return jsonify(error="invalid_credentials", message="That username or password isn't right."), 401

    ratelimit.clear("login", account)
    return jsonify(_sign_in(user, remember=bool(data.get("remember"))))


@bp.post("/logout")
def logout():
    logout_user()
    return jsonify(user=None)
