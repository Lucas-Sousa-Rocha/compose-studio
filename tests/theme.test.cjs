'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const script=fs.readFileSync(require('node:path').join(__dirname,'..',process.env.COMPOSE_STUDIO_TEST_TARGET||'dist','theme.js'),'utf8');
function run({stored=null,systemDark=false,blocked=false}={}){
 const storage=new Map(stored===null?[]:[['compose-studio.theme',stored]]);
 const listeners={};let domReady=false;
 const buttons=['light','dark'].map(theme=>({dataset:{themeChoice:theme},attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){this[k]=fn}}));
 const document={documentElement:{dataset:{}},addEventListener(k,fn){listeners[k]=fn},querySelectorAll(){return domReady?buttons:[]}};
 const media={matches:systemDark,addEventListener(k,fn){listeners[k]=fn}};
 const localStorage={getItem(key){if(blocked)throw Error('blocked');return storage.get(key)},setItem(k,v){if(blocked)throw Error('blocked');storage.set(k,v)}};
 vm.runInNewContext(script,{document,window:{matchMedia:()=>media},localStorage});
 domReady=true;listeners.DOMContentLoaded();
 return {theme:()=>document.documentElement.dataset.theme,buttons,storage,changeSystem:matches=>listeners.change({matches})}
}
for(const systemDark of [true,false]){
 const x=run({systemDark});
 assert.equal(x.theme(),systemDark?'dark':'light');
 x.changeSystem(!systemDark);assert.equal(x.theme(),systemDark?'light':'dark');
 x.buttons[0].click();assert.equal(x.buttons[0].attrs['aria-pressed'],'true');
 assert.equal(x.buttons[1].attrs['aria-pressed'],'false');assert.equal(x.theme(),'light');
 x.changeSystem(true);assert.equal(x.theme(),'light');assert.equal(x.storage.get('compose-studio.theme'),'light');
 x.buttons[1].click();assert.equal(x.theme(),'dark');assert.equal(x.storage.get('compose-studio.theme'),'dark');
 assert.deepEqual([...x.storage.keys()],['compose-studio.theme']);
}
assert.equal(run({stored:'dark',systemDark:false}).theme(),'dark');
assert.equal(run({stored:'light',systemDark:true}).theme(),'light');
assert.equal(run({stored:'bad',systemDark:true}).theme(),'dark');
const blocked=run({blocked:true});blocked.buttons[1].click();assert.equal(blocked.theme(),'dark');
console.log('Theme checks passed (system, saved preference, invalid preference, blocked storage and accessible state)');
