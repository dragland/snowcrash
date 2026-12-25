#!/usr/bin/env python3
"""Serve site/, and append the timing reports that pages post to /t to telemetry.log. usage: serve.py [address] [port]; without them, only this computer can open it."""
import http.server,json,pathlib,sys,time
H=pathlib.Path(__file__).parent; LOG=H/"telemetry.log"
class S(http.server.SimpleHTTPRequestHandler):
    timeout=30
    def __init__(s,*a,**k): super().__init__(*a,directory=str(H/"site"),**k)
    def end_headers(s): s.send_header("Cache-Control","no-store"); super().end_headers()
    def do_POST(s):
        try:
            n=int(s.headers.get("Content-Length") or 0)
            if s.path!="/t" or not 0<n<8000: raise ValueError
            line=json.dumps(json.loads(s.rfile.read(n)))
        except ValueError: return s.send_error(400)
        if LOG.exists() and LOG.stat().st_size>5e6: LOG.replace(LOG.with_suffix(".log.1"))
        with LOG.open("a") as f: f.write(f"{time.strftime('%F %T')} {s.client_address[0]} {line}\n")
        s.send_response(204); s.end_headers()
    def log_message(s,f,*a):
        if getattr(s,"command","")!="POST": super().log_message(f,*a)
address,port=(sys.argv[1:]+["127.0.0.1","53317"][len(sys.argv)-1:])[:2]
http.server.ThreadingHTTPServer((address,int(port)),S).serve_forever()
