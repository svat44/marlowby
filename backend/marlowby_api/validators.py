"""Input checks shared by the endpoints. Each returns an error message, or None when the value is fine."""

from __future__ import annotations

import re
from datetime import datetime

USERNAME_RE = re.compile(r"[A-Za-z0-9_]{3,32}")
EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")

PLAN_IDS = ("taster", "explorer", "resident")

STATES = frozenset(
    "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR "
    "PA RI SC SD TN TX UT VT VA WA WV WI WY DC".split()
)

# A few passwords that are far too easy, whatever their length.
COMMON_PASSWORDS = frozenset(
    {"password", "password1", "12345678", "123456789", "qwertyui", "qwerty123", "iloveyou", "letmein123", "marlowby"}
)

# The published test card numbers the mock checkout accepts. Anything else is refused, so a real card typed in by
# mistake is never even looked at beyond this comparison.
TEST_CARDS = frozenset({"4242424242424242", "4000056655665556", "5555555555554444", "378282246310005"})


def check_username(value: object) -> str | None:
    if not isinstance(value, str) or not USERNAME_RE.fullmatch(value):
        return "Use 3 to 32 letters, numbers or underscores."
    return None


def check_email(value: object) -> str | None:
    if not isinstance(value, str) or len(value) > 254 or not EMAIL_RE.match(value.strip()):
        return "Enter an email like name@example.com."
    return None


def check_password(value: object, username: str = "", email: str = "") -> str | None:
    if not isinstance(value, str) or not 8 <= len(value) <= 128:
        return "Use 8 to 128 characters."
    lowered = value.lower()
    if lowered in COMMON_PASSWORDS:
        return "That password is too easy to guess."
    if username and lowered == username.lower():
        return "Don't use your username as your password."
    if email and lowered == email.strip().lower():
        return "Don't use your email as your password."
    return None


def check_full_name(value: object) -> str | None:
    if not isinstance(value, str) or not 2 <= len(value.strip()) <= 80:
        return "Enter your full name (2 to 80 characters)."
    return None


def check_state(value: object) -> str | None:
    return None if isinstance(value, str) and value in STATES else "Choose a U.S. state."


def check_plan(value: object) -> str | None:
    return None if value in PLAN_IDS else "Choose one of the plans."


def luhn_ok(digits: str) -> bool:
    total = 0
    for i, ch in enumerate(reversed(digits)):
        n = int(ch)
        if i % 2 == 1:
            n *= 2
            if n > 9:
                n -= 9
        total += n
    return total % 10 == 0


def check_card(card: object, now: datetime | None = None) -> dict[str, str]:
    """Validate the mock card. Returns {field: message}; empty means valid. Nothing here is stored or logged."""
    errors: dict[str, str] = {}
    if not isinstance(card, dict):
        return {"card": "Card details are missing."}

    number = card.get("number")
    digits = re.sub(r"[\s-]", "", number) if isinstance(number, str) else ""
    # ASCII digits only: str.isdigit() also accepts characters like superscript two, which int() rejects
    if not re.fullmatch(r"[0-9]{13,19}", digits) or not luhn_ok(digits):
        errors["cardNumber"] = "Enter a valid test card number."
    elif digits not in TEST_CARDS:
        errors["cardNumber"] = "This is a demo: use the test card 4242 4242 4242 4242, never a real card."

    expiry = card.get("expiry")
    match = re.fullmatch(r"([0-9]{2})\s*/\s*([0-9]{2})", expiry.strip()) if isinstance(expiry, str) else None
    if not match or not 1 <= int(match.group(1)) <= 12:
        errors["cardExpiry"] = "Enter the expiry as MM/YY."
    else:
        now = now or datetime.now()
        month, year = int(match.group(1)), 2000 + int(match.group(2))
        if (year, month) < (now.year, now.month):
            errors["cardExpiry"] = "That card has expired."

    cvc = card.get("cvc")
    if not isinstance(cvc, str) or not re.fullmatch(r"[0-9]{3,4}", cvc):
        errors["cardCvc"] = "Enter the 3 or 4 digit security code."
    return errors
