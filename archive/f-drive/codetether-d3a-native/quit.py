import os
import win32gui as g, win32process as wp, win32con as c, ctypes as ct, psutil, time, sys
from pathlib import Path
pid=int(sys.argv[1]); expected=(Path(os.environ['CODETETHER_D3A_DIR']).resolve() / 'target/debug/codetether-desktop.exe')
assert Path(psutil.Process(pid).exe())==expected
def windows(cl):
 out=[]
 g.EnumWindows(lambda h,_:out.append(h) if wp.GetWindowThreadProcessId(h)[1]==pid and g.GetClassName(h)==cl else None,None)
 return out
tray,=windows('tray_icon_app')
g.PostMessage(tray,6002,0,c.WM_RBUTTONUP)
for _ in range(40):
 menus=windows('#32768')
 if menus:break
 time.sleep(.05)
menu,=menus
hm=g.SendMessage(menu,0x01e1,0,0)
user=ct.windll.user32
choices=[]
for j in range(user.GetMenuItemCount(hm)):
 b=ct.create_unicode_buffer(256);user.GetMenuStringW(hm,j,b,len(b),0x400)
 choices.append((b.value,user.GetMenuItemID(hm,j)))
cmd,=[item for name,item in choices if name=='退出 CodeTether']
g.PostMessage(menu,c.WM_KEYDOWN,c.VK_ESCAPE,0)
g.PostMessage(tray,c.WM_COMMAND,cmd,0)
print('Selected isolated desktop tray Quit',pid)
