"""Fetch immutable upstream revisions. Never reset a user's existing checkout."""
import json
from pathlib import Path
import subprocess as sp

pins = json.loads(Path('versions.json').read_text())
for name in ('CDCABI','CVNSS4.0-CIR','Bila-llvm','TritProof'):
    path = Path('deps') / name
    def git(*args):
        return sp.check_output(['git','-C',path,*args],text=True).strip()
    if not path.exists():
        path.mkdir(parents=True)
        git('init','-q')
        git('remote','add','origin',f'https://github.com/xulytiengviet/{name}.git')
        if name == 'Bila-llvm':
            git('sparse-checkout','set','mlir/examples/cvnss/lite')
        git('fetch','--depth=1','--filter=blob:none','origin',pins[name])
        git('checkout','--detach','FETCH_HEAD')
    if git('rev-parse','HEAD') != pins[name] or git('status','--porcelain','-uno'):
        raise SystemExit(f'{path}: unexpected revision or local edits')
    print(name, pins[name])
if json.loads(Path('deps/TritProof/integrations/pins.json').read_text())['commits']['CDCABI'] != pins['CDCABI']:
    raise SystemExit('TritProof / CDCABI revision mismatch')
