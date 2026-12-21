const sessionScores = {
  alley: ['«Вечерняя аллея» · вальс', 'Фортепианная миниатюра для прогулки по Ялте. Оригинальная синтезированная музыка игры «Свеча».'],
  candle: ['Иоганн Себастьян Бах · Адажио', 'Соната № 1 для скрипки соло, BWV 1001. Запись в William Goodenough House, сентябрь 2014 года. CC0.'],
  chekhov: ['Сергей Рахманинов · Вокализ', 'Соч. 34, № 14. Переложение М. Пресса. Роксана Павел Голдстайн, скрипка, и Моника Павел, фортепиано. Запись Al Goldstein, CC BY-SA 2.0.'],
  dawn: ['Эдвард Григ · Утро', 'Из сюиты «Пер Гюнт». Чешский национальный симфонический оркестр, запись Musopen.'],
  gogol: ['В сумерках у конторки', 'Оригинальная тема «Свечи». Неровная мелодия над тёмными басами, с отголоском камерной музыки XIX века.'],
  bulgakov: ['Лампа на Садовой', 'Оригинальная тема «Свечи». Мягкие синкопы и джазовые созвучия напоминают о городской музыке 1920-х.'],
  dostoevsky: ['Свет в Кузнечном', 'Оригинальная тема «Свечи». Неторопливые низкие ноты и камерные созвучия для петербургского вечера.'],
  mayakovsky: ['Шаг через строку', 'Оригинальная тема «Свечи». Короткие акценты и паузы повторяют ритм плаката и стихотворной строки.'],
};

function createRoomSound(settings) {
  let context;
  let noise;
  let master;
  let effects, steps;
  let ambience;
  let surf;
  let nature;
  let natureTimer;
  let lastNature = -Infinity;
  let active = false;
  let location = 'outside';
  const violin = document.querySelector('#violin-audio');
  const narration = document.querySelector('#opening-audio');
  const reading = document.querySelector('#maya-reading');

  const score = document.querySelector('#background-music');
  const dialogueSample = document.querySelector('#voice-preview');
  const musicSample = document.querySelector('#music-preview');
  let author;
  let previewChannel;
  let previewTimeout;
  let lastEffect = -Infinity;

  function updateScore() {
    const allowed = active && settings.sound && settings.mix.music > 0 && author && violin.paused && musicSample.paused &&
      !document.querySelector('#graphic-reader[open]') && !document.hidden;
    const foreground = previewChannel && previewChannel !== 'music';
    score.volume = settings.mix.music / 100 * (violin.paused && narration.paused && reading.paused && !foreground ? .25 : .052);
    if (!allowed) score.pause();
    else if (score.paused) void score.play().catch(() => {});
  }

  function setAuthor(key) {
    if (key === author) return;
    score.pause();
    musicSample.pause();
    violin.pause();
    author = key;
    if (key === 'chekhov') score.src = 'assets/vocalise.ogg';
    else if (key === 'candle') score.src = 'assets/bach-adagio.ogg';
    else if (key === 'dawn') score.src = 'assets/morning.ogg';
    else if (author) score.src = 'assets/score-' + author + '.wav';
    else score.removeAttribute('src');
    updateScore();
  }

  [violin, narration, reading, musicSample].forEach(audio => {
    ['play', 'pause', 'ended'].forEach(event => audio.addEventListener(event, updateScore));
  });

  function updateViolinVolume() {
    const remaining = violin.duration - violin.currentTime;
    const fade = Number.isFinite(remaining) ? Math.min(1, Math.max(0, remaining / .9)) : 1;
    violin.volume = settings.sound ? (settings.mix.music / 100) * .64 * fade : 0;
  }

  violin.addEventListener('timeupdate', updateViolinVolume);

  function prepare() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;

    context = new Audio();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    effects = context.createGain();
    effects.connect(master);
    steps=context.createGain();steps.connect(master);
    nature = context.createGain();
    nature.gain.value = 0;
    nature.connect(master);

    const seconds = 16;
    noise = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    const wind = context.createBufferSource();
    const filter = context.createBiquadFilter();
    ambience = context.createGain();
    ambience.gain.value = 0;
    wind.buffer = noise;
    wind.loop = true;
    filter.type = 'lowpass';
    filter.frequency.value = 280;
    wind.connect(filter).connect(ambience).connect(master);
    wind.start();

    const waves = context.createBufferSource();
    const water = context.createBiquadFilter();
    const waveBuffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
    const waveSamples = waveBuffer.getChannelData(0);
    for (let i = 0; i < waveSamples.length; i++) {
      const phase = i / waveSamples.length * Math.PI * 2;
      const swell = .12 + .72 * (.5 + .5 * Math.sin(phase * 3)) ** 2 + .12 * Math.cos(phase * 2);
      waveSamples[i] = samples[i] * swell;
    }
    surf = context.createGain();
    surf.gain.value = 0;
    waves.buffer = waveBuffer;
    waves.loop = true;
    water.type = 'lowpass';
    water.frequency.value = 570;
    waves.connect(water).connect(surf).connect(master);
    waves.start();
  }

  function updateLevels() {
    updateViolinVolume();
    purr(catClose);terrace(atCafe);
    for(const a of [score,dialogueSample,musicSample,reading,narration,violin,purring]) a.muted=!settings.sound;
    narration.volume = settings.sound ? settings.mix.voice / 100 : 0;
    dialogueSample.volume = narration.volume;
    reading.volume = narration.volume;
    musicSample.volume = settings.sound ? settings.mix.music / 100 * .25 : 0;
    if (!settings.sound || !settings.mix.voice) dialogueSample.pause();
    if (!active || !settings.sound || !settings.mix.music) musicSample.pause();
    if (!active || !settings.sound || !settings.mix.music) violin.pause();
    if (!active || !settings.sound || !settings.mix.voice) {
      narration.pause();
      reading.pause();
    }
    updateScore();
    if (!context) return;
    master.gain.setTargetAtTime(settings.sound ? 1 : 0, context.currentTime, .035);
    steps.gain.setTargetAtTime(settings.mix.steps / 100,context.currentTime,.025);
    effects.gain.setTargetAtTime(settings.mix.effects / 100, context.currentTime, .035);
    const background = settings.mix.ambient / 100;
    const level = { coast: .085, study: .021, outside: .052 }[location];
    const testingNature = previewChannel === 'nature';
    const outdoors = active && ['coast', 'outside'].includes(location);
    nature.gain.setTargetAtTime(testingNature || (outdoors && !previewChannel) ? settings.mix.nature / 100 : 0, context.currentTime, .05);
    const testingAmbient = previewChannel === 'ambient';
    ambience.gain.setTargetAtTime((active || testingAmbient) ? (testingAmbient ? .12 : level) * background : 0, context.currentTime, .16);
    surf.gain.setTargetAtTime((testingAmbient || (active && location === 'coast')) ? .44 * background : 0, context.currentTime, .20);
  }

  function locate(next) {
    if (location === next) return;
    location = next;
    updateLevels();
    queueNature();
  }

  function queueNature() {
    window.clearTimeout(natureTimer);
    natureTimer = undefined;
    if (!active || !settings.sound || !context || !['outside', 'coast'].includes(location)) return;
    natureTimer = window.setTimeout(() => {
      if (!previewChannel && settings.mix.nature && !document.hidden) playNature();
      queueNature();
    }, 4200 + Math.random() * 5200);
  }

  async function start() {
    active = true;
    if (!settings.sound) return;
    if (!context) prepare();
    updateLevels();
    if (!natureTimer) queueNature();
    if (context?.state === 'suspended') {
      try {
        await context.resume();
      } catch {
        // A subsequent explicit interaction can retry audio activation.
      }
    }
  }

  function stop() {
    active = false;
    queueNature();
    updateLevels();
  }

  function refresh() {
    if (active && settings.sound) void start();
    else {
      queueNature();
      updateLevels();
    }
  }

  function stopPreview() {
    window.clearTimeout(previewTimeout);
    previewChannel = null;
    dialogueSample.pause();
    musicSample.pause();
    updateLevels();
  }

  function preview(channel) {
    if (!settings.sound) return;
    if (previewChannel !== channel) {
      stopPreview();
      lastEffect = -Infinity;
      lastNature = -Infinity;
    }
    previewChannel = channel;
    window.clearTimeout(previewTimeout);
    previewTimeout = window.setTimeout(stopPreview, channel === 'voice' ? 5100 : 2950);
    if (['ambient', 'effects', 'nature','steps'].includes(channel) && !context) prepare();
    updateLevels();
    if (!settings.mix[channel]) return;
    if (channel === 'voice' && narration.paused && dialogueSample.paused) {
      dialogueSample.currentTime = 0;
      void dialogueSample.play().catch(() => {});
    }
    if (channel === 'music' && !author && musicSample.paused && !document.querySelector('#graphic-reader[open]')) {
      musicSample.currentTime = 0;
      void musicSample.play().catch(() => {});
    }
    if (context && ['ambient', 'effects', 'nature','steps'].includes(channel)) {
      const ready = context?.state === 'suspended' ? context.resume() : Promise.resolve();
      void ready.then(() => {
        if (previewChannel !== channel) return;
        if (channel === 'nature' && performance.now() - lastNature >= 2100) {
          lastNature = performance.now();
          playNature();
        }
        if(channel==='steps' && performance.now()-lastEffect>950){lastEffect=performance.now();play('floor');}
        if (channel !== 'effects' || performance.now() - lastEffect < 2000) return;
        lastEffect = performance.now();
        play('paper', .1);
        play('knock', 1.43);
      }).catch(() => {});
    }
  }

  function rustle(time, length, volume, frequency, attack = .025, destination = effects) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = noise;
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + length);
    source.connect(filter).connect(envelope).connect(destination);
    source.onended = () => { filter.disconnect(); envelope.disconnect(); };
    source.start(time, Math.random() * (noise.duration - length), length);
  }

  function playNature() {
    const time = context.currentTime;
    rustle(time, 1.65, .115, 1450, .35, nature);
    rustle(time + .8, 1.1, .075, 2250, .2, nature);
    if (location === 'coast') {
      gull(time);
      return;
    }
    for (const [offset, pitch, length] of [[.28, 1550, .18], [.54, 1850, .13], [.69, 1730, .19]]) {
      const start = time + offset;
      const bird = context.createOscillator();
      const envelope = context.createGain();
      bird.frequency.setValueAtTime(pitch, start);
      bird.frequency.exponentialRampToValueAtTime(pitch * 1.32, start + length * .35);
      bird.frequency.exponentialRampToValueAtTime(pitch * .83, start + length);
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(.032, start + .024);
      envelope.gain.exponentialRampToValueAtTime(.0001, start + length);
      bird.connect(envelope).connect(nature);
      bird.start(start);
      bird.stop(start + length);
      bird.onended = () => envelope.disconnect();
    }
  }

  function gull(time) {
    const pitch = 860 + Math.random() * 140;
    for (const [delay, length] of [[0, .7], [.86, .38], [1.38, .32]]) {
      const start = time + delay;
      const call = context.createOscillator();
      const gain = context.createGain();
      call.type = 'triangle';
      call.frequency.setValueAtTime(pitch * .68, start);
      call.frequency.exponentialRampToValueAtTime(pitch * 1.18, start + length * .18);
      call.frequency.exponentialRampToValueAtTime(pitch, start + length * .72);
      call.frequency.exponentialRampToValueAtTime(pitch * .54, start + length);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(.052, start + .07);
      gain.gain.exponentialRampToValueAtTime(.0001, start + length);
      call.connect(gain).connect(nature);
      call.start(start);
      call.stop(start + length);
    }
  }

  function tone(start, frequency, duration, volume, type = 'triangle', destination=effects) {
      const oscillator = context.createOscillator();
      const filter = context.createBiquadFilter();
      const envelope = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      filter.type = 'lowpass';
      filter.frequency.value = 1350;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(volume, start + Math.min(.09, duration * .2));
      envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
      oscillator.connect(filter).connect(envelope).connect(destination);
      oscillator.start(start);
      oscillator.stop(start + duration + .02);
  }

  const crowd=new Audio('assets/terrace.wav');
  crowd.loop=true;
  let atCafe=false;
  function terrace(value){
    atCafe=value;
    crowd.volume=settings.mix.ambient/100*.38;
    if(active && value && settings.sound && crowd.volume && !document.hidden)void crowd.play().catch(()=>{});
    else crowd.pause();
  }
  document.addEventListener('visibilitychange',()=>{terrace(atCafe);updateScore();});
  const purring=new Audio('assets/purring.mp3');
  purring.loop=true;
  let catClose=false;
  function purr(enabled){
    catClose=enabled;
    purring.volume=settings.mix.nature/100*.65;
    if(enabled && active && settings.sound && purring.volume>0){
      if(purring.paused) void purring.play().catch(()=>{});
    }else purring.pause();
  }

  function readLine(source) {
    if (!active || !settings.sound || !settings.mix.voice) return;
    reading.pause();
    if (reading.getAttribute('src') !== source) reading.src = source;
    reading.currentTime = 0;
    void reading.play().catch(() => {});
  }

  function readSessionLine(key) {
    readLine(`assets/voices/${key}.wav?v=minimax1`);
  }

  function play(action, delay = 0) {
    if (!settings.sound) return;
    if (action === 'intro') {
      if (!settings.mix.voice || !narration.paused) return;
      narration.currentTime = 0;
      void narration.play().catch(() => {});
      return;
    }
    if (action === 'violin') {
      if (!settings.mix.music || !violin.paused) return;
      score.pause();musicSample.pause();
      violin.currentTime = 0;
      updateViolinVolume();
      void violin.play().catch(() => {
        violin.pause();
      });
      return;
    }
    if (context?.state !== 'running') return;
    const time = context.currentTime + delay;
    if (action === 'key') {
      rustle(time,.043,.19,2200,.003);
      tone(time+.005,305+Math.random()*35,.056,.075);
      rustle(time+.052,.042,.098,4600,.003);
    } else if (action === 'carriage') {
      tone(time,2312,.38,.085,'sine');
      tone(time,3731,.2,.04,'sine');
      for (let tooth=0;tooth<11;tooth++) rustle(time+.08+tooth*.018,.034,.067,1200+tooth*110,.003);
      rustle(time+.295,.09,.16,980,.003);
    } else if (action === 'slap') {
      rustle(time,.07,.29,820,.003);
      tone(time+.008,123,.12,.048);
    } else if (action === 'pen') {
      for (let i=0;i<15;i++) rustle(time+i*.112,.105+i%3*.028,.025+i%4*.006,2300+500*(i%5),.03);
    } else if (action === 'ink') {
      rustle(time,.14,.08,1200,.01);
    } else if (action === 'china') {
      tone(time,1760,.37,.017,'sine');
      tone(time+.065,2430,.28,.009,'sine');
    } else if (action === 'gull') {
      gull(time);
    } else if (action === 'footstep' || action === 'approach') {
      const weight = (action === 'approach' ? .78 : 1) * (.8 + Math.random() * .28);
      // Sole compresses, then rolls onto the toe with a short scrape.
      rustle(time, .23, .102 * weight, 390 + Math.random() * 110, .019,steps);
      rustle(time + .026, .18, .032 * weight, 1800, .036,steps);
      rustle(time + .105 + Math.random() * .038, .24, .047 * weight, 930, .04,steps);
    } else if (action === 'dog') {
      [0, .25].forEach(offset => {
        rustle(time + offset, .14, .13, 1350);
        tone(time + offset, 410 - offset * 240, .14, .043, 'sawtooth');
      });
    } else if (action === 'sisters') {
      tone(time, 983, .27, .034, 'sine');
      tone(time + .12, 1185, .21, .024, 'sine');
      rustle(time + .46, .14, .15, 425);
      rustle(time + .66, .15, .12, 370);
    } else if (action === 'sea') {
      rustle(time, 1.45, .11, 546);
      rustle(time + .9, .92, .063, 380);
    } else if (action === 'match') {
      rustle(time, .12, .17, 2530);
      rustle(time + .13, .52, .06, 1356);
    } else if (action === 'clock-bell') {
      tone(time, 262, .77, .12, 'sine');
      tone(time, 524, .55, .064, 'sine');
      tone(time, 703, .29, .029, 'sine');
    } else if (action === 'knock') {
      rustle(time, .115, .23, 525);
      rustle(time + .18, .125, .19, 420);
    } else if (action === 'steps' || action === 'floor') {
      const indoors = action === 'floor';
      for (const [index, offset] of [0, .28, .56].entries()) {
        rustle(time + offset, .14, .2 - index * .026, indoors ? 260 : 420,.025,steps);
        rustle(time + offset + .023, .10, indoors ? .025 : .068, indoors ? 700 : 2500,.025,steps);
      }
      if (indoors) tone(time + .29, 162, .19, .035,'triangle',steps);
    } else if (action === 'summon') {
      rustle(time + .12, .68, .18, 455, .14);
      tone(time + .22, 107, .48, .059);
      rustle(time + .81, .26, .15, 310, .05);
    } else if (action === 'door') {
      rustle(time, .35, .1, 960, .1);
      tone(time + .04, 135, .30, .032);
    } else if (action === 'paper') {
      rustle(time, .27, .075, 2250, .073);
      rustle(time + .12, .42, .12, 3400, .095);
      rustle(time + .36, .24, .047, 1850, .035);
    } else if (action === 'seal') {
      rustle(time, .22, .125, 460);
    } else {
      rustle(time, .56, .09, action === 'wind' ? 650 : 1850);
    }
  }

  return { play, currentScore:()=>author, terrace, purr, refresh, start, stop, locate, setAuthor, preview, stopPreview, readLine, readSessionLine, stopReading: () => reading.pause(),
    canNarrate: () => settings.sound && settings.mix.voice > 0,
    canPlayEffects: () => settings.sound && settings.mix.effects > 0 && context?.state === 'running' };
}
