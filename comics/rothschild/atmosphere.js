// All coordinates follow the painting. Scaling and panning happen on its parent.
const air=document.querySelector('.living');
const brush=air.getContext('2d');
const proof=document.querySelector('.plate-air');
const proofBrush=proof.getContext('2d');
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
function ripples(t,x,y,size,period,delay){
  const age=((t+delay)%period)/3.2;
  if(age>1)return;
  brush.save();
  brush.translate(x,y);
  for(let i=0;i<3;i++){
    const u=age-i*.12;
    if(u<=0)continue;
    brush.beginPath();brush.ellipse(0,0,size*u,size*.21*u,0,.24+i,Math.PI*1.94+i);
    brush.globalAlpha=.68*Math.sin(u*Math.PI)**.62*(1-u);
    brush.strokeStyle='#ffe0b0';brush.lineWidth=.6;brush.stroke();
    brush.translate(.4,.55);brush.strokeStyle='#653e50';brush.stroke();
  }
  brush.restore();
}
function river(t){
  if(!base.naturalWidth)return;
  const sx=base.width/440,sy=base.height/247;
  // Taper both displacement and opacity to zero before the boats and reeds.
  for(let y=138;y<174;y+=.67){
    const u=y-138;
    const left=153+u*.88, right=402-u*1.68;
    const strength=Math.sin(Math.PI*u/36);
    const dx=strength*(Math.cos(y*.47-t*1.62)*.91+.6*Math.sin(t+y*.73));
    const dy=strength*.26*Math.sin(y*.6+t);
    for(let edge=0;edge<6;edge++){
      const l=left+edge*4,r=right-edge*4;
      const span=edge===5?r-l:4;
      brush.globalAlpha=strength*(edge+1)/6;
      for(const x of (edge===5?[l]:[l,r-span])){
        brush.drawImage(base,(x+dx)*sx,(y+dy)*sy,span*sx,sy*.68,x,y,span,.68);
      }
    }
  }
  brush.globalAlpha=1;
  for(let i=0;i<30;i++){
    brush.save();brush.translate(186+Math.sin(7*i)*9,137+i*.88);brush.scale(1,.17);
    haze(0,0,3.8,'#ffdc87',.26+.23*Math.sin(t*3+i*8));brush.restore();
  }
  vapor(264,113.5,23,48,t,true);
  for(const [x,y,w,h] of [[85,48,53,78],[183,1,100,92],[283,0,76,80]]) breeze(x,y,w,h,t);
  ripples(t,321,151,18,14,1);
  ripples(t,217,161,13,16,6);
  ripples(t,248,144,10,19,10);
}
function living(now){
  if(!stillAir.matches) motionId=requestAnimationFrame(living);
  if(now-paintedAt<48||document.hidden)return;
  const opening=air.closest('[data-opening]');
  if(opening && !opening.hasAttribute('data-awake'))return;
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
  if(setting==='lane'){
    // All points are on the same 440 × 248 street as the ink plate.
    fire(399,84,10,t);
    haze(66,86,16,'#ffb35a',.19+.04*Math.sin(t*4.2));
    haze(299,106,10,'#ffc471',.16+.06*Math.sin(t*3.1));
    vapor(174,79,31,9,t,false);
    vapor(134,53,24,7,t,false);
    haze(245,165,5,'#ffcc7b',.19+.13*Math.sin(t*3.4));
  }
  if(opening && setting==='lane' && proofBrush){
    proofBrush.clearRect(0,0,proof.width,proof.height);
    proofBrush.drawImage(air,0,0,proof.width,proof.height);
  }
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
