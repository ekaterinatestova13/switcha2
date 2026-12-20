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

function rockBoat(ctx,t,reverse) {
  // Glancing water reflects off the hull without moving its outline.
  const [x,y]=reverse?[56,249]:[526,230];
  lightAt(ctx,x+6*Math.sin(t*1.35),y,25,.07+.065*Math.sin(t*2.7));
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
  image:'sea', width:690, height:388, focus:.62,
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
const stonesView = {image:'ankles',width:690,height:388,focus:.5,crop:[0,666,1182,663]}, stonesFemale={...stonesView,crop:[0,0,1182,663]};
const meetingView = {image:'talk2',crop:[2,2,832,466],width:690,height:388,focus:.46,
  lamps:[[83,52,37],[171,164,18],[481,130,14]]};
const pierView = {image:'promenade-landing',width:690,height:388,focus:.48,
  lamps:[[117,124,39],[242,170,22],[305,190,17]],birds:[394,657,89],
  water:[570,231,117,43],mask:new Path2D('M570 231H687V274H570Z')};

skies.set(promenadeView,new Path2D('M285 90L320 29L399 60L463 0H690V158L463 104Z'));
skies.set(wideView,new Path2D('M369 245L487 86L772 0H1500L1650 99L1860 184V262L1700 356H817Z'));
skies.set(returnView,new Path2D('M0 0H100L115 172L165 173L175 97L319 141L124 185H0Z'));

function coastDetail(ctx,view,img,frame,t) {
  cloudscape(ctx,view,t);
  if(view.water) waterSurface(ctx,img,t,view.water,view.mask,frame,view.glint);
  if(view===promenadeView || view===returnView) rockBoat(ctx,t,view===returnView);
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
    const u=((t+2)%25)/22;
    if(u<1) {
      ctx.save();
      const side=start===0 ? -1 : 1;
      const edge=side===1 ? view.width+120*unit : -120*unit;
      const x=(side===1 ? start : end)+(edge-(side===1 ? start:end))*u;
      const y=-78*unit+(level+78*unit)*Math.sin(u*2.35)+Math.sin(t*.56)*unit*8;
      drawGull(ctx,x,y,t,.71*unit);
      drawGull(ctx,x-39*unit,y+14*unit,t+.71,.45*unit);
      ctx.restore();
    }
  }
}


const coastImages = new Map();
function createCoastPainter(canvas,world={}) {
  const cafeView={image:'coffee',width:690,height:388,focus:.5};
  const companion={image:'companion-evening',width:690,height:388,focus:.66,lamps:[[101,69,34],[211,125,17],[644,127,23]]};
  const garden={image:'autka',width:690,height:388,focus:.61,lamps:[[91,207,42],[303,111,24],[506,214,21]],trees:[[110,36],[107,160],[175,186],[649,60],[354,10],[492,12]]};
  const hall={image:'hall-evening',width:690,height:388,focus:.5};
  const study={image:'study-evening',width:690,height:388,focus:.5,lamps:[[594,212,69]]};
  const maleCat={image:'crouch-guest',width:690,height:388,focus:.5};
  const femaleCat={...maleCat,image:'crouch-guesse'};
  const maleSwipe={...maleCat,image:'scratch-contact-m'};
  const femaleSwipe={...maleCat,image:'scratch-contact-f'};
  const maleAway={...maleCat,image:'cat-step-away-m'};
  const femaleAway={...maleCat,image:'cat-step-away-f'};
  const catViews=[maleCat,femaleCat,maleSwipe,femaleSwipe,maleAway,femaleAway];
  const views=[promenadeView,wideView,returnView,cafeView,stonesView,stonesFemale,...catViews,meetingView,companion,garden,hall,study,pierView];
  skies.set(garden,new Path2D('M196 0H620L615 72L527 79L523 53L505 55L486 84L410 90L420 59L359 11L285 12L249 30L210 49Z'));
  skies.set(companion,new Path2D('M0 0H345L342 109L302 117L253 139L195 134L156 150L0 163Z'));
  let lens={x:0,zoom:0,y:0};
  const ctx = canvas.getContext('2d');

  const images = coastImages;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let frame;
  let previous = 0;
  // A low-resolution, stationary wash of the painting fills unused portrait space.
  const wash=document.createElement('canvas');
  wash.width=32;wash.height=18;
  const washCtx=wash.getContext('2d');
  let washImage;


  let renderedPosition;
  let position = 0, targetPosition=0;
  let onPier = false;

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
      const step=easeBetween(position,8.22+i*.34,8.66+i*.34);
      if(!step) return;
      ctx.save();
      ctx.scale(690/831,388/465);
      ctx.translate((i?1:-1)*10*Math.sin(step*Math.PI),-64*(1-step));ctx.translate(414,0);ctx.scale(.58+.42*step,.53+.47*step);ctx.translate(-414,0);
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
    talking=key ? {key,audible,start:performance.now()} : null;
    refresh();
  }
  let face, profile;
  function expression(img,t,side) {
    const time=talking && (talking.audible ? reading.currentTime : (performance.now()-talking.start)/1000);
    const cues=talking && (!talking.audible || !reading.paused) && voiceCues[talking.key];
    if(side){
      profile ??= makeFaceRig(img,1049,357,.344);
      ctx.save();
      ctx.scale(690/img.width,388/img.height);
      profile(ctx,t,cues,time*speechRate);
      ctx.restore();
      return;
    }
    face ??= makeFaceRig(img);
    ctx.save();
    ctx.scale(690/832,388/466);
    ctx.translate(-2,-2);
    face(ctx,t,cues,time*speechRate);
    ctx.restore();
  }

  function viewAt(view,t,zoom=1,focus=view.focus,tilt=.5) {
    const img=getImage(view.image);
    if (!img.naturalWidth) return;
    const {width:w,height:h}=canvas;
    const {width,height}=view;
    const explore=[study,hall,garden,cafeView,stonesView,stonesFemale,...catViews].includes(view);
    const minimumWidth=view===hall?380:view===cafeView?395:view===study?420:440;
    const bootsView=view===maleAway||view===femaleAway;
    const scale=bootsView?Math.max(w/width,Math.min(h/height,w/310)):(explore ? Math.max(w/width,Math.min(h/height,w/minimumWidth)) : Math.max(w/width,h/height))*zoom;
    const crop=view.crop || [0,0,img.naturalWidth,img.naturalHeight];
    ctx.save();
    const left=(w-width*scale)*focus, top=(h-height*scale)*(bootsView&&height*scale<h?.25:tilt);
    if(height*scale<h){
      if(washImage!==img){
        washCtx.drawImage(img,0,0,32,18);
        washImage=img;
      }
      const bg=Math.max(w/32,h/18);
      ctx.drawImage(wash,(w-bg*32)*.5,(h-bg*18)*.5,bg*32,bg*18);
      ctx.fillStyle='#100b10b8';ctx.fillRect(0,0,w,h);
    }
    ctx.translate(left,top);
    if(world.objects){
      const rect=world.objects.style;
      rect.left=100*left/w+'%';
      rect.top=100*top/h+'%';
      rect.width=100*width*scale/w+'%';
      rect.height=100*height*scale/h+'%';
    }
    ctx.scale(scale,scale);
    ctx.drawImage(img,...crop,0,0,width,height);
    if(bootsView){
      // Enter at the real top edge of the cobbles, masked by the upper vignette.
      approach();
      if(top>0){
        const shade=ctx.createLinearGradient(0,0,0,56);
        shade.addColorStop(0,'#1a1011');shade.addColorStop(1,'#1a101100');
        ctx.fillStyle=shade;ctx.fillRect(0,0,690,56);
      }
    }
    if(catViews.includes(view) && view!==maleSwipe && view!==femaleSwipe) encounter(ctx,position,t,world);
    if(view===cafeView) {
      coffee(ctx,img,t,still.matches,world);
      catAtCafe(ctx,t,position);
    }
    if(view===garden) gardenDoor(ctx,img,getImage('anteroom'),position,t,world,still.matches);
    if(view===hall && !still.matches) lightAt(ctx,57,77,76,.13+.03*Math.sin(t*7));
    if(view===study) {
      if(!still.matches) studyLife(ctx,img,t);
      else studyPendulum(ctx,0);

    }
    if((view===meetingView || view===companion) && !still.matches) expression(img,t,view===companion);
    if(view===promenadeView && canvas.classList.contains('promenade-art')) distantCat(ctx,still.matches?(world.flee==null?0:world.flee+8):t,world);
    if(!still.matches) coastDetail(ctx,view,img,[...crop,width,height],t);
    ctx.restore();
    if(height*scale<h){
      for(const [edge,direction] of [[top,1],[top+height*scale,-1]]){
        const vignette=ctx.createLinearGradient(0,edge-32*direction,0,edge+40*direction);
        vignette.addColorStop(0,'#160d0a00');vignette.addColorStop(.45,'#160d0a9c');vignette.addColorStop(1,'#160d0a00');
        ctx.fillStyle=vignette;ctx.fillRect(0,edge-32*direction,w,72*direction);
      }
    }
  }

  function cutaway(key,alpha,zoom,focus,letter=false,portrait=false){
    const img=getImage(key);
    if(!img.naturalWidth) return;
    const {width:w,height:h}=canvas;
    const sw=img.width/(portrait?3:1), sh=img.height;
    const bookCut=key.startsWith('hold-')||key.startsWith('pull-')||key==='host-door';
    const ratio=bookCut?Math.max(w/sw,Math.min(h/sh,w/(sw*.65))):letter||portrait?Math.min(h/sh,w/(sw*(letter?.485:1))):Math.max(w/sw,h/sh);
    const dw=sw*ratio*zoom,dh=sh*ratio*zoom;
    ctx.save();ctx.globalAlpha=alpha;
    ctx.fillStyle='#160c08';ctx.fillRect(0,0,w,h);
    if(bookCut&&dh<h){
      const size=h/sh;
      ctx.save();ctx.filter='blur(18px) brightness(.42)';
      ctx.drawImage(img,(w-sw*size)/2,0,sw*size,h);ctx.restore();
    }
    if(portrait){
      const wall=getImage('study-evening');
      if(wall.naturalWidth){
        const scale=Math.max(w/wall.width,h/wall.height);
        ctx.drawImage(wall,(w-wall.width*scale)*.5,(h-wall.height*scale)*.5,wall.width*scale,wall.height*scale);
      }
    }
    if(key==='host-door'){ctx.translate(w,0);ctx.scale(-1,1);focus=.48;}
    ctx.translate((w-dw)*focus,(h-dh)*.5);
    ctx.drawImage(img,portrait?sw*2:0,0,sw,sh,0,0,dw,dh);
    if(key.startsWith('hold-')||key==='letter-paper'){
      const t=performance.now()/1000;
      lightAt(ctx,dw*.076,dh*.08,dw*.126,.21+.09*Math.sin(t*7)+.035*Math.sin(t*15));
    }
    if(letter){
      ctx.scale(dw/690,dh/388);ctx.translate(353,0);ctx.rotate(-.015);
      ctx.fillStyle='#492312';ctx.textAlign='center';
      ctx.font='14px Kurale,serif';
      ctx.fillText('Ялта, 3 января 1899 года',0,62);
      ctx.fillText('М. Горькому',0,90);
      ctx.font='21px "Marck Script",serif';
      ['«Описания природы','художественны;','Вы настоящий пейзажист».','…','«Зашло солнце»,','«стало темно»,','«пошел дождь»…'].forEach((line,i)=>ctx.fillText(line,0,133+24*i,242));
      ctx.fillText('А. Чехов',-46,321);
    }
    ctx.restore();
  }

  const cuts=[1.38,4.48,6.48,7.43,9.28,10.6,12.45,15.55,17];
  let shot=-1,changedAt=-10,lastMoving=-10,lastP=0;
  function paint(time) {
    const p=position;
    const current=cuts.filter(edge=>p>=edge).length;
    if(shot!==-1 && current!==shot)changedAt=time;
    shot=current;
    if(Math.abs(p-lastP)>.002)lastMoving=time;
    lastP=p;
    const motion=still.matches ? 0 : 1;
    const bob=Math.sin(p*Math.PI*10)*.012*motion;
    if(onPier) {
      viewAt(pierView,time);
      return;
    }
    const dip=easeBetween(p,6.58,7.19);
    const rise=easeBetween(p,8.88,9.78);
    const narrow=canvas.width<canvas.height;
    const target=world.look||0;
    const speed=still.matches?1:.095;
    lens.x+=((target? target*.25:world.pan||0)-lens.x)*speed;
    lens.zoom+=((target ? .64:Math.abs(world.pan||0)*.71)-lens.zoom)*speed;
    lens.y+=((target===1?-.22:0)-lens.y)*speed;
    if(p<1.38) {
      viewAt(promenadeView,time,1+motion*(.04+.48*p),narrow?(world.flee==null?.43:.43-.4*easeBetween(time-world.flee,.46,7.16)):.47+.15*(1-easeBetween(p,0,1.38)),.5+bob);
    } else if(p<4.48) {
      const turn=easeBetween(p,2,4);
      const zoom=1+motion*(.29*easeBetween(p,1.38,2)+.18*easeBetween(p,4,4.64));
      const span=Math.min(1,canvas.width/canvas.height/(3*zoom));
      const inset=Math.max(0,(.105-span/2)/Math.max(.001,1-span));
      viewAt(wideView,time,zoom,inset+(1-inset*2)*turn);
    } else if(p<6.48){
      const x=easeBetween(p,4.48,6.48);
      viewAt(cafeView,time,1+motion*.115*Math.sin(Math.PI*x),Math.min(1,.02+1.12*easeBetween(x,.2,.81)),.44);
    } else if(p<7.43) {
      viewAt(document.querySelector('#opening').dataset.guestRole==='female'?stonesFemale:stonesView,time,1+motion*.17*dip,.5,.49+.16*dip);
    } else if(p<9.28) {
      const crouch=easeBetween(p,7.18,7.96);
      const role=document.querySelector('#opening').dataset.guestRole;
      const reactionTime=world.scratch==null?-1:time-world.scratch;
      const contact=reactionTime>=0 && reactionTime<.39;
      const away=reactionTime>=.64;
      const female=role==='female';
      const crouching=away?(female?femaleAway:maleAway)
        : contact || reactionTime>=.39?(female?femaleSwipe:maleSwipe)
        : (female?femaleCat:maleCat);
      const lookingDown=crouching;
      const reaction=easeBetween(reactionTime,.01,.17)*(1-easeBetween(reactionTime,.19,.56));
      viewAt(lookingDown,time,1+motion*(.19*crouch+.09*rise-.045*reaction),.515+.03*reaction,.56-.36*rise);
      if(reactionTime>=.35 && reactionTime<.86) {
        const dark=easeBetween(reactionTime,.35,.64)*(1-easeBetween(reactionTime,.64,.86));
        ctx.fillStyle='rgba(21,11,9,'+dark*.63+')';
        ctx.fillRect(0,0,canvas.width,canvas.height);
      }
    } else if(p<10.6) {
      viewAt(meetingView,time,1+motion*.32*(1-rise),.48,.14+.86*(1-rise));
    } else if(p<12.45){
      viewAt(companion,time,1+motion*.15*(p-10.6),.68,.46+bob);
    } else if(p<15.55){
      const approach=easeBetween(p,12.45,14.67);
      const entry=easeBetween(p,14.7,15.65);
      const pan=Math.max(0,Math.min(1,(.32+.31*approach)*(1-.68*world.rest)+lens.x));
      viewAt(garden,time,1+motion*(.38*approach+2.9*entry+.33*world.rest)+lens.zoom,pan,.54+.05*entry+motion*world.rest*.26+lens.y);
    } else if(p<17){
      const push=easeBetween(p,15.55,17);
      viewAt(hall,time,1+motion*(.66*push+.18*world.rest)+lens.zoom,Math.max(0,Math.min(1,.48-.21*world.rest+lens.x-(narrow?.36:0)*(1-push))),.49+.4*world.rest);
    } else {
      const shelf=easeBetween(p,18.05,19);
      const scan=easeBetween(p,17.05,18.63);
      const focus=Math.max(0,Math.min(1,.91-.91*scan+lens.x));
      viewAt(study,time,1+motion*(.13*easeBetween(p,17,18)+1.65*shelf)+lens.zoom,focus,.45-.12*shelf+lens.y);
    }
    if(world.folio && p>=18.18){
      const dt=still.matches?3:time-world.folio.start;
      const role=world.folio.role==='female'?'f':'m';
      if(dt<1.78)cutaway('pull-'+role,easeBetween(dt,0,.53),1+.15*easeBetween(dt,0,1.8),.43);
      if(dt>1.3)cutaway('hold-'+role,easeBetween(dt,1.3,1.78),1+.09*easeBetween(dt,1.3,3.4),.5);
    }
    if(p>=16.28 && p<17){
      const f=easeBetween(p,16.28,16.54);
      cutaway('host-door',f,1+.54*easeBetween(p,16.52,17),.69);
    }
    if(world.inspect) {
      const dt=time-world.inspect.at;
      const family=world.inspect.what==='family';
      const f=still.matches?1:easeBetween(dt,0,.72);
      cutaway(family?'family-wall':'letter-paper',f,1+.06*easeBetween(dt,0,1.3),.52,!family);
      if(!family){
        const face=easeBetween(dt,1.15,1.8)*(1-easeBetween(dt,6.1,7));
        if(face) cutaway('chekhov-anger',face,1.05,.5,false,true);
      }
    }
    // Fade down to the same warm shadow at each lens change.
    const delta=Math.min(...cuts.map(cut=>Math.abs(p-cut)));
    const shadow=(1-easeBetween(delta,0,.21))*(1-easeBetween(time-lastMoving,.05,.46));
    const exposure=Math.max(.78*shadow,.79*(1-easeBetween(time-changedAt,0,.49)));
    if(exposure>0 && !world.inspect && !still.matches){
      ctx.fillStyle='rgba(16,10,9,'+exposure+')';
      ctx.fillRect(0,0,canvas.width,canvas.height);
    }
  }

  function render(now) {
    frame = undefined;
    if (!visible || document.hidden) return;
    const remaining=targetPosition-position;
    if(still.matches || Math.abs(remaining)<.002 || Math.abs(remaining)>2) position=targetPosition;
    else position+=remaining*(1-Math.exp(-Math.min(50,now-previous)/126));
    if (still.matches || now - previous >= 32 || position !== renderedPosition) {
      paint(now / 1000);
      renderedPosition = position;
      previous = now;
    }
    if (!still.matches || (world.inspect && now/1000-world.inspect.at<7.2)) refresh();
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

      size();
      if(canvas.classList.contains('promenade-art')) ['pull-f','pull-m','hold-f','hold-m','family-wall','letter-paper','host-door','chekhov-anger'].forEach(getImage);
      paint(now);
      refresh();
      if (canvas.classList.contains('promenade-art')) {
        views.forEach(view => getImage(view.image));
      }
    },
    speak,
    move(value, landing) {
      targetPosition = value;
      if(!visible) position=value;
      onPier = landing;
      refresh();
    },

  };
}
