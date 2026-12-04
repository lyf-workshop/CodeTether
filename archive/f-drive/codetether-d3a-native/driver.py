import os
import sys,time,json,base64,re,urllib.parse,win32gui as g,win32process as wp,win32con as c,win32ui as ui,ctypes as ct
from pathlib import Path
from PIL import Image
from psutil import Process
ROOT=Path(os.environ['CODETETHER_D3A_DIR']).resolve(); EVID=Path(os.environ['CODETETHER_D3A_EVIDENCE_DIR']).resolve()
PID=68748
ct.windll.user32.SetProcessDPIAware()
def window():
 assert Path(Process(PID).exe())==ROOT/'target/debug/codetether-desktop.exe'
 out=[];g.EnumWindows(lambda h,_:out.append(h) if wp.GetWindowThreadProcessId(h)[1]==PID and g.GetClassName(h)=='Tauri Window' else None,None)
 h,=out;return h
def size(width,height):
 h=window();l,t,r,b=g.GetWindowRect(h);_,_,cw,ch=g.GetClientRect(h)
 g.SetWindowPos(h,None,0,0,width+(r-l-cw),height+(b-t-ch),c.SWP_NOMOVE|c.SWP_NOZORDER|c.SWP_NOACTIVATE)
def screenshot(name):
 h=window();l,t,r,b=g.GetWindowRect(h);source=g.GetWindowDC(h);m=ui.CreateDCFromHandle(source);d=m.CreateCompatibleDC();bmp=ui.CreateBitmap();bmp.CreateCompatibleBitmap(m,r-l,b-t);d.SelectObject(bmp)
 try:
  assert ct.windll.user32.PrintWindow(h,d.GetSafeHdc(),2)
  im=Image.frombuffer('RGB',(r-l,b-t),bmp.GetBitmapBits(True),'raw','BGRX',0,1)
  x,y=g.ClientToScreen(h,(0,0));_,_,w,q=g.GetClientRect(h);im=im.crop((x-l,y-t,x-l+w,y-t+q));im.save(EVID/name)
 finally:g.DeleteObject(bmp.GetHandle());d.DeleteDC();m.DeleteDC();g.ReleaseDC(h,source)
def cmd(op,**kwargs):
 web=Path((ROOT/'current-dist.txt').read_text(encoding='utf-8').strip());qid=str(time.time_ns());log=ROOT/'logs/web-server.log';start=log.stat().st_size
 p=web/'qa-state.json';tmp=p.with_suffix('.tmp');tmp.write_text(json.dumps(dict(id=qid,op=op,**kwargs)),encoding='utf-8');tmp.replace(p)
 if op=='go': time.sleep(1.25);return
 for _ in range(125):
  with log.open('rb') as f:f.seek(start);txt=f.read().decode(errors='replace')
  r=re.search(r'/__d3a_result\.js\?id='+qid+r'&d=([^ ]+)',txt)
  if r:
   result=json.loads(base64.b64decode(urllib.parse.unquote(r.group(1))))
   if 'error'in result: raise RuntimeError(result)
   return result
  time.sleep(.15)
 raise RuntimeError('Timed out on '+op)
if __name__=='__main__':
 arg=sys.argv[1:]
 if arg[0]=='size':size(int(arg[1]),int(arg[2]))
 elif arg[0]=='shot':screenshot(arg[1])
 elif arg[0]=='go':cmd('go',path=arg[1],theme=arg[2] if len(arg)>2 else 'light')
 elif arg[0]=='click':print(cmd('click',name=arg[1],delay=700))
 else: print(cmd(arg[0]))
