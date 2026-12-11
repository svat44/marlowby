"""Cities, the member dashboard, claim codes and challenge progress."""

from __future__ import annotations

from datetime import timezone

from flask import Blueprint, jsonify
from flask_login import current_user, login_required
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError

from .auth import body
from .extensions import db
from . import ratelimit
from .models import City, Challenge, ClaimCode, Progress, UserCity, utcnow
from .serializers import user_json

bp = Blueprint("cities", __name__)


def subscriber_required(view):
    """Sign-in first, then an active plan. A pending account is told to finish checkout."""

    @login_required
    def wrapper(*args, **kwargs):
        if not current_user.is_active_subscriber:
            return jsonify(error="subscription_required", message="Finish checkout to open your dashboard."), 403
        return view(*args, **kwargs)

    wrapper.__name__ = view.__name__
    return wrapper


def _iso(moment):
    """SQLite hands back naive datetimes; they were stored in UTC."""
    if moment is None:
        return None
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=timezone.utc)
    return moment.isoformat()


def _dashboard_payload():
    user_id = current_user.id
    owned = (
        db.session.query(City, UserCity.claimed_at)
        .join(UserCity, UserCity.city_id == City.id)
        .filter(UserCity.user_id == user_id)
        .order_by(UserCity.claimed_at, City.id)
        .all()
    )
    done = {row.challenge_id for row in Progress.query.filter_by(user_id=user_id)}
    cities = [
        {
            "slug": c.slug,
            "name": c.name,
            "tagline": c.tagline,
            "claimedAt": _iso(claimed_at),
            "challenges": [
                {"id": ch.id, "title": ch.title, "detail": ch.detail, "done": ch.id in done} for ch in c.challenges
            ],
        }
        for c, claimed_at in owned
    ]
    return {"user": user_json(current_user), "cities": cities}


@bp.get("/cities")
def list_cities():
    rows = City.query.order_by(City.name).all()
    return jsonify(cities=[{"slug": c.slug, "name": c.name, "tagline": c.tagline} for c in rows])


@bp.get("/dashboard")
@subscriber_required
def dashboard():
    return jsonify(_dashboard_payload())


@bp.post("/claims")
@subscriber_required
def claim():
    raw = body().get("code")
    code = raw.strip().upper() if isinstance(raw, str) else ""
    if not code or len(code) > 32:
        return jsonify(error="invalid_code", message="Enter the code from your box card."), 422

    # Guessing codes is the attack here, so wrong tries are counted per account.
    if ratelimit.blocked("claim", str(current_user.id), 10, 600):
        return jsonify(error="rate_limited", message="Too many wrong codes. Wait a few minutes."), 429

    claim_row = ClaimCode.query.filter_by(code=code).first()
    # A code bound to someone else looks exactly like a code that doesn't exist.
    if claim_row is None or (claim_row.bound_user_id and claim_row.bound_user_id != current_user.id):
        ratelimit.record("claim", str(current_user.id), 600)
        return jsonify(error="invalid_code", message="That code isn't valid."), 404
    if claim_row.redeemed_by_id is not None and not claim_row.reusable:
        ratelimit.record("claim", str(current_user.id), 600)
        return jsonify(error="already_redeemed", message="That code has already been used."), 409

    if not claim_row.reusable:
        # Atomic: only the request that flips redeemed_by_id from NULL wins, even with two requests at once.
        won = db.session.execute(
            update(ClaimCode)
            .where(ClaimCode.id == claim_row.id, ClaimCode.redeemed_by_id.is_(None))
            .values(redeemed_by_id=current_user.id, redeemed_at=utcnow())
        ).rowcount
        if won != 1:
            db.session.rollback()
            return jsonify(error="already_redeemed", message="That code has already been used."), 409

    db.session.add(UserCity(user_id=current_user.id, city_id=claim_row.city_id))
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()  # also undoes the redemption, so the code stays usable
        return jsonify(error="already_owned", message="You already have this city."), 409
    return jsonify(_dashboard_payload()), 201


@bp.put("/progress/<int:challenge_id>")
@subscriber_required
def set_progress(challenge_id: int):
    challenge = db.session.get(Challenge, challenge_id)
    owns = challenge and UserCity.query.filter_by(user_id=current_user.id, city_id=challenge.city_id).first()
    if not owns:  # not found and not yours look the same
        return jsonify(error="not_found", message="Not found."), 404

    done = body().get("done")
    if not isinstance(done, bool):
        return jsonify(error="bad_request", message="Send done as true or false."), 400

    existing = Progress.query.filter_by(user_id=current_user.id, challenge_id=challenge_id).first()
    if done and not existing:
        db.session.add(Progress(user_id=current_user.id, challenge_id=challenge_id))
    elif not done and existing:
        db.session.delete(existing)
    try:
        db.session.commit()
    except IntegrityError:  # a double click raced itself; the end state is the same
        db.session.rollback()
    return jsonify(_dashboard_payload())
