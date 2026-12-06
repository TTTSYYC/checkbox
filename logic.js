(function(root){
  const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const date = s => {const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
  const valid = s => /^\d{4}-\d{2}-\d{2}$/.test(s||'') && iso(date(s))===s && +s.slice(0,4)>=1900 && +s.slice(0,4)<=2200;
  const addDays = (s,n) => {const d=date(s);d.setDate(d.getDate()+n);return iso(d)};
  const diaryDate=(note,today)=>note?.id?.startsWith('diary:')?note.id.slice(6):note?.id==='notes-main'?(note.date||today):'';
  const diaryText=(notes,day,today)=>notes.filter(n=>diaryDate(n,today)===day).map(n=>n.text).filter(Boolean).join('\n\n');
  const diaryPreviewVisible=(day,today)=>valid(day)&&valid(today)&&day<today;
  const completionDayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'});
  function isPastCompletedTask(task,today){
    if(task.status!==2||!valid(today))return false;
    const end=task.end||task.start;if(valid(end)&&end<today)return true;
    if(task.completedAt===undefined||task.completedAt===null||task.completedAt==='')return false;
    const completed=new Date(task.completedAt);return Number.isFinite(completed.getTime())&&completionDayFormat.format(completed)<today;
  }
  function shiftedTaskDates(task,grabbed,target){
    if(!valid(task.start)||!valid(task.end)||!valid(grabbed)||!valid(target)||grabbed<task.start||grabbed>task.end)return null;
    const days=Math.round((date(target)-date(grabbed))/86400000),start=addDays(task.start,days),end=addDays(task.end,days);
    return valid(start)&&valid(end)?{start,end}:null;
  }
  function parseTask(raw,year){
    raw=raw.trim();
    const match=raw.match(/^(?:(\d{4})[\/\-])?(\d{1,2})[\/\-](\d{1,2})(?:\s*[-–—~～至]\s*(?:(\d{4})[\/\-])?(\d{1,2})[\/\-](\d{1,2}))?\s+([\s\S]+)$/);
    if(!match){
      if(/^(?:\d{4}[\/\-])?\d{1,2}[\/\-]\d{1,2}(?:\s|[-–—~～至]|$)/.test(raw))return {error:'請在日期後加上空白與事項，例如 10/15 老四川。'};
      return {title:raw,start:'',end:''};
    }
    let y=+(match[1]||year),start=`${y}-${match[2].padStart(2,'0')}-${match[3].padStart(2,'0')}`,end=start;
    if(match[5]){
      let ey=+(match[4]||y);end=`${ey}-${match[5].padStart(2,'0')}-${match[6].padStart(2,'0')}`;
      if(!match[4]&&end<start){ey++;end=`${ey}-${match[5].padStart(2,'0')}-${match[6].padStart(2,'0')}`;}
    }
    if(!valid(start)||!valid(end))return {error:'這個日期不存在，請檢查月份與天數。'};
    if(end<start)return {error:'結束日期不能早於開始日期。'};
    return {title:match[7].trim(),start,end};
  }
  function calendarOrder(tasks){return [...tasks].sort((a,b)=>Number(a.status===2)-Number(b.status===2)||(a.calendarRank??date(a.start).getTime())-(b.calendarRank??date(b.start).getTime())||a.start.localeCompare(b.start)||b.end.localeCompare(a.end)||(a.id||'').localeCompare(b.id||''))}
  const taskSection=t=>Number.isSafeInteger(t?.pos?.section)&&t.pos.section>=0?t.pos.section:0;
  const isTodoTask=t=>!t.hidden||!t.start;
  const placementOf=t=>t.hidden&&t.start?'calendar':t.calendarVisible===false?'todo':'both';
  const placementFields=mode=>({hidden:mode==='calendar',calendarVisible:mode!=='todo'});
  function weekSegments(tasks,start,limitStart='',limitEnd=''){
    const end=addDays(start,6),lower=limitStart>start?limitStart:start,upper=limitEnd&&limitEnd<end?limitEnd:end,lanes=[];if(lower>upper)return [];
    return calendarOrder(tasks.filter(t=>t.calendarVisible!==false&&t.start&&t.start<=upper&&t.end>=lower)).map(t=>{
      const from=Math.round((date(t.start<lower?lower:t.start)-date(start))/86400000),to=Math.round((date(t.end>upper?upper:t.end)-date(start))/86400000);
      // Active tasks are placed first. Only dates covered by both events constrain their stacking order.
      let lane=0;
      for(let i=0;i<lanes.length;i++){
        if(lanes[i]?.some(span=>span.from<=to&&span.to>=from))lane=i+1;
      }
      (lanes[lane]??=[]).push({from,to});
      return {task:t,from,to,lane,left:t.start<lower,right:t.end>upper};
    });
  }
  function upgradePlants(plants,id){
    const target=plants.find(p=>p.id===id);if(!target||target.type==='fruit')return null;
    const candidates=plants.filter(p=>p.type===target.type),selected=[target,...candidates.filter(p=>p.id!==id).slice(0,6)];
    if(selected.length<7)return null;
    const removed=new Set(selected.map(p=>p.id));
    return {plants:plants.filter(p=>!removed.has(p.id)),type:target.type==='grass'?'tree':'fruit',slot:target.slot};
  }
  function validBackup(data){
    if(data?.version!==1||!Array.isArray(data.tasks)||!Array.isArray(data.plants)||data.tasks.length>10000||data.plants.length>10000)return false;
    if(data.tasks.some(t=>t&&((t.content!==undefined&&(typeof t.content!=='string'||t.content.length>30000))||(t.repeat!==undefined&&!['none','weekly','monthly','yearly'].includes(t.repeat))||(t.repeatSeries!==undefined&&(typeof t.repeatSeries!=='string'||t.repeatSeries.length>80))||(t.repeatStep!==undefined&&(!Number.isInteger(t.repeatStep)||t.repeatStep<0||t.repeatStep>20000))||(['repeatStart','repeatEnd','rollAfter'].some(k=>t[k]!==undefined&&t[k]!==''&&!valid(t[k])))||['hidden','calendarVisible','showCompleted'].some(k=>t[k]!==undefined&&typeof t[k]!=='boolean'))))return false;
    if(data.notes!==undefined){const ids=new Set();if(!Array.isArray(data.notes)||data.notes.length>10000||!data.notes.every(n=>{if(!n||ids.has(n.id)||!(n.id==='notes-main'||n.id==='important-main'||(root.QuietRegions?.isNote(n.id)&&root.QuietRegions.validNote(n))||(/^diary:\d{4}-\d{2}-\d{2}$/.test(n.id)&&valid(n.id.slice(6))))||(n.id==='important-main'&&(n.date!==undefined||n.drawing!==undefined||n.drawingAspect!==undefined))||typeof n.text!=='string'||n.text.length>10000||(n.date!==undefined&&!valid(n.date))||(n.drawing!==undefined&&!root.QuietSketch?.valid(n.drawing))||(n.drawingAspect!==undefined&&!root.QuietSketch?.validAspect(n.drawingAspect)))return false;ids.add(n.id);return true}))return false;}
    const seenTasks=new Set(),seenPlants=new Set();
    return data.tasks.every(t=>{if(!t||typeof t.id!=='string'||seenTasks.has(t.id)||typeof t.title!=='string'||!t.title.trim()||t.title.length>300||![0,1,2].includes(t.status)||!((t.start===''&&t.end==='')||(valid(t.start)&&valid(t.end)&&t.end>=t.start))||typeof t.rewardGranted!=='boolean')return false;seenTasks.add(t.id);return true})&&data.plants.every(p=>{if(!p||typeof p.id!=='string'||seenPlants.has(p.id)||!['grass','tree','fruit','rice','egg','tomato','carrot','broccoli','mushroom','salmon','meal','meal2','meal3'].includes(p.type)||!Number.isInteger(p.slot)||p.slot<0||p.slot>100000)return false;seenPlants.add(p.id);return true});
  }
  root.QuietDays={iso,date,valid,addDays,diaryDate,diaryText,diaryPreviewVisible,isPastCompletedTask,shiftedTaskDates,parseTask,calendarOrder,weekSegments,upgradePlants,validBackup,isTodoTask,taskSection,placementOf,placementFields};
  if(typeof module!=='undefined')module.exports=root.QuietDays;
})(typeof window!=='undefined'?window:globalThis);
