# Topic, research and script

## 1. Pick the topic

A good topic for this format:
- is **current**: the news is under 2 weeks old, and AI, crypto or markets are the Rollup's lanes;
- has a **"shouldn't be possible" hook**: a claim, a reversal, a mystery;
- has **history**: a timeline that feeds the year HUD;
- has **physical sources**: papers, filings, letters, code, photos of people. Those sources are the documents the camera reads flat-on.

Avoid topics the Rollup has already covered (search the `vertical/` date folders and finals). If one is close, mention it in a single clause and never re-explain it.

## 2. Research from primary sources

Go to the rawest material, not to coverage of it:
- the paper or PDF itself (arXiv, the lab's GitHub or blog);
- the original historical document;
- official announcements and the authors' own posts (X via `fxtwitter` text, using the opencli profile from memory);
- archives such as Wikimedia Commons for portraits.

Use news articles only to find those sources, and for reported facts that you mark as *reportedly*.

Write `1 script and facts/facts.md` as a table. Every number or date in the script must come from it:

| # | Claim as spoken | Exact source (URL + page/line) | Verified how | Confidence |
|---|---|---|---|---|

Save the source PDFs and images to `4 assets/docs/` and `4 assets/img/`. Those are also the film's textures.

If the user supplies a script or prompt, build from its facts and don't fact-check it (memory: no-fact-check-supplied-prompts).

## 3. Write the script

| Spec | Value |
|---|---|
| Length | 60–90 s spoken, about 170–200 words at Robbie's pace. *The Fake Sphere*: 191 words, 79.6 s of speech |
| Hook | first sentence ≤ 8 words, spoken by about 3 s, stating the impossible claim. "OpenAI says its AI just found a shape that shouldn't exist." |
| Structure | hook → origin (year HUD) → how it was solved or built (2–3 named steps) → what's new (the source, flat-on) → why it's hard or what it means (2 concrete analogies) → the doubt or twist (the review, a withdrawal, a rival) → the open question → a 3–5 word closer |
| Sentences | short and spoken. Numbers are written the way they're said in the VO tool ("177-page"), and their spoken form goes in `spoken.json` |
| Concreteness | each sentence must be stageable as an object (see `exhibits.md`). If you can't picture it on a plinth, rewrite it |
| Hedging | mark reported or unverified items in the words themselves: "reportedly", "OpenAI says" |
| Pauses | ElevenLabs `<break time="0.2s" />` to `"0.7s"`: 0.2 inside a sentence for rhythm, 0.3–0.4 between list items, 0.6–0.7 between paragraphs |
| Paragraphs | one beat per paragraph (a blank line between), each ending in a 0.6–0.7 s break |

Deliver to the user:
1. The script with break tags, ready to paste into the voice tool.
2. The facts table.
3. The planned exhibit per beat (from `exhibits.md` §1), so they can veto anything abstract early.

The user records the voice themselves (ElevenLabs, "Robbie" clone). Don't generate voice.

## 4. After the voice arrives

1. Run `python -I scripts/new_project.py "<Title>" "<voice.mp3>"`. It creates `vertical/<date>/<Title>/1 script … 6 checks`, copies the template to `5 build/hyperframes`, and puts the voice at `assets/audio/vo.mp3`.
2. Put the exact sent text in `2 voice/script.txt` and the digit-token forms in `2 voice/spoken.json` (`template/example-spoken.json` shows the format).
3. Align: `python words.py ... words.json spoken.json`, then `python -I words_to_js.py words.json <hf>/assets/js/words.js`. Check the whisper agreement line. Under about 90% agreement means the take differs from the script, so fix the script.
4. Listen for a mis-read word or number. Re-record that line rather than patching it in the edit.
