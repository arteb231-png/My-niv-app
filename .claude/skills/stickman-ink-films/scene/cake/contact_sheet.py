# contact_sheet.py — wrapper around tools/contact_sheet.py (kept for old commands).
#   python3 scene/<name>/contact_sheet.py out/<name>_keys out/<name>_contact_sheet.png
import sys, os, json
here=os.path.dirname(os.path.abspath(__file__)); root=os.path.dirname(os.path.dirname(here)); sys.path.insert(0,os.path.join(root,'tools'))
import contact_sheet
scene=os.path.basename(here); src=sys.argv[1] if len(sys.argv)>1 else f'out/{scene}_keys'; dst=sys.argv[2] if len(sys.argv)>2 else f'out/{scene}_contact_sheet.png'
meta=json.load(open(os.path.join(here,'captions.json'))) if os.path.exists(os.path.join(here,'captions.json')) else {}
contact_sheet.build(src,dst,meta.get('title'))
