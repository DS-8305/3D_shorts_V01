import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';

const loopback='127.0.0.1';

// The only response body is the prebuilt, self-contained editor.
export async function startEditor({port=0,html}={}) {
  const page=html ?? readFileSync(new URL('../preview/3D_shorts_V01.html',import.meta.url));
  const server=createServer((req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    if (req.headers.host!==loopback+':'+server.address().port) return res.writeHead(403).end();
    if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end();
    if (req.url!=='/') return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    res.end(req.method==='HEAD' ? undefined : page);
  });
  function listen(value) {
    return new Promise((resolve,reject)=>{
      function error(e){server.off('listening',done);reject(e);}
      function done(){server.off('error',error);resolve();}
      server.once('error',error).once('listening',done);
      server.listen(value,loopback);
    });
  }
  try { await listen(port); }
  catch (e) {
    if (e.code!=='EADDRINUSE' || !port) throw e;
    await listen(0);
  }
  let closing;
  function close() {
    return closing ??= new Promise(resolve=>{
      server.close(resolve);
      server.closeAllConnections();
    });
  }
  const actual=server.address().port;
  return {url:'http://'+loopback+':'+actual+'/',port:actual,close};
}

if (import.meta.main) {
  const html=readFileSync(new URL('../dist/3D_shorts_V01.html',import.meta.url));
  const editor=await startEditor({port:Number(process.env.PORT || 0),html});
  console.log('브라우저에서 '+editor.url+' 열기 · Ctrl+C로 종료');
  process.once('SIGINT',editor.close);
  process.once('SIGTERM',editor.close);
}
