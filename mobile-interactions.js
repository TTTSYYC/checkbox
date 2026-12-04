(function(){
  let touch=null,timer,lastHandled=0,openSwipe=null;
  const roots=[document.getElementById('calendar'),document.getElementById('task-list')];
  function clearSwipe(){if(openSwipe){openSwipe.style.removeProperty('--swipe-x');openSwipe.classList.remove('swipe-open');openSwipe.querySelector('.swipe-delete')?.remove();openSwipe=null}}
  function cancel(){clearTimeout(timer);if(touch?.mode==='range')cancelRange();if(taskDrag?.pointer==='touch')cancelTaskDrag();if(calendarDrag?.pointer==='touch')cancelCalendarDrag();touch?.target?.classList.remove('long-press-ready');touch=null}
  function begin(){if(!touch)return;const t=touch;clearTimeout(timer);t.long=true;t.target.classList.add('long-press-ready');
    if(t.kind==='task'){const card=t.target.closest('.task-card'),handle=card.querySelector('.task-check');card.querySelector('textarea')?.blur();taskDrag={id:card.dataset.id,pointer:'touch',x:t.x,y:t.y,active:false,target:null,section:null,mode:'after',handle};t.mode='task'}
    else if(t.kind==='event'){const event=t.target.closest('.calendar-event');calendarDrag={id:event.dataset.id,pointer:'touch',x:t.x,y:t.y,active:false,target:null,date:null,grabbed:dayAt(t.x,t.y),mode:'before',handle:t.target};t.mode='event'}
    else if(t.kind==='date'){drag={start:t.day,end:t.day,id:'touch'};$('calendar').classList.add('range-selecting');highlight();t.mode='range'}
  }
  function start(e){lastHandled=0;if(e.touches.length!==1){cancel();return}const point=e.touches[0],target=e.target.closest('.task-check,.calendar-event .event-title,.calendar-event .event-check,.day,.diary-day'),card=e.target.closest('.task-card');
    if(openSwipe&&!e.target.closest('.swipe-delete'))clearSwipe();if(e.target.closest('.swipe-delete'))return;
    if(card&&e.target===document.activeElement&&e.target.matches('textarea'))return;
    touch={x:point.clientX,y:point.clientY,target:target||card||e.target,card,kind:target?.closest('.calendar-event')?'event':target?.closest('.task-check')?'task':target?.dataset?.date?'date':'swipe',day:target?.dataset?.date,mode:null,long:false};
    if(touch.kind!=='swipe')timer=setTimeout(begin,450);
  }
  function move(e){if(!touch)return;if(e.touches.length!==1){cancel();return}const p=e.touches[0],dx=p.clientX-touch.x,dy=p.clientY-touch.y;
    if(!touch.long){if(Math.hypot(dx,dy)>10)clearTimeout(timer);if(touch.card&&dx<-12&&Math.abs(dx)>Math.abs(dy)*1.4){touch.mode='swipe';e.preventDefault();touch.card.classList.add('swipe-open');touch.card.style.setProperty('--swipe-x',Math.max(-86,dx)+'px')}else if(Math.abs(dy)>10&&!touch.mode)cancel();return}
    e.preventDefault();const event={pointerId:'touch',clientX:p.clientX,clientY:p.clientY,preventDefault(){}};
    if(touch.mode==='task')moveTaskPointer(event);else if(touch.mode==='event')moveCalendarPointer(event);else if(touch.mode==='range'){const day=dayAt(p.clientX,p.clientY);if(day){drag.end=day;highlight()}}
  }
  function end(e){clearTimeout(timer);if(!touch)return;const t=touch;touch=null;t.target.classList.remove('long-press-ready');
    if(t.long){e.preventDefault();lastHandled=Date.now();if(t.mode==='task')finishTaskPointer({pointerId:'touch'});else if(t.mode==='event')finishCalendarPointer({pointerId:'touch'});else if(t.mode==='range'){const [start,end]=[drag.start,drag.end].sort();cancelRange();openCalendarDate(start,end)}return}
    if(t.mode==='swipe'){e.preventDefault();lastHandled=Date.now();const x=parseFloat(t.card.style.getPropertyValue('--swipe-x'))||0;if(x>-42){t.card.classList.remove('swipe-open');t.card.style.removeProperty('--swipe-x');return}openSwipe=t.card;openSwipe.style.setProperty('--swipe-x','-86px');const button=document.createElement('button');button.type='button';button.className='swipe-delete';button.textContent='刪除';button.onclick=()=>{const id=t.card.dataset.id;clearSwipe();askConfirm('刪除事項？','確定刪除這個事項？','刪除',()=>{state.tasks=state.tasks.filter(item=>item.id!==id);persist();render()})};openSwipe.append(button);return}
    if(t.kind==='date'){e.preventDefault();lastHandled=Date.now();openCalendarDate(t.day,t.day)}
  }
  for(const root of roots){root.addEventListener('touchstart',start,{passive:true});root.addEventListener('touchmove',move,{passive:false});root.addEventListener('touchend',end,{passive:false});root.addEventListener('touchcancel',cancel,{passive:true});root.addEventListener('click',e=>{if(!e.target.closest('.swipe-delete')&&Date.now()-lastHandled<500){e.preventDefault();e.stopImmediatePropagation()}},true)}
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){cancel();clearSwipe()}});window.addEventListener('blur',cancel);
})();
