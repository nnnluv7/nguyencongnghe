// Keep a child dialog above the site's fixed navigation without reparenting
// the iframe: moving an iframe through the DOM would reset its live report.
export function mountBIFrame({host,doc=document,win=window}){
 const frame=host.querySelector('#ncn-business-frame');if(!frame)return {destroy(){}};
 let active=false,popover=false,previousPopover=null;
 const root=doc.documentElement;
 function viewport(){
  if(!active)return;
  const height=win.visualViewport?.height||win.innerHeight;
  frame.style.setProperty('--ncn-bi-viewport-height',Math.max(1,Math.floor(height))+'px');
 }
 function close(){
  if(!active)return;active=false;
  if(popover){try{frame.hidePopover();}catch{}popover=false;}
  if(previousPopover===null)frame.removeAttribute('popover');else frame.setAttribute('popover',previousPopover);
  frame.removeAttribute('data-ncn-dialog-active');frame.style.removeProperty('--ncn-bi-viewport-height');
  root.classList.remove('ncn-bi-dialog-active');
 }
 function open(){
  if(active)return;active=true;previousPopover=frame.getAttribute('popover');
  frame.setAttribute('data-ncn-dialog-active','true');root.classList.add('ncn-bi-dialog-active');viewport();
  // Popover puts the existing iframe into the parent's top layer. Its child
  // document and selected/uploaded files remain intact.
  if(typeof frame.showPopover==='function')try{frame.setAttribute('popover','manual');frame.showPopover();popover=true;}catch{if(previousPopover===null)frame.removeAttribute('popover');}
 }
 function message(event){
  if(event.origin!==win.location.origin||event.source!==frame.contentWindow||event.data?.type!=='NCN_BI_DIALOG_STATE'||typeof event.data.open!=='boolean')return;
  if(event.data.open)open();else close();
 }
 const query=()=>frame.contentWindow?.postMessage({type:'NCN_BI_DIALOG_QUERY'},win.location.origin);
 const unload=()=>{close();query();};
 win.addEventListener('message',message);win.addEventListener('resize',viewport);win.visualViewport?.addEventListener('resize',viewport);frame.addEventListener('load',unload);
 query();
 return {destroy(){close();win.removeEventListener('message',message);win.removeEventListener('resize',viewport);win.visualViewport?.removeEventListener('resize',viewport);frame.removeEventListener('load',unload);}};
}
