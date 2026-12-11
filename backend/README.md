# Marlowby demo API

A small Flask app for the student demo: accounts, a mock checkout, city claim codes and challenge progress. SQLite, no real payments, and card details are never stored.

## Run

```sh
python -m venv .venv
.venv/Scripts/python -m pip install -r requirements.txt   # macOS/Linux: .venv/bin/python
.venv/Scripts/python run.py                                # http://127.0.0.1:5000
```

`run.py` creates the tables and seeds six sample cities, four challenges each and one sample claim code per city (`BOSTON-DEMO`, `NEW-ORLEANS-DEMO`, `CHICAGO-DEMO`, `AUSTIN-DEMO`, `SEATTLE-DEMO`, `SANTA-FE-DEMO`). Sample codes are reusable across accounts but only once per account; real codes are single-use and can be bound to one account. The database lives in `instance/` (ignored by git). Run `flask --app marlowby_api seed` to re-seed; it is safe to repeat.

Start the Vite dev server in the project root as well; it forwards `/api` here.

## Test

```sh
.venv/Scripts/python -m pytest -q
```

## Endpoints

| Method and path | Needs | Does |
| --- | --- | --- |
| `GET /api/csrf` | | Returns the token to send as `X-CSRFToken` on writes |
| `GET /api/me` | | The signed-in user, or `null` |
| `POST /api/register` | CSRF | Creates a pending account and signs in |
| `POST /api/login`, `/api/logout` | CSRF | Session cookie; login is rate-limited |
| `POST /api/checkout` | sign-in | Validates the mock card, discards it, activates the plan |
| `GET /api/dashboard` | active plan | Owned cities with challenges, progress and `claimedAt` (ISO 8601, UTC) (403 while pending) |
| `POST /api/claims` | active plan | Redeems a code once, atomically |
| `PUT /api/progress/<id>` | active plan | Marks a challenge done or not done |
| `GET /api/cities` | | The six sample cities |

## Design notes

- Passwords use werkzeug hashes. One message covers both "no such account" and "wrong password".
- Sessions are signed, HTTP-only, SameSite=Lax cookies. Set `MARLOWBY_ENV=production` and `MARLOWBY_SECRET_KEY` for a real deployment (the cookie then becomes Secure-only).
- The mock checkout accepts only published test card numbers. Anything else is refused and never logged.
- Signing in or registering starts a brand-new session and issues a new CSRF token. Sessions are signed cookies, so logout cannot revoke a copied cookie, and changing `MARLOWBY_SECRET_KEY` signs everyone out.
- Rate limits (in memory, one process): wrong passwords per account and per address, account creation per address, and wrong claim codes per account.
- A claim code can be bound to one account; a bound code looks like a missing code to everyone else.
