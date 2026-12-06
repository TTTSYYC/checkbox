(function(){
  const $=id=>document.getElementById(id);let repeatChoice,selection=[0,0];
  const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e};
  function math(target,source){if(source.length>4000)throw new Error('公式太長。');katex.render(source,target,{output:'mathml',displayMode:true,trust:false,throwOnError:true,strict:'ignore',maxExpand:200,maxSize:8})}
  function inline(target,text){
    const re=/\[([^\]\n]{1,300})\]\((https?:\/\/[^\s)]+)\)|https?:\/\/[^\s<>]+/g;let end=0,m;
    while((m=re.exec(text))){target.append(document.createTextNode(text.slice(end,m.index)));const url=(m[2]||m[0]).replace(/[，。；、,;.!?]+$/,'');try{const parsed=new URL(url);if(!['http:','https:'].includes(parsed.protocol))throw new Error();const a=make('a',m[1]||url);a.href=parsed.href;a.target='_blank';a.rel='noopener noreferrer';a.dataset.userContent='';target.append(a);if(!m[2])target.append(document.createTextNode(m[0].slice(url.length)))}catch{target.append(document.createTextNode(m[0]))}end=re.lastIndex}
    target.append(document.createTextNode(text.slice(end)));
  }
  function paragraphs(target,text){let list;for(const line of text.split('\n')){if(/^(?:•|\*) /.test(line)){if(!list){list=make('ul');target.append(list)}const item=make('li');inline(item,line.slice(2));list.append(item)}else{list=null;const p=make('p');inline(p,line||'\u00a0');target.append(p)}}}
  function render(target,text){target.replaceChildren();const re=/\$\$([\s\S]+?)\$\$/g;let end=0,m;while((m=re.exec(text))){if(m.index>end)paragraphs(target,text.slice(end,m.index));const block=make('div');block.className='math-block';try{math(block,m[1].trim())}catch{block.textContent=m[0]}target.append(block);end=re.lastIndex}if(end<text.length)paragraphs(target,text.slice(end))}
  function resize(input){
    if(!input||input.hidden)return;
    input.style.height='0px';
    const borders=input.offsetHeight-input.clientHeight;
    input.style.height=input.scrollHeight+borders+'px';
  }
  function preview(on){$('task-content').hidden=on;$('task-content-preview').hidden=!on;$('content-edit-tab')?.setAttribute('aria-pressed',String(!on));$('content-preview-tab')?.setAttribute('aria-pressed',String(on));if(on)render($('task-content-preview'),$('task-content').value);else resize($('task-content'))}
  function load(task){$('task-content').value=task?.content||'';repeatChoice?.set(task?.repeat||'none');$('task-repeat').value=task?.repeat||'none';preview(false);requestAnimationFrame(()=>{resize($('task-content'));resize($('task-title'))})}
  function remember(){const f=$('task-content');selection=[f.selectionStart,f.selectionEnd]}
  function insert(text){preview(false);const f=$('task-content'),[start,end]=selection;f.setRangeText(text,start,end,'end');f.focus();f.dispatchEvent(new Event('input',{bubbles:true}));resize(f)}
  function formatInput(e){if(e.isComposing)return;const f=e.target,pos=f.selectionStart,before=f.value.slice(0,pos),after=f.value.slice(pos);let formatted=before.replace(/->$/,'→').replace(/(^|\n)\* $/,'$1• ');if(formatted!==before){f.value=formatted+after;f.setSelectionRange(formatted.length,formatted.length)}if(f.matches('.task-editor,.task-quick-input'))resizeEditor(f);else if(['task-title','task-content'].includes(f.id))resize(f)}
  function formulaPreview(){try{math($('formula-preview'),$('formula-input').value);$('formula-error').textContent='';return true}catch{$('formula-preview').textContent='';$('formula-error').textContent='請檢查公式。';return false}}
  function boot(){
    if(!$('task-content'))return;
    for(const type of ['input','compositionend'])document.addEventListener(type,e=>{if(e.target.matches('.task-editor,.task-quick-input'))formatInput(e)},true);
    repeatChoice=new QuietSlideChoice($('repeat-options'),$('task-repeat'));
    for(const id of ['task-title','task-content','notes-input','important-input']){const f=$(id);if(!f)continue;f.addEventListener('input',formatInput);f.addEventListener('compositionend',formatInput);f.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.isComposing)return;const start=f.selectionStart,end=f.selectionEnd;if(start!==end)return;const line=f.value.slice(0,start).split('\n').at(-1);if(!line.startsWith('• '))return;e.preventDefault();const text=line==='• '?'':'\n• ';if(line==='• ')f.setRangeText('\n',start-2,end,'end');else f.setRangeText(text,start,end,'end');f.dispatchEvent(new Event('input',{bubbles:true}))})}
    if($('content-edit-tab'))$('content-edit-tab').onclick=()=>preview(false);if($('content-preview-tab'))$('content-preview-tab').onclick=()=>preview(true);
    if($('calculate-line'))$('calculate-line').onclick=()=>{const f=$('task-content'),start=f.value.lastIndexOf('\n',f.selectionStart-1)+1,end=f.value.indexOf('\n',f.selectionEnd),stop=end<0?f.value.length:end,line=f.value.slice(start,stop).split(' → ')[0];if(!line.trim().startsWith('=')){toast('算式請以 = 開頭，例如 =1+2。');return}try{const value=QuietTaskRules.calculate(line);selection=[start,stop];insert(line+' → '+value)}catch(err){toast(err.message)}};
    if($('insert-formula'))$('insert-formula').onclick=()=>{remember();$('formula-input').value='';$('formula-preview').replaceChildren();$('formula-error').textContent='';$('formula-dialog').showModal();$('formula-input').focus()};
    $('formula-input').oninput=formulaPreview;
    document.querySelectorAll('[data-formula]').forEach(button=>button.onclick=()=>{const f=$('formula-input'),text={fraction:'\\frac{1}{2}',root:'\\sqrt{x}',power:'x^{2}'}[button.dataset.formula];f.setRangeText(text,f.selectionStart,f.selectionEnd,'end');f.focus();formulaPreview()});
    $('apply-formula').onclick=()=>{if(!$('formula-input').value.trim()||!formulaPreview())return;const value=$('formula-input').value.trim();$('formula-dialog').close();insert('\n$$'+value+'$$\n')};
    if($('insert-link'))$('insert-link').onclick=()=>{remember();$('link-label').value=$('task-content').value.slice(...selection);$('link-url').value='';$('link-error').textContent='';$('link-dialog').showModal();$('link-url').focus()};
    $('apply-link').onclick=()=>{try{const url=new URL($('link-url').value.trim());if(!['http:','https:'].includes(url.protocol)||/[\s)]/.test(url.href))throw new Error();const label=$('link-label').value.trim().replace(/[\[\]\n]/g,' ');$('link-dialog').close();insert(label?'['+label+']('+url.href+')':url.href)}catch{$('link-error').textContent='請輸入 http 或 https 網址。'}};
    $('task-dialog').addEventListener('close',()=>{for(const id of ['formula-dialog','link-dialog'])if($(id).open)$(id).close()});
    window.addEventListener('resize',()=>{if($('task-dialog').open){resize($('task-title'));resize($('task-content'))}});
  }
  window.QuietContent={load,resize,render};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
