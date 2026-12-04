(function(){
  const id='important-main';
  let dirty=false,pending=false,editorOwner,timer;
  const input=()=>document.getElementById('important-input');
  const owner=()=>cloud?.owner||null;
  const text=()=>state.notes.find(note=>note.id===id)?.text||'';
  function resize(){
    const field=input();if(!field||field.offsetParent===null)return;
    const lineHeight=typeof getComputedStyle==='function'?parseFloat(getComputedStyle(field).lineHeight)||28:28;
    field.style.height='0px';field.style.height=Math.max(lineHeight,field.scrollHeight)+'px';
  }
  function render(force=false){
    const field=input(),currentOwner=owner();
    if(editorOwner!==currentOwner){clearTimeout(timer);dirty=pending=false;editorOwner=currentOwner;field.value=text();resize();return}
    if(!force&&(dirty||document.activeElement===field)){pending=true;return}
    pending=false;field.value=text();resize();
  }
  function save(){
    clearTimeout(timer);if(!dirty)return;
    if(editorOwner!==owner()){dirty=false;render(true);return}
    const value=input().value,record=state.notes.find(note=>note.id===id);
    dirty=false;
    if(record){if(record.text===value)return;record.text=value}
    else{if(!value)return;state.notes.push({id,text:value})}
    persist();
  }
  function boot(){
    const field=input();
    field.addEventListener('focus',()=>{if(editorOwner!==owner())render(true);editorOwner=owner()});
    field.addEventListener('input',()=>{dirty=true;resize();clearTimeout(timer);timer=setTimeout(save,450)});
    field.addEventListener('blur',()=>{save();if(pending)render(true)});
    document.addEventListener('quiet-diary-panel-change',()=>{save();render()});
    window.addEventListener('pagehide',save);window.addEventListener('resize',resize);document.fonts?.ready.then(resize);document.fonts?.addEventListener?.('loadingdone',resize);render();
  }
  window.QuietImportant={render,save,resize};
  if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
