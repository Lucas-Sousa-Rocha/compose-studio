const C=require(require('node:path').join(__dirname,'..',process.env.COMPOSE_STUDIO_TEST_TARGET||'dist','core.js')),assert=require('node:assert/strict'),fs=require('node:fs');
const p={project:'quantumpdv',network:'quantum-network',services:[]};
for(const type of Object.keys(C.TYPES)){const s=C.make(type,p.services,p.project);p.services.push(s);if(type==='sqlserver')s.eula=true;if(type==='custom'){s.image='alpine:3';s.env='DOLLAR=x$y\nQUOTE=a"b: c #d';s.command='echo\nhello world';s.deps=[p.services[0].id]}}
assert.deepEqual(C.validate(p),[]);
const actual=C.build(p);assert(actual.includes('x$$y'));assert(actual.includes('hello world'));assert(!C.build(p,true).includes(p.services[0].password));assert(actual.includes(p.services[0].password));
fs.writeFileSync(require('node:path').join(require('node:os').tmpdir(),'compose-studio-test.yml'),actual);
const sql=p.services.find(s=>s.type==='sqlserver');sql.eula=false;assert(C.validate(p).some(s=>s.includes('licença')));sql.eula=true;
const old=p.services[1].hostPort;p.services[1].hostPort=p.services[0].hostPort;assert(C.validate(p).some(s=>s.includes('porta do computador já usada')));p.services[1].hostPort=old;
p.services[0].deps=[p.services[1].id];p.services[1].deps=[p.services[0].id];assert(C.validate(p).some(s=>s.includes('circulares')));p.services[0].deps=[];p.services[1].deps=[];
assert.deepEqual(C.validate(p),[]);
console.log('Core checks passed');
