import {createServer} from "node:http";
import {createReadStream,statSync} from "node:fs";
import {resolve,sep,extname} from "node:path";
const root=resolve("dist");
// Supply a single subdirectory to mirror project hosting, e.g. npm run preview -- studio-app.
const subdir = process.argv[2] ?? "";
if (subdir && !/^[a-zA-Z0-9_-]+$/.test(subdir)) throw Error("Invalid preview directory");
const prefix = subdir ? "/" + subdir : "";
const port = subdir ? 4181 : 4173;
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
  try{
    const path = decodeURIComponent(new URL(req.url,"http://localhost").pathname);
    if (!path.startsWith(prefix + "/")) {res.writeHead(404).end();return;}
    const pathname = path.slice(prefix.length);
    const file=resolve(root,"."+ (pathname==="/" ? "/index.html":pathname));
    if(!file.startsWith(root+sep)||!statSync(file).isFile()){res.writeHead(404).end();return;}
    res.setHeader("Content-Type",types[extname(file)]??"application/octet-stream");createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end("Build first with npm run build.");}
}).listen(port,"127.0.0.1",()=>console.log(`http://127.0.0.1:${port}${prefix}/`));
