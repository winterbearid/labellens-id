# LabelLens ID — offline expiry & allergen checker for Indonesian household labels

VisionPsy Hackathon (DoraHacks, Track 01 Everyday apps) · prize pool 2,750 USDT ·
submissions open 11 Jan 2027 20:00 WITA, deadline 18 Jan 2027 00:00 WITA · solo, Indonesia.

## Problem
Indonesian households throw away food that is still good — and keep food that is not —
because expiry dates are printed in five different formats and allergen lines are tiny.
Cloud OCR apps upload private kitchen photos and cost money per scan.

## What we built this week
A phone-first, fully offline agent with a strict honesty boundary:

1. **See (deterministic vision pipeline, in-browser)** — image metadata, dominant colors,
   brightness/contrast/saturation, edge density, Laplacian-variance blur estimate, and
   exposure check. It tells you if the photo is blurry, dark, or overexposed *before*
   anyone trusts a reading.
2. **Classify (labelled heuristic)** — a transparent rule-based scene guess
   ("text-heavy label / document-like", "colorful packaging-like", …). It is explicitly
   **not** a neural network and **not** OCR, and the UI says so.
3. **Transcribe (human or on-device model)** — product, expiry-as-printed, ingredients,
   batch. In this demo a human types/corrects these fields; the same JSON shape is what
   an on-device QVAC VisionPsy2 runner fills when available (see "VisionPsy2 slot" below).
4. **Validate (deterministic)** — Indonesian expiry formats (`18 Jan 2027`, `18/01/2027`,
   `EXP 01/2027`, ISO, …) parsed strictly; invalid dates are rejected, never guessed.
   Days-to-expiry and status bands (expired / today / ≤7d / ≤30d / ok) computed locally.
5. **Allergen scan** — Indonesian + English terms for 9 allergen groups, flagged against
   the user's own selection.
6. **Decide** — if the date cannot be parsed, the photo is blurry, or the product is
   missing, the agent asks for human correction instead of saving a guess.

Zero paid APIs, zero keys, zero uploads: photos never leave the device.

## VisionPsy2 slot (honest status)
The hackathon asks builders to use QVAC VisionPsy2 (850M). This MVP is built so the
model only has to fill `{product, expiryText, ingredientsText, batch}` — everything
downstream (validation, allergen flags, correction gate) is deterministic and already
tested. The model runner itself is **not** bundled in this packet and no model output
is faked anywhere; wiring the on-device runner + real-label RESULTS.md runs is the
11–17 Jan build-window work. Until then the human transcription step is the honest
stand-in, and the correction gate is exactly what catches model mistakes later.

## Run it
```bash
# any static server, or just open index.html
python3 -m http.server 8000   # then http://localhost:8000
node tests/test_core.js       # 14/14 PASS
```
Device: any modern phone/desktop browser. Model version: none bundled (see above).
Prompt: none — no LLM calls in this demo. Tools: vanilla JS + Canvas, Node for tests.

## Reused vs new
New this week: everything in this repo. No third-party code, no stock assets;
the sample label is drawn programmatically and labelled synthetic.

## Limitations
- No OCR in this demo — transcription is human (or future on-device model).
- Heuristic scene labels are low-confidence by design and labelled as such.
- Allergen scan only sees transcribed text; always read the physical label for
  medical decisions.
