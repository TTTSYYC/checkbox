(function(root){
  const valid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>='1900-01-01'&&s<='2200-12-31'&&!Number.isNaN(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
  const day=s=>new Date(s+'T12:00:00Z'),iso=d=>d.toISOString().slice(0,10),modes=['none','weekly','monthly','yearly'];
  function shift(s,mode,step){
    const d=day(s);if(mode==='weekly')d.setUTCDate(d.getUTCDate()+7*step);
    else{const y=d.getUTCFullYear(),m=d.getUTCMonth(),date=d.getUTCDate(),target=new Date(Date.UTC(y+(mode==='yearly'?step:0),m+(mode==='monthly'?step:0),1,12));target.setUTCDate(Math.min(date,new Date(Date.UTC(target.getUTCFullYear(),target.getUTCMonth()+1,0)).getUTCDate()));return iso(target)}
    return iso(d);
  }
  function next(task,today){
    if(!modes.includes(task.repeat)||task.repeat==='none'||!task.repeatSeries||!valid(task.repeatStart)||!valid(task.repeatEnd)||!valid(today))return null;
    let step=(task.repeatStep||0)+1,start,end;
    for(let tries=0;tries<16000;tries++,step++){start=shift(task.repeatStart,task.repeat,step);end=shift(task.repeatEnd,task.repeat,step);if(!valid(start)||!valid(end))return null;if(end>=today)return {...task,id:'repeat:'+task.repeatSeries+':'+step,start,end,status:0,color:task.color||'white',rewardGranted:false,completedAt:0,repeatStep:step}}
    return null;
  }
  function rolled(task,today){if(task.status===2||valid(task.rollAfter)&&task.rollAfter>=today||!valid(task.start)||!valid(task.end||task.start)||!valid(today)||(task.end||task.start)>=today)return null;const delta=Math.round((day(today)-day(task.end||task.start))/86400000),start=day(task.start);start.setUTCDate(start.getUTCDate()+delta);return {start:iso(start),end:today}}
  // A bounded arithmetic parser. User input never reaches eval or Function.
  function calculate(raw){
    const source=String(raw).trim().replace(/^=/,'').replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-');if(source.length>1000)throw new Error('算式太長。');
    const tokens=source.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[+*/^()%\-]|\S/gi)||[];if(tokens.length>512)throw new Error('算式太長。');let p=0,depth=0;
    const funcs={sqrt:Math.sqrt,abs:Math.abs,sin:Math.sin,cos:Math.cos,tan:Math.tan,log:Math.log10,ln:Math.log,round:Math.round};
    function atom(){if(++depth>32)throw new Error('括號太多。');let value,t=tokens[p++];if(t==='('){value=expr();if(tokens[p++]!==')')throw new Error('請檢查括號。')}else if(t&&/^(?:\d|\.)/.test(t))value=Number(t);else if(t==='pi')value=Math.PI;else if(t==='e')value=Math.E;else if(Object.hasOwn(funcs,t||'')){if(tokens[p++]!=='(')throw new Error('函數後需要括號。');value=funcs[t](expr());if(tokens[p++]!==')')throw new Error('請檢查括號。')}else throw new Error('請輸入有效的數字算式。');while(tokens[p]==='%'){p++;value/=100}depth--;return value}
    function power(){let value=atom();if(tokens[p]==='^'){p++;value=value**unary()}return value}
    function unary(){if(tokens[p]==='+'){p++;return unary()}if(tokens[p]==='-'){p++;return -unary()}return power()}
    function product(){let value=unary();while(tokens[p]==='*'||tokens[p]==='/'){const op=tokens[p++],b=unary();value=op==='*'?value*b:value/b}return value}
    function expr(){let value=product();while(tokens[p]==='+'||tokens[p]==='-'){const op=tokens[p++],b=product();value=op==='+'?value+b:value-b}return value}
    const value=expr();if(p!==tokens.length||!Number.isFinite(value))throw new Error('算式無效，或結果超出範圍。');return Number(value.toPrecision(12));
  }
  root.QuietTaskRules={valid,shift,next,rolled,calculate,modes};if(typeof module!=='undefined')module.exports=root.QuietTaskRules;
})(typeof window!=='undefined'?window:globalThis);
