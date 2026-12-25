"""Render lines.json to voice/<set>/<id>.mp3. Needs ffmpeg; the first run downloads the model.
  uv run --only-group kokoro voice.py nicole [ids]
  uv run --only-group qwen voice.py low|warm [ids]
Qwen clones voice/<set>/ref.wav, so a new line matches the old ones; without that file it designs a new voice. SEED=n gives another take."""
import json,sys,os,pathlib,subprocess
here=pathlib.Path(__file__).parent
import numpy as np, soundfile as sf
which=sys.argv[1]; L=json.loads((here/"lines.json").read_text()); L={k:v for k,v in L.items() if not sys.argv[2:] or k in sys.argv[2:]}
out=here/"voice"/which; out.mkdir(parents=True,exist_ok=True)
def save(k,a,sr,tempo=1.0):
    w=out/f"{k}.wav"; sf.write(w,a,sr)
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",str(w),"-af",f"aresample=48000,atempo={tempo:.3f},silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,highpass=f=60,loudnorm=I=-20:TP=-3,afade=t=in:d=0.02,apad=pad_dur=0.2","-ac","1","-ar","48000","-c:a","libmp3lame","-b:a","64k",str(w.with_suffix(".mp3"))],check=True); w.unlink()
if which=="nicole":
    from kokoro import KPipeline
    p=KPipeline(lang_code="a",repo_id="hexgrad/Kokoro-82M")
    for k,(t,ls) in L.items(): save(k,np.concatenate([np.asarray(x.audio) for x in p(t,voice="af_nicole",speed=min(1,1.12/ls))]),24000)
else:
    import torch; from qwen_tts import Qwen3TTSModel; from huggingface_hub import snapshot_download
    DESC={"low":"A man in his forties with a deep, low, warm voice. Speaks very softly and slowly, close to the microphone, almost under his breath, calm and unhurried, like a hypnotist in a dark room. Natural, intimate, no performance.",
          "warm":"A woman in her thirties with a low, smooth, slightly husky voice. Speaks quietly and slowly, close to the microphone, relaxed and certain, like someone talking you to sleep. Natural, intimate, breathy, no performance."}
    REF="Look at the point, and let everything else go soft. You don't have to do anything about it. Something is written in this."
    ref=out/"ref.wav"; load=lambda m:Qwen3TTSModel.from_pretrained(snapshot_download(f"Qwen/Qwen3-TTS-12Hz-1.7B-{m}"),device_map="cpu",dtype=torch.bfloat16)
    if not ref.exists():
        torch.manual_seed(7); m=load("VoiceDesign"); a,sr=m.generate_voice_design(text=REF,language="English",instruct=DESC[which]); sf.write(ref,a[0],sr); del m
    m=load("Base"); pr=m.create_voice_clone_prompt(ref_audio=str(ref),ref_text=REF); ks=list(L)
    for i in range(0,len(ks),8):
        b=ks[i:i+8]; torch.manual_seed(i+int(os.environ.get('SEED','0'))); a,sr=m.generate_voice_clone(text=[L[k][0] for k in b],language=["English"]*len(b),voice_clone_prompt=pr)
        for k,x in zip(b,a): save(k,x,sr,.94 if L[k][1]>1.25 else 1.0)
        print(i+len(b),"/",len(ks),flush=True)
