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
  let portraitVoiceActive = false;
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
    stage.toggleAttribute('data-moving',!!approachFrame && progress<.18);
    middle.hidden=progress===0||progress>=.196;
    // Follow the lower edge of the desk. Only a narrow strip of paper
    // overlaps, so even a paused scroll cannot double-expose the candle.
    const bottom=Math.min(stage.clientHeight*1.04,art.offsetTop+art.offsetHeight*.699);
    const edge=bottom*(1-bend);
    middle.style.opacity=reduced?(bend<.5?0:1):ramp(0,.026);
    middle.style.transform=reduced?'none':`translateY(${edge-100}px) perspective(1500px) rotateX(${7*(1-bend)}deg) scale(${1+.16*(1-bend)})`;
    held.hidden=!taken || progress>=.19 || reduced;
    if(!held.hidden){
      const reach=Math.min(.42,stage.clientWidth*.53/Math.max(1,held.offsetWidth));
      const lift=stage.clientWidth<stage.clientHeight?32:7;
      held.style.transform=`translate(calc(${-100*reach*bend*(1-down)}% + ${down*30}vw),${-lift+(lift+3)*bend}%) rotate(${-22+21*bend}deg)`;
    }
    art.style.transform = reduced ? 'none' :
      `translate(${pointerX}px,${pointerY-bottom*bend}px)`;
    art.style.opacity = 1-ramp(.085,.11);
    shade.style.opacity = 1-ramp(.003,.038);
    quill.hidden = !lit || taken || progress>.018;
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
      table.style.opacity = lookingAtMap ? ramp(.61,.673) : ramp(.115,.151);
      pact.style.opacity=ramp(.14,.178);
      const dive = ramp(.2,.315);
      const magnify = lookingAtMap ? 1 + push * 1.65 : 1 + .43*(1-down) + 3*dive;
      const origin=autograph.origin();
      surface.style.transform = reduced ? 'none' :
        `translateY(${(1-turn)*(lookingAtMap?44:11)}vh) perspective(1300px) rotateX(${(1-turn)*36}deg) scale(${magnify})`;
      surface.style.transformOrigin = lookingAtMap ? '55% 54%' : origin;
      chart.style.filter = `sepia(${1-color}) saturate(${.78+.3*color}) brightness(${1.08-.08*color})`;
      map.style.setProperty('--color',color);
    }
    sign.hidden = signed || signing || progress < .18;
    writing.hidden = signed;
    writing.style.visibility=signing?'visible':'hidden';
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
    glare.style.opacity = reduced ? 0 : ramp(.812,.857)*(1-ramp(.858,.907));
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
  function syncPortraitVoice(visible) {
    if (portraitVoiceActive === visible) return;
    portraitVoiceActive = visible;
    if (visible) sound.readSessionLine('portrait');
    else sound.stopReading();
  }
  let lastStageHeight=stage.offsetHeight;
  function readScroll() {
    // When the mobile address bar or keyboard changes the viewport, keep the same shot.
    if(lastStageHeight!==stage.offsetHeight) {
      lastStageHeight=stage.offsetHeight;
      if(taken && !opening.hidden) {goTo(progress,true);requestPaint();return;}
    }
    if (!lit || opening.hidden) return;
    if (signing) return goTo(.2,true);
    const previous = progress;
    progress = Math.max(0,Math.min(signed ? 1 : .2, window.scrollY/distance()));
    syncPortraitVoice(signed && progress >= .433 && progress < .58);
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
        else approachFrame=0;
      }
      approachFrame=requestAnimationFrame(approach);
    }, still.matches ? 0 : 180);
  }
  function signPact() {
    if (signing || signed) return;
    clearTimeout(pickup);
    signing = true;
    writing.style.visibility='visible';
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
    syncPortraitVoice(false);
    clearTimeout(pickup);
    cancelAnimationFrame(approachFrame);
    approachFrame=0;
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
      if(approachFrame){
        cancelAnimationFrame(approachFrame);
        approachFrame=0;
        requestPaint();
      }
      clearTimeout(pickup);
      if(signed) cancelAnimationFrame(penFrame);
    },{passive:true});
  }
  cue.addEventListener('click',()=> {
    if (!lit) return light();
    if (!taken) return takeQuill();
    if (!signed) return goTo(.2);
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
  function pause() {
    syncPortraitVoice(false);
    requestPaint();
  }
  return {light,reset,resume,pause};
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

  const paintFlame=makeFlame();
  // Coordinates use the original 1672 × 941 plate. Each reflection stays on its material.
  function bounce(t,age) {
    ctx.save();
    ctx.globalCompositeOperation='screen';
    const flicker=.88+.07*Math.sin(t*5.7)+.035*Math.sin(t*9.31)+.015*Math.sin(t*16.1);
    function pool(x,y,w,h,delay,intensity,rotation=0){
      const amount=easeBetween(age,delay,delay+.62)*intensity*flicker;
      if(!amount)return;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(rotation);
      ctx.scale(w,h);
      const light=ctx.createRadialGradient(0,0,0,0,0,1);
      light.addColorStop(0,'#ffde91');light.addColorStop(.33,'#f5963c96');light.addColorStop(1,'#e0741c00');
      ctx.globalAlpha=amount;
      ctx.fillStyle=light;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
    pool(1181,658,272,121,.04,.48);
    pool(1290,691,34,11,.12,.87,-.04);
    pool(1442,504,97,30,.19,.54);
    pool(1510,318,230,41,.25,.32,-1.05);
    pool(905,551,207,137,.32,.32,-.1);
    pool(680,781,88,54,.43,.27,-.28);
    pool(711,757,11,3,.43,.91,-.6);
    pool(505,806,76,45,.49,.18);
    pool(534,775,8,2,.49,.85,-.56);
    pool(458,504,252,95,.56,.17);
    ctx.restore();
  }

  function candle(t,age){
    bounce(t,age);
    ctx.save();ctx.translate(1180,286);
    paintFlame(ctx,t,easeBetween(age,0,.68));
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
    if (ignition !== undefined) candle(t, still ? 1.4 : (time-ignition)/1000);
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
