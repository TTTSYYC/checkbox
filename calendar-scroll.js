class QuietCalendarScroll {
  constructor(container,{renderMonth,onMonth,busy}){
    this.container=container;this.renderMonth=renderMonth;this.onMonth=onMonth;this.busy=busy;this.months=[];this.enabled=false;this.scheduled=false;this.visibleKey=null;this.positionedDay=null;this.moving=false;this.touching=false;this.pendingRefresh=false;this.timer=null;this.ignoreTop=null;this.anchor=null;this.resizeAnchor=null;this.width=container.clientWidth;
    container.addEventListener('scroll',()=>{if(!this.enabled)return;const own=this.ignoreTop!==null&&Math.abs(container.scrollTop-this.ignoreTop)<.02;this.ignoreTop=null;if(!own){this.positionedDay=null;this.moving=true;this.scheduleSettle()}if(!this.scheduled){this.scheduled=true;requestAnimationFrame(()=>{this.scheduled=false;this.update()})}},{passive:true});
    container.addEventListener('touchstart',()=>{this.touching=true;this.moving=true;clearTimeout(this.timer)},{passive:true});
    const touchEnd=e=>{this.touching=!!e.touches?.length;if(!this.touching)this.scheduleSettle()};container.addEventListener('touchend',touchEnd,{passive:true});container.addEventListener('touchcancel',touchEnd,{passive:true});
    container.addEventListener('wheel',e=>{this.positionedDay=null;this.moving=true;this.extendForWheel(e);this.scheduleSettle()},{passive:true});
    if(typeof ResizeObserver==='function')new ResizeObserver(()=>this.resize()).observe(container);
    container.ownerDocument?.defaultView?.visualViewport?.addEventListener('resize',()=>this.resize());
  }
  static shift(value,delta){const result=new Date(value.getFullYear(),value.getMonth()+delta,1,12);return result.getFullYear()>=1900&&result.getFullYear()<=2200?result:null}
  static key(value){return value.getFullYear()+'-'+String(value.getMonth()+1).padStart(2,'0')}
  writeTop(value){this.container.scrollTop=value;this.ignoreTop=this.container.scrollTop}
  scheduleSettle(){clearTimeout(this.timer);this.timer=setTimeout(()=>{this.timer=null;this.settle()},500)}
  setEnabled(enabled,target){
    if(this.enabled===enabled)return;this.enabled=enabled;this.container.classList.toggle('continuous-calendar',enabled);
    if(enabled){this.container.tabIndex=0;this.container.setAttribute('aria-label','可捲動月份的月曆');this.goTo(target)}
    else{clearTimeout(this.timer);this.moving=false;this.touching=false;this.positionedDay=null;this.container.removeAttribute('tabindex');this.container.removeAttribute('aria-label');this.months=[];this.container.replaceChildren(this.renderMonth(target));this.writeTop(0)}
  }
  nodes(){return [...this.container.children]}
  rememberAnchor(){const root=this.container,top=root.getBoundingClientRect().top+root.clientTop,week=[...root.querySelectorAll('.week')].find(n=>n.getBoundingClientRect().bottom>top+1);if(week){const rect=week.getBoundingClientRect();this.anchor={month:week.closest('.calendar-month').dataset.month,start:week.dataset.start,fraction:(rect.top-top)/(rect.height||rect.bottom-rect.top||1)}}}
  resize(){
    const width=this.container.clientWidth;
    if(!this.enabled||(width===this.width&&!this.positionedDay))return;
    this.width=width;
    this.resizeAnchor=this.resizeAnchor||this.anchor;
    if(this.moving||this.touching||this.busy()){this.scheduleSettle();return}
    this.restoreResize();
  }
  restoreResize(){
    const anchor=this.resizeAnchor;this.resizeAnchor=null;
    const top=this.restoredDayTop();
    if(top!==null)this.writeTop(top);
    else if(anchor){
      const week=this.nodes().find(n=>n.dataset.month===anchor.month)?.querySelector('.week[data-start="'+anchor.start+'"]');
      if(week){const rect=week.getBoundingClientRect();this.writeTop(week.offsetTop-anchor.fraction*(rect.height||rect.bottom-rect.top||1))}
    }
    this.update();
  }
  restoredDayTop(){
    if(!this.positionedDay)return null;
    const {key,fraction}=this.positionedDay;
    const month=this.nodes().find(node=>node.dataset.month===this.visibleKey);
    return this.positionedDayTop(month,key,fraction);
  }
  positionedDayTop(monthNode,dayKey,fraction){
    const day=monthNode?.querySelector('[data-date="'+dayKey+'"]');
    if(!day)return null;
    const week=day.closest('.week');
    if(fraction===0)return week.offsetTop;
    const marker=day.querySelector?.('.day-number')?.getBoundingClientRect();
    const offset=marker?marker.top+marker.height/2-week.getBoundingClientRect().top:week.offsetHeight/2;
    return Math.max(0,week.offsetTop+offset-this.visibleAlignmentOffset(fraction));
  }
  visibleAlignmentOffset(fraction){
    const root=this.container;
    const browserWindow=root.ownerDocument?.defaultView;
    if(!browserWindow)return root.clientHeight*fraction;
    const rootTop=root.getBoundingClientRect().top+root.clientTop;
    const viewport=browserWindow.visualViewport;
    const viewportTop=viewport?.offsetTop??0;
    const viewportHeight=viewport?.height??browserWindow.innerHeight;
    const visibleTop=Math.max(rootTop,viewportTop);
    const visibleBottom=Math.min(rootTop+root.clientHeight,viewportTop+viewportHeight);
    if(visibleBottom<=visibleTop)return root.clientHeight*fraction;
    return visibleTop-rootTop+(visibleBottom-visibleTop)*fraction;
  }
  goTo(target,showDay=false,alignment='start'){
    clearTimeout(this.timer);this.moving=false;this.touching=false;this.pendingRefresh=false;this.resizeAnchor=null;this.width=this.container.clientWidth;
    const month=QuietCalendarScroll.shift(target,0),key=QuietCalendarScroll.key(month);let node=this.nodes().find(n=>n.dataset.month===key);
    if(!node||!this.months.length||this.months.length>37||node===this.container.firstElementChild||node===this.container.lastElementChild){this.months=Array.from({length:13},(_,i)=>QuietCalendarScroll.shift(month,i-6)).filter(Boolean);this.container.replaceChildren(...this.months.map(m=>this.renderMonth(m)));node=this.nodes().find(n=>n.dataset.month===key)}
    const dayKey=key+'-'+String(target.getDate()).padStart(2,'0');
    const fraction=alignment==='upper-center' ? .45 : alignment==='center' ? .5 : 0;
    const dayTop=showDay?this.positionedDayTop(node,dayKey,fraction):null;
    this.positionedDay=dayTop!==null&&fraction>0?{key:dayKey,fraction}:null;
    const top=dayTop??node.offsetTop;
    this.writeTop(top);this.visibleKey=key;this.onMonth(month);this.rememberAnchor();
  }
  refresh(){
    if(!this.enabled)return;if(this.moving||this.touching||this.busy()){this.pendingRefresh=true;this.scheduleSettle();return}if(this.resizeAnchor)this.restoreResize();
    this.pendingRefresh=false;const root=this.container,top=root.getBoundingClientRect().top+root.clientTop,anchor=[...root.querySelectorAll('.week')].find(n=>n.getBoundingClientRect().bottom>top+1);
    const key=anchor?.closest('.calendar-month').dataset.month,start=anchor?.dataset.start,offset=anchor?anchor.getBoundingClientRect().top-top:0,previous=root.scrollTop;
    root.replaceChildren(...this.months.map(m=>this.renderMonth(m)));
    const match=this.nodes().find(n=>n.dataset.month===key)?.querySelector('.week[data-start="'+start+'"]');
    this.writeTop(this.restoredDayTop()??(match?match.offsetTop-offset:previous));this.rememberAnchor();
  }
  update(){
    // During touch and kinetic scrolling, read coordinates only: never prune, prepend or compensate.
    if(!this.enabled||!this.months.length||this.resizeAnchor)return;const root=this.container,probe=root.scrollTop+Math.min(80,root.clientHeight/4),active=this.nodes().filter(n=>n.offsetTop<=probe).at(-1)||root.firstElementChild;
    if(!this.positionedDay&&active&&active.dataset.month!==this.visibleKey){this.visibleKey=active.dataset.month;const [y,m]=active.dataset.month.split('-').map(Number);this.onMonth(new Date(y,m-1,1,12))}this.rememberAnchor();
  }
  extendForWheel(event){
    if(!this.enabled||this.touching||this.busy()||!this.months.length)return;
    const root=this.container,delta=event.deltaY*(event.deltaMode===1?24:event.deltaMode===2?root.clientHeight:1),buffer=Math.max(root.clientHeight*1.5,Math.min(Math.abs(delta)*2,12000));
    // Wheel input has no touch momentum coordinates to preserve. Extend before its native movement.
    if(delta<0)while(root.scrollTop<buffer){const first=root.firstElementChild,before=first.getBoundingClientRect().top,previous=[];for(let i=6;i>0;i--){const month=QuietCalendarScroll.shift(this.months[0],-i);if(month)previous.push(month)}if(!previous.length)break;root.prepend(...previous.map(m=>this.renderMonth(m)));this.months.unshift(...previous);this.writeTop(root.scrollTop+first.getBoundingClientRect().top-before)}
    if(delta>0)while(root.scrollHeight-root.scrollTop-root.clientHeight<buffer){const next=[];for(let i=1;i<=6;i++){const month=QuietCalendarScroll.shift(this.months.at(-1),i);if(month)next.push(month)}if(!next.length)break;root.append(...next.map(m=>this.renderMonth(m)));this.months.push(...next)}
  }
  settle(){
    if(!this.enabled)return;if(this.touching||this.busy()){this.scheduleSettle();return}this.moving=false;
    if(this.resizeAnchor)this.restoreResize();if(this.pendingRefresh)this.refresh();const root=this.container,buffer=root.clientHeight*1.5;
    // Only extend after every touch and momentum event has been quiet for 500 ms.
    // Keep already-loaded months so a subsequent swipe uses exactly the same coordinates.
    if(root.scrollTop<buffer){const first=root.firstElementChild,before=first.getBoundingClientRect().top,previous=[];for(let i=6;i>0;i--){const m=QuietCalendarScroll.shift(this.months[0],-i);if(m)previous.push(m)}if(previous.length){root.prepend(...previous.map(m=>this.renderMonth(m)));this.months.unshift(...previous);this.writeTop(root.scrollTop+first.getBoundingClientRect().top-before)}}
    if(root.scrollHeight-root.scrollTop-root.clientHeight<buffer){const next=[];for(let i=1;i<=6;i++){const m=QuietCalendarScroll.shift(this.months.at(-1),i);if(m)next.push(m)}root.append(...next.map(m=>this.renderMonth(m)));this.months.push(...next)}
    this.update();
  }
}
if(typeof module!=='undefined')module.exports=QuietCalendarScroll;
