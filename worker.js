import data from './index.generated.js'
const tools=['buscar','ler'].map((name,i)=>({name,description:i?'Ler por ID com links e referências inversas':'Pesquisar termos ou NCM na amostra',inputSchema:{type:'object',properties:{q:{type:'string',minLength:1,maxLength:160}},required:['q'],additionalProperties:false}}))
export default {async fetch(req,env){
  if(new URL(req.url).pathname!='/mcp') return new Response('FiscalBR MCP • demo',{status:404})
  if(!env.MCP_TOKEN || env.MCP_TOKEN.length<32) return new Response(null,{status:503})
  if(req.headers.get('Authorization')!=='Bearer '+env.MCP_TOKEN) return new Response(null,{status:401})
  if(req.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST'}})
  const msg=await req.json().catch(()=>null)
  const {id=null,method,params}=msg??{}
  const send=body=>Response.json({jsonrpc:'2.0',id,...body})
  const fail=(code,message)=>send({error:{code,message}})
  if(msg?.jsonrpc!=='2.0'||typeof method!=='string')return fail(-32600,'Invalid request')
  if(!('id' in msg))return new Response(null,{status:202})
  if(method==='initialize')return send({result:{protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'fiscal-br-mcp',version:'0.1.0'}}})
  if(method==='ping')return send({result:{}})
  if(method==='tools/list')return send({result:{tools}})
  if(method!=='tools/call')return fail(-32601,'Method not found')
  const q=params?.arguments?.q
  if(!tools.some(t=>t.name===params?.name)||typeof q!=='string'||!q.trim()||q.length>160)return fail(-32602,'Invalid params')
  const tokens=q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/(\d)\.(?=\d)/g,'$1').match(/[a-z0-9]+/g)??[]
  const lists=tokens.map(t=>Object.hasOwn(data.index,t)?data.index[t]:[])
  const value=params.name==='ler'?(Object.hasOwn(data.docs,q)?data.docs[q]:null):
    (lists[0]??[]).filter(k=>lists.every(l=>l.includes(k))).slice(0,20)
  const text=JSON.stringify({aviso:'Demonstração sem validação fiscal',ufPadrao:env.UF_PADRAO,dados:value})
  return send({result:{content:[{type:'text',text}],isError:value===null}})
}}
