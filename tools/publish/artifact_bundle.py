"""Make an artifact-host copy of a built dist: the claude.ai artifact host won't serve .glb, so each
GLB is converted (not renamed) to a JSON container holding the GLB bytes as base64, saved as
<name>.glb.json; the runtime decodes it in memory (no data:/blob: fetch, which that host's CSP blocks).
The manifest is rewritten to point at them. Source maps are dropped.
Usage: python3 -I tools/publish/artifact_bundle.py bench-out/dist bench-out/artifact"""
import base64, json, shutil, sys
from pathlib import Path

src, dst = Path(sys.argv[1]), Path(sys.argv[2])
shutil.rmtree(dst, ignore_errors=True)
shutil.copytree(src, dst, ignore=shutil.ignore_patterns('*.map'))
renamed = {}
for glb in dst.rglob('*.glb'):
    data = glb.read_bytes()
    assert data[:4] == b'glTF', glb
    out = glb.with_name(glb.name + '.json')
    out.write_text(json.dumps({'format': 'glb-base64', 'glb': base64.b64encode(data).decode()}))
    glb.unlink()
    renamed[str(glb.relative_to(dst))] = str(out.relative_to(dst))
man = dst / 'assets' / 'manifest.json'
m = json.loads(man.read_text())
for p in m['packs'].values():
    p['bundle'] = renamed.get(p['bundle'], p['bundle'])
man.write_text(json.dumps(m))
print(json.dumps(renamed, indent=1))
