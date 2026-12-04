(function(root){
  const MAX_STROKES=128,MAX_POINTS=6000;
  function valid(strokes){
    if(!Array.isArray(strokes)||strokes.length>MAX_STROKES)return false;
    let count=0;
    return strokes.every(stroke=>Array.isArray(stroke)&&stroke.length>0&&(count+=stroke.length)<=MAX_POINTS&&stroke.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isInteger(n)&&n>=0&&n<=1000)));
  }
  const clone=strokes=>strokes.map(stroke=>stroke.map(p=>[...p]));
  const EDITOR_ASPECT=8/5,validAspect=value=>Number.isFinite(value)&&value>=.5&&value<=4;
  function viewport(rect,aspect=4/3){const sourceHeight=640/aspect,scale=Math.min(rect.width/640,rect.height/sourceHeight),width=640*scale,height=sourceHeight*scale;return {left:(rect.left||0)+(rect.width-width)/2,top:(rect.top||0)+(rect.height-height)/2,width,height}}
  const point=(x,y,rect,aspect=4/3)=>{const area=viewport(rect,aspect);return [Math.round(Math.max(0,Math.min(1,(x-area.left)/area.width))*1000),Math.round(Math.max(0,Math.min(1,(y-area.top)/area.height))*1000)]};
  function reframe(strokes,fromAspect,toAspect){
    if(fromAspect===toAspect)return clone(strokes);
    const area=viewport({width:toAspect,height:1},fromAspect);
    return strokes.map(stroke=>stroke.map(([x,y])=>[Math.round((area.left+x*area.width/1000)/toAspect*1000),Math.round((area.top+y*area.height/1000)*1000)]));
  }
  const dateParts=day=>({month:['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][Number(day.slice(5,7))-1],day:String(Number(day.slice(8,10)))});
  function opticalOffset(metrics){const shift=(metrics.width+metrics.actualBoundingBoxLeft-metrics.actualBoundingBoxRight)/2;return Number.isFinite(shift)?shift:0}
  const ERASER_DIAMETER=24;
  // Clip the existing polylines against a swept circular eraser. Saved drawings
  // retain the original point-array format, so all previews and devices agree.
  function erase(strokes,from,to,rect,aspect=4/3){
    const area=viewport(rect,aspect),width=area.width,height=area.height,radius=ERASER_DIAMETER/2+4*height/480;
    const pixels=p=>[p[0]*width/1000,p[1]*height/1000],e0=pixels(from),e1=pixels(to),ex=e1[0]-e0[0],ey=e1[1]-e0[1],length=Math.hypot(ex,ey),result=[];
    let changed=false;
    function interval(a,b){
      const dx=b[0]-a[0],dy=b[1]-a[1],aa=dx*dx+dy*dy,parts=[];
      function circle(c){const px=a[0]-c[0],py=a[1]-c[1],bb=2*(px*dx+py*dy),cc=px*px+py*py-radius*radius;
        if(aa<1e-12){if(cc<=0)parts.push([0,1]);return}
        const disc=bb*bb-4*aa*cc;if(disc<0)return;const root=Math.sqrt(disc),lo=Math.max(0,(-bb-root)/(2*aa)),hi=Math.min(1,(-bb+root)/(2*aa));if(lo<=hi)parts.push([lo,hi]);
      }
      circle(e0);if(length>1e-9){circle(e1);const ux=ex/length,uy=ey/length;let lo=0,hi=1;
        function slab(value,delta,min,max){if(Math.abs(delta)<1e-12)return value>=min&&value<=max;const a=(min-value)/delta,b=(max-value)/delta;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));return lo<=hi}
        const px=a[0]-e0[0],py=a[1]-e0[1];
        if(slab(px*ux+py*uy,dx*ux+dy*uy,0,length)&&slab(-px*uy+py*ux,-dx*uy+dy*ux,-radius,radius))parts.push([lo,hi]);
      }
      return parts.length?[Math.min(...parts.map(p=>p[0])),Math.max(...parts.map(p=>p[1]))]:null;
    }
    for(const stroke of strokes){
      let current=[];
      const flush=()=>{if(current.length)result.push(current);current=[]};
      const append=p=>{const normalized=[Math.round(p[0]*1000/width),Math.round(p[1]*1000/height)],previous=current.at(-1);if(!previous||previous[0]!==normalized[0]||previous[1]!==normalized[1])current.push(normalized)};
      if(stroke.length===1){const p=pixels(stroke[0]);if(interval(p,p))changed=true;else result.push(stroke.map(p=>[...p]));continue}
      for(let i=1;i<stroke.length;i++){
        const a=pixels(stroke[i-1]),b=pixels(stroke[i]),hit=interval(a,b);
        if(!hit){append(a);append(b);continue}
        changed=true;const [lo,hi]=hit,at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        if(lo>1e-8){append(a);append(at(lo))}flush();
        if(hi<1-1e-8){append(at(hi));append(b)}
      }
      flush();
    }
    if(!changed)return {strokes,changed:false};
    if(!valid(result))return {strokes,changed:false,limited:true};
    return {strokes:result,changed:true};
  }
  function paint(canvas,strokes,aspect=4/3,ink='#525252',crop=false){
    const sourceHeight=Math.round(640/aspect),ys=sourceHeight/1000,lineWidth=8*sourceHeight/480;
    let left=0,top=0,width=640,height=sourceHeight;
    if(crop&&strokes.some(s=>s.length)){
      let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
      for(const stroke of strokes)for(const [x,y] of stroke){minX=Math.min(minX,x*.64);maxX=Math.max(maxX,x*.64);minY=Math.min(minY,y*ys);maxY=Math.max(maxY,y*ys)}
      const padding=lineWidth/2+2,cropWidth=Math.max(maxX-minX+padding*2,640/3),cropHeight=Math.max(maxY-minY+padding*2,sourceHeight/3),centerX=(minX+maxX)/2,centerY=(minY+maxY)/2;
      left=Math.floor(centerX-cropWidth/2);top=Math.floor(centerY-cropHeight/2);width=Math.ceil(centerX+cropWidth/2)-left;height=Math.ceil(centerY+cropHeight/2)-top;
    }
    canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');
    if(!ctx)return;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.strokeStyle=ctx.fillStyle=ink;ctx.lineWidth=lineWidth;ctx.lineCap=ctx.lineJoin='round';
    for(const stroke of strokes){if(!stroke.length)continue;const [x,y]=stroke[0];
      if(stroke.length===1){ctx.beginPath();ctx.arc(x*.64-left,y*ys-top,ctx.lineWidth/2,0,Math.PI*2);ctx.fill();continue}
      ctx.beginPath();ctx.moveTo(x*.64-left,y*ys-top);for(const [px,py] of stroke.slice(1))ctx.lineTo(px*.64-left,py*ys-top);ctx.stroke();
    }
  }
  root.QuietSketch={valid,validAspect,clone,viewport,point,reframe,dateParts,opticalOffset,paint,erase,EDITOR_ASPECT,ERASER_DIAMETER,MAX_STROKES,MAX_POINTS};
})(typeof window!=='undefined'?window:globalThis);
