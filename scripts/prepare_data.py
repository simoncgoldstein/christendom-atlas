#!/usr/bin/env python3
"""Stage a public-only dataset. Run after research and editorial review.
Usage: python scripts/prepare_data.py /path/to/public-data /path/to/output
Requires jsonschema. Does not overwrite input files.
"""
import argparse, json, pathlib, collections
from jsonschema.validators import validator_for
KINDS = dict(people="person_id", churches="church_id", organizations="organization_id", denominations="denomination_id", connections="connection_id", sources="source_id", publications="publication_id")
ROUTES = {"person":"people", "church":"churches", "organization":"institutions","publication":"publications","denomination":"denominations"}
p=argparse.ArgumentParser(description=__doc__)
p.add_argument("input",type=pathlib.Path)
p.add_argument("output",type=pathlib.Path)
p.add_argument("--release",action="store_true",help="Fail if any exact location lacks a public worship address.")
args=p.parse_args()
if args.input.resolve()==args.output.resolve(): p.error("Use a separate staging destination.")
def load(name): return json.loads((args.input/name).read_text(encoding="utf-8"))
def write(name,val): (args.output/name).write_text(json.dumps(val,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
data={k:load(k+".json") for k in KINDS}
errors=[]; warnings=[]
ids={k:{x[f] for x in data[k]} for k,f in KINDS.items()}
allids=set().union(*ids.values())
schema_dir=pathlib.Path(__file__).resolve().parent.parent/"schemas"
for k, f in KINDS.items():
    if len(ids[k])!=len(data[k]): errors.append(f"{k}: duplicate IDs")
    schema=json.loads((schema_dir/(k+".schema.json")).read_text())
    for e in validator_for(schema)(schema).iter_errors(data[k]):
        errors.append(f"{k}: {list(e.path)}: {e.message}")
    for x in data[k]:
        for bad in ("research_notes","publication_review_reason","field_publication_controls"):
            if bad in x: errors.append(f"{x[f]}: nonpublic field {bad}")
        if x.get("publication_status") not in {"ready","publish_with_caveat"}: errors.append(f"{x[f]}: nonpublic status")
        for field,val in x.items():
            if field!=f and (field.endswith("_ids") or field in {"denomination_id","publisher_id","source_entity_id","target_entity_id"}):
                for ref in (val if isinstance(val,list) else [val]):
                    if ref is not None and ref not in allids: errors.append(f"{x[f]}: broken {field} reference {ref}")
        for evs in (x.get("field_evidence") or {}).values():
            for ev in evs:
                if ev.get("source_id") not in ids["sources"]: errors.append(f"{x[f]}: broken evidence reference")
for x in data["churches"]:
    if x.get("geocoding_precision")=="street_level" and not x.get("public_church_address"):
        (errors if args.release else warnings).append(f"{x['church_id']}: precise location lacks public worship address")
    lat,lon=x.get("latitude"),x.get("longitude")
    if (lat is None)!=(lon is None) or (lat is not None and not(-90<=lat<=90 and -180<=lon<=180)):
        errors.append(f"{x['church_id']}: invalid coordinates")
index=load("search-index.json")
kind_by_type={"church":"churches","person":"people","organization":"organizations","publication":"publications","denomination":"denominations"}
for rec in index:
    typ=rec["type"]
    if typ not in ROUTES or rec["id"] not in ids[kind_by_type[typ]]:
        errors.append(f"search index: unresolved {rec.get('id')}")
    else: rec["url_path"]=f"/{ROUTES[typ]}/{rec['slug']}/"
if len({r["id"] for r in index})!=len(index): errors.append("search index: duplicate IDs")
print(json.dumps({"errors":errors,"warnings":warnings,"counts":{k:len(v) for k,v in data.items()}},indent=2))
if errors: raise SystemExit(1)
args.output.mkdir(parents=True,exist_ok=True)
for k,v in data.items(): write(k+".json",v)
manifest=load("manifest.json");manifest.pop("internal_record_counts",None);manifest["record_counts"]={k:len(v) for k,v in data.items()}
write("manifest.json",manifest);write("search-index.json",index);write("id-aliases.json",load("id-aliases.json"))

for key in ("editorial","networks","ecosystems","images"):
    write(key+".json",load(key+".json"))
