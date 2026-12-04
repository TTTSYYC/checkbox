(function(root){
  const validSection=value=>Number.isSafeInteger(value)&&value>=0;
  const sectionOf=task=>validSection(task?.pos?.section)?task.pos.section:0;
  const isNote=id=>typeof id==='string'&&/^task-region:[0-9]{1,16}$/.test(id)&&validSection(Number(id.slice(12)))&&Number(id.slice(12))>1;
  function decode(text){try{const v=JSON.parse(text);return v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>['row','column'].includes(k))&&[v.row,v.column].every(n=>Number.isInteger(n)&&n>=0&&n<=100)?{row:v.row,column:v.column}:null}catch{return null}}
  const validNote=note=>isNote(note?.id)&&typeof note.text==='string'&&!!decode(note.text)&&Object.keys(note).every(k=>['id','text'].includes(k));
  function resolve(notes=[],tasks=[]){
    const result=[{id:0,row:0,column:0},{id:1,row:0,column:1}],seen=new Set([0,1]),occupied=new Set(['0:0','0:1']);
    const add=(id,position)=>{if(seen.has(id))return;let {row,column}=position;while(occupied.has(row+':'+column)){if(column<100)column++;else{column=0;row++}}seen.add(id);occupied.add(row+':'+column);result.push({id,row,column})};
    for(const n of notes.filter(validNote).sort((a,b)=>Number(a.id.slice(12))-Number(b.id.slice(12))))add(Number(n.id.slice(12)),decode(n.text));
    // Recover a destination even if a device receives the task before its region.
    for(const id of [...new Set(tasks.map(sectionOf))].sort((a,b)=>a-b))if(!seen.has(id))add(id,{row:Math.max(...result.map(r=>r.row))+1,column:0});
    return result.sort((a,b)=>a.row-b.row||a.column-b.column||a.id-b.id);
  }
  function active(notes,tasks){
    const sections=new Set(tasks.map(sectionOf));
    return resolve(notes.filter(note=>!isNote(note.id)||sections.has(Number(note.id.slice(12)))),tasks);
  }
  function destination(regions,direction,source){
    const region=regions.find(r=>r.id===source)||regions[0];
    if(direction==='down')return {row:Math.max(...regions.filter(r=>r.column===region.column).map(r=>r.row))+1,column:region.column};
    return {row:region.row,column:Math.max(...regions.filter(r=>r.row===region.row).map(r=>r.column))+1};
  }
  function dropDirection(x,y,bounds,row=bounds,column=bounds){
    if(!bounds)return null;
    if(x>=Math.min(row.right,bounds.right)-4&&y>=row.top&&y<=row.bottom)return 'right';
    if(y>=column.bottom-4&&y<=bounds.bottom+40&&x>=column.left&&x<=column.right)return 'down';
    return null;
  }
  root.QuietRegions={validSection,sectionOf,isNote,decode,validNote,resolve,active,destination,dropDirection};if(typeof module!=='undefined')module.exports=root.QuietRegions;
})(typeof window!=='undefined'?window:globalThis);
