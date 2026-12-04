import ctypes, sys
import win32gui, win32ui, win32process
from PIL import Image

TITLE = 'CodeTether W0e Native Check'
windows = []
def find_window(hwnd, _):
    if win32gui.IsWindowVisible(hwnd) and win32gui.GetWindowText(hwnd) == TITLE:
        windows.append(hwnd)
win32gui.EnumWindows(find_window, None)
if len(windows) != 1:
    raise RuntimeError(f'Expected one isolated window; found {len(windows)}')
hwnd = windows[0]
left, top, right, bottom = win32gui.GetWindowRect(hwnd)
width, height = right-left, bottom-top
source = win32gui.GetWindowDC(hwnd)
mfc = win32ui.CreateDCFromHandle(source)
dest = mfc.CreateCompatibleDC()
bmp = win32ui.CreateBitmap()
bmp.CreateCompatibleBitmap(mfc, width, height)
dest.SelectObject(bmp)
try:
    result = ctypes.windll.user32.PrintWindow(hwnd, dest.GetSafeHdc(), 2)
    if result != 1: raise RuntimeError(f'PrintWindow result={result}')
    raw = bmp.GetBitmapBits(True)
    image = Image.frombuffer('RGB', (width,height), raw, 'raw', 'BGRX', 0, 1)
    image.save(sys.argv[1])
    _, pid = win32process.GetWindowThreadProcessId(hwnd)
    print(f'pid={pid} rect={(left,top,right,bottom)} screenshot={sys.argv[1]}')
finally:
    win32gui.DeleteObject(bmp.GetHandle())
    dest.DeleteDC(); mfc.DeleteDC(); win32gui.ReleaseDC(hwnd, source)
