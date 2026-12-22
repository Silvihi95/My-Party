import {createReadStream} from 'node:fs';
import {realpath,stat} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=await realpath(fileURLToPath(new URL('../',import.meta.url)));
const base='/My-Party/';
const types={
  '.css':'text/css;charset=utf-8','.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8',
  '.json':'application/json','.jpg':'image/jpeg','.mp3':'audio/mpeg','.pdf':'application/pdf',
  '.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'
};
const port=Number(process.env.PARTY_LOCAL_PORT||7356);

const server=createServer(async(request,response)=>{
  if(request.method!=='GET'&&request.method!=='HEAD'){response.writeHead(405).end();return;}
  try{
    const path=decodeURIComponent(new URL(request.url,'http://127.0.0.1').pathname);
    if(path==='/'){response.writeHead(302,{Location:base}).end();return;}
    if(!path.startsWith(base)){response.writeHead(404).end();return;}
    const relative=path.slice(base.length)+(path.endsWith('/')?'index.html':'');
    if(relative.split('/').some(part=>part.startsWith('.'))){response.writeHead(404).end();return;}
    const file=await realpath(resolve(root,relative));
    const details=await stat(file);
    if(!file.startsWith(root+sep)||!details.isFile()){response.writeHead(404).end();return;}
    response.writeHead(200,{
      'Content-Type':types[extname(file)]||'application/octet-stream',
      'Content-Length':details.size,'Cache-Control':'no-cache'
    });
    if(request.method==='HEAD'){response.end();return;}
    createReadStream(file).on('error',()=>response.destroy()).pipe(response);
  }catch{response.writeHead(404).end();}
});

server.on('error',error=>{
  console.error(error.code==='EADDRINUSE'? `Port ${port} ist belegt. Setze PARTY_LOCAL_PORT für einen anderen Port.`:error.message);
  process.exitCode=1;
});
server.listen(port,'127.0.0.1',()=>{
  console.log(`Winterrennen unter http://127.0.0.1:${server.address().port}${base}arcade/index.html?game=winterrace`);
});
