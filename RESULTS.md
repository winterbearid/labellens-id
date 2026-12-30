# RESULTS.md — LabelLens ID (Track 01 Everyday)

Honest note: no VisionPsy2 model output is claimed here. "Raw answer" below is the
deterministic pipeline + transcription exactly as the demo produces it today;
the on-device model run replaces the transcription step in the 11–17 Jan window.
All labels are synthetic/fictional — no real brand, no real household photo.

## Example 1 — clear label
- Input: synthetic sample label (canvas-drawn), EXP 18 Jan 2027, ingredients "susu sapi, gula".
- Expected: expiry 2027-01-18, milk allergen flagged for a milk-avoiding user.
- Raw pipeline answer: quality sharp/readable, text-heavy label heuristic,
  parsed 2027-01-18 (day precision), allergen milk matched "susu".
- Final: ✅ matches expected, no correction needed. Covered by tests
  "agent end-to-end expired + allergen + correction gate" (same path, expired date).

## Example 2 — blurry / blank photo
- Input: uniform bright image (simulates a washed-out, unreadable photo).
- Expected: agent must refuse to trust it and ask for a retake/correction.
- Raw pipeline answer: quality=blurry, edgeDensity=0, heuristic refuses OCR claim.
- Final: ✅ correction gate triggers. Covered by test
  "vision stats on blank image -> blurry/plain, honest".

## Example 3 — confusing date (the tricky case)
- Input: expiry printed as "lihat kemasan" ("see packaging") / invalid "31/02/2027".
- Expected: no invented date; human correction required.
- Raw pipeline answer: parseExpiry returns null for both; status unknown.
- Final: ✅ needsCorrection=true, nothing saved. Covered by tests
  "invalid date rejected, no guess", "garbage rejected",
  "agent refuses unparseable date -> needsCorrection".
  Month-only prints ("EXP 02/2027") parse to the last day of the month and are
  flagged month-precision so the UI never overstates certainty.

## Test evidence
`node tests/test_core.js` → 14/14 PASS (date formats, status bands, allergen scan,
vision stats, heuristic honesty, agent end-to-end, correction gate).
