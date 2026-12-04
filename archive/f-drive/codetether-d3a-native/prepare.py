import os
import shutil,sys
from pathlib import Path
root=Path(os.environ['CODETETHER_D3A_DIR']).resolve();dest=root/('web-'+sys.argv[1]);source=Path(sys.argv[2]).resolve()
shutil.copytree(source,dest,dirs_exist_ok=True)
p=dest/'index.html';s=p.read_text(encoding='utf-8');p.write_text(s.replace('</body>','<script type="module" src="/qa-inspect.js"></script></body>'),encoding='utf-8')
shutil.copy2(Path(__file__).with_name('inspect.js'),dest/'qa-inspect.js');(dest/'qa-state.json').write_text('{}')
(root/'current-dist.txt').write_text(str(dest),encoding='utf-8')
