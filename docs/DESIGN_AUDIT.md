# Public-page design review — December 8, 2026

Continued the prior typography, palette, red-carton and responsive-layout cleanup. Reviewed public route source and the Impeccable checklist.

## Changes in this pass

- Preserved the requested frosted navigation; removed backdrop blur from the destination picker and simplified repeated rounded content/control groups.
- Removed active magnetic CTA and pointer-following decoration.
- Enlarged remaining small experience/city/story interface labels and eased compressed heading tracking.
- Replaced generic unboxing copy with the selected city's box and a concrete subscription action.
- Added a proper h1 on the standalone experience while retaining h2 within the homepage.
- Added DESIGN.md so future changes use the current system rather than obsolete directions.

## Verification and limits

Production build passed. At 390px, checked public routes for document overflow and broken loaded images: home, cities, plans, sample boxes, how it works, partners, about, signup, credits and experience. No problems found in those checks. Visually inspected mobile home, how it works, signup and experience, plus desktop New Orleans experience and About. This is not a full WCAG audit or a claim that every interaction was retested. Browser automation intermittently detached; desktop coverage was more limited than mobile coverage. No deployment or push in this pass.

## Remaining integration work

The separate full Flask backend already includes accounts, subscriptions, claims, challenges, XP, stamps, journal and leaderboard routes. React still uses a demo signup and static data. Connect its forms and member pages to Flask, and reconcile the four seeded backend cities with the six frontend destinations before presenting a connected experience.

The user's separate learningcenter/.venv/learn.py exercise stops at claim-code generation. Its next function is account-bound claim redemption. The generator also needs bytes for SHA-256, the assigned_user_id field, and removal of the nonexistent code model argument. Pending subscriptions are currently rejected by its activator. These are practice-file findings, not missing features in the separate full backend; the practice file was not modified.
