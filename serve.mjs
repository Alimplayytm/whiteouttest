import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'

const lan = process.argv.includes('--lan')
const port = Number(process.env.PORT || 4173)
const types = {'.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.html':'text/html; charset=utf-8','.css':'text/css',
  '.webmanifest':'application/manifest+json','.js':'text/javascript','.txt':'text/plain'}
createServer(async(req,res)=>{
  const file=(req.url||'/').split('?')[0].replace(/^\/$/,'/index.html')
  if(!/^\/(?:assets\/)?[\w-]+\.\w+$/.test(file)) return res.writeHead(404).end()
  try{
    const body = await readFile('www'+file)
    res.writeHead(200,{'Content-Type':types[extname(file)] || 'application/octet-stream',
      'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}).end(body)
  } catch { res.writeHead(404).end() }
}).listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{
  console.log(`http://127.0.0.1:${port}`)
  if(lan) for(const entry of Object.values(networkInterfaces()).flat()){
    if(entry.family==='IPv4' && !entry.internal) console.log(`http://${entry.address}:${port}`)
  }
})
