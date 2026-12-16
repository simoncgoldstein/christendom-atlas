#!/usr/bin/env python3
"""Merge the Muse media archive into a staged public-data export. No network calls.
Usage: python merge_media.py STAGED_DATA EXTRACTED_MEDIA OUTPUT
Requires Pillow and jsonschema. Original files unchanged.
"""
import argparse,json,hashlib,pathlib,copy,collections,math,zipfile
from PIL import Image
from jsonschema import validate
P=pathlib.Path
p=argparse.ArgumentParser();p.add_argument('baseline',type=P);p.add_argument('media',type=P);p.add_argument('output',type=P);a=p.parse_args()
a.output.mkdir(parents=True,exist_ok=True);d=a.output/'data';d.mkdir(exist_ok=True)
def read(p):return json.loads(p.read_text(encoding='utf8'))
def save(p,x):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
data={f.stem:read(f) for f in a.baseline.glob('*.json')}
church={x['church_id']:x for x in data['churches']}; original=copy.deepcopy(church)
sources={x['source_id']:x for x in data['sources']}
report={'location_corrections':0,'website_corrections':0,'withheld_or_downgraded_pins':[],'image_count':0}
def add_source(r,url,fields):
    id=r['church_id']; s='src_media_'+hashlib.sha256((id+'|'+url).encode()).hexdigest()[:20]
    claim='Research correction: '+', '.join(f'{k}: {v}' for k,v in fields.items() if k in ('public_church_address','postal_code','city','county','official_website'))
    if s not in sources:
        sources[s]={'source_id':s,'source_title':r['church_name']+' location or website reference','source_url':url,'publisher':url.split('/')[2],'publication_date':None,'access_date':'2026-12-16','source_type':'Church or directory webpage','primary_or_secondary':'Not independently classified','relevant_entity_ids':[id],'supported_claims':claim,'publication_status':'publish_with_caveat'}
    elif claim not in sources[s]['supported_claims']:sources[s]['supported_claims']+='; '+claim
    r['source_ids']=list(dict.fromkeys(r.get('source_ids',[])+[s]))
    fe=r.setdefault('field_evidence',{})
    for k in fields:
        if k in ('public_church_address','postal_code','city','county','official_website'):fe[k]=[{'source_id':s,'evidence_kind':'documented_position'}]
def clear_pin(r,reason):
    for k in ('latitude','longitude','geocoding_precision','geocoding_address_used','geocoding_source','geocoding_date'):r.pop(k,None)
    r['location_status']='location_unavailable';r['location_type']='approximate_area'
    r.setdefault('public_caveats',{})['location']='Worship address is listed where documented; map coordinates require verification.'
    report['withheld_or_downgraded_pins'].append({'church_id':r['church_id'],'reason':reason})
def restore_old_pin(r,reason):
    old=original[r['church_id']]
    for k in ('latitude','longitude','geocoding_precision','geocoding_address_used','geocoding_source','geocoding_date','location_type'):
        if k in old:r[k]=old[k]
        else:r.pop(k,None)
    report['withheld_or_downgraded_pins'].append({'church_id':r['church_id'],'reason':reason})
for fname,count in [('church-location-corrections.json','location_corrections'),('church-website-corrections.json','website_corrections')]:
    for c in read(a.media/fname):
        r=church[c['church_id']]; f=c['fields']; old=original[c['church_id']]
        assert c['source_url'].startswith(('http://','https://'))
        allowed={'public_church_address','postal_code','city','county','latitude','longitude','geocoding_precision','geocoding_source','geocoding_date','location_type','official_website'}
        assert set(f)<=allowed
        r.update(f); add_source(r,c['source_url'],f);report[count]+=1
        if 'latitude' in f:
            r['location_status']='documented'
            r['geocoding_address_used']=', '.join(str(r[k]) for k in ('public_church_address','city','state','postal_code','country') if r.get(k))
        elif f.get('public_church_address') and old.get('public_church_address') and f['public_church_address']!=old.get('public_church_address') and old.get('geocoding_precision')=='street_level':
            clear_pin(r,'Changed venue without new coordinates')
# Specific independent comparison of coordinate anomalies against baseline and address sources.
for id,reason in [('church_christ-church-branch-cove-odenville-al','New coordinates 77 km from matching baseline; retain original address-matched pin'),('church_christ-church-twin-cities-excelsior-mn','New coordinates 88 km from city; retain previous city-level pin')]:
    restore_old_pin(church[id],reason)
clear_pin(church['church_christ-the-king-presbyterian-church-ferry-mi'],'New pin 642 km from original area; retain sourced Shelby address, no exact location')
# Official church homepage and school campus contact page independently checked.
r=church['church_the-king-s-congregation-meridian-id'];f={'public_church_address':'6100 N. Locust Grove Rd (The Ambrose School)','postal_code':'83646','official_website':'https://thekingscongregation.com/'};r.update(f)
add_source(r,'https://thekingscongregation.com/',{'official_website':f['official_website']})
add_source(r,'https://theambroseschool.org/contact/',{'public_church_address':f['public_church_address'],'postal_code':f['postal_code']})
clear_pin(r,'Official worship venue differs from baseline coordinates')
for r in church.values():
    if r.get('geocoding_precision')=='street_level' and not r.get('public_church_address'):clear_pin(r,'No documented public worship address')
    # City-level coordinates must never be represented as a precise venue
    if r.get('geocoding_precision') in ('city_level','approximate'):r['location_type']='approximate_area'
    if r['city']!=original[r['church_id']]['city']:
        for k in ('short_description','overview'):
            if isinstance(r.get(k),str):
                # Avoid rewriting source prose except exact location label.
                r[k]=r[k].replace(original[r['church_id']]['city']+', '+str(r.get('state','')),r['city']+', '+str(r.get('state','')))
data['sources']=list(sources.values())
for r in data['search-index']:
    if r['type']=='church':
        c=church[r['id']]; r['url_path']='/churches/'+c['slug']+'/';r['city']=c.get('city');r['short_description']=c.get('short_description');r['search_text']+=' '+str(c.get('city',''))
images=read(a.media/'images.json');schema=read(a.media/'images.schema.json');validate(images,schema)
ids={x[k] for n,k in [('people','person_id'),('churches','church_id'),('organizations','organization_id'),('publications','publication_id')] for x in data[n]}
assert len(images)==len({x['image_id'] for x in images})==len({x['entity_id'] for x in images})
for x in images:
    assert x['entity_id'] in ids
    assert x['publication_eligibility']=='approved'
    # Staging status is owner-selected; rights categorization remains unchanged.
    x['rights_review_status']='documented_license' if x['license_status'] in ('public_domain','creative_commons','explicit_permission') else 'unresolved_owner_review'
    for key,maxdim,q in [('local_asset_path',768,74),('thumbnail_asset_path',320,69)]:
        rel=P(x[key]);assert not rel.is_absolute() and '..' not in rel.parts
        src=a.media/rel;assert src.is_file()
        dst=a.output/'public'/rel;dst.parent.mkdir(parents=True,exist_ok=True)
        if dst.exists():continue
        if src.suffix.lower()=='.svg':
            import re, shutil
            raw=src.read_text();assert not re.search(r'<script|<foreignObject|javascript:|\bon\w+\s*=|<!ENTITY',raw,re.I)
            shutil.copyfile(src,dst)
        else:
            im=Image.open(src);im.thumbnail((maxdim,maxdim));im.save(dst,'WEBP',quality=q,method=4)
    x['asset_modifications']='Resized/reencoded WebP for web display; original SVG retained where applicable.'
    if x['license_status']=='creative_commons':
        # attribution and source link are retained; adaptations use original license.
        x['adaptation_license']=x['license_name']
    n=x.get('license_name') or ''
    if n.startswith('CC BY-SA '):x['license_url']='https://creativecommons.org/licenses/by-sa/'+n.split()[-1]+'/'
    elif n.startswith('CC BY '):x['license_url']='https://creativecommons.org/licenses/by/'+n.split()[-1]+'/'
    elif n.startswith('CC0'):x['license_url']='https://creativecommons.org/publicdomain/zero/1.0/'
    x.pop('notes',None)
report['image_count']=len(images);report['rights_counts']=dict(collections.Counter(x['license_status'] for x in images))
report['churches_with_public_addresses']=sum(bool(x.get('public_church_address')) for x in church.values())
report['church_map_precision']=dict(collections.Counter(x.get('geocoding_precision') or 'unavailable' for x in church.values()))
data['manifest']['record_counts']['sources']=len(data['sources']);data['manifest']['media_count']=len(images);data['manifest']['media_review']='Owner-selected permissive staging; public deployment requires final approval'
for k,v in data.items():save(d/(k+'.json'),v)
save(d/'images.json',images);save(a.output/'docs'/'media-merge-report.json',report);save(a.output/'schemas'/'images.schema.json',schema)
print(json.dumps(report,indent=2))
