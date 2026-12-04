import os
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse
class Serve(SimpleHTTPRequestHandler):
 def __init__(self,*a,**k):
  super().__init__(*a,directory=(Path(os.environ['CODETETHER_D3A_DIR']).resolve() / 'current-dist.txt').read_text().strip(),**k)
 def do_GET(self):
  url=urlparse(self.path).path
  if not Path(self.translate_path(url)).is_file() and '.' not in Path(url).name:
   self.path='/index.html'
  super().do_GET()
 def end_headers(self):
  self.send_header('Cache-Control','no-store');super().end_headers()
ThreadingHTTPServer(('127.0.0.1',5173),Serve).serve_forever()
