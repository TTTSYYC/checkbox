(function(){
  let selectedDay=null,followToday=true,dirty=false,sketchDirty=false,pending=false,focusOwner=null,timer,readingDay=null;
  let strokes=[],drawingAspect=4/3,history=[],activeStroke=null,loadedDay=null,loadedOwner=null,loadedSignature='',limitShown=false,sketchTool='pen';
  const dayOf=n=>QuietDays.diaryDate(n,today),textFor=day=>QuietDays.diaryText(state.notes||[],day,today);
  const aspectFor=day=>{const notes=(state.notes||[]).filter(n=>dayOf(n)===day),note=notes.find(n=>n.drawing?.length)||notes.find(n=>n.drawingAspect);return note?.drawingAspect||4/3};
  const drawingFor=day=>(state.notes||[]).filter(n=>dayOf(n)===day).flatMap(n=>QuietSketch.reframe(n.drawing||[],n.drawingAspect||4/3,aspectFor(day)));
  const selected=()=>selectedDay||today;
  const darkDrawing=()=>document.documentElement?.dataset?.theme==='dark';
  const paintDrawing=(canvas,drawing,aspect,crop=false)=>QuietSketch.paint(canvas,drawing,aspect,darkDrawing()?'#ffffff':'#525252',crop);
  let dateMeasureContext;
  function centerDateText(){
    if(typeof getComputedStyle!=='function'||!document.createElement)return;
    const ctx=dateMeasureContext||=document.createElement('canvas').getContext('2d');if(!ctx?.measureText)return;
    const display=$('diary-date-display');display.style.setProperty('--date-vertical-offset','0px');
    let inkTop=Infinity,inkBottom=-Infinity;
    for(const id of ['diary-date-month','diary-date-day']){
      const label=$(id),style=getComputedStyle(label);
      ctx.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      if('fontKerning' in ctx)ctx.fontKerning=style.fontKerning;
      const metrics=ctx.measureText(label.textContent);
      label.style.setProperty('--date-center-offset',QuietSketch.opticalOffset(metrics)+'px');
      let marker=label.querySelector('.date-baseline-marker');
      if(!marker){marker=document.createElement('span');marker.className='date-baseline-marker';marker.setAttribute('aria-hidden','true');label.append(marker)}
      const baseline=marker.getBoundingClientRect().top;
      if(Number.isFinite(metrics.actualBoundingBoxAscent)&&Number.isFinite(metrics.actualBoundingBoxDescent)){
        inkTop=Math.min(inkTop,baseline-metrics.actualBoundingBoxAscent);
        inkBottom=Math.max(inkBottom,baseline+metrics.actualBoundingBoxDescent);
      }
    }
    if(Number.isFinite(inkTop)&&Number.isFinite(inkBottom)){
      const card=display.parentElement.getBoundingClientRect();
      display.style.setProperty('--date-vertical-offset',((card.top+card.bottom-inkTop-inkBottom)/2)+'px');
    }
  }
  function resize(){const input=$('notes-input');input.style.height='auto';input.style.height=Math.max(180,input.scrollHeight)+'px'}
  function paintEditor(){paintDrawing($('diary-sketch'),strokes,drawingAspect);$('diary-sketch').setAttribute('aria-label',darkDrawing()?'日記畫板，白色筆刷':'日記畫板，深灰色筆刷');$('diary-sketch-undo').disabled=!history.length;$('diary-sketch-clear').disabled=!strokes.length}
  function loadDrawing(){
    if(activeStroke||sketchDirty)return;
    const drawing=drawingFor(selected()),aspect=aspectFor(selected()),signature=JSON.stringify({drawing,aspect});
    if(loadedDay!==selected()||loadedOwner!==cloud?.owner||loadedSignature!==signature){strokes=QuietSketch.clone(drawing);drawingAspect=aspect;history=[];loadedDay=selected();loadedOwner=cloud?.owner;loadedSignature=signature}
    paintEditor();
  }
  function renderEditor(force=false){
    if(!$('notes-input'))return;
    if(activeStroke){pending=true;return}
    if(followToday){if(selectedDay&&selectedDay!==today)save();selectedDay=today}
    if(!force&&document.activeElement===$('notes-input')){pending=true;loadDrawing();return}
    pending=false;const parts=QuietSketch.dateParts(selected());
    $('diary-date').max='2200-12-31';$('diary-date').value=selected();$('diary-date-month').textContent=parts.month;$('diary-date-day').textContent=parts.day;centerDateText();window.QuietDatePicker?.refresh?.();
    $('notes-input').value=textFor(selected());resize();loadDrawing();
  }
  function save(){
    if(!$('notes-input'))return;
    if(!dirty&&!sketchDirty)return;clearTimeout(timer);
    if(focusOwner&&focusOwner!==cloud?.owner){dirty=sketchDirty=false;history=[];renderEditor(true);return}
    const day=selected(),text=dirty?$('notes-input').value:textFor(day),drawing=sketchDirty?QuietSketch.clone(strokes):drawingFor(day),aspect=sketchDirty?drawingAspect:aspectFor(day),records=state.notes.filter(n=>dayOf(n)===day);
    if(!records.length&&!text&&!drawing.length){dirty=sketchDirty=false;return}
    const note=records.find(n=>n.id==='diary:'+day)||records[0];
    if(note){
      if(dirty){note.text=text;for(const other of records)if(other!==note)other.text=''}
      if(sketchDirty){note.drawing=drawing;note.drawingAspect=aspect;for(const other of records)if(other!==note)other.drawing=[]}
      note.date=day;
    }else state.notes.push({id:'diary:'+day,date:day,text,drawing,drawingAspect:aspect});
    dirty=sketchDirty=false;loadedSignature=JSON.stringify({drawing,aspect});persist();renderCalendar();refreshDay();
  }
  function selectDay(day){if(!valid(day))return;finishStroke();save();followToday=false;selectedDay=day;renderEditor(true)}
  function remember(){history.push({strokes:QuietSketch.clone(strokes),aspect:drawingAspect});if(history.length>20)history.shift()}
  function atLimit(){if(!limitShown){toast('繪圖已滿，請先復原或清除部分筆畫。');limitShown=true}}
  function moveEraser(event){const rect=$('diary-sketch').getBoundingClientRect(),cursor=$('diary-eraser-cursor');cursor.style.left=(event.clientX-rect.left)+'px';cursor.style.top=(event.clientY-rect.top)+'px';cursor.hidden=sketchTool!=='eraser'}
  function setSketchTool(tool){finishStroke();sketchTool=tool;$('diary-sketch-surface').classList.toggle('erasing',tool==='eraser');$('diary-sketch-pen').setAttribute('aria-pressed',String(tool==='pen'));$('diary-sketch-eraser').setAttribute('aria-pressed',String(tool==='eraser'));$('diary-eraser-cursor').hidden=true}
  function appendPoint(event){
    if(!activeStroke)return;
    const canvas=$('diary-sketch'),rect=canvas.getBoundingClientRect(),point=QuietSketch.point(event.clientX,event.clientY,rect,drawingAspect);
    if(activeStroke.tool==='eraser'){
      moveEraser(event);const erased=QuietSketch.erase(strokes,activeStroke.previous||point,point,rect,drawingAspect);activeStroke.previous=point;
      if(erased.limited){atLimit();return}if(!erased.changed)return;
      strokes=erased.strokes;sketchDirty=activeStroke.changed=true;paintEditor();return;
    }
    if(strokes.reduce((sum,s)=>sum+s.length,0)>=QuietSketch.MAX_POINTS){atLimit();return}
    const stroke=strokes.at(-1),previous=stroke.at(-1);
    if(previous&&Math.hypot(point[0]-previous[0],point[1]-previous[1])<3)return;
    stroke.push(point);sketchDirty=activeStroke.changed=true;paintEditor();
  }
  function finishStroke(event){
    if(!activeStroke||event&&event.pointerId!==activeStroke.id)return;
    if(event?.type==='pointerup')appendPoint(event);
    const {id,changed,pointerType}=activeStroke;if(!changed)history.pop();activeStroke=null;const canvas=$('diary-sketch');if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);if(pointerType!=='mouse')$('diary-eraser-cursor').hidden=true;paintEditor();
    save();if(pending)renderEditor();
  }
  function bootSketch(){
    const canvas=$('diary-sketch');
    canvas.addEventListener('pointerdown',event=>{
      if(activeStroke||event.button!==0||event.isPrimary===false)return;loadDrawing();
      if(sketchTool==='pen'&&(strokes.length>=QuietSketch.MAX_STROKES||strokes.reduce((sum,s)=>sum+s.length,0)>=QuietSketch.MAX_POINTS)){limitShown=false;atLimit();return}
      if(sketchTool==='eraser'&&!strokes.length)return;
      event.preventDefault();canvas.focus({preventScroll:true});focusOwner=cloud?.owner||null;remember();limitShown=false;
      if(drawingAspect!==QuietSketch.EDITOR_ASPECT){strokes=QuietSketch.reframe(strokes,drawingAspect,QuietSketch.EDITOR_ASPECT);drawingAspect=QuietSketch.EDITOR_ASPECT;sketchDirty=true}
      if(sketchTool==='pen')strokes.push([]);activeStroke={id:event.pointerId,tool:sketchTool,changed:false,pointerType:event.pointerType};canvas.setPointerCapture(event.pointerId);appendPoint(event);
    });
    canvas.addEventListener('pointermove',event=>{if(sketchTool==='eraser')moveEraser(event);if(activeStroke?.id!==event.pointerId)return;event.preventDefault();const events=event.getCoalescedEvents?.();for(const point of events?.length?events:[event])appendPoint(point)});
    canvas.addEventListener('pointerenter',event=>{if(sketchTool==='eraser')moveEraser(event)});canvas.addEventListener('pointerleave',()=>{$('diary-eraser-cursor').hidden=true});
    for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,finishStroke);
    function undo(){finishStroke();if(!history.length)return;focusOwner=cloud?.owner||null;const previous=history.pop();strokes=previous.strokes;drawingAspect=previous.aspect;sketchDirty=true;paintEditor();save()}
    $('diary-sketch-undo').onclick=undo;
    $('diary-sketch-clear').onclick=()=>{finishStroke();if(!strokes.length)return;focusOwner=cloud?.owner||null;strokes=[];history=[];sketchDirty=true;paintEditor();save()};
    $('diary-sketch-pen').onclick=()=>setSketchTool('pen');$('diary-sketch-eraser').onclick=()=>setSketchTool('eraser');setSketchTool('pen');
    canvas.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();undo()}});
  }
  function tasksFor(day){return state.tasks.filter(t=>t.start&&t.start<=day&&(t.end||t.start)>=day).sort((a,b)=>a.status-b.status||(a.createdAt||0)-(b.createdAt||0))}
  function illustration(drawing,className,aspect){const canvas=document.createElement('canvas');canvas.className=className;canvas.setAttribute('aria-label','日記插圖');paintDrawing(canvas,drawing,aspect,true);return canvas}
  function decorateWeek(week,start,monthStart,last){
    const layer=document.createElement('div');layer.className='diary-layer';const focusRings=[];
    for(let i=0;i<7;i++){
      const day=addDays(start,i);if(!QuietDays.diaryPreviewVisible(day,today)||day<monthStart||day>last)continue;
      const text=textFor(day),drawing=drawingFor(day);if(!text.trim()&&!drawing.length)continue;
      const button=document.createElement('button');button.type='button';button.className='diary-day';button.dataset.date=day;if(drawing.length)button.classList.add('has-diary-drawing');button.style.gridColumn=i+1;button.setAttribute('aria-label',day+'，閱讀日記');
      const preview=document.createElement('span');preview.className='diary-preview';
      if(text.trim()){const content=document.createElement('span');content.className='diary-preview-text';content.dataset.userContent='';content.textContent=text;preview.append(content)}
      if(drawing.length)preview.append(illustration(drawing,'diary-preview-sketch',aspectFor(day)));
      button.append(preview);button.onclick=e=>{if(e.detail===0)openCalendarDate(day,day)};layer.append(button);
      const cell=week.querySelector('.day[data-date="'+day+'"]');
      const ring=document.createElement('span');ring.className='diary-focus-ring';ring.style.left=`calc(100% / 7 * ${i})`;ring.hidden=true;ring.setAttribute('aria-hidden','true');focusRings.push(ring);
      button.addEventListener('focus',()=>{ring.hidden=false});button.addEventListener('blur',()=>{ring.hidden=true});
      const hover=value=>{button.classList.toggle('day-hovered',value);cell?.classList.toggle('diary-hovered',value)};
      for(const target of [cell,button]){
        target?.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover(true)});
        target?.addEventListener('pointerleave',()=>hover(false));
      }
    }
    if(layer.children.length){week.classList.add('has-diary');week.append(layer,...focusRings)}
  }
  function openDay(day){if(!valid(day))return;readingDay=day;save();refreshDay();$('day-log-dialog').showModal()}
  function refreshDay(){
    if(!readingDay)return;const text=textFor(readingDay),drawing=drawingFor(readingDay);
    $('day-log-title').textContent=readingDay.replaceAll('-','/');$('day-log-content').textContent=text;$('day-log-content').hidden=!text.trim();$('day-log-edit').hidden=!$('notes-input');
    $('day-log-sketch').hidden=!drawing.length;if(drawing.length)paintDrawing($('day-log-sketch'),drawing,aspectFor(readingDay));
    const list=$('day-log-tasks');list.replaceChildren();
    const tasks=tasksFor(readingDay);
    if(!tasks.length){const empty=document.createElement('p');empty.textContent='當日沒有待辦事項';list.append(empty)}
    for(const task of tasks){const button=document.createElement('button');button.type='button';button.className='day-log-task'+(task.status===2?' completed':'');const mark=document.createElement('span');mark.className='day-log-task-mark '+(task.status===2?'done':task.color||'white');mark.textContent=task.status===2?'✓':'';const title=document.createElement('span');title.dataset.userContent='';title.textContent=task.title;button.append(mark,title);button.onclick=()=>{$('day-log-dialog').close();openTask(state.tasks.find(t=>t.id===task.id),'','','calendar')};list.append(button)}
  }
  function boot(){
    if(!$('notes-input')){
      $('day-log-edit').hidden=true;
      $('day-log-add').onclick=()=>{const day=readingDay;$('day-log-dialog').close();openTask(null,day,day,'calendar')};
      document.addEventListener?.('quiet-theme-change',()=>{renderCalendar();refreshDay()});
      return;
    }
    document.addEventListener?.('quiet-theme-change',()=>{paintEditor();renderCalendar();refreshDay()});
    $('notes-input').addEventListener('focus',()=>{focusOwner=cloud?.owner||null});
    $('notes-input').addEventListener('input',()=>{dirty=true;resize();clearTimeout(timer);timer=setTimeout(save,450)});
    $('notes-input').addEventListener('blur',()=>{save();if(pending)renderEditor()});
    $('diary-date').addEventListener('change',()=>{const day=$('diary-date').value;if(valid(day))selectDay(day);else $('diary-date').value=selected()});
    $('day-log-edit').onclick=()=>{const day=readingDay;$('day-log-dialog').close();document.dispatchEvent(new Event('quiet-show-diary'));selectDay(day);$('notes-input').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});$('notes-input').focus({preventScroll:true})};
    $('day-log-add').onclick=()=>{const day=readingDay;$('day-log-dialog').close();openTask(null,day,day,'calendar')};
    window.addEventListener('pagehide',()=>{finishStroke();save()});window.addEventListener('resize',centerDateText);document.fonts?.ready.then(centerDateText);document.fonts?.addEventListener?.('loadingdone',centerDateText);bootSketch();renderEditor();
  }
  window.QuietDiary={renderEditor,save,selectDay,decorateWeek,openDay,refreshDay};
  if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
