(function(){
  let frame=null,point,callback,active;
  function stop(){if(frame!==null)cancelAnimationFrame(frame);frame=null;point=null}
  function tick(){
    frame=null;if(!point||!active?.()){stop();return}
    const calendar=document.getElementById('calendar'),bounds=calendar.getBoundingClientRect(),oldPage=window.scrollY,oldCalendar=calendar.scrollTop;
    if(point.clientY<48)window.scrollBy(0,-12);else if(point.clientY>innerHeight-48)window.scrollBy(0,12);
    else if(point.clientX>=bounds.left&&point.clientX<=bounds.right&&point.clientY>=bounds.top&&point.clientY<=bounds.bottom){if(point.clientY<bounds.top+30)calendar.scrollBy(0,-10);else if(point.clientY>bounds.bottom-30)calendar.scrollBy(0,10)}
    if(window.scrollY!==oldPage||calendar.scrollTop!==oldCalendar)callback({...point,fromAutoScroll:true,preventDefault(){}});
    if(point&&active?.())frame=requestAnimationFrame(tick);
  }
  function track(event,update,isActive){point={clientX:event.clientX,clientY:event.clientY,pointerId:event.pointerId};callback=update;active=isActive;if(frame===null)frame=requestAnimationFrame(tick)}
  window.QuietDragScroll={track,stop};window.addEventListener('blur',stop);
})();
