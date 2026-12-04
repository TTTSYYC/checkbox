(function(){
  const key='quiet-days-preferences',root=document.documentElement;
  let settings={language:'zh',theme:'light',diary:true,diaryPanel:'drawing'};
  try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved?.language==='en')settings.language='en';if(saved?.theme==='dark')settings.theme='dark';if(saved?.diary===false)settings.diary=false;if(saved?.diaryPanel==='important')settings.diaryPanel='important'}catch{}
  root.dataset.theme=settings.theme;root.dataset.diary=settings.diary?'on':'off';root.dataset.diaryPanel=settings.diaryPanel;root.lang=settings.language==='en'?'en':'zh-Hant';
  const words={
    '待辦行事曆':'Todo Calendar','月曆':'Calendar','待辦事項':'Tasks','代辦事項':'Tasks','今天':'Today','回到今天':'Back to today','選單':'Menu','語言':'Language','外觀':'Appearance','中文':'Chinese','英文':'English','淺色模式':'Light mode','深色模式':'Dark mode',
    '此事項已變更，請重新選取。':'This task has changed. Select it again.','登入帳號已改變，請重新開啟事項。':'Your account has changed. Open the task again.','此事項已移除，請重新新增。':'This task was removed. Create a new task.','算式太長。':'The expression is too long.','括號太多。':'Too many nested parentheses.','請檢查括號。':'Check the parentheses.','函數後需要括號。':'Add parentheses after the function.','請輸入有效的數字算式。':'Enter a valid arithmetic expression.','算式無效，或結果超出範圍。':'Invalid expression or result out of range.','公式太長。':'The formula is too long.','內文':'Content','事項內文':'Task content','編輯':'Edit','預覽':'Preview','列點':'Bullet list','連結':'Link','計算':'Calculate','插入公式':'Insert formula','分數':'Fraction','根號':'Square root','次方':'Power','公式':'Formula','請檢查公式。':'Check the formula.','插入':'Insert','插入連結':'Insert link','顯示文字':'Display text','網址':'URL','請輸入 http 或 https 網址。':'Enter an http or https URL.','加入內容、列點或連結…':'Add content, lists or links…','重複':'Repeat','不重複':'Never','每週':'Weekly','每月':'Monthly','每年':'Yearly','完成後安排下一次，並保留這次的紀錄。':'After completion, schedule the next occurrence and keep this record.','重複事項請先選擇日期。':'Choose a date for this repeating task.','算式請以 = 開頭，例如 =1+2。':'Start a calculation with =, for example =1+2.','新增事項':'New task','編輯事項':'Edit task','新增待辦事項':'Add task','刪除事項':'Delete task','儲存變更':'Save changes','加入待辦':'Add task','關閉':'Close','取消':'Cancel','確認':'Confirm','開始日期':'Start date','結束日期':'End date','顯示位置':'Show in','代辦區域':'Task area','兩者':'Both','待辦區域':'Task area','待辦與月曆':'Tasks + cal.','月曆與待辦':'Cal. + tasks','第一區':'Section 1','第二區':'Section 2','第一區待辦事項':'Section 1 tasks','第二區待辦事項':'Section 2 tasks','年／月／日':'YYYY/MM/DD',
    '薰衣草紫':'Lavender','花朵橘':'Blossom orange','薄荷綠':'Mint green','新增右側區域':'Add region on the right','新增下方區域':'Add region below','白色':'White','灰色':'Gray','藍色':'Blue','紅色':'Red','顏色':'Color','完成事項':'Complete task','已完成':'Completed','事項顏色與完成狀態':'Task color and completion','編輯事項；拖曳移動':'Edit task; drag to move','點選顏色；拖曳移動':'Choose color; drag to move',
    '已同步':'Synced','檢查同步':'Checking sync','同步中':'Syncing','登入同步':'Sign in','登入以同步':'Sign in to sync','登入同一個 ChatGPT 帳號以同步':'Sign in with the same ChatGPT account to sync','離線，變更已保存在此裝置；連線後自動同步':'Offline. Changes are saved on this device and will sync when connected.','此瀏覽器無法儲存離線資料':'This browser cannot save offline changes.',
    '可捲動月份的月曆':'Scrollable calendar','調整待辦分區寬度':'Resize task sections','調整月曆高度':'Resize calendar height','日記':'daily log','日記區':'Daily log section','日記區內容':'Daily log panel','繪圖':'Drawing','重要事項':'Important notes','重要事項內容':'Important notes content','釘選重要事項...':'Pin important notes here...','日記內容':'Daily log content','日記日期':'Daily log date','選擇日記日期':'Choose daily log date','筆刷':'Brush','橡皮擦':'Eraser','日記畫板，深灰色筆刷':'Daily log drawing, dark gray brush','日記畫板，白色筆刷':'Daily log drawing, white brush','復原筆畫':'Undo stroke','清除圖畫':'Clear drawing','日記插圖':'Daily log illustration','繪圖已滿，請先復原或清除部分筆畫。':'The drawing is full. Undo or clear some strokes first.','當日待辦事項':'Tasks for this day','尚未寫日記':'No entry yet','當日沒有待辦事項':'No tasks for this day','當日沒有已完成事項':'No completed tasks','編輯日記':'Edit daily log','文字筆記':'Notes','文字筆記內容':'Note content','食材與吃飯表情收集區':'Ingredients and meal collection',
    '米飯':'Rice','雞蛋':'Egg','水蓮':'Water snowflake','雞肉':'Chicken','烏龍麵':'Udon','香菇':'Mushroom','鮭魚':'Salmon','食材':'Ingredient','開心吃飯':'Happy meal','雙人開心吃飯':'Meal for two','三人開心吃飯':'Meal for three','吃飯表情':'Meal emoji','取消移動':'Cancel move','移動位置':'Move','清除':'Remove','請選擇空位。':'Choose an empty spot.',
    '兩個人一起開心吃飯':'A happy meal for two','三個人一起開心吃飯':'A happy meal for three','正在換算原本的收集獎勵。':'Converting your previous rewards.','七種食材合併成開心吃飯':'Combine 7 ingredients into a happy meal','核定合併成雙人吃飯':'Confirm a meal for two','核定合併成三人吃飯':'Confirm a meal for three','核定合併':'Confirm combination','核定合併？':'Combine these items?','使用米飯、雞蛋、水蓮、雞肉、烏龍麵、香菇、鮭魚各一份。':'Use one each of rice, egg, water snowflake, chicken, udon, mushroom and salmon.','收集內容已變更，請重新選擇。':'Your collection has changed. Please choose again.','清除收集物？':'Remove this collectible?','此操作無法復原。':'This cannot be undone.','確定刪除這個事項？':'Are you sure you want to delete this task?','刪除事項？':'Delete this task?','已收集的食材與表情會保留。':'Your collected ingredients and meal emojis will be kept.','刪除':'Delete',
    '事項請保持在 300 字以內。':'Keep the task within 300 characters.','結束日期不能早於開始日期。':'The end date cannot be before the start date.','只在月曆顯示的事項，請先選擇日期。':'Choose a date to show this task only on the calendar.','這個日期不存在，請檢查月份與天數。':'This date does not exist. Check the month and day.','請在日期後加上空白與事項，例如 10/15 老四川。':'Add a space and a task after the date, for example 10/15 Dinner.',
    '留下一些想法...':'Leave some thoughts...','開啟':'On','日':'Sun','一':'Mon','二':'Tue','三':'Wed','四':'Thu','五':'Fri','六':'Sat',
    '開國紀念日':'New Year’s Day','和平紀念日':'Peace Memorial Day','小年夜':'Lunar New Year’s Eve Eve','農曆除夕':'Lunar New Year’s Eve','春節':'Lunar New Year','兒童節及民族掃墓節':'Children’s Day and Tomb Sweeping Day','兒童節':'Children’s Day','清明節':'Tomb Sweeping Day','民族掃墓節':'Tomb Sweeping Day','勞動節':'Labour Day','端午節':'Dragon Boat Festival','中秋節':'Mid-Autumn Festival','國慶日':'National Day','中華民國國慶日':'National Day','孔子誕辰紀念日/教師節':'Teachers’ Day','孔子誕辰紀念日':'Confucius’ Birthday','教師節':'Teachers’ Day','臺灣光復暨金門古寧頭大捷紀念日':'Taiwan Retrocession Day','行憲紀念日':'Constitution Day','補假':'Substitute holiday','補行上班':'Makeup workday','調整放假':'Adjusted holiday','放假':'Holiday'
  };
  function english(source){
    const text=String(source),trim=text.trim();if(words[trim])return text.replace(trim,words[trim]);
    let m;
    if((m=trim.match(/^(\d{4})年(\d{1,2})月$/)))return `${m[1]}/${m[2].padStart(2,'0')}`;
    if((m=trim.match(/^已收集 (\d+) \/ 7 種食材$/)))return `${m[1]} / 7 ingredients collected`;
    if((m=trim.match(/^已收集 (\d+) 個單人吃飯表情$/)))return `${m[1]} happy meals collected`;
    if((m=trim.match(/^使用 ([23]) 個單人吃飯表情。$/)))return `Use ${m[1]} happy meal emojis.`;
    if((m=trim.match(/^空位 (\d+)$/)))return `Empty spot ${m[1]}`;
    if((m=trim.match(/^(.+)，第 (\d+) 個位置$/)))return `${english(m[1])}, spot ${m[2]}`;
    if((m=trim.match(/^(.+)，(尚未收集|已收集)$/)))return `${english(m[1])}, ${m[2]==='已收集'?'collected':'not collected'}`;
    if((m=trim.match(/^第 (\d+) 區待辦事項$/)))return `Section ${m[1]} tasks`;
    if((m=trim.match(/^在第 (\d+) 區底部新增待辦事項$/)))return `Add a task below section ${m[1]}`;
    if((m=trim.match(/^在第(一|二)區底部新增待辦事項$/)))return `Add a task below section ${m[1]==='一'?1:2}`;
    for(const [prefix,en] of [['查看內文：','View content: '],['編輯待辦事項：','Edit task: '],['編輯事項：','Edit task: '],['編輯日期：','Edit dates: ']])if(text.startsWith(prefix))return en+text.slice(prefix.length);
    if((m=text.match(/^月曆顏色：([\s\S]*)，(白色|灰色|藍色|紅色|已完成)$/)))return `Calendar color: ${m[1]}, ${english(m[2])}`;
    if((m=text.match(/^([\s\S]*)，編輯事項$/)))return `${m[1]}, edit task`;
    if((m=text.match(/^(\d{4}-\d{2}-\d{2})(?:，(.+))?，新增事項$/)))return `${m[1]}${m[2]?', '+english(m[2]):''}, add task`;
    if(/^\d{4}-\d{2}-\d{2}，閱讀日記$/.test(text))return text.replace('，閱讀日記',', Read daily log');
    if((m=text.match(/^(\d{4}-\d{2}-\d{2})(?:，(.+))?，查看當日內容$/)))return m[1]+(m[2]?', '+english(m[2]):'')+', view this day';
    return text;
  }
  function boot(){
    const originals=new WeakMap(),attributes=new WeakMap(),excluded='script,style,textarea,.event-title,.task-drag-ghost,[data-user-content]';let scheduled=false;
    const observer=new MutationObserver(()=>{if(!scheduled){scheduled=true;queueMicrotask(()=>{scheduled=false;translate()})}});
    function observe(){observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder']})}
    function translate(){
      observer.disconnect();const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
      while(walker.nextNode()){const node=walker.currentNode;if(node.parentElement?.closest(excluded))continue;let record=originals.get(node);if(!record||node.nodeValue!==record.output)record={source:node.nodeValue};const output=settings.language==='en'?(node.parentElement?.closest('#preferences-diary-options')&&record.source.trim()==='關閉'?'Off':english(record.source)):record.source;if(node.nodeValue!==output)node.nodeValue=output;record.output=output;originals.set(node,record)}
      for(const el of document.querySelectorAll('[title],[aria-label],[placeholder]'))for(const name of ['title','aria-label','placeholder']){if(!el.hasAttribute(name))continue;let records=attributes.get(el)||{};const value=el.getAttribute(name);let record=records[name];if(!record||value!==record.output)record={source:value};const output=settings.language==='en'?english(record.source):record.source;if(value!==output)el.setAttribute(name,output);record.output=output;records[name]=record;attributes.set(el,records)}
      document.title=settings.language==='en'?'Todo Calendar':'待辦行事曆';observe();
    }
    const button=document.getElementById('preferences-button'),panel=document.getElementById('preferences-panel');
    function close(){panel.hidden=true;button.setAttribute('aria-expanded','false')}
    button.addEventListener('click',()=>{const open=panel.hidden;panel.hidden=!open;button.setAttribute('aria-expanded',String(open))});
    document.addEventListener('click',e=>{if(!e.target.closest('.preferences-menu'))close()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){close();button.focus()}});
    const languageInput=document.getElementById('preferences-language'),themeInput=document.getElementById('preferences-theme');const languageChoice=new QuietSlideChoice(document.getElementById('preferences-language-options'),languageInput),themeChoice=new QuietSlideChoice(document.getElementById('preferences-theme-options'),themeInput);
    const diaryInput=document.getElementById('preferences-diary'),diaryChoice=diaryInput?new QuietSlideChoice(document.getElementById('preferences-diary-options'),diaryInput):null;
    const diaryPanelInput=document.getElementById('preferences-diary-panel'),diaryPanelChoice=diaryPanelInput?new QuietSlideChoice(document.getElementById('preferences-diary-panel-options'),diaryPanelInput):null;
    function apply(){
      const previousTheme=root.dataset.theme,previousPanel=root.dataset.diaryPanel;
      languageChoice.set(settings.language);themeChoice.set(settings.theme);diaryChoice?.set(settings.diary?'on':'off');root.dataset.diary=settings.diary?'on':'off';diaryPanelChoice?.set(settings.diaryPanel);root.dataset.diaryPanel=settings.diaryPanel;
      const previousLanguage=root.lang;root.lang=settings.language==='en'?'en':'zh-Hant';root.dataset.theme=settings.theme;if(previousLanguage!==root.lang)document.dispatchEvent(new Event('quiet-language-change'));
      document.querySelector('meta[name=theme-color]').content=settings.theme==='dark'?'#000000':'#ffffff';
      document.querySelectorAll('[data-language]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.language===settings.language)));
      document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.themeChoice===settings.theme)));
      try{localStorage.setItem(key,JSON.stringify(settings))}catch{}translate();if(previousPanel!==settings.diaryPanel)document.dispatchEvent(new Event('quiet-diary-panel-change'));if(previousTheme!==settings.theme)document.dispatchEvent(new Event('quiet-theme-change'));window.dispatchEvent(new Event('resize'));
    }
    languageInput.addEventListener('change',()=>{settings.language=languageInput.value;apply()});
    themeInput.addEventListener('change',()=>{settings.theme=themeInput.value;apply()});
    diaryInput?.addEventListener('change',()=>{settings.diary=diaryInput.value==='on';apply()});
    diaryPanelInput?.addEventListener('change',()=>{settings.diaryPanel=diaryPanelInput.value==='important'?'important':'drawing';apply()});
    document.addEventListener('quiet-show-diary',()=>{if(!settings.diary){settings.diary=true;apply()}});
    window.addEventListener('storage',e=>{if(e.key!==key||!e.newValue)return;try{const data=JSON.parse(e.newValue);settings={language:data.language==='en'?'en':'zh',theme:data.theme==='dark'?'dark':'light',diary:data.diary!==false,diaryPanel:data.diaryPanel==='important'?'important':'drawing'};apply()}catch{}});
    const title=document.getElementById('task-title');title.addEventListener('invalid',()=>{if(title.validity.valueMissing)title.setCustomValidity(settings.language==='en'?'Enter a task.':'請填寫事項。')});title.addEventListener('input',()=>title.setCustomValidity(''));
    apply();
  }
  window.QuietPreferences={english};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
