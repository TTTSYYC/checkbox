(function(){
  const gap=28;
  let drag=null,frame=null;

  function readStops(sections,key){
    const equal=sections.slice(1).map((_,i)=>(i+1)/sections.length);
    try{
      const saved=JSON.parse(localStorage.getItem(key));
      if(Array.isArray(saved)&&saved.length===equal.length&&saved.every((value,i)=>Number.isFinite(value)&&value>(saved[i-1]??0)&&value<1))return saved;
      if(sections.length===2&&sections[0]===0&&sections[1]===1){
        const legacy=localStorage.getItem('quiet-days-panel-ratio');
        let ratio=legacy===null ? .52 : Number(legacy);
        if(legacy!==null&&localStorage.getItem('quiet-days-roomier-right-v1')!=='1')ratio-=.025;
        if(Number.isFinite(ratio))return [Math.max(.25,Math.min(.75,ratio))];
      }
    }catch{}
    return equal;
  }

  function resizeEditors(){
    if(frame!==null)return;
    frame=requestAnimationFrame(()=>{
      frame=null;
      document.querySelectorAll('.task-editor').forEach(input=>{
        input.style.height='auto';
        input.style.height=Math.max(28,input.scrollHeight)+'px';
      });
    });
  }

  function createRow(sections){
    const row=document.createElement('div');
    row.className='task-region-row';
    row.style.setProperty('--region-row-min-width',`${sections.length*220+(sections.length-1)*gap}px`);
    const key='quiet-days-panel-stops:'+sections.map(id=>id??'_').join(',');
    const stops=readStops(sections,key),handles=[];
    const save=()=>{try{localStorage.setItem(key,JSON.stringify(stops))}catch{}};
    const usableWidth=()=>row.getBoundingClientRect().width-gap*stops.length;

    function apply(){
      const edges=[0,...stops,1];
      row.style.setProperty('--region-row-tracks',edges.slice(1).map((value,i)=>`${value-edges[i]}fr`).join(` ${gap}px `));
      handles.forEach((handle,i)=>handle.setAttribute('aria-valuenow',Math.round(stops[i]*100)));
    }

    function move(index,value,snapDistance){
      const width=usableWidth();
      if(width<=0)return;
      const before=stops[index-1]??0,after=stops[index+1]??1;
      const minimum=Math.min((after-before)/2,sections.length===2 ? .25 : 112/width);
      const lower=before+minimum,upper=after-minimum,equal=(index+1)/sections.length;
      const snapped=equal>=lower&&equal<=upper&&Math.abs(value-equal)*width<=snapDistance;
      stops[index]=snapped?equal:Math.max(lower,Math.min(upper,value));
      handles[index].classList.toggle('snapped',snapped&&!!drag);
      apply();
      resizeEditors();
    }

    stops.forEach((_,index)=>{
      if(sections[index]===null||sections[index+1]===null)return;
      const handle=document.createElement('div');
      handle.className='panel-splitter';
      handle.style.gridColumn=String(index*2+2);
      handle.tabIndex=0;
      handle.setAttribute('role','separator');
      handle.setAttribute('aria-label','調整待辦分區寬度');
      handle.setAttribute('aria-orientation','vertical');
      handle.setAttribute('aria-valuemin','0');
      handle.setAttribute('aria-valuemax','100');
      handles[index]=handle;
      row.append(handle);

      handle.addEventListener('pointerdown',event=>{
        if(event.button!==0||drag)return;
        event.preventDefault();
        drag={handle,pointer:event.pointerId,x:event.clientX,start:stops[index]};
        handle.classList.add('resizing');
        document.body.classList.add('resizing-panels');
        handle.setPointerCapture(event.pointerId);
      });
      handle.addEventListener('pointermove',event=>{
        if(drag?.handle!==handle||drag.pointer!==event.pointerId)return;
        event.preventDefault();
        move(index,drag.start+(event.clientX-drag.x)/usableWidth(),handle.classList.contains('snapped')?18:12);
      });
      const finish=()=>{
        if(drag?.handle!==handle)return;
        drag=null;
        handle.classList.remove('resizing','snapped');
        document.body.classList.remove('resizing-panels');
        save();
        document.dispatchEvent(new CustomEvent('panel-resize-end'));
      };
      for(const event of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(event,finish);
      handle.addEventListener('keydown',event=>{
        const step={ArrowLeft:-.02,ArrowRight:.02}[event.key];
        if(!step&&event.key!=='Home')return;
        event.preventDefault();
        move(index,step?stops[index]+step:(index+1)/sections.length,step?4:0);
        save();
      });
    });
    apply();
    return row;
  }

  window.QuietPanels={createRow,isDragging:()=>!!drag};
})();
