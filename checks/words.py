"""Does every clip say its line? whisper.cpp listens to all of them and prints each mishearing. usage: words.py <ggml model>. Needs ffmpeg and whisper-cli."""
import json,subprocess,sys,re,pathlib,tempfile,concurrent.futures as cf
H=pathlib.Path(__file__).parent.parent;S=pathlib.Path(tempfile.mkdtemp());L=json.loads((H/"lines.json").read_text());N={"10":"ten","9":"nine","8":"eight","7":"seven","6":"six","5":"five","4":"four","3":"three","2":"two","1":"one"}
n=lambda t:[N.get(w,w) for w in re.sub(r"[^a-z0-9' ]"," ",t.lower()).split()]
j=[(v,k) for v in("warm","low","nicole") for k in L]
def conv(a):
    v,k=a;o=S/f"{v}__{k}.wav";subprocess.run(["ffmpeg","-y","-loglevel","error","-i",str(H/f"voice/{v}/{k}.mp3"),"-af","apad=pad_dur=1","-ar","16000","-ac","1",str(o)],check=True);return str(o)
with cf.ThreadPoolExecutor(12) as e: fs=list(e.map(conv,j))
subprocess.run(["whisper-cli","-m",sys.argv[1],"-l","en","-nt","-np","-otxt",*fs],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
bad=0
for (v,k),f in zip(j,fs):
    t=open(f+".txt").read().strip()
    if n(t)!=n(L[k][0]): bad+=1;print(v,k,"| want:",L[k][0],"| heard:",t)
print("clips",len(j),"mismatch",bad)
sys.exit(bool(bad))
