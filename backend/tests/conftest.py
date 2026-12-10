import pytest
from flask import g

from marlowby_api import create_app
from marlowby_api.auth import reset_rate_limits
from marlowby_api.cli import seed
from marlowby_api.extensions import db


@pytest.fixture()
def app():
    app = create_app({"TESTING": True, "SECRET_KEY": "test", "SQLALCHEMY_DATABASE_URI": "sqlite://", "LOGIN_MAX_FAILURES": 3})
    reset_rate_limits()
    with app.app_context():
        db.create_all()
        seed()
        yield app
        db.session.remove()
        db.drop_all()


class Client:
    """A test client that fetches the CSRF token once and sends it on every write, like the React app does."""

    def __init__(self, app):
        # The fixture keeps one app context open, and Flask-WTF caches the token on it; start each client clean.
        g.pop('csrf_token', None)
        self.c = app.test_client()
        self.token = self.c.get("/api/csrf").get_json()["token"]

    @staticmethod
    def _fresh():
        # One app context stays open for the whole test, so Flask caches the user and token on `g` between requests.
        g.pop('csrf_token', None)
        g.pop('_login_user', None)

    def _h(self):
        self._fresh()
        return {"X-CSRFToken": self.token}

    def get(self, url):
        self._fresh()
        return self.c.get(url)

    def post(self, url, json=None, csrf=True):
        headers = self._h() if csrf else (self._fresh() or {})
        r = self.c.post(url, json=json or {}, headers=headers)
        if r.is_json and isinstance(r.get_json(), dict) and r.get_json().get('csrf'):
            self.token = r.get_json()['csrf']  # signing in starts a new session, so it hands out a new token
        return r

    def put(self, url, json=None):
        return self.c.put(url, json=json or {}, headers=self._h())


@pytest.fixture()
def client(app):
    return Client(app)


GOOD_CARD = {"number": "4242 4242 4242 4242", "expiry": "12/40", "cvc": "123"}


def register(client, name="river", email="river@example.com", password="correct horse 9"):
    return client.post("/api/register", {"username": name, "email": email, "password": password})


def checkout(client, plan="explorer", card=None):
    return client.post("/api/checkout", {"plan": plan, "fullName": "River Stone", "state": "IL", "card": card or GOOD_CARD})
