(function(){
  const calendar=document.getElementById('calendar');
  const handle=document.getElementById('calendar-height-handle');
  const narrow=matchMedia('(max-width:759px)');
  const landscape=matchMedia('(orientation:landscape) and (max-height:600px) and (max-width:1024px)');
  const storageKey=()=>`quiet-days-calendar-height:${landscape.matches?'landscape':narrow.matches?'mobile':'desktop'}`;
  const minimum=()=>landscape.matches?160:narrow.matches?200:260;
  const maximum=()=>Math.max(420,Math.min(1600,innerHeight*1.5));
  let drag=null,customHeight=null;

  function measureDefault(){
    const current=calendar.querySelector('.day.today')?.closest('.week');
    if(!current)return;
    const weeks=[...calendar.querySelectorAll('.week')];
    const monthWeeks=current.closest('.calendar-month').querySelectorAll('.week').length;
    const following=weeks[weeks.indexOf(current)+monthWeeks];
    if(!following)return;
    const first=current.getBoundingClientRect(),next=following.getBoundingClientRect();
    const monthHeight=next.top-first.top+Math.min(28,next.height*.25);
    const defaultLimit=landscape.matches?Math.max(280,innerHeight*.84):1100;
    const height=Math.round(Math.max(minimum(),Math.min(defaultLimit,monthHeight)));
    calendar.style.setProperty('--calendar-default-height',height+'px');
    updateAria();
  }

  function updateAria(){
    handle.setAttribute('aria-valuemin',minimum());
    handle.setAttribute('aria-valuemax',Math.round(maximum()));
    handle.setAttribute('aria-valuenow',Math.round(calendar.getBoundingClientRect().height));
  }

  function setHeight(height){
    customHeight=height;
    if(height===null)calendar.style.removeProperty('--calendar-height');
    else calendar.style.setProperty('--calendar-height',`${Math.round(Math.max(minimum(),Math.min(maximum(),height)))}px`);
    updateAria();
  }

  function load(){
    let height=null;
    try{
      const saved=Number(localStorage.getItem(storageKey()));
      if(Number.isFinite(saved)&&saved>0)height=saved;
    }catch{}
    setHeight(height);
  }

  function save(){
    try{
      if(customHeight===null)localStorage.removeItem(storageKey());
      else localStorage.setItem(storageKey(),handle.getAttribute('aria-valuenow'));
    }catch{}
  }

  handle.addEventListener('pointerdown',event=>{
    if(event.button!==0||drag)return;
    event.preventDefault();
    drag={pointer:event.pointerId,y:event.clientY+window.scrollY,height:calendar.getBoundingClientRect().height};
    handle.setPointerCapture(event.pointerId);
    handle.classList.add('resizing');
    document.body.classList.add('resizing-calendar');
  });
  handle.addEventListener('pointermove',event=>{
    if(drag?.pointer!==event.pointerId)return;
    setHeight(drag.height+event.clientY+window.scrollY-drag.y);
  });
  function finish(event){
    if(drag?.pointer!==event.pointerId)return;
    drag=null;
    handle.classList.remove('resizing');
    document.body.classList.remove('resizing-calendar');
    save();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(event,finish);
  handle.addEventListener('keydown',event=>{
    if(!['ArrowUp','ArrowDown','Home'].includes(event.key))return;
    event.preventDefault();
    const step=event.key==='ArrowUp'?-24:24;
    setHeight(event.key==='Home'?null:calendar.getBoundingClientRect().height+step);
    save();
  });
  narrow.addEventListener('change',load);
  landscape.addEventListener('change',load);
  window.addEventListener('resize',()=>{measureDefault();setHeight(customHeight)});
  new ResizeObserver(updateAria).observe(calendar);
  window.QuietCalendarHeight={measureDefault};
  load();
})();
