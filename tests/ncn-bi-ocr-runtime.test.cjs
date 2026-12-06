const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../public/assets/ncn-bi/ocr-runtime.js');
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
function documentFixture(){const doc=new EventTarget();doc.visibilityState='visible';doc.visibility=value=>{doc.visibilityState=value;doc.dispatchEvent(new Event('visibilitychange'));};return doc;}
function lockFixture(){const lock=new EventTarget();lock.released=false;lock.count=0;lock.release=async()=>{lock.released=true;lock.count++;lock.dispatchEvent(new Event('release'));};return lock;}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('OCR URLs follow the report base even inside a Netlify function iframe',()=>{
 const page='https://nguyencongnghe.com/.netlify/functions/ncn-bi?route=page';
 const base=new URL('/assets/ncn-bi/',page).href;
 const urls=R.resources(base);
 assert.equal(urls.workerPath,'https://nguyencongnghe.com/assets/ncn-bi/ocr/worker.min.js');
 assert.equal(urls.corePath,'https://nguyencongnghe.com/assets/ncn-bi/ocr/core/');
 assert.equal(urls.langPath,'https://nguyencongnghe.com/assets/ncn-bi/ocr/lang/');
 assert.equal(R.resources('https://private.example/reports/').script,'https://private.example/reports/ocr/tesseract.min.js');
});
test('wake lock is held only while reading, released when hidden and reacquired on return',async()=>{
 const doc=documentFixture(),locks=[],states=[];
 const awake=R.screenAwake({doc,nav:{wakeLock:{request:async type=>{assert.equal(type,'screen');const lock=lockFixture();locks.push(lock);return lock;}}},onStatus:state=>states.push(state)});
 await awake.start();assert.equal(locks.length,1);assert.equal(locks[0].released,false);assert.equal(states.at(-1),'held');
 doc.visibility('hidden');await tick();assert.equal(locks[0].count,1);assert.equal(states.at(-1),'paused');
 doc.visibility('visible');await tick();assert.equal(locks.length,2);assert.equal(states.at(-1),'held');
 await awake.stop();assert.equal(locks[1].count,1);assert.equal(states.at(-1),'off');
 doc.visibility('hidden');doc.visibility('visible');await tick();assert.equal(locks.length,2);
});
test('late wake request is released after stop and cannot change the finished status',async()=>{
 const doc=documentFixture(),d=deferred(),lock=lockFixture(),states=[];
 const awake=R.screenAwake({doc,nav:{wakeLock:{request:()=>d.promise}},onStatus:state=>states.push(state)});
 const pending=awake.start();await awake.stop();d.resolve(lock);await pending;
 assert.equal(lock.count,1);assert.equal(states.at(-1),'off');
});
test('denied and unsupported wake lock do not block reading',async()=>{
 for(const nav of [{},{wakeLock:{request:()=>Promise.reject(Error('NotAllowedError'))}}]){
  const states=[],awake=R.screenAwake({doc:documentFixture(),nav,onStatus:state=>states.push(state)});
  await awake.start();assert.ok(['unsupported','unavailable'].includes(states.at(-1)));await awake.stop();
 }
});
test('cancel during worker startup returns immediately and terminates a late worker',async()=>{
 const d=deferred();let terminated=0,stopped=0;
 const session=R.session({awake:{start(){},stop(){stopped++;}}});session.start();
 const starting=session.adopt(d.promise);const rejected=assert.rejects(starting,{name:'AbortError'});
 await session.cancel();await rejected;d.resolve({terminate:async()=>{terminated++;}});await tick();
 assert.equal(terminated,1);assert.equal(stopped,1);await session.dispose();assert.equal(stopped,1);
});
test('startup timeout and failed operation preserve cleanup and permit a new session',async()=>{
 let stopped=0,terminated=0;const d=deferred();
 const session=R.session({awake:{start(){},stop(){stopped++;}}});
 await assert.rejects(session.adopt(d.promise,5),{name:'TimeoutError'});await session.dispose();
 d.resolve({terminate:async()=>{terminated++;}});await tick();assert.equal(terminated,1);assert.equal(stopped,1);
 const retry=R.session({awake:{start(){},stop(){stopped++;}}});
 await retry.adopt(Promise.resolve({terminate:async()=>{terminated++;}}));
 await assert.rejects(retry.wait(Promise.reject(Error('Failed to read'))),/Failed to read/);await retry.dispose();
 assert.equal(terminated,2);assert.equal(stopped,2);
});
test('cancelling active recognition rejects its wait even if Tesseract never answers',async()=>{
 let stopped=0;const session=R.session({awake:{start(){},stop(){stopped++;}}});
 const pending=session.wait(new Promise(()=>{})),rejected=assert.rejects(pending,{name:'AbortError'});
 await session.cancel();await rejected;assert.equal(stopped,1);
});
