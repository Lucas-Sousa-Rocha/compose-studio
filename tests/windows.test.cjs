'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),C=require(require('node:path').join(__dirname,'..',process.env.COMPOSE_STUDIO_TEST_TARGET||'dist','core')),W=require(require('node:path').join(__dirname,'..',process.env.COMPOSE_STUDIO_TEST_TARGET||'dist','windows'));
const path=require('node:path');
function assertExport(yaml){
 const script=W.script(yaml),cmd=W.command(yaml);
 const chunks=script.split('\r\n').filter(line=>line.startsWith('rem CS64:')).map(line=>line.slice(9));
 assert.equal(Buffer.from(chunks.join(''),'base64').toString('utf8'),yaml);
 assert(script.includes('[IO.FileMode]::CreateNew'));
 assert(script.includes('if errorlevel 1 exit /b 1'));
 assert(script.indexOf('docker compose -f docker-compose.yml config --quiet')<script.indexOf('docker compose -f docker-compose.yml up -d'));
 assert(script.indexOf('exit /b %errorlevel%')<script.indexOf('\r\nrem CS64:'));
 assert(script.split('\r\n').every(line=>line.length<8191));
 assert(/^[\x00-\x7f]+$/.test(script));
 if(cmd){
  assert(cmd.length<=W.MAX_CMD_LENGTH);
  const match=cmd.match(/\$encoded='([A-Za-z0-9+/=]*)'/);
  assert(match);
  assert.equal(Buffer.from(match[1],'base64').toString('utf8'),yaml);
  assert(cmd.includes('[IO.FileMode]::CreateNew'));
  assert(cmd.endsWith('&& docker compose -f docker-compose.yml config --quiet && docker compose -f docker-compose.yml up -d'));
  assert(!/[\r\n%!-\uFFFF]/.test(cmd),'CMD line must be literal and ASCII');
 }
 return !!cmd;
}
const p={project:'quantumpdv',network:'quantum-network',services:[]};
for(const type of ['postgres','redis','pgadmin','custom']){
 const s=C.make(type,p.services,p.project);
 p.services.push(s);
 if(type==='custom'){s.image='alpine:3';s.env='SPECIAL=Olá 💡 %PATH% ! ^ & | < > " \' \\ $HOME\nEMPTY=';s.command='echo\nOlá %PATH% ! ^ & | < > " \' $HOME';}
 if(type==='postgres')s.password='Aa1! $%PATH% | & " café';
 if(type==='pgadmin')s.deps=[p.services[0].id];
}
assert.deepEqual(C.validate(p),[]);
assert(assertExport(C.build(p))); // Windows command fits for ordinary project.
const long=C.build(p)+'# '+'🧪'.repeat(20000)+'\n';
assert(!assertExport(long));
const matrix=process.argv[2];
let count=0,oneLine=0;
if(matrix){for(const line of fs.readFileSync(matrix,'utf8').trim().split('\n')){const {yaml}=JSON.parse(line);oneLine+=assertExport(yaml)?1:0;count++}}
if(process.argv[3]){fs.mkdirSync(process.argv[3],{recursive:true});fs.writeFileSync(path.join(process.argv[3],'fixture.yml'),C.build(p));fs.writeFileSync(path.join(process.argv[3],'fixture.cmd'),W.script(C.build(p)));fs.writeFileSync(path.join(process.argv[3],'fixture-command.txt'),W.command(C.build(p)))}
console.log(JSON.stringify({matrixExports:count,copyableCommands:oneLine,scriptFallback:count-oneLine,specialCharacters:true,largeProject:true}));
