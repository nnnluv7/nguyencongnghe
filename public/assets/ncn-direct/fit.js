/* Auto-fit depends on the available width, never on the height it creates. */
export function createPaperFit({stage,canvas,frame,getSize,getZoom,win=window}){
  let pending=0,destroyed=false,last='';
  const set=(style,name,value)=>{if(style[name]!==value)style[name]=value;};
  function fitScale(){const size=getSize();return size?(stage.clientWidth||440)/(size.w*96/25.4):1;}
  function scale(){
    if(destroyed)return;
    const size=getSize();if(!size)return;
    const zoom=getZoom(),zoomed=String(zoom>1);
    // Change the scrollbar mode before measuring. Reading the old mode's
    // width first makes returning to fit depend on the previous zoom.
    if(stage.dataset.ncnZoomed!==zoomed)stage.dataset.ncnZoomed=zoomed;
    const available=stage.clientWidth;if(!available)return;
    const key=[available,size.w,size.h,zoom].join(':');if(key===last)return;
    last=key;
    const width=size.w*96/25.4,height=size.h*96/25.4,ratio=available/width*zoom;
    set(stage.style,'aspectRatio',size.w+'/'+size.h);
    set(canvas.style,'width',available*zoom+'px');
    set(canvas.style,'height',height*ratio+'px');
    set(frame.style,'width',width+'px');set(frame.style,'height',height+'px');
    set(frame.style,'transform',`scale(${ratio})`);
  }
  function schedule(){if(!destroyed&&!pending)pending=win.requestAnimationFrame(()=>{pending=0;scale();});}
  const observer=win.ResizeObserver?new win.ResizeObserver(schedule):null;observer?.observe(stage);
  win.addEventListener('resize',schedule,{passive:true});
  return {scale,fitScale,destroy(){destroyed=true;observer?.disconnect();win.removeEventListener('resize',schedule);if(pending)win.cancelAnimationFrame(pending);}};
}
