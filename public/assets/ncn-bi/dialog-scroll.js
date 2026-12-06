(function(){
'use strict';
let last=null;
function viewport(){const height=window.visualViewport?.height||window.innerHeight;document.documentElement.style.setProperty('--ncn-dialog-viewport',Math.max(1,Math.floor(height))+'px');}
function sync(){
 const open=!!document.querySelector('dialog[open]');viewport();
 if(open===last)return;last=open;
 if(parent!==window)parent.postMessage({type:'NCN_BI_DIALOG_STATE',open},location.origin);
}
new MutationObserver(sync).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
window.addEventListener('resize',viewport);window.visualViewport?.addEventListener('resize',viewport);
window.addEventListener('pageshow',()=>{last=null;sync();});
window.addEventListener('message',event=>{if(parent!==window&&event.source===parent&&event.origin===location.origin&&event.data?.type==='NCN_BI_DIALOG_QUERY'){last=null;sync();}});
document.addEventListener('close',sync,true);document.addEventListener('cancel',()=>queueMicrotask(sync),true);
sync();
})();
