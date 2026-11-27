"""Make an artifact-host copy of a built dist: the claude.ai artifact host won't serve .glb, so each
GLB is converted (not renamed) to glTF JSON with its binary chunk embedded as a base64 data URI and
saved as <name>.gltf.json; the manifest is rewritten to point at them. Source maps are dropped.
Usage: python3 -I tools/publish/artifact_bundle.py bench-out/dist bench-out/artifact"""
import base64, json, shutil, struct, sys
from pathlib import Path

src, dst = Path(sys.argv[1]), Path(sys.argv[2])
shutil.rmtree(dst, ignore_errors=True)
shutil.copytree(src, dst, ignore=shutil.ignore_patterns('*.map'))
renamed = {}
for glb in dst.rglob('*.glb'):
    data = glb.read_bytes()
    magic, version, length = struct.unpack_from('<4sII', data, 0)
    assert magic == b'glTF' and version == 2, glb
    off, doc, binc = 12, None, None
    while off < length:
        clen, ctype = struct.unpack_from('<I4s', data, off)
        chunk = data[off + 8: off + 8 + clen]
        if ctype == b'JSON': doc = json.loads(chunk)
        elif ctype == b'BIN\x00': binc = chunk
        off += 8 + clen
    if binc is not None:
        doc['buffers'][0]['uri'] = 'data:application/octet-stream;base64,' + base64.b64encode(binc).decode()
    out = glb.with_name(glb.stem + '.gltf.json')
    out.write_text(json.dumps(doc, separators=(',', ':')))
    glb.unlink()
    renamed[str(glb.relative_to(dst))] = str(out.relative_to(dst))
man = dst / 'assets' / 'manifest.json'
m = json.loads(man.read_text())
for p in m['packs'].values():
    p['bundle'] = renamed.get(p['bundle'], p['bundle'])
man.write_text(json.dumps(m))
print(json.dumps(renamed, indent=1))
