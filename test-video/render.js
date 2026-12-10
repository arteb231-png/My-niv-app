// node render.js <start> <end> <outdir>  — рендер кадрів [start,end)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
  const [a,b,out]=[+process.argv[2]||0,+process.argv[3]||240,process.argv[4]||'out/frames'];
  fs.mkdirSync(out,{recursive:true});
  const srv=await require('./server.js')();
  const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const pg=await br.newPage({viewport:{width:540,height:960}});
  pg.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('[page]',m.text())});
  pg.on('pageerror',e=>console.log('[pageerror]',e.message));
  await pg.goto(`http://localhost:${srv.address().port}/index.html?${process.env.RES||'w=540&h=960'}`);
  await pg.waitForFunction('window.ready===true',null,{timeout:120000});
  const log=fs.createWriteStream(path.join(out,'..',`render_${a}_${b}.log`));
  for(let f=a;f<b;f++){
    const t=Date.now();
    const r=await pg.evaluate(f=>window.renderFrame(f),f);
    fs.writeFileSync(path.join(out,`f${String(f).padStart(4,'0')}.png`),Buffer.from(r.url.split(',')[1],'base64'));
    for(const g of r.guards) log.write(g+'\n');
    log.write(`frame ${f} ${Date.now()-t}ms face=${r.info.faceAng.toFixed(0)} outline=${r.info.outlinePx.toFixed(1)} head=${r.info.headScreen.x.toFixed(2)},${r.info.headScreen.y.toFixed(2)} hpx=${r.info.headPx.x.toFixed(1)},${r.info.headPx.y.toFixed(1)},${r.info.headPx.r.toFixed(1)} expr=${r.info.expr}${r.info.mb?' mb':''}\n`);
    if(f%10===0)console.log('frame',f,Date.now()-t,'ms');
  }
  log.end(); await br.close(); srv.close();
})();
