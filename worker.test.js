import './build.js'
import {test} from 'bun:test'
import assert from 'node:assert/strict'
const {default:worker}=await import('./worker.js')
const token='x'.repeat(32)
const call=(name,q,auth=token)=>worker.fetch(new Request('https://example.org/mcp',{method:'POST',headers:{Authorization:'Bearer '+auth},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:{q}}})}),{MCP_TOKEN:token,UF_PADRAO:'RO'})
const read=async (...args)=>JSON.parse((await (await call(...args)).json()).result.content[0].text).dados
test('autenticação',async()=>assert.equal((await call('ler','fontes','bad')).status,401))
test('índice',async()=>assert.deepEqual(await read('buscar','3815.12.10'),['catalisadores']))
test('links',async()=>assert.deepEqual((await read('ler','fontes')).backlinks,['catalisadores']))
test('negociação e ferramentas MCP',async()=>{
 for(const method of ['initialize','tools/list']){
  const req=new Request('https://example.org/mcp',{method:'POST',headers:{Authorization:'Bearer '+token},body:JSON.stringify({id:2,jsonrpc:'2.0',method,params:{protocolVersion:'2025-06-18'}})})
  const {result}=await (await worker.fetch(req,{MCP_TOKEN:token})).json()
  if(method==='initialize')assert.equal(result.protocolVersion,'2025-06-18')
  else assert.deepEqual(result.tools.map(t=>t.name),['buscar','ler'])
 }
})
