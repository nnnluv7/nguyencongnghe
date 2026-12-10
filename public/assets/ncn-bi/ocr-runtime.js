/* OCR resources and the lifetime of one reading session. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.NCNOCRRuntime=api;
})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  function resources(baseURI){
    const url=path=>new URL(path,baseURI).href;
    return {script:url('ocr/tesseract.min.js'),workerPath:url('ocr/worker.min.js'),corePath:url('ocr/core/'),langPath:url('ocr/lang/')};
  }
  function abortError(){const error=new Error('Đã dừng đọc ảnh.');error.name='AbortError';return error;}
  function wait(task,{signal,timeout=120000,message='Đọc ảnh quá lâu. Hãy thử lại ảnh này.'}={}){
    return new Promise((resolve,reject)=>{
      let finished=false;
      const finish=(fn,value)=>{if(finished)return;finished=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);fn(value);};
      const abort=()=>finish(reject,abortError());
      const timer=setTimeout(()=>{const error=new Error(message);error.name='TimeoutError';finish(reject,error);},timeout);
      signal?.addEventListener('abort',abort,{once:true});
      Promise.resolve(task).then(value=>finish(resolve,value),error=>finish(reject,error instanceof Error?error:new Error(String(error))));
      if(signal?.aborted)abort();
    });
  }
  function screenAwake({doc=globalThis.document,nav=globalThis.navigator,onStatus=()=>{}}={}){
    let active=false,sentinel=null,pending=null,generation=0;
    const release=lock=>{try{return Promise.resolve(lock?.release()).catch(()=>{});}catch{return Promise.resolve();}};
    function drop(){generation++;pending=null;const lock=sentinel;sentinel=null;return release(lock);}
    function acquire(){
      if(!active)return Promise.resolve();
      if(doc.visibilityState!=='visible'){onStatus('paused','Giữ sáng tạm dừng khi trang bị ẩn.');return Promise.resolve();}
      if(!nav?.wakeLock?.request){onStatus('unsupported','Trình duyệt này không hỗ trợ giữ sáng tự động.');return Promise.resolve();}
      if(sentinel&&!sentinel.released||pending)return pending||Promise.resolve();
      const ticket=generation;
      onStatus('requesting','Đang bật giữ sáng màn hình…');
      let request;
      try{request=nav.wakeLock.request('screen');}catch{onStatus('unavailable','Trình duyệt chưa cho giữ sáng. Giữ trang mở trong lúc đọc.');return Promise.resolve();}
      pending=Promise.resolve(request).then(async lock=>{
        if(!active||ticket!==generation||doc.visibilityState!=='visible'){await release(lock);return;}
        sentinel=lock;
        lock.addEventListener('release',()=>{
          if(sentinel!==lock)return;
          sentinel=null;
          if(active)onStatus('released','Thiết bị đã tắt chế độ giữ sáng. Quay lại trang để bật lại.');
        },{once:true});
        onStatus('held','Đang giữ màn hình sáng trong lúc đọc ảnh.');
      }).catch(()=>{
        if(active&&ticket===generation)onStatus('unavailable','Trình duyệt chưa cho giữ sáng. Giữ trang mở trong lúc đọc.');
      }).finally(()=>{if(ticket===generation)pending=null;});
      return pending;
    }
    function visibility(){
      if(!active)return;
      if(doc.visibilityState==='visible')void acquire();
      else{void drop();onStatus('paused','Giữ sáng tạm dừng khi trang bị ẩn.');}
    }
    function start(){if(active)return acquire();active=true;doc.addEventListener('visibilitychange',visibility);return acquire();}
    function stop(){active=false;doc.removeEventListener('visibilitychange',visibility);const done=drop();onStatus('off','Đã tắt giữ sáng màn hình.');return done;}
    return {start,stop};
  }
  function session({awake=screenAwake()}={}){
    const controller=new AbortController();
    let worker=null,closed=false;
    function check(){if(closed||controller.signal.aborted)throw abortError();}
    async function dispose(){if(closed)return;closed=true;controller.abort();const w=worker;worker=null;void awake.stop();try{await w?.terminate();}catch{}}
    function adopt(task,timeout=120000){
      // A worker may finish initializing after cancellation/timeout. Never keep it alive.
      const owned=Promise.resolve(task).then(async value=>{if(closed||controller.signal.aborted){try{await value.terminate();}catch{}throw abortError();}worker=value;return value;});
      return wait(owned,{signal:controller.signal,timeout,message:'Bộ đọc chưa khởi động được. Kiểm tra mạng rồi bấm đọc lại.'});
    }
    return {start(){void awake.start();},check,adopt,wait(task,timeout,message){check();return wait(task,{signal:controller.signal,timeout,message});},dispose,cancel:dispose};
  }
  return {startupLanguages:'vie+eng',textLanguages:'vie',layoutLanguages:'eng',numericLanguages:'eng',resources,wait,screenAwake,session};
});
