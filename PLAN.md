# Marlowby project plan

## Approved design

One continuous experience: choose a city, open a new world, reveal the city's goods and photography, explore the contents, then choose a plan.

Keep the cream, ink, red-orange and cobalt palette; Bodoni Moda and Manrope typography; large scroll-driven animation; and the red carton. Use frosted rounded navigation and grouped controls instead of long dividers. Preserve keyboard access, readable contrast, mobile layouts and reduced-motion support.

## Implemented

- Six selectable destinations, random selection and URL-persisted city state.
- Large Anime.js scroll sequence and city-specific product artwork.
- Shared unboxing scene, product tabs and corner lid control.
- Draggable city carousel and expandable contents.
- Frosted navigation and responsive menus.
- Supporting pages, sample plans, demo signup and attribution.

## Done: Flask backend integration

Steps 1 to 8 below are built and tested (`backend/tests`, 13 passing). The React app signs in, registers, runs the mock checkout, gates `/dashboard` and talks to the API through `src/lib`. Remaining before release: production secrets and HTTPS, migrations, static hosting with the API behind it.

1. Set up Flask, Flask-Login, SQLAlchemy and SQLite in a separate backend directory.
2. Add users with unique usernames/emails, hashed passwords and pending subscription status.
3. Add registration, login, logout and current-user endpoints with secure sessions and CSRF protection.
4. Route returning pending users to mock checkout; enforce dashboard access on the server for active subscribers only.
5. Validate mock checkout fields, discard them, and activate the subscription. Never store real card data.
6. Add cities, account-bound claim codes and user-city ownership with uniqueness constraints and atomic redemption.
7. Add challenges and progress after authentication and claims work.
8. Connect the React pages to the API and replace demo behavior.

## First backend milestone

Register an account, sign in, be blocked from the dashboard while pending, complete mock checkout, and access the dashboard after activation. Reloading and signing in again must preserve subscription state in SQLite.

## Before release

- Test registration, session persistence, authorization, checkout and duplicate claim handling.
- Check keyboard navigation, phone layouts, reduced motion and image loading.
- Keep credits and license files with distributed assets.
- Configure production secrets, HTTPS, database migrations and static-route fallback.
- Run `npm run build` and deploy only after the backend and demo labels match the intended release.
