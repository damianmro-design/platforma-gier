# Referral integration checklist
Current status and open problems: see /HANDOFF.md.
No production deployment authorized. All SQL review files remain unapplied.
- [ ] Confirm starter games, email qualification, legacy scope and cutoff, overflow tokens.
- [x] Align catalog eligibility with actual public availability.
- [x] Consolidate SQL in dependency order; omit superseded attribution RPC.
- [ ] Verify service_role auth.users privileges and trigger interactions on isolated DB.
- [x] Implement bounded reward worker and retry tests.
- [ ] Run npm ci, typecheck, lint, test:beta and production build.
- [ ] Test profile card hidden when API disabled or unavailable.
- [ ] Test copy, native share, QR scan, 375/390/430px layout.
- [ ] Test concurrent redemption, duplicate signup, confirmation and reward retries.
- [ ] Verify all room creation gates including external engines; never gate join/recovery.
- [ ] Dry-run legacy backfill and approve exact cohort.
- [ ] Test reward accounting, privacy, admin audit, rollback.
- [ ] Owner approves preview before any production activation.
