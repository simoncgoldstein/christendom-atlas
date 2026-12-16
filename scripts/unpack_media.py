#!/usr/bin/env python3
"""Materialize the optimized image assets into public/assets/images before Astro build."""
import hashlib,json,zipfile,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
entries=json.loads((root/'media-packs/manifest.json').read_text())
seen=set()
for entry in entries:
    p=root/entry['path']
    if hashlib.sha256(p.read_bytes()).hexdigest()!=entry['sha256']:raise ValueError(f'Hash mismatch: {p}')
    with zipfile.ZipFile(p) as z:
        if len(z.infolist())!=entry['files']:raise ValueError('File count mismatch')
        for item in z.infolist():
            path=pathlib.PurePosixPath(item.filename)
            if path.is_absolute() or '..' in path.parts or path.parts[:2]!=('assets','images') or item.is_dir() or item.filename in seen:
                raise ValueError(f'Unexpected archive entry: {item.filename}')
            if path.suffix not in ('.webp','.svg'):raise ValueError('Unexpected asset extension')
            seen.add(item.filename)
            dest=root/'public'/path
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_bytes(z.read(item))
images=json.loads((root/'data/images.json').read_text())
expected={i[k] for i in images for k in ('local_asset_path','thumbnail_asset_path')}
if seen!=expected:raise ValueError(f'Media path mismatch: {len(seen)} vs {len(expected)}')
print(f'Materialized {len(seen)} assets for {len(images)} directory entries.')
