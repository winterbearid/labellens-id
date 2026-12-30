# DoraHacks submission draft — LabelLens ID (VisionPsy, Track 01 Everyday)

**Title:** LabelLens ID — offline expiry & allergen checker for Indonesian household labels

**Who it helps:** Indonesian households (and anyone shopping in Indonesia) who need to
know, at a glance, whether a food/medicine/household product is expired, about to
expire, or contains an allergen they avoid — without uploading private kitchen
photos to a cloud OCR service.

**What we built this week:** a phone-first offline agent. A deterministic in-browser
vision pipeline checks the photo first (metadata, dominant colors, edge/texture,
blur and exposure) and honestly labels its scene guess as a heuristic — not OCR,
not a neural network. Product/expiry/ingredients are transcribed by the human today
through the exact JSON shape an on-device QVAC VisionPsy2 runner fills; deterministic
code then parses Indonesian expiry formats strictly (invalid dates rejected, never
guessed), computes days-to-expiry with status bands, flags 9 allergen groups in
Indonesian + English against the user's selection, and refuses to save anything
when the date is unparseable or the photo is blurry — it asks for correction instead.

**What was reused:** nothing third-party. Vanilla JS + Canvas, Node tests,
programmatically drawn synthetic sample label. Zero paid APIs, zero keys.

**Honest status / next in build window (11–17 Jan):** wire the on-device VisionPsy2
runner into the transcription slot, run RESULTS.md on real own-label photos
(clear / blurry / tilted-partly-covered), record the ≤2-minute demo video.
No model output is faked in this packet.

**Links (verified 31 Dec 2026):** repo https://github.com/winterbearid/labellens-id (public, main 214676e597799e9458d17132c2ace646d1dd2cd4, HTTP 200) · live demo https://winterbearid.github.io/labellens-id/ (GitHub Pages main/root, pending enable, verify 200 after) · demo video <YouTube URL> · RESULTS.md in repo root.

**Checklist before submit (window opens 11 Jan 2027 20:00 WITA, deadline
18 Jan 2027 00:00 WITA):**
- [x] Push repo public @winterbearid (labellens-id, main 214676e5); enable GitHub Pages main/root + verify demo 200, verify README run commands from clean clone
- [ ] VisionPsy2 runner wired OR transcription slot clearly documented as-is
- [ ] RESULTS.md updated with 3 real examples (1 blurry/confusing), corrections marked
- [ ] Demo video ≤2 min, public, no login, 1 tricky case shown
- [ ] DoraHacks Build form: description + video + repo, submit before deadline
