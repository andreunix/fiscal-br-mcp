// Read-only local MCP over stdio. Run against a trusted generated catalogue.
import {createInterface} from 'node:readline'
import {readFileSync} from 'node:fs'
const {rows,states,generated}=JSON.parse(readFileSync(process.argv[2]||'out/catalog.json','utf8'))
const norm=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/(\d)\.(?=\d)/g,'$1')
const index=rows.map(r=>norm([r[0],r[1],r[2],r[3],...r[7]].join(' ')))
const categories=[...new Set(rows.map(r=>r[0]))]
const tools=[
 {name:'buscar',description:'Busca por descrição, NCM ou CEST. A UF inclui referências nacionais. Resultados exigem conferência.',inputSchema:{type:'object',properties:{q:{type:'string',maxLength:160},uf:{type:'string',enum:['BR',...Object.keys(states)]},categoria:{type:'string',enum:categories},inicio:{type:'integer',minimum:0}},required:['q'],additionalProperties:false}},
 {name:'ler',description:'Abre o ID numérico da busca nesta mesma edição do catálogo.',inputSchema:{type:'object',properties:{id:{type:'integer',minimum:0}},required:['id'],additionalProperties:false}}
]
function run(name,a){
 if(name==='ler'&&Number.isInteger(a.id)&&rows[a.id]){
  const [categoria,uf,codigo,descricao,fonte,referencia,campos]=rows[a.id]
  return {categoria,uf,codigo,descricao,fonte,referencia,campos}
 }
 if(name!=='buscar'||typeof a.q!=='string'||a.q.length>160||a.uf&&a.uf!=='BR'&&!Object.hasOwn(states,a.uf)||a.categoria&&!categories.includes(a.categoria))throw Error()
 const start=a.inicio??0
 if(!Number.isSafeInteger(start)||start<0)throw Error()
 const q=norm(a.q.trim()),terms=q.split(/\s+/),hits=[]
 for(let i=0;i<rows.length;i++){
  const [categoria,uf,codigo,descricao,,,,prefixos]=rows[i]
  if(a.uf&&a.uf!=='BR'&&uf!=='BR'&&uf!==a.uf||a.categoria&&a.categoria!==categoria)continue
  if(terms.every(t=>index[i].includes(t))||(/^\d{8}$/.test(q)&&prefixos.some(k=>k&&q.startsWith(norm(k)))))
   hits.push({id:i,categoria,uf,codigo,descricao:descricao.slice(0,220)})
 }
 hits.sort((a,b)=>Number(norm(b.codigo)===q)-Number(norm(a.codigo)===q))
 return {total:hits.length,resultados:hits.slice(start,start+20)}
}
for await(const line of createInterface({input:process.stdin})){
 let id=null
 try{
  const msg=JSON.parse(line)
  if(!('id' in msg))continue
  id=msg.id
  let result
  switch(msg.method){
   case 'initialize':result={protocolVersion:'2025-06-18',serverInfo:{name:'fiscal-br-local',version:'0.2.0'},capabilities:{tools:{}}};break
   case 'tools/list':result={tools};break
   case 'ping':result={};break
   case 'tools/call':result={content:[{type:'text',text:JSON.stringify({generated,aviso:'Cobertura parcial. Verifique a fonte e a vigência.',dados:run(msg.params.name,msg.params.arguments)})}]};break
   default:console.log(JSON.stringify({jsonrpc:'2.0',id,error:{code:-32601,message:'Method not found'}}));continue
  }
  console.log(JSON.stringify({jsonrpc:'2.0',id,result}))
 }catch{console.log(JSON.stringify({jsonrpc:'2.0',id,error:{code:-32602,message:'Confira os argumentos e o ID da edição atual'}}))}
}
