# Demo script and pre-flight checklist

Everything here runs on one laptop with no internet.

## Before the presentation

1. `npm ci` and `npm run build` (must finish with no errors).
2. In `backend/`: create the venv and install `requirements.txt` (see `backend/README.md`), then `python -m pytest -q` (all pass).
3. Terminal 1: `npm run preview -- --host 127.0.0.1` (serves the built site). Terminal 2: `python run.py` in `backend/` (the API on port 5000, which the preview forwards `/api` to).
4. Delete `backend/instance/marlowby.sqlite3` first if you want a clean demo; `run.py` recreates and seeds it.
5. Open the site once, create a throwaway account, finish the checkout, sign out. (A signed-in account with no plan is sent to the checkout, not the dashboard.)

## A five-minute walk

1. Home: the red carton opens as you scroll; pick a city.
2. Cities, then Plans: the pinned tour turns one box through three sample plans; "Compare all plans" shows the columns.
3. How it works: the box rolls a little further with each step.
4. On Plans choose a plan. Checkout asks you to make an account first; create one (the plan carries through), then finish the checkout. The name and email are filled in and the card fields hold fixed test values. Point out the demo labels: no payment is taken, no card number is stored, and the account lives only on this computer.
5. Dashboard: claim a city with `BOSTON-DEMO`, tick a challenge, watch the meter and numeral change.
6. Sign out from the nav (it returns to the home page). Open `/dashboard` signed out: it sends you to sign in.
7. Credits: every image, font and AI tool is listed.

## Accessibility to show

- Tab from the top: skip link first, then the nav; blue (cream on dark pages) focus ring everywhere.
- The whole sign-in, checkout and dashboard flow works by keyboard; errors are announced and focus moves to the first problem.
- With the system "reduce motion" setting on, the scroll stories show still frames and the box does not spin.

## If something fails

- No API running: the site still works; checkout falls back to a local-only demo.
- Port 5000 busy: stop the other program, or change the port in `backend/run.py` and `vite.config.ts` together.
