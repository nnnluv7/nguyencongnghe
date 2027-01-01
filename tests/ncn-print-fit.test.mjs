import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPaperFit} from '../public/assets/ncn-direct/fit.js';

function fixture({observer=true}={}){
 let zoom=1,width=640,size={w:297,h:210},writes=0,observed,serial=0;
 const queue=new Map(),events=new Map();
 const style=()=>new Proxy({},{set(object,key,value){writes++;object[key]=value;return true;}});
 const stage={style:style(),dataset:{},get clientWidth(){return width-(this.dataset.ncnZoomed==='true'?15:0);}};
 const canvas={style:style()},frame={style:style()};
 const win={ResizeObserver:class{constructor(fn){observed=fn;}observe(){}disconnect(){observed=null;}},
  requestAnimationFrame(fn){queue.set(++serial,fn);return serial;},cancelAnimationFrame(id){queue.delete(id);},
  addEventListener(type,fn){events.set(type,fn);},removeEventListener(type){events.delete(type);}};
 if(!observer)delete win.ResizeObserver;
 const fit=createPaperFit({stage,canvas,frame,getSize:()=>size,getZoom:()=>zoom,win});
 return {fit,stage,canvas,frame,queue,events,get writes(){return writes;},setZoom(value){zoom=value;},setWidth(value){width=value;},setSize(value){size=value;},notify(){observed?.();},paint(){const callbacks=[...queue.values()];queue.clear();callbacks.forEach(fn=>fn());}};
}
test('height-only resize feedback and repeated resize events do not rewrite paper styles',()=>{
 const f=fixture();f.fit.scale();const writes=f.writes,transform=f.frame.style.transform;
 for(let i=0;i<20;i++){f.notify();f.events.get('resize')();assert.equal(f.queue.size,1);f.paint();}
 assert.equal(f.writes,writes);assert.equal(f.frame.style.transform,transform);
});
test('zoom measures the new scrollbar mode and returning to fit uses the entire width immediately',()=>{
 const f=fixture();f.fit.scale();f.setZoom(1.25);f.fit.scale();
 assert.equal(f.canvas.style.width,'781.25px');
 f.setZoom(1);f.fit.scale();assert.equal(f.canvas.style.width,'640px');
 const writes=f.writes;f.notify();f.paint();assert.equal(f.writes,writes);
});
test('real width and paper orientation changes update once while zoom and input state stay independent',()=>{
 const f=fixture();f.setZoom(1.5);f.fit.scale();f.setWidth(480);f.notify();f.paint();
 assert.equal(f.canvas.style.width,'697.5px');
 f.setSize({w:210,h:297});f.fit.scale();assert.equal(f.stage.style.aspectRatio,'210/297');
 assert.equal(f.frame.style.width,210*96/25.4+'px');assert.equal(f.canvas.style.width,'697.5px');
});
test('hidden previews defer fitting and destroy cancels pending work',()=>{
 const f=fixture();f.setWidth(0);f.fit.scale();assert.equal(f.writes,0);
 f.setWidth(400);f.events.get('resize')();f.paint();assert.equal(f.canvas.style.width,'400px');
 f.notify();const writes=f.writes;f.fit.destroy();f.paint();f.fit.scale();
 assert.equal(f.queue.size,0);assert.equal(f.writes,writes);assert.equal(f.events.has('resize'),false);
});
test('window resizing remains available when ResizeObserver is missing',()=>{
 const f=fixture({observer:false});f.fit.scale();f.setWidth(360);f.events.get('resize')();f.paint();
 assert.equal(f.canvas.style.width,'360px');f.fit.destroy();
});
