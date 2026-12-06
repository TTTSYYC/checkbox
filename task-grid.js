(function(){
  let guides=null;

  function clear(){guides?.remove();guides=null}

  function target(board,x,y){
    const area=board.closest('.todo-section');
    const bounds=area.getBoundingClientRect();
    if(x<bounds.left-8||x>bounds.right+24||y<bounds.top||y>bounds.bottom+16){clear();return null}

    const rows=[...board.querySelectorAll('.task-region-row')];
    const bottom=board.getBoundingClientRect().bottom;
    const slots=matchMedia('(max-width:759px)').matches
      ? mobileSlots(rows.length,bounds,bottom)
      : desktopSlots(rows,bounds,bottom,board.parentElement.getBoundingClientRect());
    const selected=slots.find(slot=>x>=slot.left&&x<slot.right&&y>=slot.top&&y<slot.bottom);
    draw(area,bounds,slots,selected);
    return selected||null;
  }

  function desktopSlots(rows,bounds,bottom,viewport){
    const slots=[];
    const bottomRow=rows.length;
    const footerTop=bottom+5,footerBottom=Math.min(bounds.bottom-8,footerTop+36);
    for(const [row,element] of rows.entries()){
      const cells=[...element.querySelectorAll('[data-region-column]')].sort((a,b)=>a.dataset.regionColumn-b.dataset.regionColumn);
      const last=cells.at(-1)?.getBoundingClientRect();
      if(!last)continue;
      const canExtend=last.right<=viewport.right+2;
      const rightLane=Math.min(last.right,bounds.right-Math.min(82,bounds.width*.16));
      for(const cell of cells){
        const rect=cell.getBoundingClientRect();
        const column=Number(cell.dataset.regionColumn);
        const left=Math.max(viewport.left,rect.left),right=Math.min(viewport.right,rect.right,canExtend?rightLane:Infinity);
        if(right<=left)continue;
        if(cell.classList.contains('task-empty-cell'))slots.push({row,column,left,right,top:rect.top,bottom:rect.bottom});
        if(row===bottomRow-1)slots.push({row:bottomRow,column,left,right,top:footerTop,bottom:footerBottom});
      }
      if(!canExtend)continue;
      const column=cells.length;
      const left=rightLane,right=bounds.right+16;
      slots.push({row,column,left,right,top:last.top,bottom:last.bottom,rightEdge:true});
      if(row===bottomRow-1)slots.push({row:bottomRow,column,left,right,top:footerTop,bottom:footerBottom});
    }
    return slots.filter(slot=>slot.row<=100&&slot.column<=100&&slot.bottom>slot.top);
  }

  function mobileSlots(row,bounds,bottom){
    const top=bottom+5,last=Math.min(bounds.bottom-8,top+44);
    if(row>100||last<=top)return [];
    return [{row,column:0,left:bounds.left+14,right:bounds.right-14,top,bottom:last}];
  }

  function draw(area,bounds,slots,selected){
    if(!guides){
      guides=document.createElement('div');
      guides.className='task-grid-guides';
      guides.setAttribute('aria-hidden','true');
      area.append(guides);
    }
    while(guides.children.length>slots.length)guides.lastElementChild.remove();
    slots.forEach((slot,index)=>{
      let marker=guides.children[index];
      if(!marker){marker=document.createElement('span');guides.append(marker)}
      marker.className='task-grid-guide'+(slot===selected?' selected':'')+(slot.rightEdge?' right-edge':'');
      const right=Math.min(slot.right,bounds.right-2);
      marker.style.cssText=`left:${slot.left-bounds.left+2}px;top:${slot.top-bounds.top+2}px;width:${Math.max(0,right-slot.left-4)}px;height:${Math.max(0,slot.bottom-slot.top-4)}px`;
    });
  }

  window.QuietTaskGrid={target,clear};
})();
