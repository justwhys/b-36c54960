const ns='http://www.w3.org/2000/svg';
function append(parent,tag,attrs,text){const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text)n.textContent=text;parent.append(n);return n}
export function mapView(svg,land,origin,pick){
 let routes=[],active='',offsetX=0,offsetY=0,zoom=1,drag,cancelClick=0,raf;
 const toXY=(lon,lat)=>[lon,lat*1.14];
 const fixedLand=land.map(poly=>poly.map(ring=>ring.map(([x,y])=>toXY(x,y))));
 function draw(){
  const {width:w,height:h}=svg.getBoundingClientRect();if(!w||!h)return;
  const s=Math.min((w-36)/59,(h-76)/64)*zoom;
  const screen=([x,y])=>[w/2+(x-119)*s+offsetX,h/2+14-(y-20)*s+offsetY];
  const pos=r=>screen(toXY(r.longitude,r.latitude));
  const rounded=p=>p.map(v=>v.toFixed(1)).join(' ');
  const fmt=(x,y)=>rounded(screen(toXY(x,y)));
  const [ox,oy]=pos(origin);svg.setAttribute('viewBox',`0 0 ${w} ${h}`);svg.replaceChildren();
  const ground=append(svg,'g',{'aria-hidden':'true'});
  for(let lon=60;lon<=180;lon+=10)append(ground,'path',{class:'gridline',d:`M${fmt(lon,-40)} L${fmt(lon,80)}`});
  for(let lat=-30;lat<=70;lat+=10)append(ground,'path',{class:'gridline',d:`M${fmt(60,lat)} L${fmt(180,lat)}`});
  for(const p of fixedLand)append(ground,'path',{class:'land',d:p.map(r=>`M${r.map(p=>rounded(screen(p))).join('L')}Z`).join('')});
  const order=[...routes].sort((a,b)=>Number(a.iata===active)-Number(b.iata===active));
  for(const r of order){if(!r.route.keMapListed||r.route.status.endsWith('_only'))continue;
   const [x,y]=pos(r),len=Math.hypot(x-ox,y-oy),bend=Math.min(100,len*.29);
   if(!len)continue;const bx=(x+ox)/2+(y-oy)*bend/len, by=(oy+y)/2-(x-ox)*bend/len;
   append(svg,'path',{class:`route ${r.iata===active?'active':active?'dim':''}`,d:`M${ox} ${oy} Q${bx} ${by} ${x} ${y}`,'data-route':r.iata,'aria-hidden':'true'});
  }
  const dots=[];
  for(const r of order){const [x,y]=pos(r);if(x<-1||x>w+1||y<-1||y>h+1)continue;
   const n=append(svg,'g',{class:`pin ${r.iata===active?'active':''}`,tabindex:'0',role:'button','aria-label':`${r.cityKo} ${r.iata} 상세`,'aria-pressed':r.iata===active,'data-iata':r.iata});
   append(n,'circle',{cx:x,cy:y,r:13,fill:'transparent'});append(n,'circle',{class:`dot ${r.route.status.endsWith('_only')||!r.route.keMapListed?'pending':''}`,cx:x,cy:y,r:r.iata===active?6:3.7});
   const action=()=>{if(performance.now()>cancelClick)pick(r,n)};
   n.addEventListener('click',action);n.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action()}});dots.push([r,x,y]);
  }
  append(svg,'circle',{class:'origin',cx:ox,cy:oy,r:7,'aria-hidden':'true'});
  const labelLayer=append(svg,'g',{'aria-hidden':'true'});
  const placed=[];
  for(const [label,x,y,primary] of [['인천 ICN',ox,oy,true],...dots.reverse().map(([r,x,y])=>[r.cityKo,x,y,r.iata===active])]){
   const tw=label.length*(primary?14:12)+5,th=17;
   for(const [lx,ly] of [[x+10,y-5],[x-tw-8,y-5],[x+8,y+12],[x-tw-7,y+13],[x-tw/2,y-23]]){
    if(lx<5||ly<4||lx+tw>w-5||ly+th>h-5||(lx+tw>w-67&&ly<170)||placed.some(([px,py,pw,ph])=>lx<px+pw+3&&lx+tw+3>px&&ly<py+ph+3&&ly+th+3>py))continue;
    if(!primary&&dots.some(([,dx,dy])=>dx>lx-3&&dx<lx+tw+3&&dy>ly-3&&dy<ly+th))continue;
    append(labelLayer,'text',{class:`pintext ${primary?'active':''}`,x:lx,y:ly+13},label);placed.push([lx,ly,tw,th]);break;
   }
  }
 }
 function repaint(){cancelAnimationFrame(raf);raf=requestAnimationFrame(draw)}
 new ResizeObserver(repaint).observe(svg);
 svg.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,ox:offsetX,oy:offsetY,id:e.pointerId,moved:false}});
 svg.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;if(!drag.moved&&Math.hypot(x,y)<6)return;if(!drag.moved)svg.setPointerCapture(e.pointerId);drag.moved=true;offsetX=drag.ox+x;offsetY=drag.oy+y;repaint()});
 const stop=()=>{if(drag?.moved)cancelClick=performance.now()+250;drag=null};
 svg.addEventListener('pointerup',stop);svg.addEventListener('pointercancel',stop);svg.addEventListener('pointerleave',()=>{if(!drag?.moved)stop()});
 return {set(r,k){routes=r;active=k;repaint()},scale(n){const old=zoom;zoom=Math.max(.7,Math.min(7,zoom*n));offsetX*=zoom/old;offsetY*=zoom/old;repaint()},reset({guam=false}={}){zoom=guam?1.1:1;offsetX=0;offsetY=0;repaint()}};
}
