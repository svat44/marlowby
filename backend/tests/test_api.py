from conftest import GOOD_CARD, checkout, register


def test_register_signs_in_and_persists_session(client):
    r = register(client)
    assert r.status_code == 201
    assert r.get_json()["user"]["status"] == "pending"
    me = client.get("/api/me").get_json()["user"]
    assert me["username"] == "river"  # the cookie carries the session to the next request


def test_register_rejects_bad_input_and_duplicates(client):
    assert register(client, name="a!", email="nope", password="short").status_code == 422
    assert register(client).status_code == 201
    client.post("/api/logout")
    dup_name = register(client, name="RIVER", email="other@example.com")
    assert dup_name.status_code == 409 and "username" in dup_name.get_json()["fields"]
    dup_email = register(client, name="other", email="RIVER@example.com")
    assert dup_email.status_code == 409 and "email" in dup_email.get_json()["fields"]


def test_password_is_hashed(client, app):
    register(client)
    from marlowby_api.models import User

    assert "correct horse" not in User.query.first().password_hash


def test_login_logout_and_generic_failure(client):
    register(client)
    client.post("/api/logout")
    assert client.get("/api/me").get_json()["user"] is None
    bad = client.post("/api/login", {"identifier": "river", "password": "wrong password"})
    missing = client.post("/api/login", {"identifier": "nobody", "password": "wrong password"})
    assert bad.status_code == missing.status_code == 401
    assert bad.get_json()["message"] == missing.get_json()["message"]
    ok = client.post("/api/login", {"identifier": "River@Example.com", "password": "correct horse 9"})
    assert ok.status_code == 200 and client.get("/api/me").get_json()["user"]["username"] == "river"


def test_login_is_rate_limited(client):
    register(client)
    client.post("/api/logout")
    for _ in range(3):
        client.post("/api/login", {"identifier": "river", "password": "nope nope"})
    r = client.post("/api/login", {"identifier": "river", "password": "correct horse 9"})
    assert r.status_code == 429


def test_writes_need_csrf_token(client):
    r = client.post("/api/register", {"username": "river", "email": "r@example.com", "password": "correct horse 9"}, csrf=False)
    assert r.status_code == 400 and r.get_json()["error"] == "csrf"


def test_dashboard_blocked_until_checkout(client):
    assert client.get("/api/dashboard").status_code == 401
    register(client)
    blocked = client.get("/api/dashboard")
    assert blocked.status_code == 403 and blocked.get_json()["error"] == "subscription_required"
    assert checkout(client).status_code == 200
    assert client.get("/api/dashboard").status_code == 200


def test_checkout_validates_and_never_keeps_the_card(client, app):
    register(client)
    bad = checkout(client, card={"number": "4242 4242 4242 4241", "expiry": "12/40", "cvc": "123"})
    assert bad.status_code == 422 and "cardNumber" in bad.get_json()["fields"]
    real = checkout(client, card={"number": "4111 1111 1111 1111", "expiry": "12/40", "cvc": "123"})
    assert "test card" in real.get_json()["fields"]["cardNumber"]
    expired = checkout(client, card={**GOOD_CARD, "expiry": "01/20"})
    assert "cardExpiry" in expired.get_json()["fields"]
    assert checkout(client, plan="platinum").status_code == 422
    ok = checkout(client)
    assert ok.status_code == 200 and "4242" not in ok.get_data(as_text=True)
    assert checkout(client).status_code == 409  # already active
    from marlowby_api.models import User

    row = User.query.first()
    assert row.plan_id == "explorer" and row.subscription_status == "active"
    assert not any("4242" in str(v) for v in vars(row).values())


def _active(client, name="river", email="river@example.com"):
    register(client, name, email)
    checkout(client)


def test_claim_code_unlocks_city_once(client):
    _active(client)
    r = client.post("/api/claims", {"code": " boston-demo "})
    assert r.status_code == 201 and r.get_json()["cities"][0]["slug"] == "boston"
    claimed = r.get_json()["cities"][0]["claimedAt"]
    assert claimed.endswith("+00:00")  # an ISO time in UTC, so the app can show when the city was opened
    again = client.post("/api/claims", {"code": "BOSTON-DEMO"})
    assert again.status_code == 409 and again.get_json()["error"] == "already_owned"
    assert client.post("/api/claims", {"code": "NOPE"}).status_code == 404


def test_code_cannot_be_redeemed_by_a_second_account(app, client):
    from marlowby_api.extensions import db
    from marlowby_api.models import City, ClaimCode

    db.session.add(ClaimCode(code="ONCE-1", city_id=City.query.filter_by(slug="seattle").first().id))
    db.session.commit()
    _active(client)
    assert client.post("/api/claims", {"code": "ONCE-1"}).status_code == 201
    other = type(client)(app)
    _active(other, "sky", "sky@example.com")
    assert other.post("/api/claims", {"code": "ONCE-1"}).status_code == 409


def test_bound_code_only_works_for_its_account(app, client):
    from marlowby_api.extensions import db
    from marlowby_api.models import City, ClaimCode, User

    _active(client)
    other = type(client)(app)
    _active(other, "sky", "sky@example.com")
    sky = User.query.filter_by(username="sky").first()
    db.session.add(ClaimCode(code="GIFT-1", city_id=City.query.filter_by(slug="austin").first().id, bound_user_id=sky.id))
    db.session.commit()
    assert client.post("/api/claims", {"code": "GIFT-1"}).status_code == 404  # looks like it doesn't exist
    assert other.post("/api/claims", {"code": "GIFT-1"}).status_code == 201


def test_progress_toggles_only_for_owned_cities(client):
    _active(client)
    assert client.put("/api/progress/1", {"done": True}).status_code == 404  # city not claimed yet
    client.post("/api/claims", {"code": "BOSTON-DEMO"})
    boston = client.get("/api/dashboard").get_json()["cities"][0]
    cid = boston["challenges"][0]["id"]
    done = client.put(f"/api/progress/{cid}", {"done": True}).get_json()
    assert done["cities"][0]["challenges"][0]["done"] is True
    client.put(f"/api/progress/{cid}", {"done": True})  # idempotent
    undone = client.put(f"/api/progress/{cid}", {"done": False}).get_json()
    assert undone["cities"][0]["challenges"][0]["done"] is False
    assert client.put(f"/api/progress/{cid}", {"done": "yes"}).status_code == 400


def test_cities_list_is_public(client):
    names = [c["name"] for c in client.get("/api/cities").get_json()["cities"]]
    assert names == sorted(names) and len(names) == 6


def test_unicode_digits_in_card_number_do_not_crash(client):
    register(client)
    r = checkout(client, card={"number": "4242 4242 4242 424\u00b2", "expiry": "12/40", "cvc": "123"})
    assert r.status_code == 422 and "cardNumber" in r.get_json()["fields"]


def test_login_starts_a_fresh_session_and_token(client):
    register(client)
    client.post("/api/logout")
    old = client.token
    r = client.post("/api/login", {"identifier": "river", "password": "correct horse 9"})
    assert r.get_json()["csrf"] and r.get_json()["csrf"] != old


def test_login_limit_counts_username_and_email_together(client):
    register(client)
    client.post("/api/logout")
    for who in ("river", "river@example.com", "RIVER"):
        client.post("/api/login", {"identifier": who, "password": "nope nope"})
    assert client.post("/api/login", {"identifier": "river@example.com", "password": "correct horse 9"}).status_code == 429


def test_register_is_rate_limited(client):
    codes = [register(client, f"user{i}", f"u{i}@example.com").status_code for i in range(12)]
    assert 429 in codes


def test_wrong_claim_codes_are_rate_limited(client):
    _active(client)
    codes = [client.post("/api/claims", {"code": f"NOPE-{i}"}).status_code for i in range(12)]
    assert codes[:10] == [404] * 10 and codes[10] == 429


def test_demo_codes_work_for_every_account_once(app, client):
    _active(client)
    other = type(client)(app)
    _active(other, "sky", "sky@example.com")
    assert client.post("/api/claims", {"code": "BOSTON-DEMO"}).status_code == 201
    assert other.post("/api/claims", {"code": "BOSTON-DEMO"}).status_code == 201
    assert client.post("/api/claims", {"code": "BOSTON-DEMO"}).status_code == 409  # not twice on one account
