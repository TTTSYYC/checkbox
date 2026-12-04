const QuietRewards=(()=>{
  // Ingredient IDs stay stable so existing collections, draw bags and offline operations keep their value.
  const INGREDIENTS=['rice','egg','tomato','carrot','broccoli','mushroom','salmon'];
  const names={rice:'米飯',egg:'雞蛋',tomato:'水蓮',carrot:'雞肉',broccoli:'烏龍麵',mushroom:'香菇',salmon:'鮭魚',meal:'開心吃飯',meal2:'雙人開心吃飯',meal3:'三人開心吃飯',grass:'食材',tree:'開心吃飯',fruit:'吃飯表情'};
  function shuffle(){const result=[...INGREDIENTS];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}return result}
  function draw(remaining=[]){const deck=shuffle(),available=remaining.length?[...remaining]:deck;return {type:available[0],remaining:available.slice(1),deck}}
  function plan(plants,recipe,selected){
    const ordered=[...plants].sort((a,b)=>(b.id===selected)-(a.id===selected)||a.slot-b.slot||a.id.localeCompare(b.id));let items;
    if(recipe==='meal')items=INGREDIENTS.map(type=>ordered.find(p=>p.type===type));
    else if(['meal2','meal3'].includes(recipe)){const count=recipe==='meal2'?2:3;items=ordered.filter(p=>p.type==='meal').slice(0,count);if(items.length<count)return null}
    else return null;
    if(items.some(p=>!p))return null;return {sources:items.map(p=>p.id),type:recipe,slot:items[0].slot};
  }
  return {INGREDIENTS,names,shuffle,draw,plan};
})();
if(typeof module!=='undefined')module.exports=QuietRewards;
