(function(root){
  'use strict';
  const MIN='1900-01-01',MAX='2200-12-31';
  const stamp=d=>`${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
  const parse=s=>new Date(s+'T12:00:00Z');
  const valid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>=MIN&&s<=MAX&&stamp(parse(s))===s;
  function monthDays(year,month){
    const first=new Date(Date.UTC(year,month,1,12)),offset=first.getUTCDay(),count=new Date(Date.UTC(year,month+1,0,12)).getUTCDate();
    return Array.from({length:42},(_,i)=>i>=offset&&i<offset+count?stamp(new Date(Date.UTC(year,month,i-offset+1,12))):null);
  }
  function move(day,amount){const d=parse(day);d.setUTCDate(d.getUTCDate()+amount);return stamp(d)}
  function shiftMonth(day,amount){const d=parse(day),n=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+amount);d.setUTCDate(Math.min(n,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));return stamp(d)}
  const clamp=(value,min,max)=>value<min?min:value>max?max:value;
  function position(anchor,viewport,width,height){
    const pad=12,left=viewport.left||0,top=viewport.top||0,w=Math.min(width,Math.max(0,viewport.width-pad*2)),h=Math.min(height,Math.max(0,viewport.height-pad*2));
    const below=anchor.bottom+8,above=anchor.top-h-8;
    return {left:Math.max(left+pad,Math.min(anchor.left,left+viewport.width-pad-w)),top:Math.max(top+pad,Math.min(below+h<=top+viewport.height-pad?below:above,top+viewport.height-pad-h)),width:w,maxHeight:Math.max(0,viewport.height-pad*2)};
  }
  const model={valid,monthDays,move,shiftMonth,clamp,position};root.QuietDatePicker=model;
  if(typeof module==='object'&&module.exports)module.exports=model;
  if(!root.document)return;
  const doc=root.document;
  function boot(){
    const dialog=doc.createElement('dialog');dialog.id='date-picker';dialog.className='date-picker';dialog.setAttribute('aria-labelledby','date-picker-label');
    dialog.innerHTML='<div class="dp-top"><span id="date-picker-label"></span><button type="button" class="dp-close close-icon" aria-label="關閉"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="dp-navigation"><button type="button" class="dp-prev" aria-label="上一個月"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m17 5-10 7 10 7"/></svg></button><button type="button" class="dp-heading" aria-live="polite"></button><button type="button" class="dp-next" aria-label="下一個月"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 5 10 7-10 7"/></svg></button></div><div class="dp-weekdays" aria-hidden="true"></div><div class="dp-grid" role="group"></div><div class="dp-footer"><button type="button" class="dp-clear">清除日期</button><button type="button" class="dp-today">今天</button></div>';
    doc.body.append(dialog);
    const find=s=>dialog.querySelector(s),grid=find('.dp-grid'),heading=find('.dp-heading'),weekdays=find('.dp-weekdays');
    let input,trigger,year,month,active,mode='days',yearStart,minimum=MIN,maximum=MAX;
    const en=()=>doc.documentElement.lang==='en';
    const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).reduce((a,p)=>({...a,[p.type]:p.value}),{});
    function todayISO(){const d=today();return `${d.year}-${d.month}-${d.day}`}
    const label=()=>en()?({'task-start':'Start date','task-end':'End date','diary-date':'Daily log date'})[input.id]:({'task-start':'開始日期','task-end':'結束日期','diary-date':'日記日期'})[input.id];
    function bounds(){
      minimum=valid(input.getAttribute('min'))?input.getAttribute('min'):MIN;maximum=valid(input.getAttribute('max'))?input.getAttribute('max'):MAX;
      const start=doc.getElementById('task-start').value;if(input.id==='task-end'&&valid(start))minimum=minimum>start?minimum:start;
    }
    function updateTriggers(){
      for(const button of doc.querySelectorAll('[data-date-input]')){
        const field=doc.getElementById(button.dataset.dateInput),name=en()?({'task-start':'Start date','task-end':'End date','diary-date':'Daily log date'})[field.id]:({'task-start':'開始日期','task-end':'結束日期','diary-date':'日記日期'})[field.id];
        button.setAttribute('aria-label',name+(valid(field.value)?' '+field.value.replaceAll('-','/'):(en()?', choose date':'，選擇日期')));
      }
    }
    function layout(){
      if(!dialog.open||!trigger)return;
      const vv=root.visualViewport,v={left:vv?.offsetLeft||0,top:vv?.offsetTop||0,width:vv?.width||root.innerWidth,height:vv?.height||root.innerHeight};
      dialog.style.maxHeight=Math.max(0,v.height-24)+'px';dialog.style.width=Math.min(328,v.width-24)+'px';
      const p=position(trigger.getBoundingClientRect(),v,dialog.getBoundingClientRect().width,dialog.getBoundingClientRect().height);
      dialog.style.left=p.left+'px';dialog.style.top=p.top+'px';
    }
    function focusActive(){const target=grid.querySelector('[tabindex="0"]')||grid.querySelector('button:not(:disabled)');target?.focus({preventScroll:true})}
    function render(focus=false){
      const english=en(),now=todayISO();bounds();find('#date-picker-label').textContent=label();
      find('.dp-close').setAttribute('aria-label',english?'Close':'關閉');
      find('.dp-clear').textContent=english?'Clear date':'清除日期';find('.dp-clear').hidden=input.id==='diary-date';
      find('.dp-today').textContent=english?'Today':'今天';find('.dp-today').disabled=now<minimum||now>maximum;
      const prev=find('.dp-prev'),next=find('.dp-next');
      prev.setAttribute('aria-label',english?(mode==='days'?'Previous month':'Previous years'):(mode==='days'?'上一個月':'往前年份'));
      next.setAttribute('aria-label',english?(mode==='days'?'Next month':'Next years'):(mode==='days'?'下一個月':'往後年份'));
      heading.textContent=mode==='days'?`${year}/${String(month+1).padStart(2,'0')}`:mode==='months'?String(year):`${yearStart} – ${Math.min(yearStart+11,2200)}`;
      heading.setAttribute('aria-label',english?(mode==='days'?'Choose month and year':mode==='months'?'Choose year':'Choose a year'):(mode==='days'?'選擇月份與年份':mode==='months'?'選擇年份':'選擇年份'));
      weekdays.hidden=mode!=='days';weekdays.replaceChildren();
      if(mode==='days')for(const text of english?['S','M','T','W','T','F','S']:['日','一','二','三','四','五','六']){const cell=doc.createElement('span');cell.textContent=text;weekdays.append(cell)}
      grid.className='dp-grid dp-'+mode;grid.setAttribute('aria-label',heading.textContent);grid.replaceChildren();
      const first=stamp(new Date(Date.UTC(year,month,1,12))),last=stamp(new Date(Date.UTC(year,month+1,0,12)));
      prev.disabled=mode==='days'?first.slice(0,7)<=minimum.slice(0,7):mode==='months'?year<=+minimum.slice(0,4):yearStart<=+minimum.slice(0,4);
      next.disabled=mode==='days'?last.slice(0,7)>=maximum.slice(0,7):mode==='months'?year>=+maximum.slice(0,4):yearStart+11>=+maximum.slice(0,4);
      const items=mode==='days'?monthDays(year,month):Array.from({length:12},(_,i)=>mode==='months'?i:yearStart+i);
      for(const [index,value] of items.entries()){
        if(value===null){const blank=doc.createElement('span');blank.setAttribute('aria-hidden','true');grid.append(blank);continue}
        const button=doc.createElement('button');button.type='button';let chosen=false;
        if(mode==='days'){
          button.textContent=String(+value.slice(8));button.dataset.date=value;button.disabled=value<minimum||value>maximum;chosen=value===input.value;
          button.setAttribute('aria-label',value.replaceAll('-','/'));button.setAttribute('aria-pressed',String(chosen));
          if(value===now){button.classList.add('dp-current');button.setAttribute('aria-current','date')}
          if(index%7===0||index%7===6)button.classList.add('dp-weekend');
          button.tabIndex=value===active?0:-1;button.onclick=()=>choose(value);
        }else if(mode==='months'){
          button.textContent=english?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][value]:`${value+1}月`;
          const key=`${year}-${String(value+1).padStart(2,'0')}`;button.disabled=key<minimum.slice(0,7)||key>maximum.slice(0,7);chosen=valid(input.value)&&input.value.slice(0,7)===key;
          button.onclick=()=>{month=value;mode='days';active=clamp(stamp(new Date(Date.UTC(year,month,1,12))),minimum,maximum);render(true)};
        }else{
          button.textContent=value;button.disabled=value<+minimum.slice(0,4)||value>+maximum.slice(0,4);chosen=value===year;
          button.onclick=()=>{year=value;mode='months';render(true)};
        }
        if(mode!=='days')button.tabIndex=chosen?0:-1;
        if(chosen)button.classList.add('dp-selected');grid.append(button);
      }
      if(!grid.querySelector('[tabindex="0"]:not(:disabled)')){const first=grid.querySelector('button:not(:disabled)');if(first)first.tabIndex=0}
      layout();if(focus)focusActive();
    }
    function close(){if(dialog.open)dialog.close()}
    function choose(value){
      if(value!==''&&(!valid(value)||value<minimum||value>maximum))return;
      input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));updateTriggers();close();
    }
    function open(field,button){
      input=field;trigger=button;bounds();active=clamp(valid(input.value)?input.value:todayISO(),minimum,maximum);year=+active.slice(0,4);month=+active.slice(5,7)-1;mode='days';
      render();trigger.setAttribute('aria-expanded','true');dialog.showModal();layout();focusActive();
    }
    find('.dp-close').onclick=close;find('.dp-clear').onclick=()=>choose('');find('.dp-today').onclick=()=>choose(todayISO());
    heading.onclick=()=>{if(mode==='days')mode='months';else if(mode==='months'){mode='years';yearStart=1900+Math.floor((year-1900)/12)*12}else mode='months';render(true)};
    function navigate(delta){
      if(mode==='days'){const d=new Date(Date.UTC(year,month+delta,1,12));year=d.getUTCFullYear();month=d.getUTCMonth();active=clamp(stamp(d),minimum,maximum)}
      else if(mode==='months')year+=delta;else yearStart+=delta*12;
      render();
    }
    find('.dp-prev').onclick=()=>navigate(-1);find('.dp-next').onclick=()=>navigate(1);
    dialog.addEventListener('click',e=>{e.stopPropagation();const r=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))close()});
    dialog.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
      if(!e.target.closest('.dp-grid'))return;
      if(mode!=='days'){
        const buttons=Array.from(grid.querySelectorAll('button')),index=buttons.indexOf(e.target);
        const step=({ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3})[e.key];
        let target=e.key==='Home'?0:e.key==='End'?buttons.length-1:step?Math.max(0,Math.min(buttons.length-1,index+step)):null;
        if(target!==null){e.preventDefault();e.stopPropagation();while(buttons[target]?.disabled&&target>=0&&target<buttons.length)target+=step&&step<0?-1:1;if(buttons[target]&&!buttons[target].disabled){buttons.forEach(b=>b.tabIndex=-1);buttons[target].tabIndex=0;buttons[target].focus({preventScroll:true})}}
        return;
      }
      let next;const current=e.target.dataset.date||active;
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))next=move(current,({ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7})[e.key]);
      else if(e.key==='Home')next=move(current,-parse(current).getUTCDay());
      else if(e.key==='End')next=move(current,6-parse(current).getUTCDay());
      else if(e.key==='PageUp'||e.key==='PageDown')next=shiftMonth(current,(e.key==='PageUp'?-1:1)*(e.shiftKey?12:1));
      if(next){e.preventDefault();e.stopPropagation();active=clamp(next,minimum,maximum);year=+active.slice(0,4);month=+active.slice(5,7)-1;render(true)}
    });
    dialog.addEventListener('close',()=>{trigger?.setAttribute('aria-expanded','false');trigger?.focus({preventScroll:true})});
    for(const button of doc.querySelectorAll('[data-date-input]')){
      button.onclick=()=>open(doc.getElementById(button.dataset.dateInput),button);
      button.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();button.click()}});
    }
    doc.addEventListener('quiet-language-change',()=>{updateTriggers();if(dialog.open)render()});
    doc.addEventListener('change',updateTriggers);doc.getElementById('heading-add').addEventListener('click',updateTriggers);
    root.addEventListener('resize',layout);root.addEventListener('scroll',layout,{passive:true,capture:true});
    root.visualViewport?.addEventListener('resize',layout);root.visualViewport?.addEventListener('scroll',layout);
    model.refresh=updateTriggers;updateTriggers();
  }
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(typeof window==='object'?window:globalThis);
