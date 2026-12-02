import {ensureSession,onAuthChange} from '../ncn-identity-client.js';
import {MANUAL_ENDPOINT,MANUAL_IMAGE,photoURL,fold,zipName,albumZIP} from './shared.js';

export async function prepareUpload(file,{doc=document,win=window}={}){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Chọn ảnh JPG, PNG hoặc WebP.');
 if(file.size>20*1024*1024)throw Error('Chọn ảnh nhỏ hơn 20 MB.');
 let source,url;
 try{
  if(win.createImageBitmap)source=await win.createImageBitmap(file);
  else{source=new win.Image();url=win.URL.createObjectURL(file);source.src=url;await source.decode();}
  if(!source.width||!source.height)throw Error('Ảnh không hợp lệ.');
  let edge=3400;
  for(const quality of [.95,.91,.86,.8]){
   const ratio=Math.min(1,edge/Math.max(source.width,source.height)),canvas=doc.createElement('canvas');canvas.width=Math.max(1,Math.round(source.width*ratio));canvas.height=Math.max(1,Math.round(source.height*ratio));
   const context=canvas.getContext('2d');context.imageSmoothingQuality='high';context.drawImage(source,0,0,canvas.width,canvas.height);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
   if(blob&&blob.size<=2.8*1024*1024){const bytes=new Uint8Array(await blob.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return win.btoa(binary);}
   edge=Math.round(edge*.84);
  }
  throw Error('Ảnh quá lớn. Hãy chọn ảnh nhỏ hơn.');
 }finally{source?.close?.();if(url)win.URL.revokeObjectURL(url);}
}

export function mountManuals({doc=document,win=window,fetcher=fetch,identity={ensureSession,onAuthChange}}={}){
 const $=id=>doc.getElementById('cs-'+id),root=doc.getElementById('ncn-manuals-app');
 const node=(tag,text='',className='')=>{const e=doc.createElement(tag);if(text)e.textContent=text;if(className)e.className=className;return e;};
 const button=(text,action,id='',className='cs-button')=>{const b=node('button',text,className);b.type='button';b.dataset.csAction=action;if(id)b.dataset.id=id;return b;};
 let admin=false,albums=[],album=null,photos=[],navigation=0,authGeneration=0,uploadBusy=false,downloadBusy=false,formBusy=false,viewerIndex=0,returnPhoto='',editing=null,editRequest='',destroyed=false;
 const listeners=[],requests=new Set();
 const listen=(el,event,fn)=>{el?.addEventListener(event,fn);listeners.push(()=>el?.removeEventListener(event,fn));};
 const message=(value,error=false)=>{$('status').textContent=value;$('status').hidden=!value;$('status').classList.toggle('cs-error',error);};
 const download=(blob,name)=>{const url=win.URL.createObjectURL(blob),a=node('a');a.href=url;a.download=name;doc.body.append(a);a.click();a.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),30000);};
 async function api(route,{data,query,signal}={}){
  const url=new URL(MANUAL_ENDPOINT,win.location.origin);url.searchParams.set('route',route);for(const [key,value]of Object.entries(query||{}))if(value!==undefined)url.searchParams.set(key,value);
  const controller=new AbortController();requests.add(controller);const abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)controller.abort();
  const timer=win.setTimeout(abort,route==='upload'?55000:18000);
  try{
   const res=await fetcher(url.href,{method:data===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',signal:controller.signal,...(data===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})});
   const value=await res.json().catch(()=>({}));if(!res.ok)throw Object.assign(Error(value.error||'Chưa tải được album. Vui lòng thử lại.'),{status:res.status});return value;
  }finally{win.clearTimeout(timer);requests.delete(controller);signal?.removeEventListener('abort',abort);}
 }
 function controls(){
  $('create').hidden=!admin;$('admin-actions').hidden=!admin||!album;$('upload').disabled=uploadBusy;$('edit').disabled=uploadBusy;$('delete-album').disabled=uploadBusy||photos.length>0;
  $('delete-album').hidden=photos.length>0;$('upload-note').hidden=!admin||!album;$('download-album').disabled=downloadBusy||!photos.some(p=>!p.deleting);
  $('create').disabled=uploadBusy||formBusy;$('edit').disabled=uploadBusy||formBusy;
 }
 function empty(host,title,detail){const box=node('div','','cs-empty'),img=node('img');img.src=MANUAL_IMAGE;img.alt='';img.width=140;img.height=140;box.append(img,node('h2',title),node('p',detail));host.append(box);}
 function renderAlbums(){
  const host=$('albums');host.replaceChildren();const query=fold($('search').value).trim(),items=albums.filter(a=>fold(a.title+' '+a.description).includes(query));
  $('count').textContent=albums.length+' album';
  for(const item of items){
   const card=node('article','','cs-card'),link=node('a','','cs-album-link'),image=node('img');link.href='?album='+encodeURIComponent(item.id);link.dataset.csAction='open-album';link.dataset.id=item.id;
   image.src=item.cover?photoURL(item.cover,{thumb:true}):MANUAL_IMAGE;image.alt='';image.width=480;image.height=360;image.loading='lazy';image.decoding='async';
   const art=node('div','','cs-card-art');art.classList.toggle('cs-illustration',!item.cover);art.append(image);
   link.append(art,node('span',item.count+' ảnh','cs-meta'),node('h2',item.title));if(item.description)link.append(node('p',item.description));link.append(node('span','Xem album','cs-card-open'));card.append(link);host.append(card);
  }
  if(!items.length)empty(host,query?'Chưa tìm thấy album':'Chưa có album hướng dẫn',query?'Thử tên sản phẩm hoặc từ khoá khác.':admin?'Bấm “Tạo album” để thêm bộ ảnh hướng dẫn đầu tiên.':'Các album hướng dẫn sử dụng sẽ xuất hiện tại đây.');
 }
 function renderPhotos(){
  $('album-title').textContent=album?.title||'';$('album-description').textContent=album?.description||'';
  const host=$('photos');host.replaceChildren();const visible=photos.filter(p=>admin||!p.deleting);
  $('photo-count').textContent=photos.filter(p=>!p.deleting).length+' ảnh';
  for(const [index,photo]of visible.entries()){
   const card=node('article','','cs-card cs-photo-card'),preview=button('','view',photo.id,'cs-photo-preview');preview.id='cs-photo-'+photo.id;preview.setAttribute('aria-label','Xem ảnh '+photo.title);
   const img=node('img');img.src=photo.deleting?MANUAL_IMAGE:photoURL(photo.id,{thumb:true});img.alt=photo.title;img.width=480;img.height=480;img.loading=index<6?'eager':'lazy';img.decoding='async';preview.append(img);preview.disabled=!!photo.deleting;
   const detail=node('div','','cs-photo-detail'),title=node('h3',photo.title);title.title=photo.title;detail.append(title);
   const actions=node('div','','cs-photo-actions');
   if(!photo.deleting){const a=node('a','Tải ảnh','cs-button');a.href=photoURL(photo.id,{download:true});a.download=photo.filename;actions.append(a);}
   if(admin)actions.append(button(photo.deleting?'Hoàn tất xoá':'Xoá ảnh','delete-photo',photo.id,'cs-button cs-danger'));
   detail.append(actions);card.append(preview,detail);host.append(card);
  }
  if(!visible.length)empty(host,'Album chưa có ảnh',admin?'Bấm “Thêm ảnh” để tải nhiều ảnh hướng dẫn lên cùng lúc.':'Ảnh hướng dẫn sẽ được cập nhật trong album này.');controls();
 }
 async function loadCatalogue({quiet=false}={}){
  try{const result=await api('list');if(destroyed)return;albums=result.albums||[];renderAlbums();if(!quiet)message('');}
  catch(error){if(!destroyed)message('Chưa tải được danh sách album. Bấm “Tải lại” để thử lại.',true);}
 }
 async function loadRoute(){
  const epoch=++navigation,id=new URL(win.location.href).searchParams.get('album');
  $('listing').hidden=!!id;$('album').hidden=!id;$('heading').hidden=!!id;album=null;photos=[];controls();
  if(!id){renderAlbums();return;}
  $('photos').replaceChildren(node('p','Đang tải ảnh…','cs-loading'));$('album-title').textContent='Album hướng dẫn';$('album-description').textContent='';
  try{
   const result=await api('album',{query:{id,...(admin?{manage:1}:{})}});
   if(epoch!==navigation||destroyed)return;album=result.album;photos=result.photos;renderPhotos();message('');
  }catch(error){if(epoch!==navigation||destroyed)return;$('photos').replaceChildren();empty($('photos'),'Chưa mở được album',error.status===404?'Album đã được xoá hoặc đường dẫn chưa đúng.':'Kết nối đang chậm. Bấm “Tải lại” để thử lại.');message(error.message||'Chưa tải được album.',true);}
 }
 function navigate(id){const url=new URL(win.location.href);if(id)url.searchParams.set('album',id);else url.searchParams.delete('album');win.history.pushState({},'',url);loadRoute();}
 async function refreshAdmin(){
  const epoch=++authGeneration;
  try{
   await identity.ensureSession().catch(()=>null);const result=await api('me');if(epoch!==authGeneration||destroyed)return;
   const changed=admin!==result.admin;admin=result.admin===true;controls();renderAlbums();if(changed&&new URL(win.location.href).searchParams.has('album'))await loadRoute();else if(album)renderPhotos();
  }catch{if(epoch===authGeneration&&!destroyed){admin=false;controls();if(album)renderPhotos();}}
 }
 function openEditor(edit=false){
  if(!admin||uploadBusy||formBusy)return;editing=edit?{...album}:null;editRequest=win.crypto.randomUUID();$('form-title').textContent=edit?'Sửa album':'Tạo album';$('title').value=editing?.title||'';$('description').value=editing?.description||'';$('form-message').textContent='';$('album-dialog').showModal();$('title').focus();
 }
 function confirmDelete(title,detail){
  $('confirm-title').textContent=title;$('confirm-detail').textContent=detail;const dialog=$('confirm');dialog.returnValue='';dialog.showModal();
  return new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue==='yes'),{once:true}));
 }
 async function removePhoto(id){
  if(!admin||uploadBusy)return;const item=photos.find(p=>p.id===id);if(!item)return;
  if(!await confirmDelete('Xoá ảnh này?',`Ảnh “${item.title}” sẽ được xoá khỏi album. Khách sẽ không còn xem hoặc tải ảnh này.`))return;
  message('Đang xoá ảnh…');
  try{await api('delete-photo',{data:{id}});await loadRoute();await loadCatalogue({quiet:true});message('Đã xoá ảnh.');}
  catch(error){await loadRoute();message(error.message||'Chưa xoá được ảnh. Vui lòng thử lại.',true);if([401,403].includes(error.status))refreshAdmin();}
 }
 async function removeAlbum(){
  if(!admin||!album||uploadBusy||photos.length)return;const selected=album;
  if(!await confirmDelete('Xoá album trống?',`Album “${selected.title}” sẽ được xoá khỏi danh sách.`))return;
  try{await api('delete-album',{data:{id:selected.id}});await loadCatalogue({quiet:true});navigate(null);message('Đã xoá album.');}
  catch(error){message(error.message||'Chưa xoá được album.',true);}
 }
 const viewable=()=>photos.filter(p=>!p.deleting);
 function showPhoto(index){
  const items=viewable();if(!items.length)return;viewerIndex=Math.max(0,Math.min(index,items.length-1));const item=items[viewerIndex];
  $('viewer-image').src=photoURL(item.id);$('viewer-image').alt=item.title;$('viewer-title').textContent=item.title;$('viewer-count').textContent=(viewerIndex+1)+' / '+items.length;
  $('viewer-download').href=photoURL(item.id,{download:true});$('viewer-download').download=item.filename;$('previous').disabled=viewerIndex===0;$('next').disabled=viewerIndex===items.length-1;
  $('viewer').classList.remove('cs-zoomed');$('zoom').textContent='Phóng to';$('zoom').setAttribute('aria-pressed','false');
 }
 function openPhoto(id){const index=viewable().findIndex(p=>p.id===id);if(index<0)return;returnPhoto='cs-photo-'+id;showPhoto(index);$('viewer').showModal();}
 async function downloadAlbum(){
  const selected=album,items=viewable().map(p=>({...p}));if(!selected||!items.length||downloadBusy)return;
  if(items.reduce((sum,p)=>sum+(p.bytes||0),0)>250*1024*1024){message('Album lớn hơn 250 MB. Hãy tải riêng từng ảnh.',true);return;}
  downloadBusy=true;controls();let done=0;
  try{
   const files=[];for(let i=0;i<items.length;i+=3){
    const batch=await Promise.all(items.slice(i,i+3).map(async item=>{const response=await fetcher(photoURL(item.id),{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(45000)});if(!response.ok)throw Error('Có ảnh vừa bị xoá. Tải lại album trước khi tải xuống.');const bytes=new Uint8Array(await response.arrayBuffer());message('Đang chuẩn bị album: '+(++done)+' / '+items.length+' ảnh');return {name:item.filename,bytes};}));files.push(...batch);
   }
   download(albumZIP(files),zipName(selected.title)+'.zip');message('Đã tải album gồm '+items.length+' ảnh.');
  }catch(error){message(error.message||'Chưa tải được album. Vui lòng thử lại.',true);}
  finally{downloadBusy=false;controls();}
 }
 async function uploadFiles(){
  const selected=album,epoch=authGeneration,files=[...($('files').files||[])].sort((a,b)=>a.name.localeCompare(b.name,'vi',{numeric:true}));$('files').value='';
  if(!admin||!selected||!files.length||uploadBusy)return;
  if(files.length+photos.length>300){message('Mỗi album tối đa 300 ảnh. Hãy chọn ít ảnh hơn.',true);return;}
  uploadBusy=true;controls();let saved=0;const failed=[];
  try{
   for(const [index,file]of files.entries()){
    if(!admin||epoch!==authGeneration){failed.push('Phiên Admin đã thay đổi.');break;}
    message(`Đang tải ảnh ${index+1}/${files.length}: ${file.name}`);
    try{
     const image=await prepareUpload(file,{doc,win}),data={albumId:selected.id,filename:file.name,title:file.name.replace(/\.[^.]+$/,''),requestId:win.crypto.randomUUID(),image};
     try{await api('upload',{data});}catch(error){if(error.status&&error.status<500)throw error;await api('upload',{data});}
     saved++;
    }catch(error){failed.push(file.name+': '+(error.message||'Chưa tải được.'));if([401,403].includes(error.status)){admin=false;refreshAdmin();break;}}
   }
   await loadCatalogue({quiet:true});if(new URL(win.location.href).searchParams.get('album')===selected.id)await loadRoute();
   message(`Đã thêm ${saved}/${files.length} ảnh.`+(failed.length?' '+failed.join(' · '):''),failed.length>0);
  }finally{uploadBusy=false;controls();}
 }
 listen(root,'click',event=>{
  const target=event.target.closest('[data-cs-action]');if(!target)return;const action=target.dataset.csAction;
  if(action==='open-album'){event.preventDefault();navigate(target.dataset.id);}
  else if(action==='view')openPhoto(target.dataset.id);
  else if(action==='delete-photo')removePhoto(target.dataset.id);
 });
 listen($('search'),'input',renderAlbums);listen($('create'),'click',()=>openEditor());listen($('edit'),'click',()=>openEditor(true));listen($('back'),'click',()=>navigate(null));listen($('upload'),'click',()=>$('files').click());listen($('files'),'change',uploadFiles);listen($('download-album'),'click',downloadAlbum);listen($('delete-album'),'click',removeAlbum);
 listen($('retry'),'click',async()=>{await loadCatalogue();await loadRoute();refreshAdmin();});
 listen($('form-cancel'),'click',()=>$('album-dialog').close());
 listen($('album-form'),'submit',async event=>{
  event.preventDefault();if(!admin||formBusy||!$('album-form').reportValidity())return;const epoch=authGeneration;formBusy=true;controls();$('form-fields').disabled=true;$('form-message').textContent='Đang lưu album…';
  try{
   const {album:saved}=await api('save-album',{data:{title:$('title').value,description:$('description').value,...(editing?{id:editing.id,version:editing.version}:{requestId:editRequest})}});
   if(epoch!==authGeneration||!admin||destroyed)return;$('album-dialog').close();await loadCatalogue({quiet:true});if(new URL(win.location.href).searchParams.get('album')===saved.id)await loadRoute();else navigate(saved.id);message(editing?'Đã cập nhật album.':'Đã tạo album. Bấm “Thêm ảnh” để tải ảnh lên.');
  }catch(error){$('form-message').textContent=error.message||'Chưa lưu được album.';if([401,403].includes(error.status))refreshAdmin();}
  finally{formBusy=false;$('form-fields').disabled=false;controls();}
 });
 listen($('confirm-yes'),'click',()=>$('confirm').close('yes'));listen($('confirm-no'),'click',()=>$('confirm').close('no'));
 listen($('viewer-close'),'click',()=>$('viewer').close());listen($('previous'),'click',()=>showPhoto(viewerIndex-1));listen($('next'),'click',()=>showPhoto(viewerIndex+1));
 listen($('zoom'),'click',()=>{const zoomed=$('viewer').classList.toggle('cs-zoomed');$('zoom').textContent=zoomed?'Vừa màn hình':'Phóng to';$('zoom').setAttribute('aria-pressed',String(zoomed));});
 listen($('viewer'),'keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();showPhoto(viewerIndex+1);}if(e.key==='ArrowLeft'){e.preventDefault();showPhoto(viewerIndex-1);}});
 listen($('viewer'),'click',e=>{if(e.target===$('viewer'))$('viewer').close();});listen($('viewer'),'close',()=>{$('viewer-image').removeAttribute('src');doc.getElementById(returnPhoto)?.focus({preventScroll:true});});
 let touch=null;listen($('viewer-stage'),'pointerdown',e=>{touch={x:e.clientX,y:e.clientY};});listen($('viewer-stage'),'pointerup',e=>{if(touch&&!$('viewer').classList.contains('cs-zoomed')&&Math.abs(e.clientX-touch.x)>70&&Math.abs(e.clientY-touch.y)<60)showPhoto(viewerIndex+(e.clientX<touch.x?1:-1));touch=null;});
 listen(win,'popstate',()=>{if($('viewer').open)$('viewer').close();loadRoute();});
 const unsubscribe=identity.onAuthChange(()=>{admin=false;controls();if(album)renderPhotos();if($('album-dialog').open)$('album-dialog').close();refreshAdmin();});
 const ready=(async()=>{controls();const listing=loadCatalogue(),route=new URL(win.location.href).searchParams.has('album')?loadRoute():listing.then(loadRoute);refreshAdmin();await Promise.all([listing,route]);root.dataset.ready='true';})();
 return {ready,refresh:async()=>{await loadCatalogue();await loadRoute();},destroy(){destroyed=true;++navigation;++authGeneration;requests.forEach(r=>r.abort());unsubscribe?.();listeners.forEach(fn=>fn());for(const id of ['viewer','confirm','album-dialog'])if($(id).open)$(id).close();}};
}
if(typeof document!=='undefined'&&document.getElementById('ncn-manuals-app')&&!window.NCN_CUSTOMER_TEST)mountManuals();
