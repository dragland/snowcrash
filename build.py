#!/usr/bin/env python3
"""Put worlds.js, engine.js, sound.js and every complete voice set into src.html and write one offline file.
build.py publishes to site/index.html; build.py <path> writes a private copy. The first voice in NAMES is the default."""
import json,base64,pathlib,subprocess,sys
h=pathlib.Path(__file__).parent; L=json.loads((h/"lines.json").read_text())
NAMES={"warm":"warm","low":"low","nicole":"whisper"}
sets=[n for n in NAMES if all((h/"voice"/n/f"{k}.mp3").exists() for k in L)]; assert sets,"no complete voice set"
v={"names":[NAMES[n] for n in sets],"lines":{k:[t,[base64.b64encode((h/"voice"/n/f"{k}.mp3").read_bytes()).decode() for n in sets]] for k,(t,_) in L.items()}}
s=(h/"src.html").read_text()
for k,f in (("/*WORLDS*/","worlds.js"),("/*ENGINE*/","engine.js"),("/*SOUND*/","sound.js")): assert k in s; s=s.replace(k,(h/f).read_text())
assert "/*VOICE*/{lines:{}}" in s
js=s[s.rindex("<script>")+8:s.rindex("</script>")]
subprocess.run(["node","--check","-"],input=js,text=True,check=True)
out=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else h/"site/index.html"
out.parent.mkdir(exist_ok=True); out.write_text(s.replace("/*VOICE*/{lines:{}}",json.dumps(v))); print("voices:",sets)
