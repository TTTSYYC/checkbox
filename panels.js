(function(){
  const key='quiet-days-panel-ratio',board=document.getElementById('task-list'),defaultRatio=.52,roomierKey='quiet-days-roomier-right-v1';
  let ratio=defaultRatio,drag=null,frame=null;
  const clamp=value=>Math.max(.25,Math.min(.75,value));
  try{const saved=localStorage.getItem(key);if(saved!==null&&Number.isFinite(Number(saved)))ratio=clamp(Number(saved));if(localStorage.getItem(roomierKey)!=='1'){if(saved!==null)ratio=clamp(ratio-.025);localStorage.setItem(key,String(ratio));localStorage.setItem(roomierKey,'1')}}catch{}
  function apply(value,handle){
    ratio=clamp(value);board.style.setProperty('--task-left-fr',ratio+'fr');board.style.setProperty('--task-right-fr',(1-ratio)+'fr');
    (handle||board.querySelector('.panel-splitter'))?.setAttribute('aria-valuenow',Math.round(ratio*100));
    if(frame===null)frame=requestAnimationFrame(()=>{frame=null;document.querySelectorAll('.task-editor').forEach(input=>{input.style.height='auto';input.style.height=Math.max(28,input.scrollHeight)+'px'})});
  }
  function save(){try{localStorage.setItem(key,String(ratio))}catch{}}
  function finish(){if(!drag)return;drag.handle.classList.remove('resizing');drag=null;document.body.classList.remove('resizing-panels');save();document.dispatchEvent(new CustomEvent('panel-resize-end'))}
  function createHandle(){
    const handle=document.createElement('div');handle.className='panel-splitter';handle.tabIndex=0;handle.setAttribute('role','separator');handle.setAttribute('aria-label','調整待辦兩區寬度');handle.setAttribute('aria-orientation','vertical');handle.setAttribute('aria-valuemin','25');handle.setAttribute('aria-valuemax','75');handle.setAttribute('aria-valuenow',Math.round(ratio*100));
    handle.addEventListener('pointerdown',e=>{if(e.button!==0||innerWidth<=759)return;e.preventDefault();drag={pointer:e.pointerId,handle};handle.classList.add('resizing');document.body.classList.add('resizing-panels');handle.setPointerCapture(e.pointerId)});
    handle.addEventListener('pointermove',e=>{if(!drag||drag.pointer!==e.pointerId)return;e.preventDefault();const rect=board.getBoundingClientRect();apply((e.clientX-rect.left-14)/(rect.width-28),handle)});
    handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',finish);handle.addEventListener('lostpointercapture',finish);
    handle.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();apply(ratio+(e.key==='ArrowLeft'?-.02:.02),handle);save()});
    return handle;
  }
  apply(ratio);window.QuietPanels={createHandle,isDragging:()=>!!drag};
})();
