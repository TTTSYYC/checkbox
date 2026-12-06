(function(){
  let frame=null,point,callback,active;
  function stop(){if(frame!==null)cancelAnimationFrame(frame);frame=null;point=null}
  function tick(){
    frame=null;if(!point||!active?.()){stop();return}
    const calendar=document.getElementById('calendar'),bounds=calendar.getBoundingClientRect(),oldPage=window.scrollY,oldCalendar=calendar.scrollTop;
    if(point.clientY<48)window.scrollBy(0,-12);else if(point.clientY>innerHeight-48)window.scrollBy(0,12);
    else if(point.clientX>=bounds.left&&point.clientX<=bounds.right&&point.clientY>=bounds.top&&point.clientY<=bounds.bottom){if(point.clientY<bounds.top+30)calendar.scrollBy(0,-10);else if(point.clientY>bounds.bottom-30)calendar.scrollBy(0,10)}
    const board=document.querySelector('.task-board-scroll');
    const oldBoard=board?.scrollLeft;
    if(board&&board.scrollWidth>board.clientWidth){
      const view=board.getBoundingClientRect();
      if(point.clientY>=view.top&&point.clientY<=view.bottom+90){
        if(point.clientX>=view.left-12&&point.clientX<view.left+24)board.scrollBy(-12,0);
        if(point.clientX<=view.right+12&&point.clientX>view.right-24)board.scrollBy(12,0);
      }
    }
    if(window.scrollY!==oldPage||calendar.scrollTop!==oldCalendar||board?.scrollLeft!==oldBoard)callback({...point,fromAutoScroll:true,preventDefault(){}});
    if(point&&active?.())frame=requestAnimationFrame(tick);
  }
  function track(event,update,isActive){point={clientX:event.clientX,clientY:event.clientY,pointerId:event.pointerId};callback=update;active=isActive;if(frame===null)frame=requestAnimationFrame(tick)}
  window.QuietDragScroll={track,stop};window.addEventListener('blur',stop);
})();
