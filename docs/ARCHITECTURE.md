# CardFortune — Architecture & Product Blueprint
**Version:** 0.1.0  
**Status:** Prototype  
**Primary game:** FreeCell Solitaire  
**Repository:** https://github.com/Abo7na/CardFortune

## Product vision
CardFortune is a mobile-first FreeCell skill-game platform. Players enter timed challenges, play independently against the same deterministic deal, and are ranked using server-verifiable results. The product supports solo challenges and group tournaments, plus two prize models: pooled entry fees or fixed organizer-funded prizes.

## Critical launch boundary
The first release is a **non-cash prototype using simulated credits only**. No real-money deposits, entry fees, prizes, or withdrawals are enabled. Real-money competition can be regulated as gambling, paid gaming, or a prize competition depending on jurisdiction and design. Production requires legal review in every target market, provider approval, identity/age and AML controls where applicable, tax and consumer-protection review, security assessment, and documented operational controls. Skill-based play does not automatically make cash competitions lawful.

## Product modes
### Solo challenge
A player joins a published challenge, receives the challenge's shared deal, and completes an attempt before the deadline. The server validates the move history and computes the authoritative result. The leaderboard is finalized when the challenge closes.

### Group tournament
Players register during an entry window and play independently. Participants receive the same deal and scoring rules; they need not be online simultaneously. The competition closes at its configured deadline or completion rule.

## Prize models
Administrators choose one model per competition:
1. **Pool-funded:** eligible entry fees form the prize pool; a disclosed platform fee is deducted and the remainder is distributed among configured winning ranks.
2. **Fixed prize:** a predeclared prize is funded from an approved platform or sponsor budget, independent of entry count.

Before joining, the player must see the entry fee, prize model, prize amount/formula, paid places, tie policy, cancellation/refund policy, and closing time. The prototype uses clearly labeled simulated credits only.

## FreeCell engine
- Standard 52-card deck, four free cells, four foundations, eight tableau columns.
- Tableau builds downward in alternating colors; foundations build upward by suit from Ace to King.
- Deal generation is deterministic and versioned.
- All participants in a competition receive the same deal.
- Server validates every move, rejects illegal/stale moves, stores ordered move logs, and reconstructs final state.
- Client score submissions are never authoritative.

## Fairness and ranking
Recommended ranking order:
1. Completed games rank above incomplete games.
2. More cards moved to foundations ranks higher.
3. For completed games, fewer moves ranks higher.
4. Faster elapsed time breaks remaining ties.
5. A disclosed deterministic tie-breaker resolves exact ties.

Publish the scoring version and tie policy before registration. Keep a protected server seed and publish a verifiable commitment/proof after closure. Use rate limits and proportionate anti-automation checks.

## Wallet and ledger
Separate buckets:
- **Cash balance:** real funds only after production approval.
- **Bonus balance:** promotional/test credits with explicit restrictions.
- **Reserved balance:** funds locked for an active entry or pending transaction.
- **Pending withdrawal:** amount awaiting review/settlement.

Use an immutable ledger as the source of truth; never directly overwrite a balance. Store USD as integer cents, not floating-point values. Each ledger record needs transaction ID, user, type, amount, currency, source/destination bucket, status, idempotency key, related competition/payment request, actor, timestamps, and audit metadata.

## Deposits and withdrawals
### Prototype
Use simulated payment requests only. Demonstrate request creation, review, approval/rejection, and ledger posting. Label all operations as test-mode.

### Production gate
Do not assume ShamCash offers a public merchant API. Obtain written merchant approval and official technical documentation first. Verify legal permission for the activity and payouts, complete required compliance checks, and implement signed callbacks, idempotency, reconciliation, limits, and dispute handling if officially supported. Never ask users for passwords, PINs, or one-time codes.

## Admin control plane
Configurable settings include starting test-credit grant, entry limits, competition duration and registration window, participant cap, mode, prize model, platform fee, prize distribution, winning places, tie/cancellation rules, production payment limits, eligibility restrictions, and maintenance mode. Financial or result-changing actions require role-based permissions, reason codes, audit logs, and preferably dual approval for high-risk actions.

## Suggested technical architecture
Start with a modular monolith to minimize cost and operational complexity.

### Frontend
Responsive mobile-first web app: lobby, FreeCell board, timer, move counter, standings, wallet, transaction history, profile, and admin dashboard. Client state is presentation-only.

### Backend modules
Identity/sessions; player eligibility; competitions; deal generation/fairness proof; FreeCell rules/move validation; scoring/leaderboard; wallet ledger; payment requests; admin/audit; notifications.

### Data model
users, roles, competitions, competition_entries, deals, game_sessions, game_moves, game_results, leaderboards, wallets, ledger_entries, payment_requests, prize_distributions, admin_audit_logs, app_settings.

### API outline
- GET /api/competitions
- GET /api/competitions/:id
- POST /api/competitions/:id/enter
- POST /api/competitions/:id/start
- POST /api/sessions/:id/moves
- POST /api/sessions/:id/finish
- GET /api/competitions/:id/leaderboard
- GET /api/wallet
- GET /api/wallet/ledger
- POST /api/deposits (test mode)
- POST /api/withdrawals (test mode)
- Protected /api/admin/* endpoints

All writes require authentication, authorization, validation, rate limiting, and idempotency where appropriate.

## Security requirements
- Server-side authorization on every protected endpoint.
- Secure session handling, CSRF protection where applicable, strict validation and output encoding.
- Rate limits for login, moves, entries, and payment requests.
- Immutable financial ledger and append-only audit events.
- Database transactions for reservations, refunds, and prize settlement.
- Idempotency to prevent duplicate charges or payouts.
- No secrets in frontend code or repository.
- No client authority over balances, deal seeds, scores, or settlement.
- Automated tests for game rules, ledger invariants, race conditions, and competition closure.

## Roadmap
1. **Playable FreeCell prototype:** responsive UI, rules engine, timer, move counter, practice mode.
2. **Fair competitions (test credits):** shared deals, server validation, solo/group leaderboards.
3. **Admin and simulated wallet:** settings, test ledger, simulated deposit/withdrawal review, audit.
4. **Production readiness:** legal sign-off, provider approval, compliance, security review, load tests, reconciliation and incident procedures.

## Design direction
Premium card-table aesthetic, deep green felt, warm ivory cards, restrained gold accents, charcoal/navy panels, large mobile touch targets, and minimal overlays. Do not copy competitor branding, artwork, or proprietary implementation.

## Open decisions
- Final scoring for incomplete games.
- Tournament duration presets and tie policy.
- Undo policy (disabled, limited, or penalty).
- Target countries and operating entity.
- Official ShamCash merchant integration availability.

**Implementation boundary:** Build the game and competition experience with non-redeemable simulated credits first. Keep real-money functionality disabled until the production gate is satisfied.
