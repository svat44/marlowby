"""
Database tables.

Nothing here ever holds card data: the mock checkout validates the card fields and throws them away
(see checkout.py). A subscription is just a plan id and a status on the user.
"""

from __future__ import annotations

from datetime import datetime, timezone

from flask_login import UserMixin
from sqlalchemy import CheckConstraint, UniqueConstraint, func
from werkzeug.security import check_password_hash, generate_password_hash

from .extensions import db


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(UserMixin, db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    # Usernames and emails are unique ignoring case: the stored copy is lower-cased for the index,
    # the display copy keeps whatever capitals the person typed.
    username = db.Column(db.String(32), nullable=False)
    username_key = db.Column(db.String(32), nullable=False, unique=True)
    email = db.Column(db.String(254), nullable=False, unique=True)
    password_hash = db.Column(db.String(255), nullable=False)

    # 'pending' until the mock checkout completes, then 'active'.
    subscription_status = db.Column(db.String(16), nullable=False, default="pending")
    plan_id = db.Column(db.String(16), nullable=True)
    full_name = db.Column(db.String(80), nullable=True)
    state = db.Column(db.String(2), nullable=True)
    gift_recipient = db.Column(db.String(80), nullable=True)
    gift_message = db.Column(db.String(200), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)
    activated_at = db.Column(db.DateTime(timezone=True), nullable=True)

    __table_args__ = (
        CheckConstraint("subscription_status IN ('pending', 'active')", name="ck_user_status"),
    )

    cities = db.relationship("UserCity", back_populates="user", cascade="all, delete-orphan")

    def set_password(self, password: str) -> None:
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    @property
    def is_active_subscriber(self) -> bool:
        return self.subscription_status == "active"


class City(db.Model):
    __tablename__ = "cities"

    id = db.Column(db.Integer, primary_key=True)
    slug = db.Column(db.String(40), nullable=False, unique=True)
    name = db.Column(db.String(80), nullable=False)
    tagline = db.Column(db.String(200), nullable=False, default="")

    challenges = db.relationship("Challenge", back_populates="city", order_by="Challenge.position")


class ClaimCode(db.Model):
    """
    A code that unlocks one city for one account. It can be redeemed once. If `bound_user_id` is set, only that
    account can redeem it (a code sent to a specific person).
    """

    __tablename__ = "claim_codes"

    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(32), nullable=False, unique=True)
    city_id = db.Column(db.Integer, db.ForeignKey("cities.id"), nullable=False)
    bound_user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    redeemed_by_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    redeemed_at = db.Column(db.DateTime(timezone=True), nullable=True)
    # Sample codes anyone can use once per account, so every demo account can claim a city. Real codes are single-use.
    reusable = db.Column(db.Boolean, nullable=False, default=False, server_default="0")

    city = db.relationship("City")


class UserCity(db.Model):
    """Which cities an account owns. One row per (user, city): owning a city twice is impossible."""

    __tablename__ = "user_cities"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    city_id = db.Column(db.Integer, db.ForeignKey("cities.id"), nullable=False)
    claimed_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow)

    user = db.relationship("User", back_populates="cities")
    city = db.relationship("City")

    __table_args__ = (UniqueConstraint("user_id", "city_id", name="uq_user_city"),)


class Challenge(db.Model):
    """A small thing to do with a city's box. Self-reported: there is no verification."""

    __tablename__ = "challenges"

    id = db.Column(db.Integer, primary_key=True)
    city_id = db.Column(db.Integer, db.ForeignKey("cities.id"), nullable=False)
    position = db.Column(db.Integer, nullable=False, default=0)
    title = db.Column(db.String(80), nullable=False)
    detail = db.Column(db.String(240), nullable=False, default="")

    city = db.relationship("City", back_populates="challenges")


class Progress(db.Model):
    __tablename__ = "progress"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    challenge_id = db.Column(db.Integer, db.ForeignKey("challenges.id"), nullable=False)
    completed_at = db.Column(db.DateTime(timezone=True), nullable=False, default=utcnow, server_default=func.now())

    __table_args__ = (UniqueConstraint("user_id", "challenge_id", name="uq_user_challenge"),)
