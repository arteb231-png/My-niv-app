const http=require('http'),fs=require('fs'),path=require('path');
const root=__dirname, types={'.html':'text/html','.js':'text/javascript'};
module.exports=()=>new Promise(res=>{const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});s.listen(0,()=>res(s));});
