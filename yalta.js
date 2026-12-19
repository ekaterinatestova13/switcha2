// All painted coordinates use a 690 × 388 view, including the cropped phone view.
function easeBetween(value, from, to) {
  const x = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

function lightAt(ctx, x, y, radius, alpha) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
  halo.addColorStop(0, 'rgba(255,249,193,' + alpha + ')');
  halo.addColorStop(.15, 'rgba(255,197,92,' + alpha * .65 + ')');
  halo.addColorStop(1, 'rgba(255,118,35,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// Refract the brushwork of the existing reflection. The shoreline, boats and
// foreground ironwork fall outside the water mask and never drift.
function waterSurface(ctx, image, t, bounds, mask, frame, glint) {
  if (!image?.naturalWidth) return;
  const [x,y,w,h] = bounds;
  const [sx,sy,sw,sh,width,height] = frame;
  const dx = sw / width, dy = sh / height;
  ctx.save();
  ctx.clip(mask);
  const step = Math.max(.65, 1.1/dy);
  for (let j=0; j<h; j+=step) {
    const z = j/h;
    const wave = j*.33 - t*1.78 + Math.sin(j*.17 + t*.94);
    const shift = (Math.sin(wave) + .47*Math.sin(j*.49+t*2.15)) * (.5+z*1.4);
    const lift = (.4+z*.75) * Math.sin(wave*.74 + .65*t);
    ctx.globalAlpha=.8 * Math.min(1,z*14,(1-z)*9);
    ctx.drawImage(image, sx+(x+shift)*dx, sy+(y+j+lift)*dy, w*dx,(step+.35)*dy,
      x,y+j,w,step+.35);
  }
  ctx.globalAlpha=1;
  if (glint) {
    ctx.globalCompositeOperation='screen';
    for(let i=0;i<40;i++) {
      const z=(i*.618)%1;
      const pulse=Math.sin(i*12.32+t*2.2);
      ctx.save();
      ctx.translate(glint[0]+glint[1]*(Math.sin(i*5.7)+.13*pulse)*(.3+z), y+z*h);
      ctx.scale(1,.24);
      lightAt(ctx,0,0,glint[1]*(.08+.16*z),.24*(1+pulse));
      ctx.restore();
    }
  }
  ctx.restore();
}

function createWindowLandscape(ctx) {
  const desk = document.querySelector('.opening-art img');
  const moonlight = new Path2D('M982 339H1103L1088 469H995Z');
  const lanterns = new Path2D('M1295 354H1416V461H1295Z');
  const sky = new Path2D('M386 0H506V37L386 56Z M535 0H632L535 27Z M386 64L506 45V98L386 128Z M535 37L627 20L592 55L535 90Z');
  const clouds = Array.from({ length: 10 }, () => ({
    x: Math.random() * 400, y: Math.random() * 116,
    speed: 2 + Math.random() * 6,
    wisps: Array.from({ length: 12 }, () => [Math.random() * 74, Math.random() * 9, 9 + Math.random() * 19]),
  }));
  const windows = [
    [392,136],[406,133],[418,127],[428,135],[436,127],[449,123],[460,119],[469,112],
    [539,106],[545,106],[551,103],[561,102],[570,104],[578,103],[552,127],[563,124],[596,134],
  ].map(([x, y]) => ({ x, y, phase: Math.random() * 6, speed: .32 + Math.random() * .85 }));

  return t => {
    ctx.save();
    ctx.scale(1672 / 690, 941 / 388);
    ctx.clip(sky);
    ctx.scale(1, .34);
    for (const cloud of clouds) {
      const left = 254 + (cloud.x + t * cloud.speed) % 400;
      for (const [dx, dy, radius] of cloud.wisps) {
        const x = left + dx;
        const y = (cloud.y + dy + 3 * Math.sin(t * .22 + dx / 20)) / .34;
        const puff = ctx.createRadialGradient(x,y,0,x,y,radius);
        puff.addColorStop(0, 'rgba(153,177,204,.16)');
        puff.addColorStop(1, 'rgba(87,112,148,0)');
        ctx.fillStyle = puff;
        ctx.fillRect(x-radius, y-radius, radius*2, radius*2);
      }
    }
    ctx.restore();
    ctx.save();
    ctx.scale(1672 / 690, 941 / 388);
    for (const w of windows) {
      const lit = easeBetween(Math.sin(t * w.speed + w.phase), -.2, .15);
      lightAt(ctx, w.x, w.y, 4.5, lit * .7);
      ctx.fillStyle = 'rgba(255,225,145,' + lit + ')';
      ctx.fillRect(w.x - .7, w.y - .54, 1.4, 1.1);
    }
    ctx.save();
    ctx.scale(690/1672,388/941);
    const frame=[0,0,1672,941,1672,941];
    waterSurface(ctx,desk,t,[980,337,128,134],moonlight,frame,[1044,18]);
    waterSurface(ctx,desk,t,[1293,352,126,112],lanterns,frame,[1374,14]);
    ctx.restore();
    ctx.restore();
  };
}

const wildlife = new Image();
wildlife.src='assets/yalta-life.png';
function animal(ctx,index,x,y,w,h,foot=.5) {
  if(!wildlife.naturalWidth) return;
  const tile=wildlife.naturalWidth/4;
  ctx.drawImage(wildlife,index%4*tile,Math.floor(index/4)*tile,tile,tile,
    x-w/2,y-h*foot,w,h);
}

function drawGull(ctx,x,y,t,size) {
  // Register each silhouette on its breast rather than its wing tips.
  const beat=Math.sin(t*.97)>.14 ? Math.sin(t*7.7) : 0;
  const frame=beat>.53 ? 0 : beat<-.53 ? 2 : 1;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(Math.sin(.89*t)*.16);
  const w=size*[55,44,55][frame];
  animal(ctx,8+frame,0,0,w,w,[.63,.48,.33][frame]);
  ctx.restore();
}

function courtyardCat(ctx,elapsed) {
  if(elapsed>16) return;
  const walk=Math.max(0,elapsed-11);
  const x=172-walk*48;
  const y=292+walk*6;
  let pose=0;
  if(elapsed>1.3 && elapsed<9) pose=[1,2,1,2,1,0][Math.floor((elapsed-1.3)*2.2)%6];
  if(elapsed>10.4) pose=3;
  if(walk) pose=4+Math.floor(walk*7)%4;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1,.2);
  const shade=ctx.createRadialGradient(0,0,0,0,0,31);
  shade.addColorStop(0,'#1c0c0ad9');
  shade.addColorStop(1,'#11050b00');
  ctx.fillStyle=shade;
  ctx.fillRect(-32,-32,64,64);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha=.96;
  animal(ctx,pose,x,y,pose<3 ? 51 : 65,pose<3 ? 51 : 62,pose<4 ? .88 : .79);
  ctx.restore();
}

// Generate a tileable fractal cloud texture. Two independent air currents
// move over one another. Only uncovered sky receives their highlights.
function cloudLayer() {
  const tile=document.createElement('canvas');
  tile.width=512;
  tile.height=128;
  const brush=tile.getContext('2d');
  const noise=document.createElement('canvas');
  const source=noise.getContext('2d');
  for(let n=4;n<=128;n*=2) {
    noise.width=n*4;
    noise.height=n;
    const px=source.createImageData(noise.width,n);
    for(let i=0;i<px.data.length;i+=4) {
      px.data[i]=px.data[i+1]=px.data[i+2]=Math.random()*255;
      px.data[i+3]=255;
    }
    source.putImageData(px,0,0);
    brush.globalAlpha=n===4 ? 1 : .45*Math.pow(8/n,.5);
    brush.drawImage(noise,0,0,512,128);
  }
  const pixels=brush.getImageData(0,0,512,128);
  for(let i=0;i<pixels.data.length;i+=4) {
    const x=(i/4)%512,y=Math.floor(i/2048);
    const fade=Math.min(1,x/64,(511-x)/64,y/16,(127-y)/33);
    pixels.data[i+3]=easeBetween(pixels.data[i],99,183)*fade*110;
    pixels.data[i]=255;
    pixels.data[i+1]=174;
    pixels.data[i+2]=143;
  }
  brush.putImageData(pixels,0,0);
  return tile;
}
const cloudNoise=cloudLayer();
const skies=new Map();
function cloudscape(ctx,view,t) {
  const sky=skies.get(view);
  if(!sky) return;
  ctx.save();
  ctx.clip(sky);
  ctx.globalCompositeOperation='soft-light';
  for(let j=0;j<2;j++) {
    const w=view.height*(1.46+j*.35);
    const drift=(t*view.height*(.012+j*.008))%w;
    for(let x=drift-w;x<view.width;x+=w)
      ctx.drawImage(cloudNoise,x,view.height*(j*.16-.045),w,w*.26);
  }
  ctx.restore();
}

function rockBoat(ctx,img,frame,t,reverse) {
  const [sx,sy,sw,sh,width,height]=frame;
  const [x,y]=reverse ? [54,249] : [526,228];
  // Replace the complete area occupied by hull, mast, wake and their range
  // of motion. The extra water margin keeps the old silhouette covered.
  ctx.save();
  ctx.clip(reverse ? new Path2D('M8 233H54L54 199H68L68 228H108V262H8Z')
    : new Path2D('M478 209H526L529 177H544L543 208H574V244H478Z'));
  ctx.translate(x,y+Math.sin(t*1.6)*1.1);
  ctx.rotate(.018*Math.sin(t*1.7+.3));
  ctx.translate(-x,-y);
  ctx.drawImage(img,sx,sy,sw,sh,0,0,width,height);
  ctx.restore();
}


const maple = new Path2D('M0 0 L-7 1 -6 -2 -12 -6 -10 -7 -11 -11 -6 -9 -6 -12 -3 -9 -4 -17 -2 -16 0 -21 2 -16 4 -17 3 -9 7 -13 7 -10 12 -11 10 -7 12 -6 6 -2 7 1Z');
const veins = new Path2D('M0 5 L0 -18 M-9 -9 L0 -2 9 -9 M-3 -14 L0 -8 3 -14');
function mapleLeaf(ctx,x,y,angle,size,bright,roll=1) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(size*roll,size);
  const paint=ctx.createLinearGradient(-10,-5,9,-14);
  paint.addColorStop(0,bright?'#7e3014':'#231721');
  paint.addColorStop(.53,bright?'#d5882d':'#59311f');
  paint.addColorStop(1,bright?'#ffc465':'#95532f');
  ctx.fillStyle=paint;
  ctx.fill(maple);
  ctx.strokeStyle=bright?'#ffe39a99':'#d18b4c66';
  ctx.lineWidth=.55;
  ctx.stroke(veins);
  ctx.restore();
}

const promenadeView = {
  image:'promenade', width:690, height:388, focus:.62,
  lamps:[[391,92,39],[347,151,15],[333,172,8]],
  trees:[[191,13],[219,40],[256,28],[283,58],[315,13],[394,12],[437,9],[128,56]],
  birds:[410,690,82], water:[446,187,244,138], glint:[649,14],
  mask:new Path2D('M493 202L537 189H690V326L600 296L609 240H565L560 280L448 244L480 218L485 242H567L573 209L537 210V188L532 192V212H493Z')
};
const wideView = {
  image:'yalta-panorama', width:2172, height:724,
  lamps:[[324,221,78],[1895,220,82],[294,314,26],[1878,314,23]],
  trees:[[231,48],[299,49],[375,105],[420,131],[478,44],[573,26],[624,65],[1670,53],[1785,47],[1858,134],[1971,60],[2014,82]],
  birds:[329,1888,254], water:[341,359,1520,146], glint:[1084,76],
  mask:new Path2D('M344 383L432 365L812 361H1371V373H1395V361H1703L1790 373L1773 409L1646 441L1652 399H1593V447Q1350 493 1118 502V455H1053V502Q768 483 601 450V405H531V442L411 410V382Z')
};
const returnView = {
  image:'yalta-meeting', crop:[838,2,831,465], width:690,height:388,focus:.58,
  lamps:[[145,65,41],[342,163,14],[595,163,20]],
  trees:[[280,24],[322,65],[346,85],[423,58],[465,33],[523,24]],
  birds:[0,319,118],water:[4,193,114,100],glint:[86,16],
  mask:new Path2D('M4 197H115V259L4 292V259H103V226H4Z')
};
const stonesView = {image:'yalta-stones',width:690,height:388,focus:.5};
const meetingView = {image:'yalta-talk',crop:[2,2,832,466],width:690,height:388,focus:.46,
  lamps:[[83,52,37],[171,164,18],[481,130,14]]};
const pierView = {image:'promenade-landing',width:690,height:388,focus:.48,
  lamps:[[117,124,39],[242,170,22],[305,190,17]],birds:[394,657,89],
  water:[570,231,117,43],mask:new Path2D('M570 231H687V274H570Z')};

skies.set(promenadeView,new Path2D('M285 90L320 29L399 60L463 0H690V158L463 104Z'));
skies.set(wideView,new Path2D('M369 245L487 86L772 0H1500L1650 99L1860 184V262L1700 356H817Z'));
skies.set(returnView,new Path2D('M0 0H100L115 172L165 173L175 97L319 141L124 185H0Z'));

function coastDetail(ctx,view,img,frame,t,elapsed) {
  cloudscape(ctx,view,t);
  if(view.water) waterSurface(ctx,img,t,view.water,view.mask,frame,view.glint);
  if(view===promenadeView || view===returnView) rockBoat(ctx,img,frame,t,view===returnView);
  if(view===promenadeView) courtyardCat(ctx,elapsed);
  for(const [x,y,r] of view.lamps || []) {
    const pulse=.68+.12*Math.cos(t*3+x)+.07*Math.sin(t*8+y);
    lightAt(ctx,x,y,r,pulse);
    lightAt(ctx,x,y,r*.4,pulse);
  }
  const unit=view.height/388;
  if(view.trees) {
    for(const [x,y] of view.trees) {
      for(let j=0;j<4;j++) {
        const angle=2.1+j*.68+Math.sin(t*1.75+x*.03)*.16+.07*Math.sin(t*3+j);
        mapleLeaf(ctx,x,y,angle,unit*(.42+.14*Math.sin(x+j)),false,.85+.15*Math.sin(t*2+y));
      }
    }
    const cycle = Math.floor((t+5)/15);
    const fall = ((t+5)%15)/5.8;
    if(fall<1) {
      const [x,y]=view.trees[(cycle*7+2)%view.trees.length];
      const drift=(x>view.width/2?-1:1)*unit;
      ctx.save();
      ctx.translate(x+drift*(160*fall+44*Math.sin(fall*9)),y+unit*(414*fall+12*Math.sin(13*fall)));
      ctx.rotate(.4+fall*4+Math.sin(fall*10));
      const size=unit*(18+fall*30);
      ctx.scale(Math.cos(fall*12),1);
      animal(ctx,11,0,0,size,size);
      ctx.restore();
    }
  }
  if(view.birds) {
    const [start,end,level]=view.birds;
    const u=((t+2)%25)/20;
    if(u<1) {
      ctx.save();
      ctx.globalAlpha=Math.min(1,u*10,(1-u)*10);
      const x=start+(end-start)*u, y=level+Math.sin(t*.56)*unit*11;
      drawGull(ctx,x,y,t,.71*unit);
      drawGull(ctx,x-39*unit,y+14*unit,t+.71,.45*unit);
      ctx.restore();
    }
  }
}


const coastImages = new Map();
let catArrival;
function createCoastPainter(canvas) {
  const ctx = canvas.getContext('2d');

  const images = coastImages;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let frame;
  let previous = 0;

  let renderedPosition;
  let position = 0;
  let onPier = false;

  let atCafe=false;


  function getImage(name) {
    if (!images.has(name)) {
      const img = new Image();

      img.src = 'assets/' + name + '.jpg';
      images.set(name, img);
    }
    const image = images.get(name);
    if (!image.complete) image.addEventListener('load', imageReady, {once:true});
    return image;
  }

  function imageReady() {
    renderedPosition = undefined;
    refresh();
  }

  function size() {
    if (!canvas.clientWidth) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1, 1720 / canvas.clientWidth, 1440 / canvas.clientHeight);
    const w=Math.round(canvas.clientWidth*ratio), h=Math.round(canvas.clientHeight*ratio);
    if (canvas.width===w && canvas.height===h) return;
    renderedPosition = undefined;
    canvas.width=w;
    canvas.height=h;
    refresh();
  }

  // Pixel coordinates relative to the original lower-left panel. Only these
  // silhouettes move. The pavement underneath remains one immutable image.
  const boots = [
    new Path2D('M274 0H404L393 47L380 64L374 97Q381 128 362 170Q356 207 332 206Q308 207 304 178Q285 134 306 88L309 58L289 38Z'),
    new Path2D('M430 0H552L540 42L520 64L524 85Q542 130 525 165Q524 209 496 206Q471 206 464 174Q448 136 456 96L450 60Z')
  ];
  function approach() {
    const img=getImage('yalta-meeting');
    if (!img.naturalWidth) return;
    boots.forEach((shape,i)=>{
      const step=easeBetween(position,6.03+i*.36,6.49+i*.36);
      if(!step) return;
      ctx.save();
      ctx.scale(690/831,388/465);
      ctx.translate((i?1:-1)*10*Math.sin(step*Math.PI),-213*(1-step));
      ctx.shadowColor='#140704db';
      ctx.shadowBlur=10+16*(1-step);
      ctx.shadowOffsetX=8;
      ctx.shadowOffsetY=6;
      ctx.fillStyle='#281813';
      ctx.fill(shape);
      ctx.clip(shape);
      ctx.drawImage(img,2,473,831,465,0,0,831,465);
      ctx.restore();
    });
  }

  let talking;
  const reading=document.querySelector('#maya-reading');
  function speak(key,audible) {
    talking={key,audible,start:performance.now()};
    refresh();
  }
  // Align each painted expression to the tilted face, softening only its rim.
  const features=new Map();
  function feature(img,key) {
    if (features.has(key)) return features.get(key);
    const [x,y,w,h]={
      blink:[836+374,161,85,32],
      round:[836+405,470+252,57,33],
      open:[411,470+247,57,33]
    }[key];
    const tile=document.createElement('canvas');
    tile.width=2*w;
    tile.height=2*h;
    const c=tile.getContext('2d');
    c.translate(w,h);
    c.rotate(.33);
    c.drawImage(img,-x,-y);
    c.rotate(-.33);
    c.scale(w,h);
    c.globalCompositeOperation='destination-in';
    const fade=c.createRadialGradient(0,0,0,0,0,1);
    fade.addColorStop(0,'black');
    fade.addColorStop(.63,'black');
    fade.addColorStop(1,'transparent');
    c.fillStyle=fade;
    c.fillRect(-1,-1,2,2);
    features.set(key,tile);
    return tile;
  }

  function expression(img,t) {
    const blink=t%4.77;
    const eyelids=easeBetween(blink,1.56,1.63)*(1-easeBetween(blink,1.69,1.78));
    ctx.save();
    ctx.scale(690/832,388/466);
    ctx.translate(-2,-2);
    if(eyelids) {
      ctx.save();
      ctx.translate(374,161);
      ctx.rotate(-.33);
      ctx.globalAlpha=eyelids;
      ctx.drawImage(feature(img,'blink'),-85,-32);
      ctx.restore();
    }
    // Only the little spring across the bridge of the nose. No temples.
    ctx.beginPath();
    ctx.moveTo(362,165);
    ctx.quadraticCurveTo(366,152,384,156);
    ctx.strokeStyle='#402219cf';
    ctx.lineWidth=1.85;
    ctx.stroke();
    ctx.strokeStyle='#e7ae7099';
    ctx.lineWidth=.55;
    ctx.stroke();
    if(talking) {
      const elapsed=talking.audible ? reading.currentTime : (performance.now()-talking.start)/1000;
      const shape=voiceCues[talking.key][Math.floor(elapsed*speechRate)] || 0;
      if(Math.abs(shape)>1 && (!talking.audible || !reading.paused)) {
        ctx.save();
        ctx.translate(411,240);
        ctx.rotate(-.33);
        ctx.scale(1,.42+.043*Math.abs(shape));
        ctx.drawImage(feature(img,shape<0?'round':'open'),-57,-33);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Keep the architecture and table fixed. Move the cup and the listener's
  // gesture on separate beats, compensating for the offset of the middle pose.
  const gestures=new Map();
  function gesture(img,person,pose) {
    const key=person+pose;
    if(gestures.has(key)) return gestures.get(key);
    const [x,y,w,h]=person==='cup' ? [142,64,304,415] : [642,62,343,389];
    const layer=document.createElement('canvas');
    layer.width=w;
    layer.height=h;
    const c=layer.getContext('2d');
    c.drawImage(img,x,pose*512+2+y+(pose===1 ? 2 : 0),w,h,0,0,w,h);
    c.globalCompositeOperation='destination-in';
    for (const [u,v] of [[w,0],[0,h]]) {
      const fade=c.createLinearGradient(0,0,u,v);
      fade.addColorStop(0,'transparent');
      fade.addColorStop(.09,'black');
      fade.addColorStop(.91,'black');
      fade.addColorStop(1,'transparent');
      c.fillStyle=fade;
      c.fillRect(0,0,w,h);
    }
    const draw=()=>ctx.drawImage(layer,x,y);
    gestures.set(key,draw);
    return draw;
  }
  function cafe(t,position) {
    const img=getImage('yalta-cafe');
    if(!img.naturalWidth) return;
    const {width:w,height:h}=canvas;
    const x=easeBetween(position,4.48,6.48);
    const scale=Math.max(w/1024,h/508)*(still.matches ? 1 : 1+.08*Math.sin(x*Math.PI));
    const time=still.matches ? 0 : t%9;
    const cup=time<2.1 ? 0 : time<2.37 ? 1 : time<4 ? 2 : time<4.31 ? 1 : 0;
    const listener=time<1 ? 0 : time<2.9 ? 1 : time<5.7 ? 2 : 0;
    ctx.save();
    ctx.translate((w-1024*scale)*(.26+.48*x),(h-508*scale)*.46);
    ctx.scale(scale,scale);
    ctx.drawImage(img,0,2,1024,508,0,0,1024,508);
    if(cup) gesture(img,'cup',cup)();
    if(listener) gesture(img,'listener',listener)();
    if(!still.matches) {
      for(const [u,v] of [[722,51],[657,87],[843,32],[588,116],[878,53]]) {
        lightAt(ctx,u,v,61,.38+.1*Math.sin(t*5+u));
      }
      ctx.save();
      ctx.scale(1,.53);
      for(let j=0;j<20;j++) {
        const f=(t*.35+j/20)%1;
        const u=611+Math.sin(7*f+t*1.3)*7*f;
        const v=356-f*60;
        const mist=ctx.createRadialGradient(u,v/.53,0,u,v/.53,4+10*f);
        mist.addColorStop(0,'rgba(255,235,211,'+.10*Math.sin(f*Math.PI)+')');
        mist.addColorStop(1,'#ffe5d000');
        ctx.fillStyle=mist;
        ctx.fillRect(u-16,v/.53-16,32,32);
      }
      ctx.restore();
    }
    ctx.restore();
  }


  function viewAt(view,t,zoom=1,focus=view.focus,tilt=.5) {
    const img=getImage(view.image);
    if (!img.naturalWidth) return;
    const {width:w,height:h}=canvas;
    const {width,height}=view;
    const scale=Math.max(w/width,h/height)*zoom;
    const crop=view.crop || [0,0,img.naturalWidth,img.naturalHeight];
    ctx.save();
    ctx.translate((w-width*scale)*focus,(h-height*scale)*tilt);
    ctx.scale(scale,scale);
    ctx.drawImage(img,...crop,0,0,width,height);
    if(view===stonesView) approach();
    if(view===meetingView && !still.matches) expression(img,t);
    if(!still.matches) coastDetail(ctx,view,img,[...crop,width,height],t,t-catArrival);
    ctx.restore();
  }

  function paint(time) {
    const p=position;
    const motion=still.matches ? 0 : 1;
    const bob=Math.sin(p*Math.PI*10)*.012*motion;
    if(onPier) {
      viewAt(pierView,time);
      return;
    }
    const dip=easeBetween(p,5.25,5.64);
    const rise=easeBetween(p,7,7.77);
    if(atCafe) {
      cafe(time,atCafe);
    } else if(p<1.38) {
      viewAt(promenadeView,time,1+motion*(.04+.48*p),canvas.width<canvas.height ? .29 : .47+.15*(1-easeBetween(p,0,1.38)),.5+bob);
    } else if(p<4.48) {
      // A single camera in one coordinate system throughout the entire turn.
      // Centre both ends on the path on narrow displays. Hold the horizon fixed.
      const turn=easeBetween(p,2,4);
      const zoom=1+motion*(.29*easeBetween(p,1.38,2)+.18*easeBetween(p,4,4.64));
      const span=Math.min(1,canvas.width/canvas.height/(3*zoom));
      const inset=Math.max(0,(.105-span/2)/Math.max(.001,1-span));
      viewAt(wideView,time,zoom,inset+(1-inset*2)*turn);
    } else if(p<5.64) {
      viewAt(returnView,time,1+motion*(.07+.38*(p-4.48)+.6*dip),.58,.5+bob+dip*.5);
    } else if(p<7.38) {
      viewAt(stonesView,time,1+motion*(.22*(1-easeBetween(p,5.64,6))+.3*rise),.5,.85-.85*rise);
    } else {
      viewAt(meetingView,time,1+motion*.32*(1-rise),.46,.14+.86*(1-rise));
    }
    // Shutter closes completely at each cut. No second view painted underneath.
    const delta=atCafe ? Math.min(atCafe-4.48,6.48-atCafe) :
      Math.min(...[1.38,4.48,5.64,7.38].map(cut=>Math.abs(p-cut)));
    if(delta<.145) {
      const open=easeBetween(delta,0,.145);
      const shade=ctx.createLinearGradient(0,0,0,canvas.height);
      const edge=.5*(1-open);
      const feather=.19*open;
      shade.addColorStop(0,'#090507');
      shade.addColorStop(Math.max(0,edge-feather),'#090507');
      shade.addColorStop(.5-.5*open*open,'#09050700');
      shade.addColorStop(.5+.5*open*open,'#09050700');
      shade.addColorStop(Math.min(1,1-edge+feather),'#090507');
      shade.addColorStop(1,'#090507');
      ctx.fillStyle=shade;
      ctx.fillRect(0,0,canvas.width,canvas.height);
    }
  }


  function render(now) {
    frame = undefined;
    if (!visible || document.hidden) return;
    if (still.matches || now - previous >= 32 || position !== renderedPosition || atCafe) {
      paint(now / 1000);
      renderedPosition = position;
      previous = now;
    }
    if (!still.matches && (position < 5.92 || position > 6.99 || onPier)) refresh();
  }

  function refresh() {
    if (visible && !frame) frame = requestAnimationFrame(render);
  }

  new ResizeObserver(size).observe(canvas);
  document.addEventListener('visibilitychange', refresh);
  still.addEventListener('change', refresh);
  return {
    show(active) {
      if (active === visible) return;
      visible = active;
      if (!visible) return;

      const now=performance.now()/1000;
      catArrival ??= now;
      size();
      paint(now);
      refresh();
      if (canvas.classList.contains('promenade-art')) {
        [promenadeView,wideView,returnView,stonesView,pierView,meetingView,{image:'yalta-cafe'}].forEach(view => getImage(view.image));
      }
    },
    speak,
    resetWalk() { catArrival=undefined; },
    move(value, landing, cafePosition = false) {
      atCafe=cafePosition;
      position = value;
      onPier = landing;
      refresh();
    },

  };
}

function createPromenade({ scene, sound, rewind, renderStop, openCard, closeCard }) {
  const painter = createCoastPainter(scene.querySelector('.promenade-art'));
  const look = document.querySelector('#cafe-look');
  const place = document.querySelector('#episode-place');
  const turn = document.querySelector('#shore-turn');
  const next = document.querySelector('#shore-forward');
  const previous = document.querySelector('#shore-back');
  const track = scene.querySelector('.shore-track');
  const caption = document.querySelector('#shore-speech');
  const follow = document.querySelector('#follow-chekhov');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let active = false;
  let position = 0;
  let landing = false;
  let stop = -1;
  let walkAnimation;
  let lastStride = 0;
  let lastStep = -Infinity;
  let voiced = '';


  const replies = scene.querySelector('.shore-replies');
  const speech = {
    invitation: 'Пойдёмте, пойдёмте, голубчик! Вот, обопритесь на мою руку. Я тут рядом живу.',
    doctor: 'А как же! Доктор. А пишу я, когда больные позволяют.',
    candle: 'Так это вы? А я-то думаю, кто там в окно стучится?',
    shy: 'Ну, мостовая до утра потерпит. Сперва я погляжу, что с вами.',
    tea: 'Разумеется. А вы мне за чаем расскажете, как сюда попали.',
    story: 'Извольте. Фамилию переменю. А мостовую оставлю!'
  };
  const introduction = [
    ['Вы доктор?', 'doctor'],
    ['Это я вас вызвал… свечой.', 'candle'],
    ['Боюсь, я повредил мостовую.', 'shy']
  ];
  const farewell = [
    ['А чаем угостите?', 'tea'],
    ['Только не пишите обо мне!', 'story']
  ];

  function respond(key, speak) {
    caption.textContent = '— ' + speech[key];
    const audible = speak && sound.canNarrate();
    if (audible) sound.readLine('assets/yalta-' + key + '.wav?v=pact');
    painter.speak(key,audible);
    const choices = key === 'invitation' ? introduction :
      introduction.some(([,id]) => id === key) ? farewell : [];
    replies.replaceChildren();
    for (const [label,id] of choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        respond(id,true);
        (replies.firstElementChild || follow).focus({preventScroll:true});
      });
      replies.append(button);
    }
    follow.hidden = choices.length > 0;
  }

  // The first nine screens are reserved for the signed opening. The next
  // ten belong to the coast. Scroll position survives the change of stage.
  function unit() {
    return Math.max(1,(scene.offsetHeight-scene.querySelector('.stage').offsetHeight)/19);
  }
  function pageAt(p) { return (9+p)*unit(); }
  function display(route) {
    const movingForward = route >= position;
    position = route;
    const cafe = route>=4.48 && route<6.48;
    const p = cafe ? 4.48 : route>=6.48 ? route-2 : route;
    painter.move(p,landing,cafe && route);
    const labelPlace=cafe ? 'На террасе кафе' : 'Набережная';
    if (place.textContent!==labelPlace) place.textContent=labelPlace;
    look.hidden=landing || route<3.7 || route>=6.48;
    look.textContent=cafe ? 'Вернуться к морю' : 'Заглянуть в кафе';
    const station = p < .8 ? 0 : p < 1.8 ? 1 : p < 4.65 ? 2 : p < 5.2 ? 1 : 0;
    if (station !== stop) {
      stop = station;
      renderStop(stop);
    }
    const meeting = p >= 7.72;
    const line = meeting ? 'invitation' : p>=5.54 && p<6.62 ? 'trip'
      : p>=5.01 && p<5.54 ? 'distracted' : '';
    if (line !== voiced) {
      replies.replaceChildren();
      follow.hidden = true;
      sound.stopReading();
      if (meeting) respond('invitation',movingForward);
      else if(line==='trip') caption.textContent = 'Цепляюсь носком ботинка за камень. Ох, нога…';
      else if(line==='distracted') caption.textContent = 'Оглядываюсь на террасу. Ещё один шаг…';
      else caption.textContent = '';
      voiced = line;
    }
    caption.parentElement.classList.toggle('conversation',meeting);
    turn.hidden = p >= 5.4 || cafe;
    next.hidden = meeting;
    previous.disabled = false;
    const prompt = cafe ? 'Рассмотреть' : p < 1.95 ? 'Листай, чтобы идти'
      : p < 3.94 ? 'Повернуться' : p < 5.6 ? 'Идти обратно' : p < 6.86 ? 'Листай дальше' : 'Поднять голову';
    const label = next.querySelector('span');
    if (label.textContent !== prompt) label.textContent = prompt;
    track.style.transform = 'scaleX(' + route / 10 + ')';
  }

  function scroll() {
    if (!active) return;
    const raw = window.scrollY/unit()-9;
    if (raw < -.003) {
      rewind(Math.max(0,1+raw/9));
      return;
    }
    const p = Math.max(0, Math.min(10,raw));
    if (Math.abs(p - position) < .0001) return;
    if (!openCard.hidden) closeCard();
    if (landing) {
      landing = false;
      stop = -1;
    }
    const now = performance.now();
    const walking = p < 2 || (p > 4 && p < 4.48) || (p > 6.48 && p < 7.52);
    for (const contact of [8.47,8.83]) {
      if (position < contact && p >= contact) sound.play('approach', contact > 8.5 && position < 8.47 ? .36 : 0);
    }
    if (walking && Math.abs(p - lastStride) > .16 && now - lastStep > 388) {
      sound.play('footstep');
      lastStride = p;
      lastStep = now;
    }
    if (p >= 5.03 && position < 5.03) sound.play('china');
    if (p >= 7.53 && position < 7.53) sound.play('trip');
    if ((p >= 2.5 && position < 2.5) || (p <= 3.5 && position > 3.5)) sound.play('gull');
    display(p);
  }

  function interrupt() {
    cancelAnimationFrame(walkAnimation);
  }

  function travel(target) {
    interrupt();
    closeCard();
    const from = position;
    const duration = Math.min(3300, Math.abs(target - from) * 1120);
    const start = performance.now();
    function advance(now) {
      const elapsed = duration && !still.matches ? Math.min(1, (now - start) / duration) : 1;
      const p = from + (target - from) * easeBetween(elapsed, 0, 1);
      window.scrollTo({ top: pageAt(p), behavior: 'instant' });
      if (elapsed < 1) walkAnimation = requestAnimationFrame(advance);
    }
    walkAnimation = requestAnimationFrame(advance);
  }

  function back() {
    if (landing) {
      landing = false;
      stop = -1;
      display(position);
    } else if (position < .01) rewind(.92);
    else travel(Math.max(0,Math.ceil(position-.05)-1));
  }

  next.addEventListener('click', () => travel(Math.min(10, Math.floor(position + .05) + 1)));
  previous.addEventListener('click', back);
  look.addEventListener('click',()=>travel(position<4.48 ? 5.36 : 6.85));
  turn.addEventListener('click', () => travel(position < 3 ? 4 : 2));
  document.querySelector('#shore-pier').addEventListener('click', () => {
    landing = !landing;
    stop = -1;
    display(position);
    if (landing) {
      document.querySelector('#promenade-title').textContent = 'На причале';
      document.querySelector('#shore-line').textContent = 'У края пристани ждут несколько человек. Слышно, как вода плещется совсем близко.';
      document.querySelector('#shore-pier').textContent = 'Вернуться на набережную';
    }
    sound.play('steps');
  });
  window.addEventListener('scroll', scroll, { passive: true });
  for (const event of ['wheel','touchstart','keydown','pointerdown']) {
    window.addEventListener(event, interrupt, { passive: true });
  }
  window.addEventListener('resize', () => {
    if (active) window.scrollTo(0, pageAt(position));
  });

  return {
    rewind() { rewind(.92); },
    enter(resume) {
      active = true;
      lastStride = resume ? position : 0;
      stop = -1;
      landing = false;
      closeCard();
      display(resume ? position : 0);
      window.scrollTo({ top: pageAt(position), behavior: 'instant' });
      painter.show(true);
    },
    leave() {
      if (!active) return;
      interrupt();
      active = false;
      voiced = '';
      painter.show(false);
      sound.stopReading();
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    back() {
      if (!landing && position < .01) return false;
      back();
      return true;
    },
  };
}
