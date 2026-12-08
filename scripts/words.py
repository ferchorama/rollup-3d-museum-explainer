"""Word timings for one VO take, in the script's own words.

1. Forced alignment (the clock): torchaudio MMS_FA (wav2vec2) aligns the known
   script, spelled out as spoken, to the audio. No recognition, so nothing can
   be hallucinated.
2. Independent check: faster-whisper large-v3 (no prompt, VAD on) transcribes
   the take; for every word both agree on, the onset difference is reported.
3. Speech end from ffmpeg silencedetect.

usage: python words.py <voice.mp3> <script.txt> <out.json> [spoken.json]

spoken.json (optional, per film) maps a written token to how it is voiced, e.g.
{"2021,": "twenty twenty one", "$243M": "two hundred forty three million dollars"}.
Any token with a digit that has no entry stops the run: digits cannot be aligned, and dropping
them silently would shift every word after them. ALL-CAPS tokens of 2-5 letters (FAA, SEC, DOJ)
are spelled letter by letter unless spoken.json says otherwise (e.g. {"NASA": "nasa"}).
"""
import difflib, json, re, subprocess, sys
import torch, torchaudio

audio, script_path, out = sys.argv[1:4]
extra = json.load(open(sys.argv[4], encoding="utf-8")) if len(sys.argv) > 4 else {}
dev = "cuda" if torch.cuda.is_available() else "cpu"

# how each written token is spoken (for the aligner only; captions keep the written form)
SPOKEN = {"U.S.": "u s", "U.S.,": "u s"}
SPOKEN.update(extra)

def spoken(tok):
    if tok in SPOKEN:
        t = SPOKEN[tok]
    elif re.search(r"\d", tok):
        sys.exit(f"words.py: '{tok}' has digits but no entry in spoken.json; add how it is voiced")
    elif re.fullmatch(r"[A-Z]{2,5}[.,:;?!]*", tok.strip("\"“”'‘’")):
        t = " ".join(re.sub(r"[^A-Z]", "", tok))
    else:
        t = tok
    t = t.lower().replace("’", "'")
    t = re.sub(r"[^a-z' ]", "", t).replace("'", "")
    return t.split()

text = open(script_path, encoding="utf-8").read()
paras = [re.sub(r"<break[^>]*>", "", p).strip() for p in text.split("\n") if p.strip()]
script = [(w, pi) for pi, p in enumerate(paras) for w in p.split()]

# --- 1. forced alignment ---
bundle = torchaudio.pipelines.MMS_FA
model = bundle.get_model().to(dev)
tokenizer, aligner = bundle.get_tokenizer(), bundle.get_aligner()
import numpy as np  # decode with ffmpeg: this torchaudio build has no audio backend
_raw = subprocess.run(["ffmpeg", "-v", "error", "-i", audio, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True).stdout
wav, sr = torch.from_numpy(np.frombuffer(_raw, dtype=np.float32).copy()).unsqueeze(0), 16000
wav = torchaudio.functional.resample(wav.mean(0, keepdim=True), sr, bundle.sample_rate)
with torch.inference_mode():
    emission, _ = model(wav.to(dev))
pieces, owner = [], []          # spoken sub-words, and which script token each belongs to
for i, (w, _) in enumerate(script):
    for p in spoken(w):
        pieces.append(p); owner.append(i)
spans = aligner(emission[0], tokenizer(pieces))
ratio = wav.size(1) / emission.size(1) / bundle.sample_rate
times = {}
for p_i, sp in enumerate(spans):
    s, e = sp[0].start * ratio, sp[-1].end * ratio
    i = owner[p_i]
    a, b = times.get(i, (s, e))
    times[i] = (min(a, s), max(b, e))

# --- 3. speech end ---
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", audio, "-af",
                      "silencedetect=noise=-40dB:d=0.25", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
h, m, s = re.search(r"Duration: (\d+):(\d+):([\d.]+)", log).groups()
dur = int(h) * 3600 + int(m) * 60 + float(s)
starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
speech_end = max([x for x in starts if x > times[len(script) - 1][0]] or [dur])

words = [dict(w=w, para=pi, s=round(times[i][0], 3), e=round(times[i][1], 3))
         for i, (w, pi) in enumerate(script)]
words[-1]["e"] = round(max(words[-1]["e"], min(speech_end, words[-1]["e"] + 0.4)), 3)

# --- 2. independent check with whisper ---
from faster_whisper import WhisperModel
wm = WhisperModel("large-v3", device=dev, compute_type="float16" if dev == "cuda" else "int8")
segs, _ = wm.transcribe(audio, language="en", word_timestamps=True, vad_filter=True,
                        condition_on_previous_text=False, beam_size=5)
asr = [dict(w=x.word.strip(), s=round(x.start, 3)) for sg in segs for x in sg.words]
n = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())
sm = difflib.SequenceMatcher(a=[n(x["w"]) for x in words], b=[n(x["w"]) for x in asr], autojunk=False)
diffs = []
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal":
        diffs += [abs(words[i1 + k]["s"] - asr[j1 + k]["s"]) for k in range(i2 - i1)]
diffs.sort()
check = dict(asr_words=len(asr), agreed=len(diffs),
             median_ms=round(1000 * diffs[len(diffs) // 2]) if diffs else None,
             p90_ms=round(1000 * diffs[int(len(diffs) * .9)]) if diffs else None,
             asr_text=" ".join(x["w"] for x in asr))

first_end = next(x["e"] for x in words if x["w"].endswith("."))
json.dump(dict(audio=audio, duration=round(dur, 3), speech_end=round(speech_end, 3),
               first_sentence_end=first_end, check=check, words=words),
          open(out, "w", encoding="utf-8"), indent=1)
print(f"{audio}: {len(words)} words aligned | first sentence ends {first_end:.2f}s | "
      f"speech end {speech_end:.2f}s/{dur:.2f}s | whisper agrees on {check['agreed']}/{len(words)} "
      f"words, onset diff median {check['median_ms']} ms, p90 {check['p90_ms']} ms")
