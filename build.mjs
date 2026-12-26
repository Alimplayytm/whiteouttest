import { build } from 'esbuild'
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

await rm('www', {recursive:true,force:true})
await mkdir('www/assets',{recursive:true})
await cp('assets/icon-1024.png','ios/Assets.xcassets/AppIcon.appiconset/Icon.png')
await build({
  entryPoints:['src/main.ts'],bundle:true,format:'iife',target:'safari16',outfile:'www/game.js',
})
for(const file of ['index.html','game.css','manifest.webmanifest']) await cp('src/'+file,'www/'+file)
for(const file of await readdir('assets')) {
  if(file.endsWith('.webp') || /^icon-(180|192|512)\.png$/.test(file)) await cp('assets/'+file,'www/assets/'+file)
}
for(const [name,folder,weight] of [['rubik','@fontsource-variable/rubik','wght'],['russo','@fontsource/russo-one','400']]) {
  for(const subset of ['cyrillic','latin']){
    const file = `${folder.split('/')[1]}-${subset}-${weight}-normal.woff2`
    await cp(`node_modules/${folder}/files/${file}`,`www/${name}-${subset}.woff2`)
  }
  await cp(`node_modules/${folder}/LICENSE`,`www/${name}-LICENSE.txt`)
}
const files = (await readdir('www',{recursive:true,withFileTypes:true}))
  .filter(e=>e.isFile()).map(e=>`${e.parentPath.replaceAll('\\','/')}/${e.name}`.slice(4)).sort()
const hash = createHash('sha256')
for(const file of files) hash.update(file).update(await readFile(`www/${file}`))
const id = hash.digest('hex').slice(0,16)
await writeFile('www/sw.js',`const key = 'proliv-${id}';
const files = ${JSON.stringify(files)};
self.addEventListener('install', e=>e.waitUntil(caches.open(key).then(cache=>cache.addAll(['./',...files]))));
self.addEventListener('activate', e=>e.waitUntil(caches.keys().then(keys=>Promise.all(
  keys.filter(k=>k.startsWith('proliv-') && k!==key).map(k=>caches.delete(k))))));
self.addEventListener('fetch', e=>{
  if(e.request.method==='GET') e.respondWith(caches.open(key).then(async cache=>
    await cache.match(e.request) || fetch(e.request)));
});\n`)
console.log(`www: ${files.length} files, ${id}`)
