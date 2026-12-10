"""
Mock checkout. It checks that the card fields look like a test card, marks the account active, and discards every
card value. Nothing about the card is stored, logged or returned: no payment is taken.
"""

from __future__ import annotations

from flask import Blueprint, jsonify
from flask_login import current_user, login_required

from . import validators as v
from .auth import body
from .extensions import db
from .models import utcnow
from .serializers import field_errors, user_json

bp = Blueprint("checkout", __name__)


@bp.post("/checkout")
@login_required
def checkout():
    data = body()
    errors: dict[str, str] = {}
    if msg := v.check_plan(data.get("plan")):
        errors["plan"] = msg
    if msg := v.check_full_name(data.get("fullName")):
        errors["fullName"] = msg
    if msg := v.check_state(data.get("state")):
        errors["state"] = msg
    errors.update(v.check_card(data.get("card")))
    if errors:
        return field_errors(errors)

    if current_user.is_active_subscriber:
        return jsonify(error="already_active", message="This account already has a plan."), 409

    gift = data.get("gift") if isinstance(data.get("gift"), dict) else {}
    recipient, message = gift.get("recipient"), gift.get("message")
    if recipient is not None and (not isinstance(recipient, str) or len(recipient) > 80):
        errors["giftRecipient"] = "Keep the recipient's name under 80 characters."
    if message is not None and (not isinstance(message, str) or len(message) > 200):
        errors["giftMessage"] = "Keep the gift message under 200 characters."
    if errors:
        return field_errors(errors)

    user = current_user._get_current_object()
    # Claim the activation atomically, so two simultaneous checkouts cannot both succeed.
    won = db.session.execute(
        db.update(type(user)).where(type(user).id == user.id, type(user).subscription_status != "active").values(subscription_status="active")
    ).rowcount
    if not won:
        db.session.rollback()
        return jsonify(error="already_active", message="This account already has a plan."), 409
    user.plan_id = data["plan"]
    user.full_name = data["fullName"].strip()
    user.state = data["state"]
    user.gift_recipient = recipient.strip() or None if isinstance(recipient, str) else None
    user.gift_message = message.strip() or None if isinstance(message, str) else None
    user.subscription_status = "active"
    user.activated_at = utcnow()
    db.session.commit()
    # `data` (with the card) goes out of scope here; it was never assigned to anything that outlives the request.
    return jsonify(user=user_json(user), demo=True, message="Demo checkout complete. No payment was taken.")
