"""Command line helpers: `flask --app marlowby_api init-db` and `... seed`."""

from __future__ import annotations

import click

from .extensions import db
from .models import City, Challenge, ClaimCode

# Sample content only. The cities match the site's featured six; the challenges are generic and name no business.
CITIES = [
    ("boston", "Boston", "Harbor, history and the neighborhoods in between."),
    ("new-orleans", "New Orleans", "Music, food and a street for every mood."),
    ("chicago", "Chicago", "Lake wind, deep dish and a skyline to look up at."),
    ("austin", "Austin", "Live music, tacos and long warm evenings."),
    ("seattle", "Seattle", "Coffee, ferries and the water always nearby."),
    ("santa-fe", "Santa Fe", "Adobe, art and high desert light."),
]

CHALLENGES = [
    ("Open the box together", "Unpack it slowly and read the city card before you touch anything else."),
    ("Taste one thing", "Pick one food or drink item from the box and try it. Where do you think it comes from?"),
    ("Find it on a map", "Look up the city's neighborhoods and locate where one item in the box was made."),
    ("Share a piece", "Give one item to someone and tell them what city it came from."),
]


def seed() -> tuple[int, int]:
    """Idempotent: safe to run more than once. Returns (cities added, codes added)."""
    added_cities = added_codes = 0
    for slug, name, tagline in CITIES:
        city = City.query.filter_by(slug=slug).first()
        if city is None:
            city = City(slug=slug, name=name, tagline=tagline)
            db.session.add(city)
            db.session.flush()
            added_cities += 1
            for position, (title, detail) in enumerate(CHALLENGES):
                db.session.add(Challenge(city_id=city.id, position=position, title=title, detail=detail))
        code = f"{slug.upper()}-DEMO"
        if ClaimCode.query.filter_by(code=code).first() is None:
            db.session.add(ClaimCode(code=code, city_id=city.id, reusable=True))
            added_codes += 1
    db.session.commit()
    return added_cities, added_codes


def register(app) -> None:
    @app.cli.command("init-db")
    def init_db():
        """Create the tables."""
        db.create_all()
        click.echo("Tables created.")

    @app.cli.command("seed")
    def seed_command():
        """Add the six sample cities, their challenges and one demo claim code each (BOSTON-DEMO, ...)."""
        db.create_all()
        cities, codes = seed()
        click.echo(f"Added {cities} cities and {codes} demo claim codes.")
