import {createServer} from "node:http";
import {createReadStream,statSync} from "node:fs";
import {resolve,sep,extname} from "node:path";
const root=resolve("dist");
const types={
  ".html":"text/html; charset=utf-8",
  ".js":"text/javascript; charset=utf-8",
  ".css":"text/css; charset=utf-8",
  ".json":"application/json",
  ".woff2":"font/woff2",
  ".svg":"image/svg+xml",
  ".txt":"text/plain; charset=utf-8",
};
createServer((req,res)=>{
  try{const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
    const file=resolve(root,"."+ (pathname==="/" ? "/index.html":pathname));
    if(!file.startsWith(root+sep)||!statSync(file).isFile()){res.writeHead(404).end();return;}
    res.setHeader("Content-Type",types[extname(file)]??"application/octet-stream");createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end("Build first with npm run build.");}
}).listen(4173,"127.0.0.1",()=>console.log("http://127.0.0.1:4173"));
