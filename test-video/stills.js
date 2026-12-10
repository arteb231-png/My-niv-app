// node stills.js f1 f2 ... — пробні кадри в out/stills
const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
  const fr=process.argv.slice(2).map(Number); fs.mkdirSync('out/stills',{recursive:true});
  const srv=await require('./server.js')();
  const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const pg=await br.newPage({viewport:{width:540,height:960}});
  pg.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('[page]',m.text())});
  pg.on('pageerror',e=>console.log('[pageerror]',e.message));
  await pg.goto(`http://localhost:${srv.address().port}/index.html?${process.env.RES||'w=540&h=960'}`);
  await pg.waitForFunction('window.ready===true',null,{timeout:120000});
  for(const f of fr){const t=Date.now();const r=await pg.evaluate(f=>window.renderFrame(f),f);
    fs.writeFileSync(`out/stills/s${String(f).padStart(4,'0')}.png`,Buffer.from(r.url.split(',')[1],'base64'));
    console.log(f,Date.now()-t,'ms',JSON.stringify(r.info),r.guards.slice(0,5));}
  await br.close(); srv.close();
})();
