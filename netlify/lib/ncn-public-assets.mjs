import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {startAccountPrefetch} from '../../public/assets/ncn-account-prefetch.js';

// The build creates only public asset mappings. Account data and private editor
// code never enter this manifest or a cached HTML response.
let deployed;
try{deployed=JSON.parse(readFileSync(join(process.cwd(),'netlify/lib/ncn-shell/assets.generated.json'),'utf8'));}catch{}
export const assetPath=value=>String(value||'').split(/[?#]/)[0];
const attr=(tag,name)=>tag.match(new RegExp('\\b'+name+'=["\x27]([^"\x27]*)["\x27]','i'))?.[1]||'';
const ADSENSE_URL='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4452301149146464';
const ADSENSE_SCRIPT='<script async src="'+ADSENSE_URL+'" crossorigin="anonymous"></script>';
const INLINE_AD='<aside id="ncn-inline-ad" class="ncn-inline-ad ncn-ui" aria-label="Quảng cáo"><span class="ncn-inline-ad-label">Quảng cáo</span><ins class="adsbygoogle ncn-inline-ad-unit" style="display:block" data-ad-client="ca-pub-4452301149146464" data-ad-slot="8631703362"></ins></aside>\n<script type="module" src="/assets/ncn-ads.js"></script>\n';
export function localAssetPath(value,html){
  if(!value||/^(?:data:|#|\/\/)/.test(value))return '';
  const canonical=[...html.matchAll(/<link\b[^>]*>/gi)].map(x=>x[0]).find(tag=>attr(tag,'rel')==='canonical');
  try{let base='https://nguyencongnghe.com/';if(canonical&&!attr(canonical,'href').includes('@@'))base=new URL(attr(canonical,'href'),base).href;const url=new URL(value,base);return url.origin==='https://nguyencongnghe.com'?url.pathname:'';}catch{return '';}
}
export const stylesheetKey=html=>[...html.matchAll(/<link\b[^>]*>/gi)].map(x=>x[0]).filter(tag=>attr(tag,'rel')==='stylesheet'&&localAssetPath(attr(tag,'href'),html)).map(tag=>localAssetPath(attr(tag,'href'),html)+'|'+attr(tag,'media')).join('\n');

export function optimizePublicHTML(html,manifest=deployed){
  // One normal-flow banner after reading content. Working tools and games never
  // receive an ad unit; Auto ads and automatic experiments are off in AdSense.
  const readingPage=/id="ncn-(?:home|library|library-detail)"/.test(html)&&!/<body\b[^>]*\bclass=["'][^"']*\bstatic_page\b/.test(html);
  if(readingPage&&!html.includes('src="'+ADSENSE_URL+'"'))html=html.replace(/<\/head>/i,ADSENSE_SCRIPT+'\n</head>');
  if(!readingPage)html=html.replaceAll(ADSENSE_SCRIPT,'');
  if(readingPage&&!html.includes('id="ncn-inline-ad"'))html=html.replace(/<footer\b[^>]*\bid="ncn-footer"/i,INLINE_AD+'$&');
  if(!manifest||html.includes('id="ncn-built-importmap"'))return html;
  const toolEndpoint=html.match(/data-ncn-access-endpoint="([^"]+)"/)?.[1]?.split('?')[0];
  const template=manifest.toolTemplates?.[toolEndpoint];
  if(template)html=html.replace(/<div\b([^>]*\bid="vip-app"[^>]*)>\s*<\/div>/g,(_,attrs)=>'<div'+attrs+' data-ncn-template="'+template.hash+'" inert>'+template.html+'</div>');
  const portal=/id="ncn-(?:home|library)"/.test(html);
  const article=/<body\b[^>]*\bclass="[^"]*\bncn-library-(?:article|resource)\b/.test(html);
  const modern=portal||article||/id="(?:ncn-(?:sticker|popup|store|cash)-app|vip-app)"/.test(html);
  const excel=/id="(?:ncn-(?:sticker|popup|store)-app|vip-app)"|src="\/assets\/(?:inventory|print-import)\.js/.test(html);
  // The large spreadsheet reader belongs only to the actual Excel importers.
  // Article pages, games, calculators and account screens never call XLSX.
  html=html.replace(/<script\b[^>]*src=["']\/assets\/vendor\/125962e77eb283b9aa\.js[^"']*["'][^>]*><\/script>/gi,tag=>excel?'<link data-ncn-spreadsheet href="'+(manifest.classic['/assets/vendor/125962e77eb283b9aa.js']||'/assets/vendor/125962e77eb283b9aa.js')+'"'+(attr(tag,'integrity')?' integrity="'+attr(tag,'integrity')+'"':'')+'>':'');
  html=html.replace(/<link\b[^>]*\bdata-ncn-spreadsheet\b[^>]*>/gi,tag=>{
    const href=attr(tag,'href'),target=manifest.classic[localAssetPath(href,html)];return target?tag.replace(href,target):tag;
  });
  // These Blogger, jQuery, barcode and spreadsheet libraries are not used by
  // either portal. Editors retain their original scripts and execution order.
  if(modern)html=html.replace(/<script\b[^>]*src=["']([^"']+)["'][^>]*><\/script>/gi,(tag,src)=>{
    // Keep the tiny legacy account bridge: bookmarked login callers and the
    // old quiz profile still use the same verified NCN account on these pages.
    if(['/assets/site-config.js','/assets/js/b638b6b6b0e4f4118c.js'].includes(assetPath(src)))return tag;
    if(!portal&&['/assets/js/04eaf19c4b9f842a27.js','/assets/site-bridge.js'].includes(assetPath(src)))return tag;
    return /^\/assets\/(?:js\/|vendor\/|site-bridge\.js)/.test(src)||(portal||article)&&src.startsWith('/assets/ncn-vip-auth.js')?'':tag;
  });
  const css=manifest.styles[stylesheetKey(html)];
  if(css){let first=true;html=html.replace(/<link\b[^>]*>/gi,tag=>{
    if(attr(tag,'rel')!=='stylesheet'||!localAssetPath(attr(tag,'href'),html))return tag;
    if(!first)return '';first=false;return (Array.isArray(css)?css:[css]).map((href,i)=>'<link'+(i===0?' id="ncn-site-style"':'')+' rel="stylesheet" href="'+href+'">').join('\n');
  });}
  html=html.replace(/<link\b[^>]*rel="modulepreload"[^>]*>\n?/gi,'');
  const entries=new Set();
  html=html.replace(/<script\b[^>]*src=["']([^"']+)["'][^>]*><\/script>/gi,(tag,src)=>{
    const path=localAssetPath(src,html),module=attr(tag,'type')==='module',target=module?manifest.modules[path]:manifest.classic[path];
    if(!target)return tag;
    if(module)entries.add(target);
    let result=tag.replace(src,target);
    // There are no executable inline dependants in the saved pages. Ordered
    // defer allows parsing/painting to continue while classic dependencies load.
    if(!module&&!/\b(?:defer|async)\b/.test(result))result=result.replace('<script','<script defer');
    return result;
  });
  const imports={};
  for(const [source,target] of Object.entries(manifest.runtimeImports||manifest.imports))imports[source]=target;
  const preload=new Set();
  const visit=path=>{if(preload.has(path))return;preload.add(path);for(const child of manifest.dependencies[path]||[])visit(child);};
  entries.forEach(visit);
  const catalogues=Object.entries(manifest.catalogues||{}).filter(([,data])=>html.includes('id="'+data.app+'"')&&!html.includes('data-ncn-tet-app')).map(([source,data])=>{
    const marker=html.match(new RegExp('<[^>]+\\bid="'+data.app+'"[^>]*>'))?.[0]||'';
    const href=data.sections?.[attr(marker,'data-section')]||data.href;
    return '<link rel="preload" as="fetch" crossorigin="anonymous" data-ncn-catalogue="'+source+'" href="'+href+'">';
  }).join('\n');
  const accessEndpoint=html.match(/data-ncn-access-endpoint="([^"]+)"/)?.[1]?.replaceAll('&amp;','&')||null;
  const accountCheck='<script id="ncn-account-prefetch">('+startAccountPrefetch.toString()+')(window,document,'+JSON.stringify(accessEndpoint).replace(/</g,'\\u003c')+');</script>\n';
  const head=accountCheck+'<script id="ncn-built-importmap" type="importmap">'+JSON.stringify({imports}).replace(/</g,'\\u003c')+'</script>\n'+[...preload].map(path=>'<link rel="modulepreload" href="'+path+'">').join('\n')+'\n'+catalogues+'\n'+(manifest.logo?'<link data-ncn-logo-asset href="'+manifest.logo+'">\n':'');
  // Import maps must precede every module/preload, including dynamic imports in
  // old quiz scripts, so every page shares exactly one account/Identity module.
  const charset=/<meta\b[^>]*\bcharset\s*=\s*["']?utf-8["']?[^>]*>/i;
  html=charset.test(html)?html.replace(charset,tag=>tag+'\n'+head):html.replace(/<head([^>]*)>/i,(_,attrs)=>'<head'+attrs+'>\n'+head);
  const seenIcons=new Set(),sharedLogo='/assets/ncn-theme/logo.png';
  html=html.replace(/<link\b[^>]*>\n?/gi,tag=>{
    const rel=attr(tag,'rel'),href=attr(tag,'href');
    if(!['icon','apple-touch-icon'].includes(rel)||
      ![sharedLogo,'https://i.ibb.co/vg5gwhS/Bie-u-tru-ng-NCN-co-ng-nghe-to-i-gia-n.png'].includes(href))return tag;
    if(seenIcons.has(rel))return '';
    seenIcons.add(rel);
    return '<link rel="'+rel+'" type="image/png" href="'+(manifest.icon||sharedLogo)+'"'+(manifest.icon?' sizes="192x192"':'')+'>\n';
  });
  if(manifest.logo)html=html.replace(/(<img\b[^>]*src=")\/assets\/ncn-theme\/logo\.png(")/g,'$1'+manifest.logo+'$2');
  html=html.replace(/<img\b[^>]*class="[^"]*\bhuongdan\b[^"]*"[^>]*>/g,tag=>/\bloading=/.test(tag)?tag:tag.replace('<img','<img loading="lazy" decoding="async"'));
  if(article)html=html.replace(/<iframe\b[^>]*>/gi,tag=>!attr(tag,'loading')&&/^https:\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/embed\//i.test(attr(tag,'src'))?tag.replace('<iframe','<iframe loading="lazy"'):tag);
  return html;
}

export async function optimizePublicResponse(response,manifest=deployed){
  if(!response.headers.get('content-type')?.startsWith('text/html')||!response.body)return response;
  const headers=new Headers(response.headers);headers.delete('content-length');headers.delete('etag');
  return new Response(optimizePublicHTML(await response.text(),manifest),{status:response.status,statusText:response.statusText,headers});
}
