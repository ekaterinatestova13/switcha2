const defaultMix = { voice: 85, ambient: 55, nature: 45, steps: 55, effects: 70, music: 60 };

function loadGameSettings() {
  const values = { sound: true, mix: { ...defaultMix }, level: 'easy', readingTheme: 'light' };
  try {
    const saved = JSON.parse(window.localStorage.getItem('svecha-settings') || '{}');
    if (typeof saved.sound === 'boolean') values.sound = saved.sound;
    if (Object.hasOwn(levels, saved.level)) values.level = saved.level;
    if (saved.readingTheme === 'dark') values.readingTheme = 'dark';
    for (const channel of Object.keys(defaultMix)) {
      const volume = saved.mix?.[channel] ?? saved.volume;
      if (Number.isFinite(volume)) values.mix[channel] = Math.min(100, Math.max(0, volume));
    }
  } catch {
    // Use defaults when storage is unavailable or invalid.
  }
  return values;
}

function createGameSettings() {
  const values = loadGameSettings();
  const panel = document.querySelector('#settings');
  const open = document.querySelector('#open-settings');
  for(const window of document.querySelectorAll('dialog:not(#settings):not(#graphic-reader)')){
    const button=document.querySelector('#sound').cloneNode(true);
    button.removeAttribute('id');
    button.className='modal-audio';
    window.append(button);
  }
  const toggles = document.querySelectorAll('#sound, .opening-sound, .modal-audio');
  const mixerToggle = document.querySelector('#mixer-sound');
  const levelControls = [...document.querySelectorAll('[data-level]')];
  const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sound = createRoomSound(values);
  const readingTheme = document.querySelector('#reading-theme-main');
  readingTheme.value = values.readingTheme;
  readingTheme.addEventListener('change', () => {
    values.readingTheme = readingTheme.value;
    save();
    document.dispatchEvent(new Event('svecha:theme'));
  });
  window.addEventListener('storage', event => {
    if (event.key !== 'svecha-settings') return;
    const saved = loadGameSettings();
    values.sound=saved.sound;
    Object.assign(values.mix,saved.mix);
    document.querySelectorAll('[data-mix]').forEach(input=>{
      input.value=values.mix[input.dataset.mix];
      document.querySelector('#'+input.dataset.mix+'-value').value=+input.value?input.value+'%':'Выкл.';
    });
    sound.refresh();renderSound();broadcast();
    values.level = saved.level;
    values.readingTheme = saved.readingTheme;
    readingTheme.value = values.readingTheme;
    renderLevel();
  });
  const reduceMotion = () => systemMotion.matches;
  let opener = open;

  function broadcast() {
    const other=document.querySelector('#graphic-reader[open]:not([data-immersive]) iframe');
    other?.contentDocument?.querySelectorAll('audio').forEach(player=>{
      player.muted=!values.sound||!values.mix.music;
      player.volume=values.mix.music*.0064;
    });
    const reader=document.querySelector('#graphic-reader[open][data-immersive] iframe');
    reader?.contentWindow?.postMessage({type:'svecha:village-sound',enabled:values.sound,...values.mix},location.origin);
  }
  window.addEventListener('message',e=>{
    const reader=document.querySelector('#graphic-reader[open][data-immersive] iframe');
    if(!reader || e.source!==reader.contentWindow || e.origin!==location.origin) return;
    if(e.data?.type==='svecha:mute') changeSound(!values.sound);
    if(e.data?.type==='svecha:mixer'){opener=reader;panel.showModal();}
  });
  function save() {
    broadcast();
    try {
      window.localStorage.setItem('svecha-settings', JSON.stringify(values));
    } catch {
      // Settings still apply during this visit.
    }
  }

  function renderSound() {
    mixerToggle.checked = values.sound;
    toggles.forEach(toggle => {
      toggle.setAttribute('aria-pressed', String(values.sound));
      toggle.setAttribute('aria-label',values.sound?'Выключить весь звук':'Включить звук');
      toggle.title = values.sound ? 'Выключить весь звук' : 'Включить звук';
    });
  }

  function renderLevel() {
    levelControls.forEach(control => {
      if (control.type === 'radio') control.checked = control.value === values.level;
      else control.value = values.level;
    });
    document.querySelectorAll('[data-level-help]').forEach(label => {
      label.textContent = levels[values.level].help;
    });
  }

  function renderMotion() {
    document.documentElement.dataset.motion = reduceMotion() ? 'reduced' : 'full';
  }

  document.querySelectorAll('#open-settings, [data-open-settings]').forEach(button => {
    button.addEventListener('click', () => {
      opener = button;
      panel.showModal();
    });
  });
  panel.addEventListener('close', () => {
    sound.stopPreview();
    opener.focus({ preventScroll: true });
  });
  function changeSound(enabled) {
    values.sound = enabled;
    if (!enabled) sound.stopPreview();
    renderSound();
    sound.refresh();
    save();
  }
  toggles.forEach(toggle => toggle.addEventListener('click', () => changeSound(!values.sound)));
  mixerToggle.addEventListener('change', () => changeSound(mixerToggle.checked));
  document.querySelectorAll('[data-mix]').forEach(input => {
    const channel = input.dataset.mix;
    const output = document.querySelector(`#${channel}-value`);
    input.value = values.mix[channel];
    output.value = Number(input.value) ? `${input.value}%` : 'Выкл.';
    input.addEventListener('pointerdown', () => { if (values.mix[channel]) sound.preview(channel); });
    input.addEventListener('input', () => {
      values.mix[channel] = Number(input.value);
      output.value = values.mix[channel] ? `${input.value}%` : 'Выкл.';
      sound.refresh();
      sound.preview(channel);
      save();
    });
  });
  systemMotion.addEventListener('change', renderMotion);
  levelControls.forEach(control => {
    control.addEventListener('change', () => {
      values.level = control.value;
      renderLevel();
      save();
      document.dispatchEvent(new Event('svecha:level'));
    });
  });

  renderSound();
  renderLevel();
  renderMotion();

  return { sound, reduceMotion, level: () => values.level,
    readingAudio: () => ({enabled:values.sound,...values.mix}) };
}
