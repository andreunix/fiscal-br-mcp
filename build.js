import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
const docs = Object.create(null), index = Object.create(null)
for (const file of readdirSync('docs').sort()) {
  if (!/^[a-z0-9-]+\.md$/.test(file)) throw Error(file)
  const id=file.slice(0,-3), md=readFileSync('docs/'+file,'utf8')
  const links=Array.from(md.matchAll(/\]\(([a-z0-9-]+)\.md\)/g),m=>m[1])
  docs[id]={md,links,backlinks:[]}
  for(const token of new Set(md.normalize('NFD').toLowerCase().match(/[a-z0-9\u0300-\u036f]+/g)?.map(t=>t.replace(/[\u0300-\u036f]/g,''))??[]))
    (index[token]??=[]).push(id)
}
for(const [id,d] of Object.entries(docs)) for(const dest of d.links){
  if(!docs[dest]) throw Error('Link inválido em '+id)
  docs[dest].backlinks.push(id)
}
writeFileSync('index.generated.js','export default '+JSON.stringify({docs,index}))
