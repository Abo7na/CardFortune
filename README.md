# CardFortune

Mobile-first FreeCell skill-game prototype.

## Current status
- Responsive Arabic interface.
- Playable FreeCell board with four free cells, four foundations, and eight tableau columns.
- Move counter, five-minute timer, undo, auto-foundation, hint, and restart.
- Lobby, wallet mockup, and sample leaderboard.
- All balances and prizes are simulated. No real-money payments or withdrawals are implemented.

## Run locally
Open `index.html` in a modern browser, or serve this folder with any static web server.

## Project structure
- `index.html` — app screens and layout.
- `style.css` — responsive visual design.
- `game.js` — client-side FreeCell prototype.
- `docs/ARCHITECTURE.md` — product and technical architecture.

## Important
The current game is a front-end prototype. It is not yet a multiplayer service, authoritative competition server, wallet ledger, or ShamCash integration. Do not use the displayed test credits as money. Real-money competitions require jurisdiction-specific legal review, provider approval, identity/compliance controls, and a security review before activation.

## Roadmap
1. Complete and test FreeCell rules.
2. Add deterministic shared deals and server-side move validation.
3. Add competition lifecycle and verified leaderboards.
4. Add admin settings and a simulated ledger.
5. Review legal and payment-provider requirements before considering production money features.

## Mobile layout update
The FreeCell mobile board now uses a balanced two-row tableau on narrow screens, with larger cards and full-width free-cell/foundation rows to prevent horizontal overflow.
