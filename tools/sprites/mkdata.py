import json, sys, os
d = sys.argv[1]; names = sys.argv[2:]
out = {}
for n in names:
    p = f'{d}/{n}.json'
    if os.path.exists(p): out[n] = json.load(open(p))
open(f'{d}/data.js', 'w').write('window.SPRDATA=' + json.dumps(out, separators=(',', ':')) + ';\n')
print('data.js', os.path.getsize(f'{d}/data.js'), list(out))
