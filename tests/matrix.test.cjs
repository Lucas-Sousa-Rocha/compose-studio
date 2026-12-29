'use strict';
const C=require(require('node:path').join(__dirname,'..',process.env.COMPOSE_STUDIO_TEST_TARGET||'dist','core.js')),assert=require('node:assert/strict'),fs=require('node:fs');
const types=Object.keys(C.TYPES);
const original=['postgres','mysql','sqlserver','redis','pgadmin','adminer','mariadb','mongo','nginx','rabbitmq','custom'];
const create=(ts)=>{const p={project:'quantumpdv',network:'quantum-network',services:[]};for(const t of ts){const s=C.make(t,p.services,p.project);p.services.push(s);if(t==='sqlserver')s.eula=true;if(t==='custom'){s.image='registry.example.com:5000/equipe/app:V1.0';s.env='CONFIG=valor: # texto\nDOLLAR=x$y\nEMPTY=';s.command='echo\nhello world';}if(t==='adminer'){s.target=p.services.find(x=>['postgres','mysql','mariadb'].includes(x.type))?.id||'';}}return p;};
const cases=[];
function good(label,p){assert.deepEqual(C.validate(p),[],label);const yaml=C.build(p),masked=C.build(p,true);for(const s of p.services){for(const pass of [s.password,s.rootPassword])assert(!masked.includes(pass),label+' leaked password');}cases.push({label,yaml,expected:p.services.map(s=>({name:s.name,image:s.image,container:s.container?p.project+"-"+s.name:null,restart:s.restart,gpus:!!(C.TYPES[s.type].gpu&&s.gpus),hostPort:s.hostPort,port:s.port,publish:s.publish,bind:s.bind,extraPorts:s.publish?C.parseExtraPorts(s).ports:[],volume:s.persist?s.volume:null,mount:s.mount,dependencies:[...new Set([...s.deps,...(['adminer','open-webui'].includes(s.type)&&s.target?[s.target]:[])])].map(id=>p.services.find(x=>x.id===id).name) })),network:p.network,project:p.project});}
let rejected=0;
function bad(label,types,change,message){const p=create(types);change(p,p.services[0]);assert(C.validate(p).some(e=>e.includes(message)),label+': '+C.validate(p));rejected++;}
for(let bits=1;bits<2**original.length;bits++){const ts=original.filter((_,i)=>bits&(1<<i));good('combo-'+bits,create(ts))}
for(let i=0;i<types.length;i++)for(let j=i+1;j<types.length;j++)if(!original.includes(types[i])||!original.includes(types[j]))good('pair-'+types[i]+'-'+types[j],create([types[i],types[j]]));
good('all-catalog',create(types));
for(const t of types)if(!original.includes(t))good('single-'+t,create([t]));
for(const t of types){
 let p=create([t,t]);good('duplicated-'+t,p);
 p=create([t]);Object.assign(p.services[0],{publish:false,persist:false,restart:'no',container:true});good('internal-'+t,p);
 p=create([t]);Object.assign(p.services[0],{publish:true,bind:C.TYPES[t].localOnly?'127.0.0.1':'all',hostPort:'65535',container:true,restart:'always'});good('published-'+t,p);
}
// Exhaust every restart x publish x persist x explicit-container switch for every type.
for(const t of types){
 for(const restart of ['unless-stopped','always','on-failure','no']){
  for(let flags=0;flags<8;flags++){
   const p=create([t]),s=p.services[0];
   Object.assign(s,{restart,publish:!!(flags&1),persist:!!(flags&2),container:!!(flags&4)});
   s.bind='127.0.0.1';s.hostPort='32000';s.extraPorts='32001:1234/tcp\n32001:1234/udp';
   if(s.persist){s.volume='dados-teste';s.mount='/opt/app/data'}
   good('switches-'+t+'-'+restart+'-'+flags,p);
  }
 }
 const p=create([t]),s=p.services[0];s.publish=true;
 s.bind=C.TYPES[t].localOnly?'127.0.0.1':'all';
 s.hostPort='1';s.extraPorts='65535:65535/udp';
 s.env+=(s.env?'\n':'')+'QA_TEXT=Olá: $USER # teste\nQA_EMPTY=';
 if(t==='custom'||(C.TYPES[t].generic&&!C.TYPES[t].redisLike))s.command='echo\nhello $WORLD';
 good('advanced-'+t,p);
}
for(const t of ['redis','valkey']){
 for(const auth of [true,false])for(const appendonly of [true,false])for(const publish of [true,false]){
  const p=create([t]);Object.assign(p.services[0],{auth,appendonly,publish,bind:'127.0.0.1'});
  good('cache-'+t+'-'+auth+'-'+appendonly+'-'+publish,p)
 }
}
for(const edition of ['Developer','Express','Standard','Enterprise']){
 const p=create(['sqlserver']);p.services[0].edition=edition;good('sql-edition-'+edition,p)
}
for(const t of types.filter(t=>C.TYPES[t].gpu)){
 for(const gpus of [true,false]){const p=create([t]);p.services[0].gpus=gpus;good('gpu-'+t+'-'+gpus,p)}
}
for(const ts of [['postgres','pgadmin','redis'],['mysql','adminer'],['sqlserver'],['ollama','open-webui']]){
 const p=create(ts);if(ts.includes('pgadmin'))p.services[1].deps=[p.services[0].id];
 if(ts.includes('open-webui')){p.services[0].publish=false;p.services[1].target=p.services[0].id}
 good('preset-'+ts.join('-'),p);
}
let p=create(['postgres','redis','pgadmin','custom']);p.services[2].deps=[p.services[0].id];p.services[3].deps=[p.services[1].id,p.services[0].id];p.services[0].password='Aa1! $ : # " \\ café \u0085\u2028\u2029';p.services[3].env='TEXT=sim: # não\nUNICODE=a\u0085b\u2028c\u2029d\nDOLLAR=${X} $$\nEMPTY=';
good('literal-credentials',p);assert(C.build(p).includes('\\u0085'));assert(C.build(p).includes('$${X} $$$$'));
p=create(['redis']);p.services[0].auth=false;p.services[0].appendonly=false;good('redis-local-without-auth',p);
p=create(['postgres']);p.services[0].image='postgres:18';p.services[0].mount='/var/lib/postgresql';good('postgres-18',p);
p=create(['custom']);p.services[0].image='alpine@sha256:'+'a'.repeat(64);good('digest-image',p);
p=create(['custom']);p.services[0].image='[::1]:5000/tools/my_app:v1';good('ipv6-registry',p);
bad('empty',[],()=>{},'Adicione pelo menos');
bad('bad project',['postgres'],p=>p.project='Nome Projeto','Nome do projeto');
bad('bad network',['postgres'],p=>p.network='a/b','Nome de rede');
bad('duplicate name',['postgres','redis'],p=>p.services[1].name=p.services[0].name,'nome duplicado');
bad('bad service',['postgres'],(_,s)=>s.name='service/path','nome de serviço inválido');
bad('empty image',['custom'],(_,s)=>s.image='','imagem Docker');
for(const image of ['https://foo','foo:','UPPERCASE:1','foo@sha256:1234','foo!!','foo//bar','foo/Bar','registry.io:5000/'])bad('image '+image,['custom'],(_,s)=>s.image=image,'imagem Docker');
for(const port of ['0','65536','1.5','8e3','-2',''])bad('port '+port,['postgres'],(_,s)=>s.hostPort=port,'portas devem');
bad('duplicate port',['postgres','redis'],p=>p.services[1].hostPort=p.services[0].hostPort,'porta do computador já usada');
bad('bad internal port',['custom'],(_,s)=>s.port='65536','portas devem');
bad('bad volume',['postgres'],(_,s)=>s.volume='a:b','volume ou caminho');
bad('bad mount',['postgres'],(_,s)=>s.mount='relative','volume ou caminho');
bad('duplicate volume',['postgres','redis'],p=>p.services[1].volume=p.services[0].volume,'nome de volume duplicado');
bad('no user',['postgres'],(_,s)=>s.username=' ','informe o usuário');
bad('no database',['mysql'],(_,s)=>s.database='','informe o banco');
bad('root user',['mysql'],(_,s)=>s.username='root','diferente de root');
bad('root password',['mariadb'],(_,s)=>s.rootPassword='','senha root');
bad('bad email',['pgadmin'],(_,s)=>s.username='invalido','e-mail válido');
for(const t of ['postgres','mysql','sqlserver','redis','pgadmin','mariadb','mongo','rabbitmq'])bad('empty password '+t,[t],(_,s)=>s.password='','informe uma senha');
bad('invalid SQL license',['sqlserver'],(_,s)=>s.eula=false,'licença');
bad('weak SA',['sqlserver'],(_,s)=>s.password='12345678','classes');
bad('long SA',['sqlserver'],(_,s)=>s.password='Aa1!'.repeat(33),'128');
bad('Redis whitespace',['redis'],(_,s)=>s.password='x y','senha Redis');
bad('Redis option-like password',['redis'],(_,s)=>s.password='--port','senha Redis');
bad('Redis stdin-like password',['redis'],(_,s)=>s.password='-','senha Redis');
bad('Redis public without password',['redis'],(_,s)=>{s.auth=false;s.bind='all'},'ative autenticação');
bad('postgres 18 obsolete volume',['postgres'],(_,s)=>s.image='postgres:18','PostgreSQL 18');
bad('env no equals',['postgres'],(_,s)=>s.env='INVALID','Variável inválida');
bad('env duplicate',['custom'],(_,s)=>s.env='A=1\nA=2','Variável duplicada');
bad('env override',['postgres'],(_,s)=>s.env='POSTGRES_PASSWORD=overwritten','deve ser ajustada');
bad('env NUL',['custom'],(_,s)=>s.env='A=\0','NUL');
bad('extra duplicate primary',['neo4j'],(_,s)=>s.extraPorts=s.hostPort+':1234','porta do computador já usada');
bad('extra duplicate service',['neo4j','redis'],p=>p.services[0].extraPorts=p.services[1].hostPort+':1234','porta do computador já usada');
bad('extra invalid',['neo4j'],(_,s)=>s.extraPorts='9000:65536','porta adicional inválida');
bad('extra protocol invalid',['neo4j'],(_,s)=>s.extraPorts='9000:9000/sctp','porta adicional inválida');
bad('local only',['memcached'],(_,s)=>s.bind='all','não deve ser publicado');
bad('Valkey password',['valkey'],(_,s)=>s.password='','informe uma senha');
bad('Valkey unauth public',['valkey'],(_,s)=>{s.auth=false;s.bind='all'},'ative autenticação');
bad('Grafana password',['grafana'],(_,s)=>s.password='','informe uma senha');
bad('Neo4j short password',['neo4j'],(_,s)=>s.password='short','ao menos 8');
bad('InfluxDB token',['influxdb'],(_,s)=>s.rootPassword='','token administrativo');
bad('managed env override',['grafana'],(_,s)=>s.env='GF_SECURITY_ADMIN_PASSWORD=123','deve ser ajustada');
p=create(['neo4j','custom']);p.services[1].extraPorts='9000:9000/udp\n9000:9000/tcp';good('multi-protocol ports',p);
p=create(['grafana','neo4j','influxdb','valkey','rustfs','n8n']);const output=C.build(p),masked=C.build(p,true);
for(const key of ['GF_SECURITY_ADMIN_PASSWORD','NEO4J_AUTH','DOCKER_INFLUXDB_INIT_ADMIN_TOKEN','valkey-server','RUSTFS_SECRET_KEY','N8N_ENCRYPTION_KEY'])assert(output.includes(key),key);
for(const s of p.services)assert(!masked.includes(s.password)&&!masked.includes(s.rootPassword));
good('new credentials',p);
p=create(['ollama','open-webui']);p.services[0].publish=false;p.services[1].target=p.services[0].id;
assert(C.build(p).includes('"OLLAMA_BASE_URL": "http://ollama:11434"'));assert(C.build(p).includes('WEBUI_SECRET_KEY'));good('ollama-webui',p);
p.services[0].name='modelos-locais';assert(C.build(p).includes('http://modelos-locais:11434'));good('renamed-ollama-webui',p);
bad('open-webui wrong provider',['open-webui','postgres'],(p,s)=>s.target=p.services[1].id,'Ollama válido');
bad('open-webui circular provider',['open-webui','ollama'],(p,s)=>{s.target=p.services[1].id;p.services[1].deps=[s.id]},'circulares');
bad('open-webui override',['open-webui','ollama'],(p,s)=>{s.target=p.services[1].id;s.env='OLLAMA_BASE_URL=http://foo:11434'},'conexão Ollama');
bad('LiteLLM key prefix',['litellm'],(_,s)=>s.password='Invalid1234567890','começar com sk-');
assert.equal(Object.values(C.TYPES).filter(t=>t.category==='ai').length,12);
p=create(['invokeai','ollama']);assert(C.build(p).includes('gpus: all'));p.services[0].gpus=false;p.services[1].gpus=true;good('gpu-ollama',p);assert.equal(C.build(p).split('gpus: all').length,2);
bad('cycle direct',['redis','postgres'],p=>{p.services[0].deps=[p.services[1].id];p.services[1].deps=[p.services[0].id]},'circulares');
bad('cycle indirect',['redis','postgres','custom'],p=>{let s=p.services;s[0].deps=[s[1].id];s[1].deps=[s[2].id];s[2].deps=[s[0].id]},'circulares');
bad('cycle adminer target',['postgres','adminer'],p=>p.services[0].deps=[p.services[1].id],'circulares');
fs.writeFileSync(process.argv[2]||require('node:path').join(require('node:os').tmpdir(),'compose-studio-matrix.ndjson'),cases.map(x=>JSON.stringify(x)).join('\n')+'\n');
console.log(JSON.stringify({valid:cases.length,invalid:rejected,subsets:2**original.length-1,catalog_types:types.length}));
