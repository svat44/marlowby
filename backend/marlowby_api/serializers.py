from __future__ import annotations

from .models import User


def user_json(user: User) -> dict:
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "fullName": user.full_name,
        "status": user.subscription_status,
        "planId": user.plan_id,
    }


def field_errors(errors: dict[str, str], status: int = 422):
    from flask import jsonify

    return jsonify(error="validation", message="Check the highlighted fields.", fields=errors), status
