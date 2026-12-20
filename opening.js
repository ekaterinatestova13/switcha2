function createOpeningJourney({ opening, sound, onEnter, onReset }) {
  const find = selector => opening.querySelector(selector);
  const stage = find('.opening-stage');
  const art = find('.opening-art');
  const wick = find('.wick-target');
  const quill = find('.quill');
  const back = find('.opening-back');
  const cue = find('.scroll-cue');
  const meter = find('.journey-progress');
  const arrival = find('.arrival');
  const preview = createCoastPainter(arrival);
  const portrait = find('.chekhov-portrait');
  const apparition = find('.apparition');
  const invitation = find('.invitation');
  const table = find('.writing-table');
  const surface = find('.table-surface');
  const pact = find('.pact');
  const sign = find('.sign-pact');
  const writing = find('.writing-hand');
  const dot = find('.ink-drop');
  const ink = find('.ink-bloom');
  const map = find('.paper-map');
  const chart = find('.chart');
  const glare = find('.sun-glare');
  const destination = find('.destination');
  const summon = find('.summoning');
  const shade = find('.opening-shade');
  const weather = createDeskWeather(find('.weather'));
  const curtain = createCurtain(find('.lace'));
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const stops = [0,.078,.2,.34,.47,.54,.697,.798,.932,1];
  let progress = 0, pointerX = 0, pointerY = 0;
  let lit = false, taken = false, signed = false, signing = false;
  let frame, penFrame, pickup, approachFrame;
  const autograph = makeAutograph(opening,sound,signPact);
  const ramp = (a,b) => easeBetween(progress,a,b);

  function paint() {
    frame = undefined;
    const active = !opening.hidden && !document.hidden;
    weather.update(active && progress < .14, lit, still.matches, taken);
    if (!active) curtain(false);
    preview.show(active && progress >= .852);
    if (!active) return;
    const reduced = still.matches;
    const middle=find('.desk-turn'), held=find('.travelling-pen');
    const down = ramp(.105,.19);
    const bend=ramp(0,.115);
    middle.hidden=progress===0||progress>=.196;
    middle.style.opacity=ramp(.015,.083);
    middle.style.transform=reduced?'none':`perspective(1400px) translateY(${12*(1-bend)-6*down}%) rotateX(${12*(1-bend)}deg) scale(${1.44-.43*bend+.18*down})`;
    held.hidden=!taken || progress>=.181 || reduced;
    held.style.opacity=1-ramp(.132,.18);
    held.style.transform=`translate(${-42*bend+30*down}%,${18*bend}%) rotate(${-22+21*bend}deg)`;
    const zoom = reduced ? 0 : bend;
    art.style.transform = reduced ? 'none' :
      `translate(${-9*zoom}vw, ${(-12*bend)}dvh) translate(${pointerX}px, ${pointerY}px) scale(${1+zoom*.29})`;
    art.style.opacity = 1-ramp(.085,.11);
    shade.style.opacity = 1-ramp(0,.06);
    quill.hidden = taken || progress>.018;
    wick.hidden = lit;
    if (!lit) {cue.hidden=false;cue.firstElementChild.textContent='Зажечь свечу';return;}

    const lookingAtMap = progress >= .58;
    const tilt = ramp(.552,.686);
    const color = ramp(.694,.818);
    const push = ramp(.698,.858);
    const birdseye = progress > .115 && progress < .327;
    const paper = lookingAtMap && progress < .858;
    table.hidden = !(birdseye || paper);
    curtain(active && !reduced && !table.hidden);
    pact.hidden = !birdseye;
    map.hidden = !paper;
    stage.dataset.lamplight = table.hidden ? '' : 'lit';
    stage.toggleAttribute('data-still',reduced);
    if (!table.hidden) {
      const turn = lookingAtMap ? tilt : down;
      surface.classList.toggle('map-desk',lookingAtMap);
      table.style.opacity = lookingAtMap ? ramp(.61,.673) : ramp(.114,.185);
      const dive = ramp(.2,.315);
      const magnify = lookingAtMap ? 1 + push * 1.65 : 1 + 3*dive;
      const origin=autograph.origin();
      surface.style.transform = reduced ? 'none' :
        `translateY(${(1-turn)*(lookingAtMap?44:11)}vh) perspective(1300px) rotateX(${(1-turn)*36}deg) scale(${magnify})`;
      surface.style.transformOrigin = lookingAtMap ? '55% 54%' : origin;
      chart.style.filter = `sepia(${1-color}) saturate(${.78+.3*color}) brightness(${1.08-.08*color})`;
      map.style.setProperty('--color',color);
    }
    sign.hidden = signed || signing || progress < .18;
    writing.hidden = signed;
    const bleed = ramp(.2,.324);
    ink.hidden = !signed || progress < .201 || progress > .34;
    if (!ink.hidden) {
      const point = dot.getBoundingClientRect();
      ink.style.setProperty('--cx',point.x + point.width/2+'px');
      ink.style.setProperty('--cy',point.y + point.height/2+'px');
      ink.style.setProperty('--pool',(1.8 + bleed*320)+'vmax');
    }
    const leave = ramp(.545,.615);
    const reveal = ramp(.352,.469);
    apparition.style.opacity = progress >= .327 && progress < .615 ? 1 : 0;
    portrait.style.opacity = reveal * (1-leave);
    portrait.style.transform = reduced ? 'none' : `translateY(${-36*leave}%)`;
    apparition.classList.toggle('welcoming',progress >= .49 && progress < .548);
    apparition.classList.toggle('present',progress >= .433 && progress < .555);
    if (!apparition.classList.contains('present')) portrait.classList.remove('greet');
    summon.hidden = progress < .296 || progress > .407;
    summon.style.opacity = ramp(.298,.334)*(1-ramp(.355,.403));
    invitation.hidden = progress < .39 || progress > .6;
    invitation.style.opacity = ramp(.405,.46)*(1-ramp(.545,.59));
    invitation.style.transform = reduced ? 'none' : `translateY(${-32*leave}vh)`;
    // A warm exposure peak conceals the single cut from the printed bay to the street.
    glare.style.opacity = ramp(.812,.857)*(1-ramp(.858,.907));
    const shore = ramp(.858,.904);
    const finish = ramp(.882,.928)*(1-ramp(.96,.995));
    arrival.style.opacity = progress >= .858 ? 1 : 0;
    arrival.style.transform = reduced ? 'none' : `scale(${1+.14*(1-shore)})`;
    arrival.style.filter = `brightness(${1-.37*finish})`;
    destination.hidden = finish===0;
    destination.style.opacity = finish;
    destination.inert = finish < .5;
    meter.style.transform = `scaleX(${progress})`;
    cue.hidden = signing || (!signed && progress >= .18);
    const text = !taken && progress<.018 ? 'Взять перо' : progress < .115 ? 'Взглянуть на стол' : 'Листай вниз';
    if (cue.firstElementChild.textContent !== text) cue.firstElementChild.textContent = text;
  }

  function requestPaint() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function distance() {
    return Math.max(1,(opening.offsetHeight-stage.offsetHeight)*(signed ? 1 : 5));
  }
  function readScroll() {
    if (!lit || opening.hidden) return;
    if (signing) return goTo(.2,true);
    const previous = progress;
    progress = Math.max(0,Math.min(signed ? 1 : .2, window.scrollY/distance()));
    if (previous > 0 && !progress && !signing) return onReset();
    if (signed && progress >= .9998) {
      cancelAnimationFrame(penFrame);
      onEnter('promenade');
      requestPaint();
      return;
    }
    if (previous < .305 && progress >= .305 && progress < .455) sound.play('summon');
    sound.setAuthor(progress >= .429 ? 'chekhov' : 'candle');
    if (previous < .59 && progress >= .59 && progress < .75) sound.play('paper');
    sound.locate(progress > .84 ? 'coast' : 'study');
    requestPaint();
  }
  function goTo(stop,instant = false) {
    window.scrollTo({top:stop*distance(),behavior:instant || still.matches ? 'instant' : 'smooth'});
  }
  function light() {
    if (lit) return;
    lit = true;
    opening.setAttribute('data-lit','');
    find('.opening-copy').inert = true;
    wick.hidden = true;
    back.hidden = cue.hidden = meter.hidden = false;
    pointerX = pointerY = 0;
    void sound.start().then(() => { if (lit) sound.play('match'); });
    sound.setAuthor('candle');
    cue.focus({preventScroll:true});
    requestPaint();
  }
  function takeQuill() {
    light();
    if (taken || progress>.018) return goTo(.2);
    taken = true;
    opening.setAttribute('data-taken','');
    sound.play('paper');
    requestPaint();
    pickup = setTimeout(() => {
      if (progress >= .006 || opening.hidden || !taken) return;
      if (still.matches) {
        goTo(.2,true);
        return;
      }
      const started=performance.now();
      function approach(now) {
        const elapsed=Math.min(1,(now-started)/3200);
        goTo(.2*easeBetween(elapsed,0,1),true);
        if(elapsed<1) approachFrame=requestAnimationFrame(approach);
      }
      approachFrame=requestAnimationFrame(approach);
    }, still.matches ? 0 : 180);
  }
  function signPact() {
    if (signing || signed) return;
    clearTimeout(pickup);
    signing = true;
    sign.hidden = true;
    goTo(.2,true);
    sound.play('pen');
    const start = performance.now();
    const restingX = parseFloat(getComputedStyle(writing).left)/writing.parentElement.offsetWidth*100;
    pact.classList.add('writing');
    let landed=false;
    function stroke(now) {
      const t = still.matches ? 10000 : now-start;
      const f=autograph.write(t,restingX);
      if (f>=1 && !landed) {
        landed=true;
        sound.play('ink');
      }
      if (f<1.38) penFrame=requestAnimationFrame(stroke);
      else {
        signing=false;
        signed=true;
        opening.setAttribute('data-signed','');
        pact.classList.remove('writing');
        requestPaint();
        cue.hidden=false;
        cue.focus({preventScroll:true});
        pickup=setTimeout(()=>{
          if (progress < .196 || progress > .21 || opening.hidden) return;
          const begin=performance.now();
          function submerge(now) {
            if(opening.hidden || !signed) return;
            const elapsed=still.matches ? 1 : Math.min(1,(now-begin)/2050);
            goTo(.2+.14*easeBetween(elapsed,0,1),true);
            if(elapsed<1) penFrame=requestAnimationFrame(submerge);
          }
          penFrame=requestAnimationFrame(submerge);
        },190);
      }
    }
    penFrame=requestAnimationFrame(stroke);
  }
  function reset() {
    clearTimeout(pickup);
    cancelAnimationFrame(approachFrame);
    cancelAnimationFrame(penFrame);
    lit=taken=signed=signing=false;
    progress=0;
    for(const key of ['lit','taken','signed']) opening.removeAttribute('data-'+key);
    find('.opening-copy').inert=false;
    back.hidden=cue.hidden=meter.hidden=true;
    for(const node of [ink,table,summon,invitation,destination]) node.hidden=true;
    for(const node of [arrival,glare,apparition]) node.style.opacity=0;
    apparition.classList.remove('present','welcoming');
    pact.classList.remove('writing');
    autograph.clear();
    weather.update(false,false);
    requestPaint();
  }
  function resume(at) {
    if (!at) return onReset();
    opening.hidden=false;
    progress=at;
    goTo(at,true);
    requestPaint();
  }
  wick.addEventListener('click',light);
  quill.addEventListener('click',takeQuill);
  for (const event of ['wheel','touchstart','keydown','pointerdown']) {
    window.addEventListener(event,()=>{
      cancelAnimationFrame(approachFrame);
      clearTimeout(pickup);
      if(signed) cancelAnimationFrame(penFrame);
    },{passive:true});
  }
  cue.addEventListener('click',()=> {
    if (!lit) return light();
    if (!taken) return takeQuill();
    goTo(stops.find(stop=>stop>progress+.014) ?? 1);
  });
  back.addEventListener('click',()=> {
    if (progress < .015 || signing) onReset();
    else goTo(stops.findLast(stop=>stop<progress-.014) ?? 0);
  });
  find('.to-map').addEventListener('click',()=>goTo(.69));
  stage.addEventListener('pointermove',event=>{
    if (lit || event.pointerType!=='mouse' || still.matches) return;
    pointerX=(event.clientX/stage.clientWidth-.5)*-10;
    pointerY=(event.clientY/stage.clientHeight-.5)*-6;
    requestPaint();
  });
  stage.addEventListener('pointerleave',()=>{pointerX=pointerY=0;requestPaint();});
  window.addEventListener('scroll',readScroll,{passive:true});
  new ResizeObserver(()=>{
    if (taken && !opening.hidden) goTo(progress,true);
    requestPaint();
  }).observe(opening);
  still.addEventListener('change',requestPaint);
  document.addEventListener('visibilitychange',requestPaint);
  requestPaint();
  return {light,reset,resume,pause:requestPaint};
}


// Draw in the coordinate space of the desk so droplets stay on the glass during zoom.
function createDeskWeather(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = 1672;
  canvas.height = 941;
  const landscape = createWindowLandscape(ctx);
  const dust = Array.from({ length: 115 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    radius: .5 + Math.random() * 1.6,
    phase: Math.random() * 6.28,
  }));
  let frame;
  let previous = 0;
  let ignition;
  let still = false;
  let quillTaken = false;
  const after = new Image();
  after.src = 'assets/desk-after.jpg';
  const panes = new Path2D('M934 0H1229V113L934 154Z M935 185L1228 145V305H1108L1084 471H996L957 401H935Z M1291 0H1610L1291 98Z M1294 136L1523 91L1411 354V469H1294Z M1557 386L1632 280V499H1540Z');
  const drops = Array.from({length:156},(_,i)=>({
    x:934+Math.random()*704,y:Math.random()*560,r:.65+Math.random()*1.7,
    speed:i%5 ? 2+Math.random()*6 : 25+Math.random()*40,phase:Math.random()*6.28
  }));
  function rain(t) {
    ctx.save();
    ctx.clip(panes);
    // Fine, distant diagonal rain behind the glass, then refracting beads on it.
    ctx.lineWidth=.75;
    for(let i=0;i<182;i++) {
      const rate=240+i%7*54;
      const y=(i*111.81+t*rate)%594-60;
      const x=915+(i*313.41-y*.13+745)%745;
      ctx.strokeStyle='rgba(190,214,249,'+(.07+i%6*.023)+')';
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x-3,y+rate*.036);
      ctx.stroke();
    }
    for(const d of drops) {
      const fast=d.speed>20;
      const y=(d.y+t*d.speed+.24*d.speed*Math.sin(t*2.7+d.phase))%560-25;
      const x=d.x+Math.sin(d.phase+y*.061)*1.45;
      const r=d.r;
      if(fast) {
        const wake=ctx.createLinearGradient(x,y-74,x,y);
        wake.addColorStop(0,'#728fa300');
        wake.addColorStop(1,'#c7e4ff52');
        ctx.strokeStyle=wake;
        ctx.lineWidth=r*.72;
        ctx.beginPath();
        for(let h=0;h<75;h+=3) ctx.lineTo(d.x+Math.sin(d.phase+(y-h)*.061)*1.45,y-h);
        ctx.stroke();
      }
      const lens=ctx.createRadialGradient(x-.35*r,y+.45*r,0,x,y,1.4*r);
      lens.addColorStop(0,'#e3f2ffba');
      lens.addColorStop(.4,'#c3dffe5c');
      lens.addColorStop(.74,'#0e1c3588');
      lens.addColorStop(1,'#8894b12b');
      ctx.fillStyle=lens;
      ctx.beginPath();
      ctx.ellipse(x,y,r,fast?r*2:r*1.17,.06,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }

  function meltedWax(age) {
    if (!after.naturalWidth) return;
    // Uncover the new, painted wax one rivulet at a time along the candle.
    for(const [x,y,w,h,delay] of [[1217,342,36,184,.4],[1171,370,38,124,3],[1202,403,20,147,7]]) {
      const extent=h*easeBetween(age,delay,delay+7);
      if(!extent) continue;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x,y,w,extent,Math.min(w/2,extent/2));
      ctx.clip();
      ctx.globalAlpha=Math.min(1,extent/22);
      ctx.drawImage(after,0,0,1672,941);
      ctx.restore();
    }
  }

  const fire = document.createElement('canvas');
  fire.width=84;
  fire.height=126;
  const flame=fire.getContext('2d');
  const pixels=flame.createImageData(fire.width,fire.height);
  function candle(t, age) {
    const grow = easeBetween(age,0,.68);
    const wind = Math.sin(t*3.4) + .55*Math.cos(t*7.7) + .24*Math.sin(t*15.3);
    const height = (94 + 4*Math.sin(t*8) + 3*wind)*grow;
    ctx.save();
    ctx.translate(1180,286);
    lightAt(ctx,0,-height*.35,170*grow+12,.37+.04*wind);
    lightAt(ctx,0,-height*.24,67*grow+14,.58);
    // Evaluate the hot centre and translucent cooler rim together so there
    // are no nested outlines, even at the closest camera position.
    const rgba=pixels.data;
    rgba.fill(0);
    for(let row=0; row<126; row++) {
      const z=(112-row)/(height+12);
      if(z<=0 || z>=1) continue;
      const centre=42+grow*z*z*(wind*7+4*Math.sin(z*5-t*4));
      const radius=grow*38*Math.pow(z,.42)*Math.pow(1-z,1.14);
      const blue=1-easeBetween(z,.04,.22);
      const fade=easeBetween(z,0,.12)*(1-easeBetween(z,.84,1));
      for(let col=0; col<84; col++) {
        const d=Math.abs(col-centre)/radius;
        const hot=1-easeBetween(d+.66*z,.53,1.32);
        const edge=1-easeBetween(d,.68,1.4);
        const k=(row*84+col)*4;
        rgba[k]=255-132*blue;
        rgba[k+1]=133+122*hot-68*blue;
        rgba[k+2]=36+188*hot+58*blue;
        rgba[k+3]=255*edge*fade*(1-.63*blue);
      }
    }
    flame.putImageData(pixels,0,0);
    ctx.drawImage(fire,-42,-100);
    ctx.restore();
    meltedWax(age);
  }

  function draw(time) {
    frame = still ? undefined : requestAnimationFrame(draw);
    if (!still && time - previous < 32) return;
    previous=time;
    const t=still ? 0 : time/1000;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if (quillTaken && after.naturalWidth) {
      canvas.parentElement.classList.add('grasped');
      ctx.drawImage(after,1380,0,292,498,1380,0,292,498);
    }
    ctx.save();
    if (!still) {
      landscape(t);
      rain(t);

      ctx.fillStyle='#ffdea2';
      for (const mote of dust) {
        const x=mote.x + 19*Math.sin(t*.31+mote.phase);
        const y=(mote.y+canvas.height-t*mote.radius*5%canvas.height)%canvas.height;
        ctx.globalAlpha=.24+.22*Math.sin(mote.phase+t*.9);
        ctx.beginPath();
        ctx.arc(x,y,mote.radius,0,Math.PI*2);
        ctx.fill();
      }
    }
    ctx.restore();
    if (ignition !== undefined) candle(t, still ? 1 : (time-ignition)/1000);
  }
  return {
    update(active, lit, reduced, taken) {
      quillTaken = taken;
      if (!taken) canvas.parentElement.classList.remove('grasped');
      still = reduced;
      if (!lit) ignition = undefined;
      else ignition ??= performance.now();
      if (active && !frame) frame=requestAnimationFrame(draw);
      if (!active && frame) {
        cancelAnimationFrame(frame);
        frame=undefined;
      }
    },
  };
}

function createCurtain(canvas) {
  const ctx=canvas.getContext('2d');
  const desk=new Image();
  desk.src='assets/pact-evening.jpg';
  let frame,last=0;
  // Texture samples move increasingly far from the fixed top of the lace.
  function sway(now) {
    frame=requestAnimationFrame(sway);
    if(now-last<45 || !desk.naturalWidth) return;
    last=now;
    const t=now/1000;
    for(let y=0;y<941;y+=3) {
      const shift=2.8*Math.sin(t*1.4-y*.006);
      ctx.drawImage(desk,1334+shift,y,338-shift,3,0,y,338,3);
    }
  }
  return active=>{
    if(active && !frame) frame=requestAnimationFrame(sway);
    if(!active && frame) { cancelAnimationFrame(frame);frame=0; }
  };
}
