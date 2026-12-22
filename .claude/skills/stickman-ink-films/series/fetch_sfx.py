import json,sys,subprocess,os
N={'KWEsMK3DsiqMYsT5Oy7B':'knock','hGU6hlbqjesmrMSfRyxn':'fog','K1a6KGK3gotdQKjlc0cu':'static','mjTphaKj8fCLyhH9KTG4':'beam','49xtbWrLcOe4Ffc0siBd':'slam','mroxlH5zQuQ98EC9NYzC':'run','puAqIJaJN1BGhMXpjjNs':'creak','schguV8MEQtVZeU9zsp0':'lampout','vsUfgsOclW05gJ5zpiec':'wind','rvVI11QpYGPbBTBz0h7k':'hit','RZdYyBSSkYAwWYVC3KAD':'music_dread','W13yffr0vNDh7LVemCSp':'music_tender'}
os.makedirs('out/sfx',exist_ok=True)
for s in sys.argv[1:]:
    for m in json.load(open(s)).get('media',[]):
        n=N.get(m['generation_id'])
        if n and not os.path.exists(f'out/sfx/{n}.mp3'): subprocess.run(['curl','-sS','-f','-o',f'out/sfx/{n}.mp3',m['url']],check=True)
print(sorted(os.listdir('out/sfx')),'missing',[v for v in N.values() if not os.path.exists(f'out/sfx/{v}.mp3')])
