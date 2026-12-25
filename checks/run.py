"""Everything that can pass or fail, in about four minutes. uv run checks/run.py [page]; without a page it builds a private copy, so nothing reaches the live one. Pictures of every screen are left in OUT."""
import sys,os,subprocess,pathlib
H=pathlib.Path(__file__).parent; sys.path.insert(0,str(H))
if len(sys.argv)>1: os.environ["PAGE"]=str(pathlib.Path(sys.argv[1]).resolve())
import lib
os.environ["OUT"]=str(lib.OUT); go=lambda c:subprocess.Popen(c,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True); py=lambda n:[sys.executable,H/(n+".py")]; bad=[]
# there is one GPU, so the checks that measure time run alone
for group in([("speed",py("speed"))],[("ui",py("ui"))],[("logic",py("logic")),("motion",py("motion")),("flash",py("flash")),("walk",["node",H/"walk.js"])]):
    for n,p in[(n,go(c)) for n,c in group]:
        o=p.communicate()[0]; print(f"== {n}\n{o}",end="",flush=True)
        if p.returncode: bad.append(n)
print("pictures in",lib.OUT); print("FAILED: "+", ".join(bad) if bad else "all passed"); sys.exit(bool(bad))
