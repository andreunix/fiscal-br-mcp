"""Rebuild an offline catalogue. No database or credentials required."""
import argparse, datetime, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import openpyxl

SOURCES={
 'ufs.json':'https://servicodados.ibge.gov.br/api/v1/localidades/estados',
 'ncm.json':'https://portalunico.siscomex.gov.br/classif/api/publico/nomenclatura/download/json?perfil=PUBLICO',
 'tipi.xlsx':'https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/legislacao/documentos-e-arquivos/tipi.xlsx',
 'trib.html':'https://dfe-portal.svrs.rs.gov.br/DFE/ClassificacaoTributaria',
 'cest.html':'https://www.confaz.fazenda.gov.br/legislacao/convenios/2018/CV142_18'
}
def download(pair):
    name,url=pair
    subprocess.run(['curl','-fsSL','--proto','=https','--retry','2','--max-time','240','--max-filesize','50000000',url,'-o',str(folder/name)],check=True)
def read(name):
    return json.loads((folder/name).read_text(encoding='utf-8-sig'))
def require(test,msg):
    if not test: raise ValueError(msg)
def write(path,data):
    tmp=path.with_suffix('.tmp')
    tmp.write_text(data,encoding='utf8')
    os.replace(tmp,path)
def dumps(data):
    return json.dumps(data,ensure_ascii=False,separators=(',',':'),allow_nan=False).replace('<',r'\u003c')
def row(group,uf,code,title,source,date,extra,prefixes=None):
    rows.append([group,uf,str(code),str(title),source,date,extra,prefixes or []])
def curated(d):
    fiscal=d['data/fiscal-uf.json']
    profiles={x['uf']:x for x in fiscal['ufs']}
    require(set(profiles)==set(states),'UF ausente')
    for uf in states:
        a=d[f'data/uf/{uf}/icms-st.json']
        b=d[f'data/uf/{uf}/beneficios.json']
        require(uf==a['uf']==b['uf'],'UF divergente')
        x=profiles[uf]
        row('Perfil',uf,uf,x['nome'],x['sefaz']['url'],fiscal['verificadoEm'],dict(x,resumoST=a.get('resumo'),segmentos=a.get('segmentos'),cbenef=b.get('cbenef'),notas=b.get('notas')))
        for obj,key,category in [(a,'itens','ICMS-ST'),(a,'regras','Regras'),(b,'beneficios','Benefícios')]:
            for item in obj[key]:
                src=obj['fontes'].get(item.get('fonte'),{})
                extra=dict(item,referencia=src.get('titulo'))
                codes=item.get('ncm') or []
                row(category,uf,item.get('cest') or item.get('dispositivo') or item.get('id'),item.get('descricao') or item.get('texto'),src.get('url'),obj.get('verificadoEm'),extra,codes if isinstance(codes,list) else [codes])
        for kind,obj in [('ST',a),('Benefícios',b)]:
            for k,v in obj['fontes'].items():
                row('Fontes',uf,kind,v['titulo'],v.get('url'),v.get('consultadoEm'),v)
    for v in fiscal['fontes'].values():
        row('Fontes',v.get('uf') or 'BR',v.get('orgao'),v['titulo'],v.get('url'),v.get('consultadoEm'),v)
    for k in ['interestadual','combustiveis','reforma']:
        row('Perfil','BR','BR',k.capitalize(),None,fiscal['verificadoEm'],fiscal[k])
    c=d['data/cest-seed.json']
    for x in c['items']:
        row('CEST','BR',x['code'],x['description'],c['sourceUrl'],c['generatedAt'][:10],{k:v for k,v in x.items() if k!='searchText'},x['ncmPrefixes'])
    p=d['data/pis-cofins-monofasico.json']
    for x in p['regras']+p['grupos']:
        row('PIS/COFINS','BR',x['id'],x.get('descricao') or x.get('texto'),p['fontes'].get(x['fonte'],{}).get('url'),p.get('verificadoEm'),x,[i['codigo'] for i in x.get('ncm',[])])
def build():
    raw=read('ufs.json')
    states.update(sorted((u['sigla'],u['nome']) for u in raw))
    require(len(states)==27,'IBGE incompleto')
    for u in raw:
        row('UF',u['sigla'],u['sigla'],u['nome'],SOURCES['ufs.json'],None,u)
    n=read('ncm.json')
    require(len(n['Nomenclaturas'])>10000,'NCM incompleta')
    for x in n['Nomenclaturas']:
        row('NCM','BR',x['Codigo'],x['Descricao'],SOURCES['ncm.json'],n['Data_Ultima_Atualizacao_NCM'],x)
    w=openpyxl.load_workbook(folder/'tipi.xlsx',read_only=True,data_only=True)
    for code,ex,desc,rate,*_ in w.active.values:
        if re.fullmatch(r'\d{4}\.\d{2}\.\d{2}',str(code)) and rate not in ['',None]:
            row('TIPI','BR',code,desc,SOURCES['tipi.xlsx'],None,{'Ex':ex,'Alíquota (%) conforme planilha':rate})
    w.close()
    require(sum(r[0]=='TIPI' for r in rows)>9000,'Revisar formato TIPI')
    s=(folder/'trib.html').read_text(encoding='utf8')
    data=json.JSONDecoder().raw_decode(re.split(r'var\s+dadosOriginais\s*=\s*',s,1)[1])[0]
    for c in data:
        for x in c['ClassificacoesTributarias']:
            row('cClassTrib','BR',x['CodClassTrib'],x['NomeClassTrib'],SOURCES['trib.html'],x.get('DthPublicacao'),{k:x.get(k) for k in ['Cst','DthIniVig','DthFimVig','TipoAliq','TexUrlLegislacao']})
    require(sum(r[0]=='cClassTrib' for r in rows)>100,'Classificações incompletas')
    if args.curated: curated(json.loads(args.curated.read_text()))
    manifest={}
    for name,url in SOURCES.items():
        path=folder/name
        manifest[name]={'url':url,'sha256':hashlib.sha256(path.read_bytes()).hexdigest() if path.exists() else None,'status':'revisão manual' if name=='cest.html' else 'processado'}
    payload=dumps(dict(states=states,rows=rows,sources=manifest,generated=datetime.datetime.now(datetime.timezone.utc).isoformat()))
    out=args.output
    out.mkdir(parents=True,exist_ok=True)
    template=Path(__file__).with_name('preview.html').read_text()
    write(out/'catalog.json',payload)
    write(out/'FiscalBR.html',template.replace('/*DATA*/null',payload))
    from collections import Counter
    print(Counter(r[0] for r in rows))
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--raw',type=Path,help='Reprocessar fontes locais')
    ap.add_argument('--curated',type=Path,help='JSON revisado opcional')
    ap.add_argument('--output',type=Path,default=Path('out'))
    args=ap.parse_args()
    states,rows={},[]
    with tempfile.TemporaryDirectory() as td:
        folder=args.raw or Path(td)
        if not args.raw:
            with ThreadPoolExecutor(4) as pool:
                list(pool.map(download,list(SOURCES.items())[:4]))
            try: download(('cest.html',SOURCES['cest.html']))
            except subprocess.CalledProcessError:
                (folder/'cest.html').unlink(missing_ok=True)
                print('CONFAZ indisponível. Revisar CEST antes de publicar.')
            else:
                args.output.mkdir(parents=True,exist_ok=True)
                (args.output/'cest-review.txt').write_bytes((folder/'cest.html').read_bytes())
        build()
