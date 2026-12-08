"""Turn words.py output into the module the composition imports.
usage: python -I words_to_js.py <words.json> <hyperframes/assets/js/words.js>"""
import json, sys
d = json.load(open(sys.argv[1], encoding="utf-8"))
take = {"words": d["words"], "speech_end": d["speech_end"]}
open(sys.argv[2], "w", encoding="utf-8").write("export const TAKE = " + json.dumps(take, ensure_ascii=False) + ";\n")
print(f"{len(d['words'])} words, speech ends {d['speech_end']} s -> {sys.argv[2]}")
