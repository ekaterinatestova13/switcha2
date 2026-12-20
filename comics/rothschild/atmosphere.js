// All coordinates follow the painting. Scaling and panning happen on its parent.
const air=document.querySelector('.living');
const brush=air.getContext('2d');
const viewDetail=document.querySelector('.inspect');
const medicine=document.querySelector('.medical');
air.width=1320;air.height=742;
const stillAir=matchMedia('(prefers-reduced-motion: reduce)');
let motionId,paintedAt=0,setting,base;
function inspectDetail(key){
  viewDetail.hidden=false;
  document.body.style.overflow='hidden';
  viewDetail.querySelector('button').textContent=key==='rx'?'Отложить рецепт':key==='coffin'?'Опустить крышку':'Поставить банку';
  viewDetail.dataset.object=key;
  viewDetail.style.backgroundImage='url("'+asset(key==='rx'?'powders':key)+'")';
  viewDetail.querySelector('button').focus({preventScroll:true});
}
function closeDetail(){if(!viewDetail.hidden)document.body.style.overflow='';viewDetail.hidden=true;}
viewDetail.querySelector('button').onclick=closeDetail;
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDetail();});
medicine.querySelector('.prescription').onclick=()=>inspectDetail('rx');
medicine.querySelector('.jar').onclick=()=>inspectDetail('leeches');

function haze(x,y,r,color,strength){
  brush.globalAlpha=Math.min(1,Math.max(0,strength));
  const cloud=brush.createRadialGradient(x,y,0,x,y,r);
  cloud.addColorStop(0,color);cloud.addColorStop(1,'transparent');
  brush.fillStyle=cloud;brush.fillRect(x-r,y-r,2*r,2*r);brush.globalAlpha=1;
}
function vapor(x,y,height,drift,t,dark){
  for(let n=0;n<38;n++){
    const f=(t*.21+n/38)%1;
    const dx=f*(drift+6*Math.sin(f*9-t+n*.23)+2*Math.cos(n*5));
    haze(x+dx,y-height*f,2+9*f,dark?'#291d37':'#ffedd7',(.12+.18*dark)*(1-f)**1.4);
  }
}
function fire(x,y,r,t){
  const pulse=.68+.115*Math.sin(t*6+x)+.13*Math.sin(t*13.4);
  brush.save();
  brush.globalCompositeOperation='screen';
  haze(x,y,r,'#ff852b',pulse*.57);
  haze(x,y,r*1.98,'#ffab40',pulse*.16);
  for(let k=-1;k<=1;k++){
    const h=(.19+.07*Math.sin(6*t+4*k))*r;
    const left=x+k*r*.12;
    brush.beginPath();brush.moveTo(left-r*.05,y);
    brush.quadraticCurveTo(left-r*.08,y-h*.5,left+Math.sin(k*2+t*7)*r*.07,y-h);
    brush.quadraticCurveTo(left+r*.16,y,left-r*.05,y);
    brush.fillStyle='#ffcb5688';brush.fill();
  }
  brush.restore();
}
// The material of willow fronds and grass is sampled in a tapered, anchored strip.
function breeze(x,y,w,h,t){
  if(!base.naturalWidth)return;
  brush.save();
  brush.translate(x,y);
  const sx=base.width/440,sy=base.height/247;
  for(let j=0;j<Math.abs(h);j+=.85){
    const u=j/Math.abs(h), yy=h>0?j:-j;
    const dx=(.72*Math.sin(t+x*.1+u)+.25*Math.sin(t*2.7))*Math.sin(u*Math.PI);
    brush.globalAlpha=.78*Math.sin(u*Math.PI);
    brush.drawImage(base,(x+dx)*sx,(y+yy)*sy,w*sx,sy*1.04,0,yy,w,1.04);
  }
  brush.restore();
}
function river(t){
  if(!base.naturalWidth)return;
  const sx=base.width/440,sy=base.height/247;
  for(let y=136;y<190;y+=.77){
    const w=260-Math.max(0,y-148)*2.65;
    const dx=Math.cos(y*.47-t*1.62)*.91+.6*Math.sin(t+y*.73);
    brush.drawImage(base,(156+dx)*sx,(y+.4*Math.sin(y*.6+t))*sy,w*sx,sy,156,y,w,1);
  }
  for(let i=0;i<35;i++){
    brush.save();brush.translate(186+Math.sin(7*i)*13,137+i*1.23);brush.scale(1,.17);
    haze(0,0,4,'#ffdc87',.32+.31*Math.sin(t*3+i*8));brush.restore();
  }
  vapor(264,117,25,48,t,true);
  for(const [x,y,w,h] of [[85,48,53,78],[183,1,100,92],[283,0,76,80],[295,218,122,-60],[136,206,27,-44]]) breeze(x,y,w,h,t);
  const f=(t%12)/2.8;
  if(f>1)return;
  const x=339,y=158;
  brush.save();brush.translate(x,y);brush.scale(1,.38);
  // A turn beneath the surface. The flash of flank vanishes under expanding rings.
  if(f<.36){
    brush.save();brush.rotate(-.43+f*2.9);brush.scale(Math.sin(f/.36*Math.PI),.68);
    brush.fillStyle='#402e48';brush.fill(new Path2D('M-7 0Q-1 -6 6 0Q0 3 -7 0L-10 2Q-8 0 -10 -3Z'));
    brush.strokeStyle='#fab889';brush.lineWidth=.85;brush.stroke(new Path2D('M-4 -1Q0 -4 5 0'));brush.restore();
  }
  for(let i=0;i<3;i++){
    const u=f-i*.12;if(u<0)continue;
    brush.beginPath();brush.ellipse(0,0,22*u,18*u,0,.2,Math.PI*1.93);
    brush.globalAlpha=.74*(1-u);brush.strokeStyle='#ffd7a3';brush.lineWidth=.75;brush.stroke();
    if(u<.5)haze(5*Math.sin(i*15),-11*Math.sin(u*6),1.3,'#fff0c1',.8);
  }
  brush.restore();
}
function living(now){
  if(!stillAir.matches) motionId=requestAnimationFrame(living);
  if(now-paintedAt<48||document.hidden||air.closest('[data-opening]'))return;
  paintedAt=now;
  const t=now/1000;
  brush.setTransform(3,0,0,3,0,0);
  brush.clearRect(0,0,440,248);
  if(setting==='river')river(t);
  if(setting==='workroom'){vapor(293,99,47,-7,t,false);fire(295,146,29,t);}
  if(setting==='bedside'){fire(405,151,23,t);haze(91,104,25,'#ffc460',.27+.11*Math.sin(t*7));haze(296,28,12,'#ffb770',.25+.08*Math.sin(t*6));}
  if(setting==='ledger'){vapor(306,173,44,-7,t,false);fire(30,128,19,t);fire(388,41,12,t);}
  if(setting==='waiting')fire(52,134,19,t);
  if(setting==='clinic')fire(16,182,21,t);
  if(setting==='powders')fire(424,189,25,t);
  if(setting==='gate'||setting==='porch'){
    breeze(3,4,36,138,t);breeze(399,0,40,123,t);
    if(setting==='gate'){haze(133,92,28,'#ffb765',.145+.035*Math.sin(t*4));}
  }
  if(setting==='priest')fire(23,75,21,t);
  if(setting==='lane')fire(397,113,15,t);
  for(let i=0;i<43;i++){
    const f=(i*.618+t*.017)%1;
    haze((i*97.21+6*Math.sin(t*.51+i))%440,245-f*241,i%3===0?1.26:.78,i%4?'#ffe9bd':'#dcabff',(.32+.28*Math.sin(i*39+t))*Math.sin(Math.PI*f));
  }
}
function animateSetting(place){
  setting=place;
  medicine.hidden=place!=='doctor';
  cancelAnimationFrame(motionId);
  brush.clearRect(0,0,1320,742);
  base=new Image();base.src=asset(place);
  if(!stillAir.matches)motionId=requestAnimationFrame(living);
}
stillAir.addEventListener('change',()=>{if(setting)animateSetting(setting);});
