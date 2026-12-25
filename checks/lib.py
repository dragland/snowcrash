"""Shared by every check. PAGE is the page to look at; without it, lib builds a private copy from the sources. Pictures go to OUT."""
import os,sys,time,base64,io,pathlib,shutil,subprocess,tempfile
from contextlib import contextmanager
from playwright.sync_api import sync_playwright
HERE=pathlib.Path(__file__).parent; OUT=pathlib.Path(os.environ.get("OUT") or tempfile.mkdtemp(prefix="snowcrash-")); OUT.mkdir(exist_ok=True)
if "PAGE" not in os.environ:
    os.environ["PAGE"]=str(OUT/"index.html"); subprocess.run([sys.executable,HERE.parent/"build.py",os.environ["PAGE"]],check=True,stdout=subprocess.DEVNULL)
PAGE="file://"+str(pathlib.Path(os.environ["PAGE"]).resolve()); PHONE=dict(viewport={"width":400,"height":831},device_scale_factor=2.25)
failed=[]
def ok(name,good,note=""):
    print("ok  " if good else "FAIL",name,note,flush=True)
    if not good: failed.append(name)
@contextmanager
def browser(autoplay=True):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get("CHROME") or shutil.which("chromium") or shutil.which("google-chrome"),headless=True,args=["--enable-gpu","--use-angle=gl-egl","--ignore-gpu-blocklist"]+["--autoplay-policy=no-user-gesture-required"]*autoplay)
        yield b; b.close()
def page(b,link="",init=None,ready=True,**o):
    """a page in its own storage, with its first timing done; any error on it is a failure"""
    g=b.new_context(**o).new_page(); g.on("pageerror",lambda e:ok("no errors on the page",False,str(e)[:200])); g.on("console",lambda m:ok("nothing in the console",False,m.text[:200]) if m.type=="error" else None); g.set_default_timeout(0)
    if init: g.add_init_script(init)
    g.goto(PAGE+link)
    if ready: g.wait_for_function("window.__sc&&(__sc.s.mode!=='menu'||!__sc.tuning)")
    return g
def picture(url):
    from PIL import Image
    return Image.open(io.BytesIO(base64.b64decode(url.split(",")[1])))
def done(): sys.exit(1 if failed else 0)
# the same dice every time, and a clock stepped by hand. `run(seconds, each)` calls each() after every picture
STEP="""window.sameDice=seed=>{Math.random=()=>{seed=seed*16807%2147483647;return seed/2147483647}};window.handClock=1e7;window.next=(ms=1000/30)=>{handClock+=ms;__sc.frame(handClock)};
window.run=async(sec,each,ms=1000/30)=>{for(let i=0;i<sec*1000/ms;i++){next(ms);if(each)each(i);if(i%200===199)await new Promise(r=>setTimeout(r,0))}};"""
