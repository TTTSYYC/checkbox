const {iso,date,valid,addDays,isPastCompletedTask,shiftedTaskDates,parseTask,calendarOrder,weekSegments,upgradePlants,isTodoTask,taskSection,placementOf,placementFields}=QuietDays;
const $=id=>document.getElementById(id),uid=()=>crypto.randomUUID(),now=new Date(),cache=loadLocal();
const taipeiToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());let today=taipeiToday();
let state=cache.state,view=new Date(now.getFullYear(),now.getMonth(),1,12),editing=null,selectedPlant=null,colorTask=null,moving=null,toastTimer,colorTapTimer,confirmCallback,newPlantId=null,cloud=null,taskRenderPending=false;
let todayFeedbackTimer;
let taskEditOwner=null,taskEditSnapshot=null;
let calendarScroller=null,taskSource='calendar',placementHadDate=false,placementAutomatic=false,placementExplicit=false;
let calendarDrag=null,calendarTap=null,calendarTapTimer,calendarReadyTimer,calendarGhost=null,calendarRenderPending=false,notesTimer,notesRenderPending=false,notesDirty=false,notesFocusOwner=null;
const quickDrafts=new Map();
let quickColorPicker = null;
const names=QuietRewards.names,colorNames={white:'白色',gray:'灰色',red:'紅色',blue:'藍色',lavender:'薰衣草紫'};
const visibilityChoice=new QuietSlideChoice($('visibility-options'),$('task-visibility')),sectionChoice=new QuietSlideChoice($('section-options'),$('task-section'));
function setTaskTone(value){$('task-tone').value=value;document.querySelectorAll('[data-task-tone]').forEach(b=>{const selected=b.dataset.taskTone===value;b.setAttribute('aria-checked',String(selected));b.tabIndex=selected?0:-1})}
document.querySelectorAll('[data-task-tone]').forEach((b,i,buttons)=>{b.onclick=()=>setTaskTone(b.dataset.taskTone);b.addEventListener('keydown',e=>{const step={ArrowRight:1,ArrowLeft:-1}[e.key];if(step){e.preventDefault();const next=buttons[(i+step+buttons.length)%buttons.length];setTaskTone(next.dataset.taskTone);next.focus()}})});
function persist(){cloud?.update()}
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),3500)}
function setLocalStorageStatus(status) {
  const message = $('guest-storage-error');
  message.hidden = status !== 'storage';
  message.textContent = status !== 'storage' ? '' : document.documentElement.lang === 'en'
    ? 'This browser could not save your changes.'
    : '瀏覽器無法儲存變更。';
}
function shortDate(s){return `${+s.slice(5,7)}/${+s.slice(8,10)}`}
function dateLabel(t){if(!t.start)return '';const start=(t.start.slice(0,4)!==String(view.getFullYear())?t.start.slice(0,4)+'/':'')+shortDate(t.start);return t.start===t.end?start:start+' — '+(t.end.slice(0,4)!==t.start.slice(0,4)?t.end.slice(0,4)+'/':'')+shortDate(t.end)}
function editorText(t){return t.title}
function renderCalendar(){
  if(calendarDrag||taskDrag||$('calendar').classList.contains('range-selecting')){calendarRenderPending=true;return}calendarRenderPending=false;
  $('month-label').textContent=view.getFullYear()+'/'+String(view.getMonth()+1).padStart(2,'0');
  if(calendarScroller?.enabled)calendarScroller.refresh();else $('calendar').replaceChildren(createCalendarMonth(view));
}
function createCalendarMonth(month){
  const y=month.getFullYear(),m=month.getMonth(),container=document.createElement('div');container.className='calendar-month';container.dataset.month=QuietCalendarScroll.key(month);container.dataset.startDay=String(new Date(y,m,1).getDay());container.style.setProperty('--month-start-column',container.dataset.startDay);
  const label=document.createElement('h2');label.className='calendar-month-title';label.textContent=(m+1)+' '+['Jan.','Feb.','Mar.','Apr.','May.','Jun.','Jul.','Aug.','Sep.','Oct.','Nov.','Dec.'][m];label.setAttribute('aria-label',y+'年'+(m+1)+'月');label.title=y+'年'+(m+1)+'月';const monthHeading=document.createElement('div');monthHeading.className='month-title-bar';monthHeading.append(label);const grid=document.createElement('div');grid.className='month-grid';container.append(monthHeading,grid);
  let first=iso(new Date(y,m,1,12));first=addDays(first,-date(first).getDay());const last=iso(new Date(y,m+1,0,12)),monthStart=iso(new Date(y,m,1,12)),weeks=Math.ceil((date(last).getDate()+new Date(y,m,1).getDay())/7);
  for(let w=0;w<weeks;w++){
    const start=addDays(first,w*7),week=document.createElement('div');week.className='week';week.dataset.start=start;week.style.setProperty('--week-start-column',w===0?String(new Date(y,m,1).getDay()):'0');week.style.setProperty('--week-end-gap',w===weeks-1?String(6-date(last).getDay()):'0');const days=document.createElement('div');days.className='day-grid';
    for(let d=0;d<7;d++){const s=addDays(start,d);if(date(s).getMonth()!==m){const blank=document.createElement('div');blank.className='day empty-day';blank.setAttribute('aria-hidden','true');days.append(blank);continue}const holiday=QuietHolidays.day(s),button=document.createElement('button');button.className='day'+(date(s).getMonth()!==m?' outside':'')+(s===today?' today':'')+([0,6].includes(d)?' weekend-day':'');button.dataset.date=s;button.setAttribute('aria-label',s+(holiday?.name?'，'+holiday.name:'')+'，新增事項');if(s===today)button.setAttribute('aria-current','date');button.innerHTML=`<span class="day-head"><span class="day-number">${date(s).getDate()}</span></span>`;if(holiday?.name){const note=document.createElement('span');note.className='holiday-label';note.textContent=QuietHolidays.shortName(holiday.name);note.title=holiday.name;note.setAttribute('aria-label',holiday.name);button.querySelector('.day-head').append(note);button.classList.add(holiday.isHoliday?'public-holiday':'makeup-day');week.classList.add('has-holiday')}button.addEventListener('click',e=>{if(e.detail===0)openCalendarDate(s,s)});days.append(button)}
    const lines=document.createElement('div');lines.className='week-grid-lines';lines.setAttribute('aria-hidden','true');for(let i=0;i<7;i++){const cell=document.createElement('span'),day=addDays(start,i),inside=date(day).getMonth()===m;cell.className=inside?'current-month-cell':'empty-month-cell';if(inside){if(date(addDays(day,-7)).getMonth()!==m)cell.classList.add('cell-top');if(i===6||date(addDays(day,1)).getMonth()!==m)cell.classList.add('cell-right')}lines.append(cell)}week.append(lines,days);const events=document.createElement('div');events.className='week-events';
    for(const seg of weekSegments(state.tasks,start,monthStart,last)){
      const from=seg.from,to=seg.to;
      const t=seg.task,b=document.createElement('div');b.dataset.id=t.id;b.className='calendar-event color-'+(t.status===2?'white':t.color)+(seg.left?' continues-left':'')+(seg.right?' continues-right':'')+(t.status===2?' completed':'')+(isPastCompletedTask(t,today)?' past-completed':'');b.style.gridColumn=`${from+1} / ${to+2}`;b.style.gridRow=seg.lane+1;
      const check=document.createElement('button');check.className='event-check '+(t.status===2?'white done':t.color);check.textContent=t.status===2?'✓':'';check.setAttribute('aria-label','編輯事項：'+t.title);check.title='編輯事項；拖曳移動';check.onclick=e=>{if(e.detail!==0&&check.dataset.suppressClick==='1')return;clearTimeout(calendarTapTimer);openTask(state.tasks.find(x=>x.id===t.id))};attachCalendarDrag(check,b);
      const title=document.createElement('button');title.className='event-title';title.textContent=t.title;title.title=dateLabel(t)+' '+t.title;title.setAttribute('aria-label',title.title+'，編輯事項');title.onclick=e=>{if(e.detail!==0&&title.dataset.suppressClick==='1')return;clearTimeout(calendarTapTimer);openTask(state.tasks.find(x=>x.id===t.id))};attachCalendarDrag(title,b);b.append(check,title);events.append(b);
    }
    week.append(events);QuietDiary.decorateWeek(week,start,monthStart,last);grid.append(week);
  }
  return container;
}
function groups(hidden=false){
  return state.tasks.filter(t=>(t.status!==2||t.showCompleted)&&!isTodoTask(t)===hidden).map(t=>({id:t.id,section:taskSection(t),rank:t.pos.rank,tasks:[t]})).sort((a,b)=>Number(a.tasks[0].status===2)-Number(b.tasks[0].status===2)||a.rank-b.rank||(a.tasks[0].pos.col||0)-(b.tasks[0].pos.col||0)||a.id.localeCompare(b.id));
}
function lastRank(section=0){const rows=groups().filter(r=>r.section===section);return rows.length?rows.at(-1).rank+1024:0}
function firstRank(section=0){const rows=groups().filter(r=>r.section===section);return rows.length?rows[0].rank-1024:0}
function resizeEditor(input){input.style.height='auto';input.style.height=Math.max(28,input.scrollHeight)+'px'}
function updateDateButton(button,task){
  button.replaceChildren();button.disabled=!task;button.setAttribute('aria-label',task?'編輯日期：'+task.title:'編輯日期');
  if(task?.start&&task.calendarVisible!==false){button.textContent=dateLabel(task);button.classList.remove('undated')}
  else{button.classList.add('undated');button.textContent='•'}
}
function createCard(task){
  const card=document.createElement('div');card.className='task-card'+(task.status===2?' completed':'');card.dataset.id=task.id;
  const check=document.createElement('button');check.className='task-check '+(task?.status===2?'done':task?.color||'gray');check.textContent=task?.status===2?'✓':'';check.disabled=!task;check.setAttribute('aria-label',task?'編輯事項：'+task.title:'編輯事項');check.title='編輯事項；拖曳移動';check.onclick=e=>{if(e.detail!==0&&check.dataset.suppressClick==='1')return;clearTimeout(colorTapTimer);const edit=()=>{const t=state.tasks.find(t=>t.id===card.dataset.id);if(t)openTask(t,'','','todo')};edit()};
  const input=document.createElement('textarea');input.className='task-editor';input.rows=1;input.value=editorText(task);input.setAttribute('aria-label','編輯待辦事項：'+task.title);input.autocomplete='off';input.spellcheck=false;
  let timer,composing=false;
  let savedTitle=task.title,savedStart=task.start,savedEnd=task.end;
  const editOwner = cloud?.owner ?? null;
  let savedRecord = recordSignature([task]);
  function commit(finalize=false){
    if(composing || editOwner !== (cloud?.owner ?? null))return false;
    const raw=input.value.trim(),t=state.tasks.find(t=>t.id===card.dataset.id);
    if(!t)return true;
    if(!raw){
      if (!finalize) return true;
      if (recordSignature([t]) !== savedRecord) {
        toast('這筆事項已在其他地方更新。請保留草稿並重新開啟後再編輯。');
        return false;
      }
      state.tasks = state.tasks.filter(item => item.id !== t.id);
      persist();
      renderCalendar();
      QuietDiary.refreshDay();
      return true;
    }
    const parsed=parseTask(raw,view.getFullYear());if(parsed.error||parsed.title.length>300){input.classList.add('invalid');if(finalize)toast(parsed.error||'事項請保持在 300 字以內。');return false}input.classList.remove('invalid');
    if(parsed.title===t.title&&(!parsed.start||(parsed.start===t.start&&parsed.end===t.end)))return true;
    if(t.title!==savedTitle||parsed.start&&(t.start!==savedStart||t.end!==savedEnd)){if(finalize)toast('這筆事項已在其他地方更新。請保留草稿並重新開啟後再編輯。');return false}
    Object.assign(t,parsed.start?parsed:{title:parsed.title});
    savedTitle=t.title;savedStart=t.start;savedEnd=t.end;
    savedRecord = recordSignature([t]);
    const item=state.tasks.find(x=>x.id===card.dataset.id);check.setAttribute('aria-label','編輯事項：'+item.title);updateDateButton(dateButton,item);persist();renderCalendar();return true;
  }
  card.commit=commit;
  function scheduleCommit(){clearTimeout(timer);timer=setTimeout(()=>commit(),500)}
  input.addEventListener('input',e=>{resizeEditor(input);if(!e.isComposing&&!composing)scheduleCommit()});
  input.addEventListener('compositionstart',()=>{composing=true;clearTimeout(timer)});
  input.addEventListener('compositionend',()=>{composing=false;scheduleCommit()});
  input.addEventListener('blur',()=>{clearTimeout(timer);if(commit(true))setTimeout(()=>renderTasks(),30)});
  input.addEventListener('keydown',e=>{if(e.isComposing||composing||e.keyCode===229)return;if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();clearTimeout(timer);if(commit(true)){input.blur();renderTasks(true);$('heading-add').focus()}}if(e.key==='Escape'){const current=state.tasks.find(t=>t.id===card.dataset.id);input.value=current?editorText(current):'';input.blur()}});
  const dateButton=document.createElement('button');dateButton.className='task-date';updateDateButton(dateButton,task);dateButton.onclick=()=>{const t=state.tasks.find(t=>t.id===card.dataset.id);if(t)openTask(t,'','','todo')};
  const textField=document.createElement('div');textField.className='task-text-field';
  const touchGuard=document.createElement('span');touchGuard.className='task-text-guard';touchGuard.setAttribute('aria-hidden','true');
  touchGuard.addEventListener('click',()=>input.focus());touchGuard.addEventListener('contextmenu',e=>e.preventDefault());
  textField.append(input,touchGuard);card.append(check,textField,dateButton);if(task.content||task.repeat&&task.repeat!=='none'){const detail=document.createElement('button');detail.type='button';detail.className='task-content-indicator';detail.textContent=task.repeat&&task.repeat!=='none'?'↻':'≡';detail.setAttribute('aria-label','查看內文：'+task.title);detail.onclick=()=>openTask(state.tasks.find(t=>t.id===card.dataset.id),'','','todo');card.append(detail)}attachTaskDrag(check,card);requestAnimationFrame(()=>resizeEditor(input));return card;
}
function createQuickAdd(section){
  const row=document.createElement('div');row.className='task-quick-add';
  const mark=document.createElement('button');mark.type='button';
  const input=document.createElement('textarea');input.className='task-quick-input';input.rows=1;input.maxLength=340;input.autocomplete='off';input.placeholder='新增待辦事項';input.setAttribute('aria-label','在第'+(section===0?'一':'二')+'區底部新增待辦事項');
  let busy=false,focusOwner=cloud?.owner||null,color='white';
  const saved=quickDrafts.get(section);
  if(saved?.owner===focusOwner){input.value=saved.text;color=saved.color||'white';row.classList.toggle('invalid',!!saved.invalid)}
  function refreshMark() {
    const hasDraft = !!input.value.trim();
    row.classList.toggle('has-draft', hasDraft);
    mark.className = hasDraft ? 'task-quick-mark color-swatch '+color : 'task-quick-mark';
    mark.textContent = hasDraft ? '' : '+';
    mark.tabIndex = hasDraft ? 0 : -1;
    mark.setAttribute('aria-label', hasDraft ? '顏色' : '新增待辦事項');
    mark.setAttribute('aria-haspopup', hasDraft ? 'dialog' : 'false');
  }
  function clearDraft() {
    input.value='';
    color='white';
    quickDrafts.delete(section);
    row.classList.remove('invalid');
    refreshMark();
  }
  function remember(){quickDrafts.set(section,{text:input.value,color,owner:focusOwner,invalid:row.classList.contains('invalid')})}
  refreshMark();
  function commit(keepFocus=false){
    if(busy)return false;const raw=input.value.trim();if(!raw)return false;
    if(focusOwner!==(cloud?.owner??null)){clearDraft();renderTasks();return false}
    const parsed=parseTask(raw,view.getFullYear());if(parsed.error||parsed.title.length>300){row.classList.add('invalid');remember();toast(parsed.error||'事項請保持在 300 字以內。');return false}
    const taskColor=color;
    busy=true;clearDraft();input.blur();addTask({...parsed,color:taskColor,start:parsed.start||'',end:parsed.end||'',...placementFields(parsed.start?'both':'todo')},'todo',section,true);busy=false;
    if(keepFocus){if(taskRenderPending)renderTasks(true);requestAnimationFrame(()=>document.querySelector('.task-panel[data-section="'+section+'"] .task-quick-input')?.focus())}return true;
  }
  input.addEventListener('focus',()=>{const owner=cloud?.owner||null;if(focusOwner!==owner)clearDraft();focusOwner=owner});
  input.addEventListener('input',()=>{
    row.classList.remove('invalid');
    if (!input.value.trim()) color='white';
    refreshMark();
    resizeEditor(input);
    remember();
  });
  row.addEventListener('focusout',event=>{
    if(busy||row.contains(event.relatedTarget)||quickColorPicker?.input===input)return;
    setTimeout(()=>{
      if(!input.isConnected||row.contains(document.activeElement)||quickColorPicker?.input===input)return;
      if(input.value.trim())commit();
      else{clearDraft();if(taskRenderPending)renderTasks()}
    },0);
  });
  input.addEventListener('keydown',e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();commit(true)}else if(e.key==='Escape'){clearDraft();input.blur()}});
  mark.addEventListener('pointerdown',event=>{
    if(event.button===0&&document.activeElement===input)event.preventDefault();
  });
  mark.addEventListener('click',()=>{
    if (!input.value.trim()) {
      input.focus();
      return;
    }
    showColors(color,{
      input,
      owner:focusOwner,
      select(nextColor){
        color=nextColor;
        refreshMark();
        remember();
      }
    });
  });
  row.addEventListener('click',e=>{if(e.target===row)input.focus()});row.append(mark,input);return row;
}
function taskRegions(){return QuietRegions.active(state.notes||[],groups().flatMap(group=>group.tasks))}
function renderTasks(force=false){
  const editingTask = quickColorPicker || document.activeElement?.matches('.task-editor,.task-quick-input,.task-quick-mark');
  if(taskDrag||calendarDrag||QuietPanels.isDragging()||(!force&&editingTask)){taskRenderPending=true;return}
  taskRenderPending=false;
  const board=$('task-list'),regions=taskRegions(),rows=groups();
  board.replaceChildren();
  const rowElements=[];
  for(const [id,sections] of QuietRegions.layoutRows(regions).entries()){
    const row=QuietPanels.createRow(sections);
    row.classList.toggle('empty-task-region-row',sections.every(section=>section===null));
    for(const [column,section] of sections.entries()){
      if(section!==null)continue;
      const empty=document.createElement('div');
      empty.className='task-empty-cell';
      empty.dataset.regionColumn=column;
      empty.style.gridColumn=String(column*2+1);
      empty.setAttribute('aria-hidden','true');
      row.append(empty);
    }
    rowElements[id]=row;
    board.append(row);
  }
  for(const [index,region] of regions.entries()){
    const section=region.id,panel=document.createElement('div');panel.className='task-panel';panel.dataset.section=section;panel.dataset.regionColumn=region.column;panel.style.gridColumn=String(region.column*2+1);panel.setAttribute('role','group');panel.setAttribute('aria-label',index===0?'第一區待辦事項':index===1?'第二區待辦事項':'第 '+(index+1)+' 區待辦事項');
    for(const group of rows.filter(r=>r.section===section)){const line=document.createElement('div');line.className='task-line';line.dataset.row=group.id;line.style.setProperty('--filled-columns',1);for(const t of group.tasks)line.append(createCard(t));panel.append(line)}
    const quick=createQuickAdd(section);if(index>1)quick.querySelector('textarea').setAttribute('aria-label','在第 '+(index+1)+' 區底部新增待辦事項');panel.append(quick);rowElements[region.row].append(panel);
  }
}
document.addEventListener('panel-resize-end',()=>{if(taskRenderPending)renderTasks()});
function moveTask(id,targetId,mode,dropSection){
  const source=state.tasks.find(t=>t.id===id),target=state.tasks.find(t=>t.id===targetId);if(!source||source.id===targetId||mode==='right')return;
  const section=target?taskSection(target):Number.isSafeInteger(dropSection)&&dropSection>=0?dropSection:0,rows=groups().filter(r=>r.section===section);
  if(source.hidden)source.hidden=false;
  if(!target)source.pos={row:uid(),rank:lastRank(section),col:0,section};
  else{const index=rows.findIndex(r=>r.id===target.id);if(index<0)return;const rank=rows[index].rank,before=mode==='before',neighbor=rows[index+(before?-1:1)]?.rank;source.pos={row:uid(),rank:neighbor===undefined?rank+(before?-1024:1024):(rank+neighbor)/2,col:0,section}}
  persist();renderTasks(true);
}
function placeTaskInCell(id,position){
  if(!QuietRegions.validPosition(position)||!state.tasks.some(task=>task.id===id))return;
  const {row,column}=position;
  let section=taskRegions().find(region=>region.row===row&&region.column===column)?.id;
  if(section===undefined&&row===0&&column<=1)section=column;
  if(section===undefined){
    const saved=state.notes.find(note=>{
      if(!QuietRegions.validNote(note))return false;
      const cell=QuietRegions.decode(note.text);
      return cell.row===row&&cell.column===column;
    });
    if(saved)section=Number(saved.id.slice('task-region:'.length));
    else{
      do{section=Number.parseInt(uid().replaceAll('-','').slice(0,12),16)+2}while(state.notes.some(note=>note.id==='task-region:'+section)||state.tasks.some(task=>taskSection(task)===section));
      state.notes.push({id:'task-region:'+section,text:JSON.stringify({row,column})});
    }
  }
  moveTask(id,null,'after',section);
  requestAnimationFrame(()=>document.querySelector('.task-panel[data-section="'+section+'"]')?.scrollIntoView({block:'nearest',inline:'nearest'}));
}
function todoDropTarget(x,y,sourceId){
  const board=$('task-list');
  const slot=window.QuietTaskGrid.target(board,x,y);
  if(slot)return {position:{row:slot.row,column:slot.column}};
  const hit=document.elementFromPoint(x,y);
  const panel=hit?.closest('.task-panel');
  if(panel&&!board.contains(panel))return null;
  if(hit?.closest('.task-card')?.dataset.id===sourceId)return null;
  if(!panel)return null;const cards=[...panel.querySelectorAll('.task-card')].filter(card=>card.dataset.id!==sourceId);
  for(const card of cards){const r=card.getBoundingClientRect();if(y<r.top+r.height/2)return {section:Number(panel.dataset.section),target:card.dataset.id,mode:'before',panel,node:card}}
  const card=cards.at(-1);return {section:Number(panel.dataset.section),target:card?.dataset.id||null,mode:'after',panel,node:card||null};
}
function paintTodoDrop(drop){if(drop.node)drop.node.classList.add('drop-'+drop.mode);else drop.panel?.classList.add('drop-panel')}
function placeTaskInTodo(id,drop){if(drop.position)placeTaskInCell(id,drop.position);else moveTask(id,drop.target,drop.mode,drop.section)}
function placeCalendarInTodo(id,drop){const task=state.tasks.find(t=>t.id===id);if(!task)return;task.hidden=false;task.calendarVisible=true;if(task.status===2)task.showCompleted=true;placeTaskInTodo(id,drop);renderCalendar()}
function placeTodoOnCalendar(id,day,targetId,mode){const task=state.tasks.find(t=>t.id===id),fields=task&&QuietCrossPlacement.calendarFields(task,day,today);if(!fields)return;Object.assign(task,fields);if(targetId)placeCalendarTask(id,targetId,mode,true);persist();renderCalendar();renderTasks(true)}
let taskDrag=null,handleTap=null,handleReadyTimer,ghost=null;
function attachTaskDrag(handle,card){
  handle.addEventListener('pointerdown',e=>{
    if(e.button!==0||!card.dataset.id)return;
    clearTimeout(colorTapTimer);handle.dataset.suppressClick='0';handle.dataset.pointerType=e.pointerType;
    if(e.pointerType==='touch')return;
    e.preventDefault();card.querySelector('textarea').blur();
    if (!state.tasks.some(task=>task.id===card.dataset.id)) return;
    taskDrag={id:card.dataset.id,pointer:e.pointerId,x:e.clientX,y:e.clientY,active:false,target:null,section:null,mode:'after',handle};handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('keydown',event=>{
    const task=state.tasks.find(item=>item.id===card.dataset.id);
    if(!task)return;
    if(event.altKey&&['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(event.key)){
      const regions=taskRegions();
      if(matchMedia('(max-width:759px)').matches){
        if(event.key==='ArrowDown'){
          event.preventDefault();
          placeTaskInCell(task.id,{row:Math.max(...regions.map(region=>region.row))+1,column:0});
        }
        return;
      }
      const current=regions.find(region=>region.id===taskSection(task));
      if(!current)return;
      event.preventDefault();
      const rowStep=event.key==='ArrowDown'?1:event.key==='ArrowUp'?-1:0;
      const columnStep=event.key==='ArrowRight'||(event.key==='ArrowDown'&&event.shiftKey)?1:event.key==='ArrowLeft'?-1:0;
      placeTaskInCell(task.id,{row:current.row+rowStep,column:current.column+columnStep});
      return;
    }
    if(!['ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();
    const list=groups().filter(group=>group.section===taskSection(task)).flatMap(group=>group.tasks);
    const index=list.findIndex(item=>item.id===task.id);
    const up=event.key==='ArrowUp',neighbor=list[index+(up?-1:1)];
    if(neighbor)moveTask(task.id,neighbor.id,up?'before':'after');
  });
}
function clearDrop(hideGuides=true){
  if(hideGuides)window.QuietTaskGrid?.clear();
  document.querySelectorAll('.drop-before,.drop-after,.drop-panel').forEach(node=>node.classList.remove('drop-before','drop-after','drop-panel'));
}
function cancelTaskDrag(){
  clearDrop();clearCalendarDrop();window.QuietDragScroll?.stop();
  ghost?.remove();ghost=null;
  taskDrag?.lift?.card.classList.remove('touch-drag-source');
  taskDrag?.handle.classList.remove('touch-ready');taskDrag=null;
  if(calendarRenderPending)renderCalendar();
  if(taskRenderPending)requestAnimationFrame(()=>{if(taskRenderPending)renderTasks()});
}
function positionDragPreview(preview,x,y,touch,offsetX=null){
  if(!touch){
    preview.style.left=(x+12)+'px';
    preview.style.top=(y+10)+'px';
    return;
  }
  const width=preview.offsetWidth,height=preview.offsetHeight;
  const left=Math.max(8,Math.min(innerWidth-width-8,x-(offsetX??width/2)));
  preview.style.left=left+'px';
  preview.style.top=Math.max(6,y-height-24)+'px';
}
function beginTaskTouchDrag(card,x,y){
  const task=state.tasks.find(item=>item.id===card.dataset.id),handle=card.querySelector('.task-check');
  if(!task||!handle)return false;
  const rect=card.getBoundingClientRect(),width=Math.min(rect.width,innerWidth-16);
  const label=document.createElement('span'),mark=document.createElement('span');
  label.className='task-drag-lifted-title';label.textContent=task.title;
  mark.className=handle.className;mark.textContent=handle.textContent;
  ghost=document.createElement('div');ghost.className='task-drag-ghost task-drag-lifted';
  ghost.style.width=width+'px';ghost.setAttribute('aria-hidden','true');ghost.append(mark,label);
  taskDrag={id:task.id,pointer:'touch',x,y,active:false,handle,lift:{card,label,offsetX:x-rect.left}};
  card.classList.add('touch-drag-source');
  document.body.append(ghost);
  positionDragPreview(ghost,x,y,true,taskDrag.lift.offsetX);
  return true;
}
function moveTaskPointer(event){
  if(!taskDrag||taskDrag.pointer!==event.pointerId)return;
  event.preventDefault();
  if(!taskDrag.active&&Math.hypot(event.clientX-taskDrag.x,event.clientY-taskDrag.y)<6)return;
  const title=state.tasks.find(task=>task.id===taskDrag.id)?.title||'';
  if(!taskDrag.active){
    taskDrag.active=true;
    if(!ghost){
      ghost=document.createElement('div');
      ghost.className='task-drag-ghost';
      document.body.append(ghost);
    }
  }
  const label=taskDrag.lift?.label||ghost;
  label.textContent=title;
  clearDrop(false);
  clearCalendarDrop();
  if(!event.fromAutoScroll)window.QuietDragScroll?.track(event,moveTaskPointer,()=>!!taskDrag?.active);

  const day=dayAt(event.clientX,event.clientY);
  taskDrag.calendarDate=day;
  taskDrag.todo=null;
  if(day){
    window.QuietTaskGrid?.clear();
    const placement=calendarDropTarget(day,event.clientY,taskDrag.id);
    taskDrag.calendarTarget=placement?.id||null;
    taskDrag.calendarMode=placement?.mode||'after';
    $('calendar').querySelector('[data-date="'+day+'"]')?.classList.add('calendar-drop-date');
    if(placement)showCalendarInsertion(placement,day);
    label.textContent=day+' '+title;
    positionDragPreview(ghost,event.clientX,event.clientY,event.pointerId==='touch',taskDrag.lift?.offsetX);
    return;
  }
  const drop=todoDropTarget(event.clientX,event.clientY,taskDrag.id);
  taskDrag.todo=drop;
  if(drop)paintTodoDrop(drop);
  positionDragPreview(ghost,event.clientX,event.clientY,event.pointerId==='touch',taskDrag.lift?.offsetX);
}
document.addEventListener('pointermove',moveTaskPointer,{passive:false});
function finishTaskPointer(event){
  if(!taskDrag||taskDrag.pointer!==event.pointerId)return;
  if(taskDrag.active&&Number.isFinite(event.clientX)&&Number.isFinite(event.clientY))moveTaskPointer(event);
  const drag=taskDrag;
  if(drag.active)drag.handle.dataset.suppressClick='1';
  cancelTaskDrag();
  if(drag.active&&drag.calendarDate)placeTodoOnCalendar(drag.id,drag.calendarDate,drag.calendarTarget,drag.calendarMode);
  else if(drag.active&&drag.todo)placeTaskInTodo(drag.id,drag.todo);
}
document.addEventListener('pointerup',finishTaskPointer);
document.addEventListener('pointercancel',()=>{if(taskDrag?.pointer!=='touch')cancelTaskDrag()});document.addEventListener('keydown',e=>{if(e.key==='Escape')cancelTaskDrag()});
function showColors(selected,draft=null){
  quickColorPicker=draft;
  const dialog=$('color-dialog');
  dialog.querySelectorAll('[data-color]').forEach(button=>{
    button.hidden=!!draft&&button.dataset.color==='done';
    button.setAttribute('aria-pressed',String(button.dataset.color===selected));
  });
  dialog.showModal();
}
function openColors(id){const t=state.tasks.find(t=>t.id===id);if(!t)return;colorTask=id;showColors(t.status===2?'done':t.color)}
function moveCalendarTask(id,targetId,mode){
  if(placeCalendarTask(id,targetId,mode)){persist();renderCalendar()}
}
function placeCalendarTask(id,targetId,mode,force=false){
  if(id===targetId)return;const ordered=calendarOrder(state.tasks.filter(t=>t.start)),source=ordered.find(t=>t.id===id),rest=ordered.filter(t=>t.id!==id),index=rest.findIndex(t=>t.id===targetId);if(!source||index<0)return;
  const before=ordered.map(t=>t.id).join('|');rest.splice(index+(mode==='after'?1:0),0,source);if(!force&&rest.map(t=>t.id).join('|')===before)return false;rest.forEach((t,i)=>t.calendarRank=i*1024);return true;
}
function rescheduleCalendarTask(id,grabbed,target,targetId,mode){const task=state.tasks.find(t=>t.id===id),dates=task&&shiftedTaskDates(task,grabbed,target);if(!dates||dates.start===task.start&&dates.end===task.end)return;Object.assign(task,dates,{rollAfter:today});if(targetId)placeCalendarTask(id,targetId,mode,true);persist();renderCalendar();renderTasks()}
function calendarDropTarget(day,y,sourceId=calendarDrag?.id){
  const week=day&&$('calendar').querySelector('[data-date="'+day+'"]')?.closest('.week');if(!week)return null;
  const events=[...week.querySelectorAll('.calendar-event')].filter(node=>{const task=state.tasks.find(t=>t.id===node.dataset.id);return task&&task.id!==sourceId&&task.start<=day&&task.end>=day}).sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top);
  for(const node of events){const rect=node.getBoundingClientRect();if(y<rect.top+rect.height/2)return {node,id:node.dataset.id,mode:'before'}}const node=events.at(-1);return node?{node,id:node.dataset.id,mode:'after'}:null;
}
function showCalendarInsertion(placement,day){
  const cell=$('calendar').querySelector('[data-date="'+day+'"]'),week=cell?.closest('.week');if(!week)return;const rect=placement.node.getBoundingClientRect(),bounds=week.getBoundingClientRect(),column=cell.getBoundingClientRect(),gap=parseFloat(getComputedStyle(week.querySelector('.week-events')).rowGap)||4,line=document.createElement('div');
  line.className='calendar-insertion-line';line.setAttribute('aria-hidden','true');line.style.left=(column.left-bounds.left+4)+'px';line.style.width=Math.max(0,column.width-8)+'px';line.style.top=((placement.mode==='before'?rect.top-gap/2:rect.top+rect.height+gap/2)-bounds.top-1)+'px';week.append(line);
}
function clearCalendarDrop(){document.querySelectorAll('.calendar-insertion-line').forEach(line=>line.remove());document.querySelectorAll('.calendar-drop-before,.calendar-drop-after,.calendar-drop-date').forEach(b=>b.classList.remove('calendar-drop-before','calendar-drop-after','calendar-drop-date'))}
function cancelCalendarDrag(){
  clearCalendarDrop();clearDrop();window.QuietDragScroll?.stop();
  calendarGhost?.remove();calendarGhost=null;
  calendarDrag?.source?.classList.remove('touch-drag-source');
  calendarDrag?.handle.classList.remove('calendar-touch-ready');calendarDrag=null;
  if(calendarRenderPending)renderCalendar();
  if(taskRenderPending)requestAnimationFrame(()=>{if(taskRenderPending)renderTasks()});
}
function createCalendarDragPreview(title){
  const preview=document.createElement('div');
  preview.className='task-drag-ghost';
  preview.setAttribute('aria-hidden','true');
  preview.textContent=title;
  document.body.append(preview);
  return preview;
}
function beginCalendarTouchDrag(handle,x,y){
  const event=handle.closest('.calendar-event');
  const task=state.tasks.find(item=>item.id===event?.dataset.id);
  if(!task)return false;
  calendarDrag={id:task.id,pointer:'touch',x,y,active:false,grabbed:dayAt(x,y),mode:'before',handle,source:event};
  calendarGhost=createCalendarDragPreview(task.title);
  event.classList.add('touch-drag-source');
  positionDragPreview(calendarGhost,x,y,true);
  return true;
}
function attachCalendarDrag(handle,event){
  handle.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;clearTimeout(calendarTapTimer);handle.dataset.suppressClick='0';handle.dataset.pointerType=e.pointerType;
    if(e.pointerType==='touch')return;
    e.preventDefault();calendarDrag={id:event.dataset.id,pointer:e.pointerId,x:e.clientX,y:e.clientY,active:false,target:null,date:null,grabbed:dayAt(e.clientX,e.clientY),mode:'before',handle};handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('keydown',e=>{if(!e.altKey||!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const week=event.closest('.week'),events=[...week.querySelectorAll('.calendar-event')].filter(b=>{const a=event.getBoundingClientRect(),r=b.getBoundingClientRect();return r.left<a.right&&r.right>a.left}),index=events.findIndex(b=>b.dataset.id===event.dataset.id),target=events[index+(e.key==='ArrowUp'?-1:1)];if(target)moveCalendarTask(event.dataset.id,target.dataset.id,e.key==='ArrowUp'?'before':'after')});
}
function moveCalendarPointer(e){
  if(!calendarDrag||calendarDrag.pointer!==e.pointerId)return;if(!calendarDrag.active&&Math.hypot(e.clientX-calendarDrag.x,e.clientY-calendarDrag.y)<6)return;e.preventDefault();
  const title=state.tasks.find(task=>task.id===calendarDrag.id)?.title||'';
  if(!calendarDrag.active){
    calendarDrag.active=true;
    calendarGhost??=createCalendarDragPreview(title);
  }
  clearCalendarDrop();clearDrop(false);if(!e.fromAutoScroll)window.QuietDragScroll?.track(e,moveCalendarPointer,()=>!!calendarDrag?.active);
  const todo=todoDropTarget(e.clientX,e.clientY,calendarDrag.id);calendarDrag.todo=todo;
  if(todo){
    calendarDrag.date=null;calendarDrag.target=null;paintTodoDrop(todo);calendarGhost.textContent='待辦事項 '+title;
    positionDragPreview(calendarGhost,e.clientX,e.clientY,e.pointerId==='touch');
    return;
  }
  const dropDate=dayAt(e.clientX,e.clientY),placement=calendarDropTarget(dropDate,e.clientY);calendarDrag.date=dropDate&&dropDate!==calendarDrag.grabbed?dropDate:null;calendarDrag.target=placement?.id||null;
  if(calendarDrag.date)$('calendar').querySelector('[data-date="'+calendarDrag.date+'"]')?.classList.add('calendar-drop-date');
  if(placement){calendarDrag.mode=placement.mode;showCalendarInsertion(placement,dropDate)}
  calendarGhost.textContent=calendarDrag.date?calendarDrag.date+' '+title:title;
  positionDragPreview(calendarGhost,e.clientX,e.clientY,e.pointerId==='touch');
}
document.addEventListener('pointermove',moveCalendarPointer,{passive:false});
function finishCalendarPointer(e){if(!calendarDrag||calendarDrag.pointer!==e.pointerId)return;const drag=calendarDrag;if(drag.active)drag.handle.dataset.suppressClick='1';cancelCalendarDrag();if(drag.active&&drag.todo)placeCalendarInTodo(drag.id,drag.todo);else if(drag.active&&drag.date)rescheduleCalendarTask(drag.id,drag.grabbed,drag.date,drag.target,drag.mode);else if(drag.active&&drag.target)moveCalendarTask(drag.id,drag.target,drag.mode)}
document.addEventListener('pointerup',finishCalendarPointer);
document.addEventListener('pointercancel',()=>{if(calendarDrag?.pointer!=='touch')cancelCalendarDrag()});document.addEventListener('keydown',e=>{if(e.key==='Escape')cancelCalendarDrag()});
$('color-dialog').addEventListener('close',()=>{
  const draft=quickColorPicker;
  quickColorPicker=null;
  if(draft?.input.isConnected&&draft.owner===(cloud?.owner??null))draft.input.focus();
});
$('color-dialog').querySelectorAll('[data-color]').forEach(button=>button.onclick=()=>{
  const color=button.dataset.color;
  if(quickColorPicker){
    if(color!=='done'&&quickColorPicker.owner===(cloud?.owner??null))quickColorPicker.select(color);
    $('color-dialog').close();
    return;
  }
  const task=state.tasks.find(t=>t.id===colorTask);
  $('color-dialog').close();
  if(!task)return;
  if(color==='done')completeTask(task);
  else{task.color=color;task.status=0;persist();render()}
});
function completeTask(t){if(t.status===2)return;const next=QuietTaskRules.next(t,today);t.color='white';t.status=2;t.showCompleted=false;t.completedAt=Date.now();if(next&&!state.tasks.some(item=>item.id===next.id)){next.createdAt=Date.now();next.pos={row:next.id,rank:firstRank(0),col:0,section:0};state.tasks.push(next)}persist();render()}
function openTask(task,start='',end='',source='calendar'){
  if(task===undefined){toast('此事項已變更，請重新選取。');return}if(task&&!state.tasks.some(t=>t.id===task.id)){toast('此事項已變更，請重新選取。');return}taskEditOwner=cloud?.owner||null;taskEditSnapshot=taskEditorSnapshot(task);taskSource=source;editing=task?.id||null;setTaskTone(task?.status===2?'done':task?.color||'white');visibilityChoice.setOptions(source==='todo'?['todo','both','calendar']:task?['calendar','both','todo']:['calendar','both']);$('visibility-both').textContent=source==='todo'?'待辦與月曆':'月曆與待辦';$('task-title').value=task?.title||'';$('task-start').value=task?.start||start;$('task-end').value=task?.end||end;$('task-error').textContent='';$('delete-task').hidden=!editing;$('complete-task').hidden=!editing;$('complete-task').disabled=task?.status===2;$('cancel-task').hidden=!!editing;$('task-dialog-title').textContent=editing?'編輯事項':'新增事項';$('save-task').textContent=editing?'儲存變更':'加入待辦';visibilityChoice.set(task?placementOf(task):source==='calendar'?'calendar':'todo');sectionChoice.set(String(taskSection(task)));placementHadDate=!!($('task-start').value||$('task-end').value);placementAutomatic=false;placementExplicit=false;updatePlacementFields();syncDateDisplays();QuietContent.load(task);if(!$('task-dialog').open)$('task-dialog').showModal();requestAnimationFrame(()=>QuietContent.resize($('task-title')));$('task-title').focus();
}
function taskEditorSnapshot(task){return JSON.stringify(task&&['title','content','start','end','status','color','hidden','calendarVisible','repeat','repeatSeries','repeatStep','repeatStart','repeatEnd'].map(key=>task[key]))}
function syncDateDisplays(){for(const id of ['task-start','task-end'])$(id+'-display').textContent=$(id).value?$(id).value.replaceAll('-','/'):'年／月／日';window.QuietDatePicker?.refresh?.()}
function updatePlacementFields(){
  const todoOnly=$('task-visibility').value==='todo';
  $('task-section-field').hidden=true;
  $('task-date-fields').hidden=todoOnly;
  $('task-repeat-field').hidden=todoOnly;
  $('task-error').textContent='';
}
$('task-visibility').addEventListener('change',()=>{placementExplicit=true;placementAutomatic=false;updatePlacementFields()});
function syncDatePlacement(){syncDateDisplays();const hasDate=!!($('task-start').value||$('task-end').value);if(taskSource==='todo'){if(hasDate&&!placementHadDate&&$('task-visibility').value==='todo'){visibilityChoice.set('both');placementAutomatic=true;updatePlacementFields()}else if(!hasDate&&placementAutomatic){visibilityChoice.set('todo');placementAutomatic=false;updatePlacementFields()}}placementHadDate=hasDate}

function addTask(data,source='todo',section=0,atEnd=false){const id=uid(),calendar=source==='calendar';const task={id,...data,status:0,color:['white','gray','blue','red','lavender','orange','mint'].includes(data.color)?data.color:'white',rewardGranted:false,createdAt:Date.now(),pos:{row:id,rank:calendar||atEnd?lastRank(section):firstRank(section),col:0,section}};state.tasks.push(task);persist();render();return task}
$('heading-add').onclick=()=>openTask(null,'','','todo');
$('task-form').addEventListener('submit',e=>{
  e.preventDefault();if(taskEditOwner!==(cloud?.owner||null)){toast('登入帳號已改變，請重新開啟事項。');$('task-dialog').close();return}let title=$('task-title').value.trim(),start=$('task-start').value,end=$('task-end').value;if(!title)return;
  if(!start&&($('task-visibility').value!=='todo'||(!editing&&!placementExplicit))){const parsed=parseTask(title,view.getFullYear());if(parsed.error){$('task-error').textContent=parsed.error;return}if(parsed.start){title=parsed.title;start=parsed.start;end=parsed.end;$('task-start').value=start;$('task-end').value=end;syncDatePlacement()}}
  const mode=$('task-visibility').value,section=editing?taskSection(state.tasks.find(t=>t.id===editing)):0;
  if(mode==='todo')start=end='';
  if(start&&!end)end=start;if(end&&!start)start=end;if((start&&(!valid(start)||!valid(end)))||end<start){$('task-error').textContent='結束日期不能早於開始日期。';return}if(mode==='calendar'&&!start){$('task-error').textContent='只在月曆顯示的事項，請先選擇日期。';return}
  const repeat=mode==='todo'?'none':$('task-repeat').value;if(repeat!=='none'&&!start){$('task-error').textContent='重複事項請先選擇日期。';return}
  const original=editing?state.tasks.find(t=>t.id===editing):null;if(editing&&!original){$('task-error').textContent='此事項已移除，請重新新增。';return}
  if(editing&&taskEditSnapshot!==taskEditorSnapshot(original)){$('task-error').textContent='這筆事項已在其他地方更新。請保留草稿並重新開啟後再編輯。';return}
  const repeatChanged=repeat!==(original?.repeat||'none')||start!==(original?.start||'')||end!==(original?.end||'');
  const repeatFields=repeat==='none'?{repeat:'none',repeatSeries:'',repeatStep:0,repeatStart:'',repeatEnd:''}:repeatChanged||!original?.repeatSeries?{repeat,repeatSeries:uid(),repeatStep:0,repeatStart:start,repeatEnd:end}:{repeat,repeatSeries:original.repeatSeries,repeatStep:original.repeatStep||0,repeatStart:original.repeatStart,repeatEnd:original.repeatEnd};
  const tone=$('task-tone').value,finishing=tone==='done';let savedTask=null;const data={title,start,end,...(start&&(!original||start!==original.start||end!==original.end)?{rollAfter:today}:{}),content:$('task-content').value,...repeatFields,color:tone==='done'?'white':tone,...placementFields(mode)};if(editing){const t=state.tasks.find(t=>t.id===editing);if(t){Object.assign(t,data);savedTask=t;if(!finishing&&t.status===2)t.status=0;if(taskSection(t)!==section)t.pos={row:uid(),rank:firstRank(section),col:0,section}}persist();render()}else savedTask=addTask(data,taskSource,section);$('task-dialog').close();if(finishing&&savedTask)completeTask(savedTask)
});
$('task-start').addEventListener('change',()=>{if(!$('task-end').value||$('task-end').value<$('task-start').value)$('task-end').value=$('task-start').value;syncDatePlacement()});
$('task-end').addEventListener('change',syncDatePlacement);$('task-start').addEventListener('input',syncDatePlacement);$('task-end').addEventListener('input',syncDatePlacement);
$('complete-task').onclick=()=>{setTaskTone('done');$('task-form').requestSubmit()};
$('delete-task').onclick=()=>{const id=editing;$('task-dialog').close();askConfirm('刪除事項？','確定刪除這個事項？','刪除',()=>{state.tasks=state.tasks.filter(t=>t.id!==id);persist();render()})};
function goToToday(){
  window.scrollTo(0,0);
  checkCalendarDay();
  const current=date(today);
  view=new Date(current.getFullYear(),current.getMonth(),1,12);
  if(calendarScroller?.enabled)calendarScroller.goTo(current,true,'upper-center');
  else renderCalendar();
}
$('today-button').onclick=()=>{const button=$('today-button');button.classList.add('today-feedback');clearTimeout(todayFeedbackTimer);todayFeedbackTimer=setTimeout(()=>button.classList.remove('today-feedback'),120);goToToday();renderTasks()};
function freeSlot(){const used=new Set(state.plants.map(p=>p.slot));let i=0;while(used.has(i))i++;return i}
function renderGarden(){$('plant-tray').hidden=true}
function openPlant(p){
  selectedPlant=p.id;$('plant-preview').innerHTML=art(p.type);$('plant-title').textContent=names[p.type];const ingredient=QuietRewards.INGREDIENTS.includes(p.type),kinds=new Set(state.plants.map(x=>x.type)),total=state.plants.filter(x=>x.type==='meal').length;
  $('plant-desc').hidden=['meal2','meal3'].includes(p.type);$('plant-desc').textContent=ingredient?`已收集 ${QuietRewards.INGREDIENTS.filter(t=>kinds.has(t)).length} / 7 種食材`:p.type==='meal'?`已收集 ${total} 個單人吃飯表情`:'正在換算原本的收集獎勵。';
  $('recipe-preview').hidden=!ingredient;$('recipe-preview').replaceChildren();if(ingredient)for(const type of QuietRewards.INGREDIENTS){const icon=document.createElement('span');icon.className=kinds.has(type)?'':'missing';icon.innerHTML=art(type);icon.title=names[type];icon.setAttribute('aria-label',names[type]+(kinds.has(type)?'，已收集':'，尚未收集'));$('recipe-preview').append(icon)}
  $('upgrade-plant').hidden=!ingredient;$('upgrade-plant').disabled=!QuietRewards.plan(state.plants,'meal',p.id);$('upgrade-plant').textContent='七種食材合併成開心吃飯';
  if(!$('plant-dialog').open)$('plant-dialog').showModal();
}
function combineMeal(){const chosen=selectedPlant;if(!QuietRewards.plan(state.plants,'meal',chosen))return;$('plant-dialog').close();askConfirm('核定合併？','使用米飯、雞蛋、水蓮、雞肉、烏龍麵、香菇、鮭魚各一份。','核定合併',()=>{const current=QuietRewards.plan(state.plants,'meal',chosen);if(!current){toast('收集內容已變更，請重新選擇。');return}const op={opId:uid(),action:'combine',id:uid(),recipe:'meal',slot:current.slot,sources:current.sources};state.plants=state.plants.filter(p=>!op.sources.includes(p.id));state.plants.push({id:op.id,type:'meal',slot:op.slot});newPlantId=op.id;cloud.upgrade(op);renderGarden()})}
$('upgrade-plant').onclick=combineMeal;
$('move-plant').onclick=()=>{moving=selectedPlant;$('plant-dialog').close();renderGarden()};
$('remove-plant').onclick=()=>{const id=selectedPlant;$('plant-dialog').close();askConfirm('清除收集物？','此操作無法復原。','清除',()=>{state.plants=state.plants.filter(p=>p.id!==id);persist();renderGarden()})};
function askConfirm(title,description,label,callback){$('confirm-title').textContent=title;$('confirm-description').textContent=description;$('confirm-action').textContent=label;confirmCallback=callback;$('confirm-dialog').showModal()}
$('confirm-action').onclick=()=>{const callback=confirmCallback;confirmCallback=null;$('confirm-dialog').close();callback?.()};
document.querySelectorAll('.close-dialog').forEach(b=>b.onclick=()=>b.closest('dialog').close());document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}));
function renderNotes(){QuietDiary.renderEditor();window.QuietImportant?.render()}
function openCalendarDate(start,end=start){openTask(null,start,end)}
function render(){renderCalendar();renderTasks();renderGarden();renderNotes()}
let oldMobile=innerWidth<=759;window.addEventListener('resize',()=>{calendarScroller?.resize();const mobile=innerWidth<=759;if(mobile!==oldMobile){oldMobile=mobile;renderGarden()}document.querySelectorAll('.task-editor').forEach(resizeEditor)});
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('pageshow',e=>{if(e.persisted)goToToday()});
function checkCalendarDay() {
  const current = taipeiToday();
  const dayChanged = current !== today;
  today = current;
  const tasksRolled = cloud?.rollForward(today);
  if (dayChanged || tasksRolled) renderCalendar();
  if (tasksRolled) {
    renderTasks();
    QuietDiary.refreshDay();
  }
  if (dayChanged) renderNotes();
}
setInterval(checkCalendarDay,60000);window.addEventListener('focus',checkCalendarDay);document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkCalendarDay()});
render();calendarScroller=new QuietCalendarScroll($('calendar'),{renderMonth:createCalendarMonth,onMonth:month=>{view=month;$('month-label').textContent=month.getFullYear()+'/'+String(month.getMonth()+1).padStart(2,'0')},busy:()=>!!calendarDrag||!!taskDrag||$('calendar').classList.contains('range-selecting')});
calendarScroller.setEnabled(true,view);window.QuietCalendarHeight?.measureDefault();goToToday();QuietHolidays.onChange(renderCalendar);
cloud=new QuietGuestStorage(cache,()=>state,(next,accountChanged)=>{
  if(accountChanged){
    document.activeElement?.blur();
    quickDrafts.clear();
    cancelTaskDrag();
    cancelCalendarDrag();
    $('calendar').classList.remove('range-selecting');
    document.querySelectorAll('dialog[open]:not(#account-dialog)').forEach(dialog=>dialog.close());
  }
  const previous=state;state=next;
  if(accountChanged){
    renderCalendar();renderTasks(true);renderGarden();renderNotes();return;
  }
  if(recordSignature(previous.tasks,['title','start','end','status','color','calendarRank','calendarVisible'])!==recordSignature(next.tasks,['title','start','end','status','color','calendarRank','calendarVisible']))renderCalendar();
  if(recordSignature(previous.tasks,['title','content','repeat','start','end','status','color','pos','createdAt','hidden','showCompleted'])!==recordSignature(next.tasks,['title','content','repeat','start','end','status','color','pos','createdAt','hidden','showCompleted']))renderTasks();
  if(recordSignature(previous.plants,['type','slot'])!==recordSignature(next.plants,['type','slot'])){renderGarden();if($('plant-dialog').open){const selected=state.plants.find(p=>p.id===selectedPlant);if(selected)openPlant(selected);else $('plant-dialog').close()}}
  if(recordSignature(previous.notes)!==recordSignature(next.notes)){renderNotes();if(recordSignature(previous.notes.filter(n=>QuietRegions.isNote(n.id)))!==recordSignature(next.notes.filter(n=>QuietRegions.isNote(n.id))))renderTasks();if(recordSignature(previous.notes.filter(n=>QuietDays.diaryDate(n,today)))!==recordSignature(next.notes.filter(n=>QuietDays.diaryDate(n,today))))renderCalendar()}QuietDiary.refreshDay();
},setLocalStorageStatus);
checkCalendarDay();



