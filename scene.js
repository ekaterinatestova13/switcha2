const scene = document.querySelector('#experience');
const atlas = document.querySelector('.atlas');
const opening = document.querySelector('#opening');
const topBar = document.querySelector('#top');
new ResizeObserver(() => {
  if (!topBar.hidden) scene.style.setProperty('--header-height', `${topBar.offsetHeight}px`);
}).observe(topBar);
const main = document.querySelector('#main');
const enter = document.querySelector('#enter');
const invocation = document.querySelector('#invocation');
const callAuthor = document.querySelector('#call-author');
const dock = document.querySelector('#scene-dock');
const dockButton = document.querySelector('#scene-detail');
const visitAction = document.querySelector('#map-visit-action');
const authorPicker = document.querySelector('#author-picker');
const authorOptions = document.querySelector('#author-options');
const musicInfo = document.querySelector('#music-info');
const briefing = document.querySelector('#briefing');
const briefingTitle = document.querySelector('#briefing-title');
const meet = document.querySelector('#meet');
const replay = document.querySelector('#replay');
const reset = document.querySelector('#reset');
const episodeName = document.querySelector('#episode-name');
const episodePlace = document.querySelector('#episode-place');
const episodeStep = document.querySelector('#episode-step');
const candles = [...document.querySelectorAll('.candle')];
const roomControls = document.querySelector('#room-controls');
const knock = document.querySelector('#knock');
const notes = document.querySelector('#open-notes');
const endSession = document.querySelector('#end-session');
const quietEnding = document.querySelector('#quiet-ending');
const moment = document.querySelector('#candle-moment');
const mapGuide = document.querySelector('#map-guide');
const promenade = document.querySelector('#promenade');
const grounds = document.querySelector('#grounds');
const corridor = document.querySelector('#corridor');
const shoreCard = document.querySelector('#shore-card');
const shoreMenu = document.querySelector('#shore-menu');
const guide = document.querySelector('#session-guide');
const mapStops = document.querySelector('#map-stops');
const mapVisit = document.querySelector('#map-visit');
const painting = document.querySelector('#painting-view');
const guestObjects = document.querySelector('#guest-objects');
const guestHotspots = document.querySelector('#guest-hotspots');
const guestHotspotPositions = {
  gogol: [[.29,.70], [.11,.75], [.47,.61], [.41,.48]],
  bulgakov: [[.69,.75], [.87,.31], [.83,.82], [.90,.69]],
  dostoevsky: [[.73,.86], null, [.87,.75], [.77,.49]],
  mayakovsky: [[.36,.25], [.76,.35], null, [.88,.69]],
  apartment: [[.19,.67], [.62,.73], [.79,.55], [.28,.34]],
};
const guestNote = document.querySelector('#guest-object-note');
const roomItems = () => visiting?.[4] === 'apartment' ? authorProfile().apartmentObjects : authorProfile().objects;
let visiting;
let cityWalking = false;
let cityWalkIndex = 0;
let cityLookingBack = false;
let houseEntryStep = 0;
let metAuthor = false;
const cityWalkNavigation = document.querySelector('#city-walk-navigation');
const authorProfile = () => authorCulture[scene.dataset.author || 'chekhov'];
const guestRoom = document.querySelector('#guest-room');
const roomDetail = document.querySelector('#room-detail');
const museum = 'https://yalta-museum.ru/ru/ekspozitsija-dom-muzeja-ap-chehova.html';
const omyur = 'https://yalta-museum.ru/ru/publish/muzeju-chehova-na-dache-omjur-12-let.html';
const promenadeHistory = 'https://les-vest.mf.bmstu.ru/les_vest/2018/3_2018/40-48.pdf#page=4';
const houseHistory = 'https://yalta-museum.ru/ru/istorija-doma-muzeja-ap-chehova.html';
const waterfrontHistory = 'https://yalta-naladoni.ru/notes/timemachine-yalta-embankment/';
const shoreStops = [
  {
    title: 'Ялта · 1900 год',
    scene: 'Свет ещё держится над бухтой. Из-за волн почти не слышно города.',
    facts: [
      ['Каменный край', 'К концу XIX века набережная стала главной улицей Ялты. Вдоль моря появились места, где можно было гулять и сидеть лицом к воде.', promenadeHistory],
      ['Купальни на сваях', 'В Ялте у берега ставили общественные купальни на сваях. Курортная жизнь шла и на улице, и прямо над водой.', promenadeHistory],
      ['Скамьи у моря', 'Когда берег стал прогулочной улицей, здесь поставили скамьи с видом на море. Прогулка у воды стала частью жизни курорта.', promenadeHistory],
    ],
  },
  {
    title: 'У пристани',
    scene: 'У причала есть люди. Можно свернуть с набережной и подойти ближе.',
    facts: [
      ['Дорога к порту', 'До благоустройства набережная была дорогой вдоль берега от ялтинского порта к Ливадии. У неё было и рабочее, и прогулочное назначение.', waterfrontHistory],
      ['Работа на берегу', 'У набережной был участок, где разгружали песок, камень и уголь. Порт жил своей жизнью рядом с курортом.', waterfrontHistory],
      ['Спасательная станция', 'У Ливадийского моста находилась спасательная станция. Группу людей у причала художник добавил для этой прогулки.', waterfrontHistory],
    ],
  },
  {
    title: 'Поворот в город',
    scene: 'Дорога отходит от воды. За освещёнными витринами поднимаются улицы к домам и садам.',
    facts: [
      ['Французская кондитерская', 'На ялтинской набережной конца XIX века работала французская кондитерская. По соседству с прогулочными местами располагались лавки и гостиницы.', promenadeHistory],
      ['Две комнаты в «Омюре»', 'До переезда на Белую дачу Чехов снимал две комнаты в «Омюре». Там он впервые лично встретился с Максимом Горьким.', omyur],
      ['Дом с садом', 'Осенью 1898 года Чехов поселился в Ялте и купил участок в Аутке. Сад будущей Белой дачи он планировал сам.', houseHistory],
    ],
  },
];
let shoreIndex = 0;
let dachaOrigin = 'map';
const roomObjects = {
  tea: ['Чай у окна', 'Ты берёшь чашку с блюдца. На Белой даче Чеховы пили чай и на балконе; здесь чай у окна — действие внутри сеанса.', '', 'https://yalta-museum.ru/ru/dom-muzej-ap-chehova-v-jalte.html', 'Дом-музей'],
  window: ['Цветное стекло', 'В большом окне кабинета были цветные стёкла. По воспоминаниям архитектора, они смягчали свет. Сейчас за шторой виден только сад.', '', museum, 'Справка музея'],
  desk: ['Письмо Максиму Горькому', 'Ялта, 7 июля 1900 года. Чехов просит другого писателя прислать пьесу и обещает карандашом подчеркнуть слова, неудобные для сцены.', 'Пишите, пишите и пишите, пишите обыкновенно, по-простецки', 'https://feb-web.ru/feb/chekhov/texts/sp0/pi9/pi9-092-.htm?cmd=p', 'Открыть письмо'],
};

const settings = createGameSettings();
const sound = settings.sound;
const cabinetClock = document.querySelector('#cabinet-clock');
const cabinetTime = document.querySelector('#cabinet-time');
const cabinetCities = { chekhov: 'Ялта', gogol: 'Москва', bulgakov: 'Москва', dostoevsky: 'Санкт-Петербург', mayakovsky: 'Москва' };
const localClocks = Object.fromEntries(['Europe/Simferopol', 'Europe/Moscow'].map(zone => [
  zone, new Intl.DateTimeFormat('ru-RU', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
]));
let observedClockHour;
let bellTimer;

function ringCabinetClock(count) {
  if (!count || bellTimer || !sound.canPlayEffects() || cabinetClock.hidden) return;
  cabinetClock.dataset.ringing = '';
  function strike(remaining) {
    sound.play('clock-bell');
    bellTimer = window.setTimeout(() => {
      if (remaining > 1 && !cabinetClock.hidden && !document.hidden && sound.canPlayEffects()) {
        strike(remaining - 1);
      } else {
        bellTimer = undefined;
        delete cabinetClock.dataset.ringing;
      }
    }, 850);
  }
  strike(count);
}

function updateCabinetClock(allowChime = false) {
  if (cabinetClock.hidden || document.hidden) return 0;
  const key = scene.dataset.author || 'chekhov';
  const zone = key === 'chekhov' ? 'Europe/Simferopol' : 'Europe/Moscow';
  const now = new Date();
  const time = localClocks[zone].format(now);
  const [hours, minutes] = time.split(':').map(Number);
  const count = hours % 12 || 12;
  const slot = Math.floor(now.getTime() / 3600000);
  cabinetTime.textContent = time;
  cabinetTime.dateTime = time;
  cabinetClock.style.setProperty('--hour-turn', `${hours * 30 + minutes * .5}deg`);
  cabinetClock.style.setProperty('--minute-turn', `${minutes * 6}deg`);
  cabinetClock.title = `${cabinetCities[key]} · ${time}. Нажми, чтобы услышать бой часов.`;
  cabinetClock.setAttribute('aria-label', cabinetClock.title);
  if (allowChime && minutes === 0 && observedClockHour === slot - 1) ringCabinetClock(count);
  observedClockHour = slot;
  return count;
}

cabinetClock.addEventListener('click', async () => {
  await sound.start();
  ringCabinetClock(updateCabinetClock());
});
window.setInterval(() => updateCabinetClock(true), 5000);
document.addEventListener('visibilitychange', () => updateCabinetClock());
const phaseStatus = {
  ritual: ['Вход в сеанс', 'Стол сеанса', 'До сеанса'],
  invocation: ['Вызов писателя', 'Стол сеанса', 'Свеча зажжена'],
  briefing: ['Чехов откликнулся', 'Ялта · около 1900', 'Связь открыта'],
  'map-visit': ['', '', 'Прогулка'],
  guest: ['', '', 'В кабинете'],
  map: ['В гостях у Чехова', 'Ялта', 'Карта'],
  promenade: ['Ялта · 1900 год', 'Набережная', 'Прогулка'],
  approach: ['В гостях у Чехова', 'Ялта', 'Путь к Белой даче'],
  grounds: ['В гостях у Чехова', 'Сад · Белая дача', 'У порога'],
  corridor: ['В гостях у Чехова', 'Прихожая · Белая дача', 'Перед кабинетом'],
  room: ['В гостях у Чехова', 'Кабинет · Белая дача', 'Можно осмотреться'],
  greeting: ['В гостях у Чехова', 'Кабинет · Белая дача', 'Выбор рукописи'],
  workshop: ['Черновик', 'Кабинет · Белая дача'],
  dawn: ['Черновик', 'Кабинет · Белая дача', 'Рассвет'],
};
let pending = [];
let toastTimer;
let spent = 0;
let storyTitle = '';
let detailOpener;
// Convert landmarks in the illustration to coordinates in the current cover crop.
function alignMap() {
  const width = atlas.clientWidth;
  const height = atlas.clientHeight;
  if (!width || !height) return;
  const scale = Math.max(width / 1672, height / 941);
  const compact = width <= 636;
  const offsetX = (width - 1672 * scale) * (compact ? 1 : .64);
  const offsetY = (height - 941 * scale) * .5;
  const windowX = offsetX + 1394 * scale;
  const windowY = offsetY + 372 * scale;
  const cityX = offsetX + 1050 * scale;
  const cityY = offsetY + 610 * scale;
  const ritualScale = compact ? Math.max(width / 1672, height * .56 / 941) : scale;

  atlas.style.setProperty('--origin-x', `${windowX}px`);
  atlas.style.setProperty('--origin-y', `${windowY}px`);
  atlas.style.setProperty('--map-pan-x', `${width * .53 - windowX}px`);
  atlas.style.setProperty('--map-pan-y', `${height * .5 - windowY}px`);
  atlas.style.setProperty('--dacha-x', `${Math.max(28, Math.min(windowX - 10, width - 28))}px`);
  atlas.style.setProperty('--dacha-y', `${Math.max(12, windowY + 14)}px`);
  atlas.style.setProperty('--city-x', `${Math.max(12, Math.min(cityX, width - 80))}px`);
  atlas.style.setProperty('--city-y', compact ? '21%' : `${cityY}px`);
  scene.style.setProperty('--ritual-width', `${1672 * ritualScale}px`);
}


function renderHeader() {
  const phase = scene.dataset.phase;
  const [name, place] = phaseStatus[phase];
  const profile = authorProfile();
  const guest = guestAuthors[scene.dataset.author];
  const inGuestRoom = guest && ['guest', 'greeting', 'workshop', 'dawn'].includes(phase);
  episodeName.textContent = (phase === 'workshop' || phase === 'dawn') && storyTitle ? storyTitle
    : phase === 'briefing' ? profile.response : ['map', 'map-visit'].includes(phase) ? profile.name : inGuestRoom ? guest.name : name;
  episodeName.removeAttribute('href');
  episodePlace.textContent = ['map','map-visit','briefing'].includes(phase) ? profile.mapTitle
    : inGuestRoom ? visiting?.[0] || profile.mapTitle : place;
  const scenePlaces = {
    'map-visit': visiting?.[0], guest: 'В кабинете', room: 'В кабинете · Белая дача',
    grounds: 'У порога · Белая дача', corridor: 'Прихожая · Белая дача',
  };
  episodeStep.textContent = scenePlaces[phase] || '';
  episodeStep.hidden = !scenePlaces[phase];
  notes.hidden = ['ritual', 'invocation', 'briefing','promenade','dawn'].includes(phase);
  musicInfo.hidden = !scene.dataset.author || ['ritual', 'invocation'].includes(phase);

  candles.forEach((candle, index) => {
    const state = index < spent ? 'spent' : phase==='promenade' || index === spent && phase !== 'ritual' ? 'lit' : 'waiting';
    const label = { spent: 'погасла', lit: 'горит', waiting: 'не горит' }[state];
    candle.dataset.state = state;
    candle.setAttribute('aria-label', `Свеча ${index + 1} ${label}`);
    if (state === 'lit') candle.setAttribute('aria-current', 'step');
    else candle.removeAttribute('aria-current');
  });
}

function setPhase(phase) {
  const previous = scene.dataset.phase;
  if (phase !== 'promenade') coast.leave();
  if (previous === 'briefing' && phase !== 'briefing') sound.stopReading();
  scene.dataset.phase = phase;
  if (previous !== 'briefing' && phase === 'briefing' && scene.dataset.author === 'chekhov') {
    sound.readSessionLine('portrait');
  }
  if (scene.dataset.author === 'chekhov') sound.setAuthor(phase === 'dawn' ? 'dawn' : phase==='promenade'?'alley':'chekhov');
  endSession.hidden = phase === 'ritual' || phase === 'dawn';
  quietEnding.hidden = true;
  cityWalkNavigation.hidden = phase !== 'map-visit' || !cityWalking || houseEntryStep > 0;
  scene.toggleAttribute('data-city-walking', !cityWalkNavigation.hidden);
  cabinetClock.hidden = !['room', 'guest', 'greeting'].includes(phase);
  if (cabinetClock.hidden) {
    window.clearTimeout(bellTimer);
    bellTimer = undefined;
    delete cabinetClock.dataset.ringing;
  } else updateCabinetClock();
  const soundLocation = { promenade: 'coast', grounds: 'outside', 'map-visit': 'outside' };
  sound.locate(soundLocation[phase] || 'study');
  invocation.hidden = phase !== 'invocation';
  briefing.hidden = phase !== 'briefing';
  const task = cabinetInvitations[scene.dataset.author];
  const roomTask = document.querySelector('#room-task');
  roomTask.textContent = task || '';
  roomTask.hidden = phase !== 'guest' || !task;
  mapGuide.hidden = phase !== 'map';
  mapStops.hidden = phase !== 'map';
  atlas.inert = phase !== 'map';
  atlas.setAttribute('aria-hidden', String(phase !== 'map'));
  promenade.hidden = phase !== 'promenade';
  grounds.hidden = phase !== 'grounds';
  corridor.hidden = phase !== 'corridor';
  roomControls.hidden = phase !== 'room';
  guestHotspots.hidden = phase !== 'guest';
  if (phase !== 'guest') guestNote.hidden = true;
  if (phase !== 'room') closeRoomDetail(false);
  replay.hidden = true;
  mapVisit.hidden = true;
  guestRoom.hidden = true;
  dock.hidden = !['map-visit', 'guest', 'room'].includes(phase);
  dockButton.hidden = phase === 'room';
  dockButton.setAttribute('aria-expanded', 'false');
  if (phase === 'map-visit' || phase === 'guest') {
    dockButton.setAttribute('aria-controls', phase === 'guest' ? 'guest-room' : 'map-visit');
    document.querySelector('#scene-detail-label').textContent = phase === 'guest' ? 'Осмотреть комнату' : 'О месте';
  }
  knock.hidden = !['room', 'guest'].includes(phase);
  knock.querySelector('span').textContent = metAuthor ? 'Что почитаем?' : 'Постучать';
  visitAction.hidden = phase !== 'map-visit' || !visiting?.[4];
  document.querySelector('#map-visit-back').hidden = phase !== 'map-visit';
  renderHeader();
}

function clearTimeline() {
  pending.forEach(window.clearTimeout);
  pending = [];
}

function clearMoment() {
  window.clearTimeout(toastTimer);
  moment.hidden = true;
  candles.forEach(candle => delete candle.dataset.extinguishing);
}

function showRoom(moveFocus) {
  if (scene.dataset.author==='chekhov' && metAuthor) return walk(true);
  clearTimeline();
  setPhase('room');
  if (moveFocus) knock.focus({ preventScroll: true });
  sound.play('wind');
}

const workshop = createWorkshop({
  settings,
  sound,
  onReadingReset() {
    spent = 0;
    clearMoment();
    renderHeader();
  },
  onSelect(work, resume = false) {
    if (!resume) {
      spent = 0;
      clearMoment();
    }
    storyTitle = work.title;
    setPhase('workshop');
    window.scrollTo(0, 0);
  },
  onSave(part, isLast) {
    clearMoment();
    if(document.querySelector('#graphic-reader[data-immersive][open]')) return;
    spent = part;
    renderHeader();
    candles[part - 1].dataset.extinguishing = '';
    moment.textContent = isLast
      ? 'Последняя свеча погасла. Начинает светать.'
      : 'Сцена сохранена. Горит следующая свеча.';
    moment.hidden = false;
    toastTimer = window.setTimeout(clearMoment, 3700);
  },
  onFinish() {
    clearMoment();
    spent = candles.length;
    setPhase('dawn');
    window.scrollTo(0, 0);
  },
  onReturnToShelf() {
    storyTitle = '';
    setPhase('greeting');
  },
  onReturnToCabinet() {
    storyTitle = '';
    if (guestAuthors[scene.dataset.author]) showGuestRoom();
    else showRoom(true);
  },
});

const requestedCard = new URLSearchParams(location.search).get('card');
if (requestedCard && (requestedCard === 'rothschild' || Object.hasOwn(workshopWorks, requestedCard))) {
  workshop.openComicFortune(document.querySelector('#enter'), requestedCard === 'rothschild' ? 'violin' : requestedCard);
}

function resetProgress() {
  metAuthor = false;
  cityWalking = false;
  visiting = undefined;
  clearTimeline();
  clearMoment();
  spent = 0;
  storyTitle = '';
  workshop.reset();
  closeRoomDetail(false);
  delete scene.dataset.interior;
}

function start(nextPhase = 'invocation', author = null) {
  void sound.start();
  opening.hidden = true;
  if (nextPhase === 'promenade') journey.pause();
  else journey.reset();
  topBar.hidden = false;
  main.hidden = false;
  window.scrollTo({ top: 0, behavior: 'instant' });
  resetProgress();
  if (author) {
    selectAuthor(author, nextPhase);
    return;
  }
  delete scene.dataset.author;
  sound.setAuthor(null);
  callAuthor.disabled = false;
  document.querySelector('#call-status').textContent = '';
  setPhase('invocation');
  document.querySelector('#invocation-title').focus({ preventScroll: true });
}

function answerCall() {
  selectAuthor('chekhov');
}

function selectAuthor(key, nextPhase = 'briefing') {
  if (key !== 'chekhov') return resetSession();
  scene.dataset.author = key;
  sound.setAuthor(key);
  briefingTitle.textContent = authorProfile().response;
  document.querySelector('.briefing-location').textContent = `${authorProfile().mapTitle} · ${authorProfile().mapDate}`;
  document.querySelector('#briefing-invitation').textContent = key === 'chekhov' ? document.querySelector('.invitation blockquote').textContent : guestAuthors[key]?.welcome || '';
  document.querySelector('#briefing-signature').textContent = authorProfile().name;
  document.querySelector('#briefing-task').hidden = true;
  if (nextPhase === 'promenade') {
    walk();
  } else if (nextPhase === 'map') {
    visit();
  } else {
    setPhase('briefing');
    briefingTitle.focus({ preventScroll: true });
  }
  alignMap();
}

function decorateMapPin(button, label, address) {
  button.setAttribute('aria-label', label);
  const pin = document.createElement('span');
  pin.className = 'map-pin';
  pin.setAttribute('aria-hidden', 'true');
  const tooltip = document.createElement('span');
  tooltip.className = 'map-tooltip';
  tooltip.id = 'map-tip-' + (button.id || button.dataset.stop);
  tooltip.setAttribute('role', 'tooltip');
  const title = document.createElement('strong');
  title.textContent = label;
  const detail = document.createElement('small');
  detail.textContent = address;
  tooltip.append(title, detail);
  button.setAttribute('aria-describedby', tooltip.id);
  button.replaceChildren(pin, tooltip);
  function alignTooltip() {
    const marker = button.getBoundingClientRect();
    const bounds = atlas.getBoundingClientRect();
    const center = marker.left + marker.width / 2;
    const inset = tooltip.offsetWidth / 2 + 8;
    const fittedCenter = Math.min(bounds.right - inset, Math.max(bounds.left + inset, center));
    tooltip.style.setProperty('--tooltip-offset', (fittedCenter - center) + 'px');
  }
  button.onpointerenter = alignTooltip;
  button.onfocus = alignTooltip;
}

function visit() {
  cityWalking = false;
  houseEntryStep = 0;
  clearTimeline();
  const profile = authorProfile();
  document.querySelector('#map-title').textContent = profile.mapTitle;
  document.querySelector('#map-period').textContent = profile.mapDate;
  const isChekhov = scene.dataset.author === 'chekhov';
  document.querySelector('#map-city').hidden = !isChekhov;
  document.querySelector('#map-dacha').hidden = true;
  if (isChekhov) {
    decorateMapPin(document.querySelector('#map-city'), 'Ялта · набережная', profile.stops[0][1]);
    decorateMapPin(document.querySelector('#map-dacha'), 'Белая дача', profile.stops[2][1]);
  }
  mapStops.replaceChildren(...profile.stops.flatMap(([label, address, , , action], index) => {
    if (isChekhov && (action === 'walk' || action === 'home')) return [];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'map-place cultural-stop';
    button.dataset.stop = index;
    decorateMapPin(button, label, address);
    return [button];
  }));
  if (!isChekhov) {
    const walkPin = document.createElement('button');
    walkPin.type = 'button';
    walkPin.className = 'map-place cultural-stop map-walk-pin';
    walkPin.id = 'map-city-walk';
    decorateMapPin(walkPin, ...cityWalks[scene.dataset.author].pin);
    walkPin.addEventListener('click', startCityWalk);
    mapStops.append(walkPin);
  }
  setPhase('map');
  document.querySelector('#map-title').focus({ preventScroll: true });
}

function goToDacha() {
  clearTimeline();
  dachaOrigin = scene.dataset.phase;
  setPhase('approach');
  sound.play('steps');
  pending = [window.setTimeout(() => {
    setPhase('grounds');
    document.querySelector('#grounds-title').focus({ preventScroll: true });
  }, settings.reduceMotion() ? 200 : 1180)];
}

function enterHouse() {
  clearTimeline();
  setPhase('corridor');
  sound.play('door');
  sound.play('floor');
  document.querySelector('#corridor-title').focus({ preventScroll: true });
}

function setShoreMenu(open) {
  shoreCard.hidden = !open;
  shoreMenu.setAttribute('aria-expanded', String(open));
}

const coast = createPromenade({
  scene, sound,
  rewind(at) {
    coast.leave();
    topBar.hidden = main.hidden = true;
    journey.resume(at);
    sound.locate(at > .84 ? 'coast' : 'study');
  },
  shelf(key) {
    metAuthor=true;
    if(key) workshop.chooseBook(key);
    else openShelf();
  },
  chapter(value) {
    if(spent===value) return;
    const former=spent;
    spent=value;
    clearMoment();
    renderHeader();
    if(value>former) {
      candles[value-1].dataset.extinguishing='';
      sound.play('wind');
    }
  },
  renderStop: renderShore, openCard: shoreCard, closeCard: () => setShoreMenu(false),
});

function walk(keepStop = false) {
  clearTimeline();
  setPhase('promenade');
  coast.enter(keepStop);
  promenade.tabIndex=-1;promenade.focus({preventScroll:true});
}

function renderShore(index) {
  shoreIndex = index;
  const stop = shoreStops[index];
  document.querySelector('#shore-progress').textContent = 'Ялта · 1900 год';
  document.querySelector('#promenade-title').textContent = stop.title;
  document.querySelector('#shore-line').textContent = stop.scene;
  document.querySelector('#shore-pier').textContent = 'Подойти к людям на пристани';
  document.querySelector('#shore-pier').hidden = index !== 1;
  document.querySelector('#shore-details').replaceChildren(...stop.facts.map(([label], detail) => {
    const button = document.createElement('button');
    button.className = 'choice';
    button.type = 'button';
    button.textContent = label;
    button.dataset.shoreDetail = detail;
    return button;
  }));
}

function inspectObject(kind, opener) {
  const [title, body, quote, source, sourceLabel] = roomObjects[kind];
  scene.dataset.object = kind;
  sound.play(kind === 'tea' ? 'sisters' : kind === 'window' ? 'wind' : 'paper');
  document.querySelector('#room-detail-title').textContent = title;
  document.querySelector('#room-detail-copy').textContent = body;
  const excerpt = document.querySelector('#room-detail-quote');
  excerpt.textContent = quote;
  excerpt.hidden = !quote;
  const link = document.querySelector('#room-detail-source');
  link.href = source;
  link.querySelector('span').textContent = sourceLabel;
  document.querySelector('#room-sources').open = false;
  roomDetail.hidden = false;
  detailOpener = opener;
  document.querySelector('#close-object').focus({ preventScroll: true });
}

function openShelf() {
  setPhase('greeting');
  workshop.showShelf();
}

function greet() {
  if (metAuthor) {
    openShelf();
    return;
  }
  sound.play('knock');
  closeRoomDetail(false);
  closeGuestObject(false);
  guestRoom.hidden = true;
  dockButton.setAttribute('aria-expanded', 'false');
  metAuthor = true;
  knock.querySelector('span').textContent = 'Что почитаем?';
  openBiography();
}

function showMapVisit(stop) {
  visiting = stop;
  houseEntryStep = 0;
  const [title, address, copy, source, action] = stop;
  setRouteArt(null);
  document.querySelector('#map-visit-title').textContent = title;
  document.querySelector('#map-visit-address').textContent = address;
  document.querySelector('#map-visit-copy').textContent = copy;
  guestNote.hidden = true;
  document.querySelector('#map-visit-source').href = source;
  visitAction.querySelector('span').textContent = action === 'painting' ? 'Открыть Гольбейна'
    : action === 'apartment' ? 'Подойти к дому' : cityWalks[scene.dataset.author]?.entry[0] || 'Подойти ко входу';
  scene.dataset.culturalView = action === 'home' ? 'home' : 'museum';
  scene.dataset.culturalStop = authorProfile().stops.indexOf(stop);
  setPhase('map-visit');
  dockButton.focus({ preventScroll: true });
}

function setRouteArt(panel, sheet = scene.dataset.author + '-route') {
  const art = scene.querySelector('.cultural-view-art');
  art.toggleAttribute('data-route-panel', panel !== null);
  if (panel === null) return;
  art.style.setProperty('--route-sheet', 'url(assets/' + sheet + '.jpg)');
  art.style.setProperty('--route-x', (panel % 3) * 50 + '%');
  art.style.setProperty('--route-y', panel > 2 ? '100%' : '0%');
}

function renderCityWalk(effect = 'steps') {
  const route = cityWalks[scene.dataset.author];
  const home = authorProfile().stops[0];
  showMapVisit(cityWalkIndex === route.stops.length - 1
    ? home
    : [route.stops[cityWalkIndex], route.street, route.scenes[cityWalkIndex], route.source]);
  if (cityLookingBack && route.reverseRow !== undefined) {
    setRouteArt(route.reverseRow * 3 + cityWalkIndex, 'moscow-route-reverse');
  } else {
    setRouteArt(cityLookingBack ? 3 : cityWalkIndex);
  }
  if (cityLookingBack) {
    episodeStep.textContent = 'Взгляд назад · ' + route.street;
    document.querySelector('#map-visit-title').textContent = 'Взгляд назад';
    document.querySelector('#map-visit-copy').textContent = 'Дома теперь по другую руку. Ты смотришь туда, откуда пришёл.';
    visitAction.hidden = true;
  }
  sound.play(effect);
  if (!prefersStillScenes()) {
    scene.querySelector('.cultural-view-art').animate(
      [{ transform: 'scale(1.025)', opacity: .73 }, { transform: 'none', opacity: 1 }],
      { duration: 420, easing: 'ease-out' });
  }
  const position = document.querySelector('#city-walk-position');
  position.textContent = route.stops.map((_, i) => i === cityWalkIndex ? '●' : '○').join(' ');
  const heading = cityLookingBack ? -1 : 1;
  position.setAttribute('aria-label', 'Остановка ' + (cityWalkIndex + 1) + ' из ' + route.stops.length
    + (cityLookingBack ? ' · Смотрим к началу улицы' : ' · Смотрим к дому'));
  document.querySelector('#city-walk-previous').disabled = !route.stops[cityWalkIndex - heading];
  document.querySelector('#city-walk-next').disabled = !route.stops[cityWalkIndex + heading];
  const turn = document.querySelector('#city-walk-turn');
  turn.setAttribute('aria-pressed', String(cityLookingBack));
  turn.setAttribute('aria-label', cityLookingBack ? 'Снова смотреть вперёд' : 'Обернуться');
  turn.title = turn.getAttribute('aria-label');
}

function startCityWalk() {
  cityWalking = true;
  cityWalkIndex = 0;
  cityLookingBack = false;
  renderCityWalk();
}
function moveCityWalk(direction) {
  const next = cityWalkIndex + direction * (cityLookingBack ? -1 : 1);
  if (!cityWalks[scene.dataset.author].stops[next]) return;
  cityWalkIndex = next;
  renderCityWalk();
  const nextControl = document.querySelector(direction > 0 ? '#city-walk-next' : '#city-walk-previous');
  (nextControl.disabled ? document.querySelector('#city-walk-turn') : nextControl).focus({ preventScroll: true });
}
document.querySelector('#city-walk-previous').addEventListener('click', () => moveCityWalk(-1));
document.querySelector('#city-walk-next').addEventListener('click', () => moveCityWalk(1));
document.querySelector('#city-walk-turn').addEventListener('click', event => {
  cityLookingBack = !cityLookingBack;
  renderCityWalk('wind');
  event.currentTarget.focus({ preventScroll: true });
});

function showHouseEntry() {
  const route = cityWalks[scene.dataset.author];
  const apartment = visiting[4] === 'apartment';
  const atDoor = houseEntryStep === 2;
  const [title, copy] = apartment
    ? (atDoor ? ['Перед квартирой в Гендриковом', 'За дверью квартира Маяковского и Бриков. В ней работали над «Новым ЛЕФом».'] : ['У дома в Гендриковом', 'Маяковский переехал сюда с Лилей и Осипом Бриками в 1926 году. Дом был одним из мест встреч их литературного круга.'])
    : (atDoor ? [route.entry[3], route.inside] : [route.entry[1], route.history]);
  const visitTitle = document.querySelector('#map-visit-title');
  visitTitle.textContent = title;
  document.querySelector('#map-visit-copy').textContent = copy;
  document.querySelector('#map-visit-source').href = apartment ? visiting[3] : route.source;
  visitAction.querySelector('span').textContent = atDoor ? 'Войти в кабинет' : apartment ? 'Войти в подъезд' : route.entry[2];
  setRouteArt(apartment && !atDoor ? null : atDoor ? 5 : 4);
  setPhase('map-visit');
  episodeStep.textContent = title;
  mapVisit.hidden = false;
  dockButton.setAttribute('aria-expanded', 'true');
  visitTitle.focus({ preventScroll: true });
}

function showGuestRoom() {
  const guest = guestAuthors[scene.dataset.author];
  document.querySelector('#guest-room-title').textContent = guest.name;
  scene.dataset.interior = visiting[4];
  document.querySelector('#guest-room-place').textContent = visiting[1];
  document.querySelector('#guest-room-copy').textContent = 'Осмотрись. Когда будешь готов, постучи.';
  guestNote.hidden = true;
  guestObjects.replaceChildren(...roomItems().map(([label], index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    button.dataset.guestObject = index;
    button.textContent = label;
    return button;
  }));
  const positions = guestHotspotPositions[visiting[4] === 'apartment' ? 'apartment' : scene.dataset.author];
  guestHotspots.replaceChildren(...positions.flatMap((position, index) => {
    if (!position) return [];
    const button = document.createElement('button');
    const [label] = roomItems()[index];
    button.type = 'button';
    button.className = 'object-hotspot';
    button.dataset.guestObject = index;
    button.dataset.x = position[0];
    button.dataset.y = position[1];
    button.dataset.label = label;
    button.setAttribute('aria-label', label);
    return [button];
  }));
  setPhase('guest');
  alignGuestHotspots();
  dockButton.focus({ preventScroll: true });
}

function alignGuestHotspots() {
  const width = guestHotspots.clientWidth;
  const height = guestHotspots.clientHeight;
  if (!width || !height) return;
  const artWidth = Math.min(width, height * 16 / 9);
  const artHeight = artWidth * 9 / 16;
  for (const button of guestHotspots.children) {
    const x = (width - artWidth) / 2 + button.dataset.x * artWidth;
    const y = (height - artHeight) / 2 + button.dataset.y * artHeight;
    button.hidden = x < 23 || x > width - 23 || y < 23 || y > height - 23;
    button.style.left = `${x}px`;
    button.style.top = `${y}px`;
  }
}

function closeRoomDetail(restoreFocus = true) {
  roomDetail.hidden = true;
  delete scene.dataset.object;
  if (restoreFocus) detailOpener?.focus({ preventScroll: true });
}

function closeGuestObject(restoreFocus = true) {
  guestNote.hidden = true;
  if (restoreFocus) detailOpener?.focus({ preventScroll: true });
}

function resetSession() {
  delete scene.dataset.shortcut;
  updateRibbon();
  sound.stop();
  sound.setAuthor(null);
  delete scene.dataset.author;
  resetProgress();
  coast.reset();
  setPhase('ritual');
  topBar.hidden = true;
  main.hidden = true;
  opening.hidden = false;
  journey.reset();
  window.scrollTo(0, 0);
  enter.focus({ preventScroll: true });
}

new ResizeObserver(alignMap).observe(atlas);
new ResizeObserver(alignGuestHotspots).observe(guestHotspots);
alignMap();
const journey = createOpeningJourney({
  opening,
  sound,
  onEnter: phase => start(phase, 'chekhov'),
  onReset: resetSession,
});
callAuthor.addEventListener('click', () => {
  callAuthor.disabled = true;
  document.querySelector('#call-status').textContent = 'Прислушайся…';
  sound.play('summon');
  sound.play('paper', 1.1);
  pending = [window.setTimeout(answerCall, 2600)];
});
dockButton.addEventListener('click', () => {
  const panel = scene.dataset.phase === 'guest' ? guestRoom : mapVisit;
  panel.hidden = !panel.hidden;
  dockButton.setAttribute('aria-expanded', String(!panel.hidden));
});
scene.addEventListener('click', event => {
  if (event.target.closest('button, a, #scene-dock, #map-visit, #guest-room, #shore-card, #room-detail, #guest-object-note')) return;
  if (!roomDetail.hidden) closeRoomDetail();
  else if (!guestNote.hidden) closeGuestObject();
  else if (!mapVisit.hidden || !guestRoom.hidden) dockButton.click();
  else if (!shoreCard.hidden && scene.dataset.phase === 'promenade') setShoreMenu(false);
});
const humanDialog = document.querySelector('#human-story');
const surprisePositions = new Map();
let surpriseEntries = [];
let surprisePosition = 0;
let surpriseKey = '';
function renderSurprise() {
  const fact = surpriseEntries[surprisePosition];
  document.querySelector('#human-context').textContent = fact.context;
  document.querySelector('#human-fact-title').textContent = fact.title;
  document.querySelector('#human-copy').textContent = fact.copy;
  document.querySelector('#human-source').href = fact.source;
  document.querySelector('#human-position').textContent = `${surprisePosition + 1} из ${surpriseEntries.length}`;
  surprisePositions.set(surpriseKey, (surprisePosition + 1) % surpriseEntries.length);
}
document.querySelector('#human-next').addEventListener('click', () => {
  surprisePosition = (surprisePosition + 1) % surpriseEntries.length;
  renderSurprise();
});
let downOnBackdrop = false;
function onBackdrop(event) {
  const box = humanDialog.getBoundingClientRect();
  return event.target === humanDialog && (event.clientX < box.left || event.clientX > box.right
    || event.clientY < box.top || event.clientY > box.bottom);
}
humanDialog.addEventListener('pointerdown', event => { downOnBackdrop = onBackdrop(event); });
humanDialog.addEventListener('click', event => { if (downOnBackdrop && onBackdrop(event)) humanDialog.close(); });
document.querySelectorAll('[data-human]').forEach(button => button.addEventListener('click', () => {
  const profile = authorProfile();
  const phase = scene.dataset.phase;
  const index = phase === 'map-visit' ? profile.stops.indexOf(visiting) : phase === "promenade" ? 0
    : ["grounds", "corridor"].includes(phase) ? 2 : null;
  const key = scene.dataset.author;
  const indices = phase === 'map' ? profile.stops.map((_, i) => i) : index === null || index < 0 ? [] : [index];
  surpriseEntries = indices.flatMap(i => {
    const stop = profile.stops[i];
    const surprise = placeSurprises[key]?.[i];
    const context = `${stop[0]} · ${stop[1]}`;
    return [
      ...(surprise ? [{ title: 'За этим местом — своя история', context, copy: surprise[0], source: surprise[1] }] : []),
      { title: 'Место в жизни писателя', context, copy: stop[2], source: stop[3] },
    ];
  });
  if (phase === 'map-visit' && index < 0) {
    surpriseEntries.push({ title: 'На этой улице', context: visiting[0], copy: visiting[2], source: visiting[3] });
  }
  surpriseEntries.push(...authorBiographies[key].facts.map(([title, copy, source]) => ({
    title, copy, source, context: 'Привычки, встречи и повседневная жизнь',
  })));
  surpriseKey = `${key}:${phase}:${index < 0 ? visiting[0] : index}`;
  surprisePosition = surprisePositions.get(surpriseKey) || 0;
  document.querySelector('#human-author').textContent = profile.name;
  renderSurprise();
  humanDialog.showModal();
}));
document.querySelector('#opening-score').onclick=()=>{
  const playing=document.querySelector('#background-music').src.includes('vocalise');
  const [title,copy]=sessionScores[playing?'chekhov':'candle'];
  document.querySelector('#score-title').textContent=title;
  document.querySelector('#score-copy').textContent=copy;
  document.querySelector('#recording-info').hidden=false;
  document.querySelector('#music-dialog').showModal();
};
musicInfo.addEventListener('click', () => {
  const [title, copy] = sessionScores[sound.currentScore()||scene.dataset.author];
  document.querySelector('#score-title').textContent = title;
  document.querySelector('#score-copy').textContent = copy;
  document.querySelector('#recording-info').hidden = scene.dataset.author !== 'chekhov';
  document.querySelector('#music-dialog').showModal();
});
const randomSession = document.querySelector('#random-session');
randomSession.addEventListener('click', () => {
  authorPicker.close();
  start();
});
document.querySelectorAll('[data-author-picker]').forEach(button => button.addEventListener('click', () => {
  randomSession.hidden = opening.hidden;
  authorOptions.replaceChildren(...Object.entries(authorCulture).map(([key, profile]) => {
    const isCurrent = key === scene.dataset.author;
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.className = 'choice';
    choice.dataset.authorChoice = key;
    choice.textContent = profile.name;
    if (isCurrent) {
      choice.disabled = true;
      choice.setAttribute('aria-current', 'true');
    }
    const place = document.createElement('span');
    place.textContent = isCurrent ? 'Сейчас в сеансе' : profile.mapTitle;
    choice.append(place);
    return choice;
  }));
  authorPicker.showModal();
}));
authorOptions.addEventListener('click', event => {
  const button = event.target.closest('[data-author-choice]');
  if (!button || button.disabled) return;
  const phase = scene.dataset.phase;
  authorPicker.close();
  if (!opening.hidden) {
    if (button.dataset.authorChoice === 'chekhov') journey.light();
    else start('briefing', button.dataset.authorChoice);
    return;
  }
  resetProgress();
  selectAuthor(button.dataset.authorChoice, phase);
});
meet.addEventListener('click', visit);
replay.addEventListener('click', resetSession);
knock.addEventListener('click', greet);
mapStops.addEventListener('click', event => {
  const button = event.target.closest('[data-stop]');
  if (button) {
    cityWalking = false;
    showMapVisit(authorProfile().stops[Number(button.dataset.stop)]);
  }
});
document.querySelector('#map-visit-back').addEventListener('click', visit);
document.querySelector('#map-visit-action').addEventListener('click', () => {
  if (visiting[4] === 'painting') painting.showModal();
  else if (houseEntryStep < 2) {
    houseEntryStep += 1;
    sound.play(houseEntryStep === 1 ? 'steps' : 'door');
    showHouseEntry();
  } else {
    sound.play('floor');
    showGuestRoom();
  }
});
function inspectGuestObject(event) {
  const button = event.target.closest('[data-guest-object]');
  if (!button) return;
  const [label, copy, source, special] = roomItems()[Number(button.dataset.guestObject)];
  detailOpener = button;
  document.querySelector('#guest-object-title').textContent = label;
  document.querySelector('#guest-object-copy').textContent = copy;
  const link = document.querySelector('#guest-object-source');
  link.hidden = !source;
  if (source) link.href = source;
  document.querySelector('#guest-object-painting').hidden = special !== 'painting';
  const effect = ['Выпить чай', 'Самовар'].includes(label) ? 'sisters' : label.startsWith('Окно') ? 'wind' : 'paper';
  sound.play(effect);
  guestNote.hidden = false;
  document.querySelector('#close-guest-object').focus({ preventScroll: true });
}
guestObjects.addEventListener('click', inspectGuestObject);
guestHotspots.addEventListener('click', inspectGuestObject);
document.querySelector('#close-guest-object').addEventListener('click', () => closeGuestObject());
document.querySelector('#guest-object-painting').addEventListener('click', () => painting.showModal());
document.querySelector('.brand').addEventListener('click', event => {
  event.preventDefault();
  resetSession();
});
reset.addEventListener('click', resetSession);
document.querySelector('#quiet-restart').addEventListener('click', resetSession);
function skipToEnd(){
  clearTimeline();clearMoment();
  if(!opening.hidden){
    opening.hidden=true;journey.pause();topBar.hidden=false;main.hidden=false;
    scene.dataset.author='chekhov';
  }
  if(!workshop.finishReading()){
    scene.dataset.shortcut='true';
    workshop.finishStandalone('violin');
  }
}
endSession.addEventListener('click',skipToEnd);
document.querySelector('.jump-end').onclick=skipToEnd;
function quickFortune(opener){
  if(document.querySelector('#fortune').open)return;
  workshop.openComicFortune(opener);
}
document.querySelectorAll('.quick-lot').forEach(button=>button.onclick=()=>quickFortune(button));
window.addEventListener('message',event=>{
  const frame=document.querySelector('#graphic-reader[open] iframe');
  if(!frame||event.origin!==location.origin||event.source!==frame.contentWindow||event.data?.type!=='svecha:lot')return;
  quickFortune(frame);
  document.querySelector('#fortune').addEventListener('close',()=>{
    frame.contentWindow?.postMessage({type:'svecha:resume-lot'},location.origin);
  },{once:true});
});
document.querySelector('#map-city').addEventListener('click', () => walk());
document.querySelector('#map-dacha').addEventListener('click', goToDacha);
document.querySelector('#shore-dacha').addEventListener('click', goToDacha);

document.querySelector('#back-map').addEventListener('click', () => coast.map());
document.querySelector('#enter-house').addEventListener('click', enterHouse);
document.querySelector('#enter-study').addEventListener('click', () => {
  sound.play('floor');
  showRoom(true);
});
document.querySelector('#return-yalta').addEventListener('click', () => walk(dachaOrigin === 'promenade'));
shoreMenu.addEventListener('click', () => {
  setShoreMenu(shoreCard.hidden);
  if (!shoreCard.hidden) document.querySelector('#promenade-title').focus({ preventScroll: true });
});
const returnFromDacha = () => {
  clearTimeline();
  if (dachaOrigin === 'promenade') walk(true);
  else visit();
};
document.querySelector('#scene-back').addEventListener('click', () => {
  const readingWindow = document.querySelector('#graphic-reader');
  if (readingWindow.open) {
    readingWindow.close();
    return;
  }
  const phase = scene.dataset.phase;
  if (phase === 'dawn' && (!quietEnding.hidden||scene.dataset.shortcut)) {
    resetSession();
    return;
  }
  switch (phase) {
    case 'invocation': resetSession(); break;
    case 'briefing': resetSession(); break;
    case 'map-visit':
      if (houseEntryStep > 0) {
        houseEntryStep -= 1;
        if (houseEntryStep) showHouseEntry();
        else if (cityWalking) renderCityWalk();
        else showMapVisit(visiting);
      } else if (!mapVisit.hidden) dockButton.click();
      else if (cityWalking && cityLookingBack) { cityLookingBack = false; renderCityWalk('wind'); }
      else if (cityWalking && cityWalkIndex > 0) moveCityWalk(-1);
      else visit();
      break;
    case 'guest':
      if (!guestNote.hidden) closeGuestObject();
      else if (!guestRoom.hidden) dockButton.click();
      else if (houseEntryStep > 0) showHouseEntry();
      else showMapVisit(visiting);
      break;
    case 'map': setPhase('briefing'); briefingTitle.focus(); break;
    case 'promenade':
      if (!shoreCard.hidden) { setShoreMenu(false); shoreMenu.focus(); }
      else if (!coast.back()) coast.rewind();
      break;
    case 'approach':
    case 'grounds': returnFromDacha(); break;
    case 'corridor': setPhase('grounds'); break;
    case 'room':
      if (!roomDetail.hidden) closeRoomDetail();
      else setPhase('corridor');
      break;
    case 'greeting':
      workshop.hideShelf();
      if (guestAuthors[scene.dataset.author]) showGuestRoom();
      else showRoom(true);
      break;
    case 'workshop':
    case 'dawn':
      if(scene.dataset.author==='chekhov'){
        try{
          const key='svecha-lamplight-place-'+(opening.dataset.guestRole||'male');
          const completed=sessionStorage.getItem(key+'-last');
          if(completed)sessionStorage.setItem(key,completed);
        }catch{}
        workshop.reset();
        workshop.chooseBook('violin');
      }else workshop.back(() => setPhase('greeting'));
      break;
  }
});
document.querySelectorAll('[data-session-guide]').forEach(button => {
  button.addEventListener('click', () => guide.showModal());
});
document.querySelector('#shore-details').addEventListener('click', event => {
  const button = event.target.closest('[data-shore-detail]');
  if (!button) return;
  const [label, fact, source] = shoreStops[shoreIndex].facts[Number(button.dataset.shoreDetail)];
  workshop.openNotes(button, [label, fact, '', source]);
});
notes.addEventListener('click', () => {
  const phase = scene.dataset.phase;
  if (phase === 'map-visit') {
    const [label, address, copy, source] = visiting;
    workshop.openNotes(notes, [label, address, '', source, '', [copy]]);
  } else if (phase === 'promenade') {
    if(coast.notes()) return;
    const stop = shoreStops[shoreIndex];
    workshop.openNotes(notes, [stop.title, 'Зарисовка Ялты рубежа XIX и XX веков.', '', promenadeHistory,
      '', stop.facts.map(([, fact]) => fact)]);
  } else if (['approach', 'grounds', 'corridor', 'room'].includes(phase)) {
    const object = roomObjects[scene.dataset.object];
    workshop.openNotes(notes, object?.slice(0, 4) || ['Белая дача', '', '', houseHistory, museum, [
      'Чехов поселился в Ялте в 1898 году. Белая дача стала домом для него, матери и сестры.',
      'В кабинете стоял светлый письменный стол, привезённый из Мелихова.',
      'Разговоры с гостем и решения в рукописях придуманы для игры.',
    ]]);
  } else {
    workshop.openNotes(notes);
  }
});
const biographyDialog = document.querySelector('#biography');
const archivePortraits = {
  chekhov: ['chekhov-photo-1898.jpg', '1898', 'https://commons.wikimedia.org/wiki/File:1898._Антон_Чехов.jpg'],
  bulgakov: ['bulgakov-photo-1930.jpg', '1930', 'https://commons.wikimedia.org/wiki/File:БулгаковМА.jpg'],
  gogol: ['gogol-daguerreotype-1845.jpg', '1845',
    'https://aif.ru/culture/person/nikolay_gogol_chelovek_kotoryy_stal_velikim_uzhe_pri_zhizni',
    'Гоголь среди русских художников в Риме. Дагеротип Сергея Левицкого'],
};
function openBiography() {
  const profile = authorProfile();
  const biography = authorBiographies[scene.dataset.author];
  document.querySelector('#biography-books').hidden = !['room', 'guest', 'greeting'].includes(scene.dataset.phase);
  document.querySelector('#biography-title').textContent = profile.name;
  const portrait = archivePortraits[scene.dataset.author];
  const picture = document.querySelector('#biography-portrait');
  const credit = document.querySelector('#biography-portrait-credit');
  const groupPhoto = scene.dataset.author === 'gogol';
  picture.closest('.biography-hero').toggleAttribute('data-group-photo', groupPhoto);
  picture.width = groupPhoto ? 640 : 216;
  picture.height = groupPhoto ? 425 : 270;
  picture.src = portrait ? `assets/${portrait[0]}` : `assets/fortune-${scene.dataset.author}.jpg`;
  picture.alt = portrait ? portrait[3] || `${profile.name}, архивная фотография ${portrait[1]} года` : `Иллюстрированный портрет: ${profile.name}`;
  credit.hidden = !portrait;
  if (portrait) {
    credit.querySelector('a').href = portrait[2];
    credit.querySelector('a').textContent = (portrait[3] || 'Архивная фотография') + ', ' + portrait[1];
  }
  document.querySelector('#biography-years').textContent = biography.years;
  document.querySelector('#biography-subtitle').textContent = biography.subtitle;
  document.querySelector('#biography-intro').textContent = biography.intro;
  const chapters = biography.sections.map(([title, paragraphs]) => {
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = title;
    section.append(heading);
    for (const copy of paragraphs) {
      const paragraph = document.createElement('p');
      paragraph.textContent = copy;
      section.append(paragraph);
    }
    return section;
  });
  document.querySelector('#biography-reading').replaceChildren(...chapters);
  const sources = document.querySelector('.biography-sources');
  sources.open = false;
  sources.querySelector('ul').replaceChildren(...biography.sources.map(([label, url]) => {
    const row = document.createElement('li');
    const link = document.createElement('a');
    link.textContent = label;
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener';
    row.append(link);
    return row;
  }));
  biographyDialog.showModal();
  biographyDialog.scrollTop = 0;
}
document.querySelectorAll('[data-biography]').forEach(button => button.addEventListener('click', openBiography));
document.querySelector('#biography-books').addEventListener('click', () => {
  biographyDialog.close();
  document.querySelector('#notes').close();
  metAuthor = true;
  openShelf();
});
for (const dialog of [biographyDialog, guide, painting, document.querySelector('#notes')]) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
}
roomControls.addEventListener('click', event => {
  const button = event.target.closest('[data-object]');
  if (button) inspectObject(button.dataset.object, button);
});
document.querySelector('#close-object').addEventListener('click', () => closeRoomDetail());
document.querySelector('#close-room-sources').addEventListener('click', () => {
  const sources = document.querySelector('#room-sources');
  sources.open = false;
  sources.querySelector('summary').focus();
});
scene.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (!roomDetail.hidden) closeRoomDetail();
  else if (!guestNote.hidden) closeGuestObject();
});


const futureTrack = document.querySelector('#future-track');
const futurePosition = document.querySelector('#future-position');
const futurePrevious = document.querySelector('[data-carousel="prev"]');
const futureNext = document.querySelector('[data-carousel="next"]');

function getCarouselStep() {
  return futureTrack.children[1].offsetLeft - futureTrack.children[0].offsetLeft;
}

function updateCarousel() {
  const maxScroll = futureTrack.scrollWidth - futureTrack.clientWidth;
  const step = getCarouselStep();
  if (!step || !futureTrack.clientWidth) return;
  const first = Math.round(futureTrack.scrollLeft / step) + 1;
  const visible = Math.round(futureTrack.clientWidth / step);
  futurePrevious.disabled = futureTrack.scrollLeft <= 1;
  futureNext.disabled = futureTrack.scrollLeft >= maxScroll - 1;
  futurePosition.textContent = first + '–' + Math.min(futureTrack.children.length, first + visible - 1) + ' из ' + futureTrack.children.length;
}

function prefersStillScenes() {
  return document.documentElement.dataset.motion === 'reduced' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

for (const [control, direction] of [[futurePrevious, -1], [futureNext, 1]]) {
  control.addEventListener('click', () => {
    futureTrack.scrollBy({ left: getCarouselStep() * direction, behavior: prefersStillScenes() ? 'instant' : 'smooth' });
  });
}
futureTrack.addEventListener('scroll', updateCarousel, { passive: true });
new ResizeObserver(updateCarousel).observe(futureTrack);

let subscriptionFeedback;
document.querySelector('#future-subscribe').addEventListener('click', event => {
  const status = document.querySelector('#future-status');
  status.textContent = 'Подписка пока недоступна.';
  window.clearTimeout(subscriptionFeedback);
  subscriptionFeedback = window.setTimeout(() => { status.textContent = ''; }, 4500);
  if (prefersStillScenes()) return;
  const button = event.currentTarget;
  for (const target of [button, button.closest('.future-authors')]) {
    target.getAnimations().forEach(animation => animation.cancel());
    target.animate([
      { transform: 'translateX(0)' }, { transform: 'translateX(-2px)' },
      { transform: 'translateX(2px)' }, { transform: 'translateX(-1px)' }, { transform: 'translateX(0)' },
    ], { duration: 230 });
  }
  navigator.vibrate?.(35);
});

const finishedBook = new URLSearchParams(location.search).get('finish');
if (Object.hasOwn(workshopWorks, finishedBook)) {
  history.replaceState(null, '', location.pathname);
  opening.hidden = true;
  topBar.hidden = false;
  main.hidden = false;
  const author = Object.entries(guestAuthors).find(([, profile]) => profile.books.includes(finishedBook))?.[0] || 'chekhov';
  if (author === 'chekhov') {
    selectAuthor(author);
    workshop.finishStandalone(finishedBook);
  } else resetSession();
}

document.querySelector('.key-score').onclick=()=>{
  if(scene.dataset.phase==='dawn')musicInfo.click();
  else document.querySelector('#opening-score').click();
};
const ribbonLink=document.querySelector('.continue-book');
const bookmarkKey='svecha-violin-ribbon-2';
document.querySelectorAll('.to-start').forEach(button=>button.onclick=()=>location.assign('./'));
document.querySelector('#graphic-reader').addEventListener('close',updateRibbon);
function updateRibbon(){
  try{ribbonLink.hidden=!localStorage.getItem(bookmarkKey);}catch{ribbonLink.hidden=true;}
}
function openAtShelf(role){
  start('promenade','chekhov');
  opening.dataset.guestRole=role==='female'?'female':'male';
  metAuthor=true;
  coast.resumeShelf();
  walk(true);
}
updateRibbon();
ribbonLink.onclick=()=>{
  const data=JSON.parse(localStorage.getItem(bookmarkKey)||'{}');
  openAtShelf(data.role);
  const easy=document.querySelector('[data-level][value=easy]');
  if(!easy.checked)easy.click();
  document.querySelector('#graphic-reader').setAttribute('data-resume','');
  workshop.chooseBook('violin');
};
function alternativeEnding(){
  const role=opening.dataset.guestRole==='female'?'female':'male';
  const key='fail-'+role;
  try{sessionStorage.removeItem('svecha-lamplight-place-'+role);localStorage.removeItem(bookmarkKey);}catch{}
  const dialog=document.createElement('dialog');
  dialog.className='alternate';
  dialog.innerHTML='<small>Рассказ с продолжением</small><p></p><button class="again">Попробовать ещё раз</button> <button class="return">В кабинет</button> <button class="hush" aria-label="Звук"></button>';
  dialog.querySelector('p').textContent='— '+nightLines[key];
  const hush=dialog.querySelector('.hush');
  const label=()=>hush.textContent=settings.readingAudio().enabled?'Выключить звук':'Включить звук';
  hush.onclick=()=>{document.querySelector('#sound').click();label();};
  label();
  document.body.append(dialog);
  dialog.showModal();
  void sound.start().then(()=>{if(dialog.open)sound.readSessionLine(key);});
  dialog.onclose=()=>{dialog.remove();sound.stopReading();};
  dialog.querySelector('.again').onclick=()=>{dialog.close();workshop.chooseBook('violin');};
  dialog.querySelector('.return').onclick=()=>dialog.close();
}
const params=new URLSearchParams(location.search);
if(params.get('ending')==='author'){
  openAtShelf(params.get('role'));history.replaceState(null,'',location.pathname);alternativeEnding();
}
