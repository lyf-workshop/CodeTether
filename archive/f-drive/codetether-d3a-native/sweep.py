from driver import *
s=sys.argv[1]; local='machine_3b04ef6ad38c4d189711e35281a26e02'; weather='proj_e0af987e69d44cd5b3aec96bead42e9a'; notes='proj_6c43622e7df24fff909b2e863bab4ed7'
pr='/projects/'+weather+'?machineId='+local
pages={'devices':'/devices','computer':'/devices/'+local,'project':pr,'archived':'/projects/'+notes+'/conversations?view=archived&machineId='+local,'inbox':'/inbox','settings-appearance':'/settings/appearance','settings-editor':'/settings/editor','settings-account':'/settings/account','settings-notify':'/settings/notify','settings-background':'/settings/background','settings-about':'/settings/about','doctor':'/doctor','add-device':'/add','setup':'/onboarding','dialog':pr}
out={}
dest=EVID/(s+'-measurements.json')
def save():dest.write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
if dest.exists():out=json.loads(dest.read_text(encoding='utf-8'))
selected=set(sys.argv[2:]) if sys.argv[2:] else None
for theme,keys in [('light',list(pages)),('dark',['devices','dialog'])]:
 for k in keys:
  name=k+'-'+theme
  if selected is not None and name not in selected:continue
  cmd('go',path=pages[k],theme=theme)
  if k=='setup':
   pre=cmd('inspect')
   if not any(h['name']=='检查 AI 工具' for h in pre['headings']):
    cmd('go',path='/settings/about',theme='light');cmd('click',name='重新运行设置',delay=450)
    pre=cmd('inspect')
    if any(b=='开始设置' for b in pre['buttons']):cmd('click',name='开始设置',delay=500)
  if k=='dialog': cmd('click',name='新建会话',last=True,delay=450)
  if k=='doctor': cmd('doctor',delay=300)
  m=cmd('inspect',delay=250)
  assert m['width']==1440 and m['height']==900 and m['native'] and m['theme']==theme,(name,m['width'],m['theme'])
  if k in ['dialog']:assert m['dialog']
  if k=='setup':assert any(h['name']=='检查 AI 工具' for h in m['headings']),m
  if k=='devices':assert m['cardOnline']==1 and m['phoneGroup']
  out[name]=m;save()
  if k in ['devices','computer','project','archived','inbox','settings-about','setup','add-device','dialog','doctor']:
   screenshot(s+'-'+name+'.png')
  print(s,name,[(h['name'],h['x']) for h in m['headings'][:2]],flush=True)
