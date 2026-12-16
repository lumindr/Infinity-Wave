(() => {
  'use strict';

  const STORE = 'infinity-wave-v1';
  const I18N = window.InfinityWaveI18n;
  const WORLD = { width: 900, height: 500 };
  const FRAME_LIMITS = [60, 120, 144, 240, 360, 0];
  const PHYSICS_STEP = 1 / 120;
  const BASE_WAVE_VELOCITY = 170.5;
  const SPEED_PORTAL_TIERS = [1, 2, 3, 4];
  const SPEED_PORTAL_RATES = { 1: 1.000, 2: 1.243, 3: 1.502, 4: 1.849 };
  const GAME_MODES = {
    normal: { recordKey: 'bestDistance', mini: false, speedTier: 1 },
    hard: { recordKey: 'hardBestDistance', mini: true, speedTier: 4 },
  };
  const HARD_PASSAGE_SCALE = 1.2;
  const SPEED_PORTAL_WEIGHTS = [50, 30, 13, 7];
  const SPEED_PORTAL_COLORS = { 1: '#4A9BFF', 2: '#65E887', 3: '#F36BD9', 4: '#FF535D' };
  const PORTAL_HEIGHT_RATIO = .40;
  const PORTAL_PARTICLE_SIZE_SCALE = .5;
  const PORTAL_ART = {
    speed: { rimHeight: 83.5, halfWidth: 18 },
    // The dashed inner ring rotates inside the taller outer ring.
    mode: { rimHeight: 82.5, halfWidth: 37 },
  };
  const MAX_SPEED_MULTIPLIER = Math.max(...Object.values(SPEED_PORTAL_RATES));
  const DEATH_RESTART_DELAY_MS = 1000;
  const SKIN_ROTATION_LERP_SECONDS = .05;
  // Covers rapid direction changes across wide displays; collinear samples collapse.
  const TRAIL_INITIAL_CAPACITY = 4096;
  const PLAYER_RADIUS = 18;
  const PLAYER_ICON_WIDTH = 36;
  const ICON_OUTLINE_WIDTH = 2.8;
  const ICON_LINE_WIDTH = 2.6;
  const PLAYER_HITBOX_LOCAL = [[7, 8], [95, 35], [7, 62], [28, 35]];
  const ROUTE_CLEARANCE = PLAYER_RADIUS + 6;
  const TERRAIN_STYLES = ['open', 'zigzag', 'rise', 'fall', 'steps', 'asymmetric', 'arena', 'taper'];
  const SPIKE_BASE = 22;
  const SPIKE_HEIGHT_RATIO = Math.sqrt(3) / 2;
  const SAW_TEETH = Array.from({ length: 24 }, (_, point) => {
    const tooth = Math.floor(point / 3), corner = point % 3;
    const angle = (tooth + [0, .37, .66][corner]) * Math.PI / 4;
    const radius = corner === 0 ? .72 : 1;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  const PALETTE_HUES = [188, 205, 222, 245, 268, 292, 318, 342, 12, 38, 154];
  const BACKDROP_WIDTH = 960;
  const BACKDROP_BLEND_DISTANCE = 200;
  const MAP_BACKDROPS = [
    { start: 0, seed: 381, sky: ['#091B15', '#244435', '#122B21'], walls: ['#162B22', '#10251D', '#172F23'], accent: '#B6F18B', drift: -3, paint: paintForestBackdrop },
    { start: 5000, seed: 829, sky: ['#09182E', '#234269', '#101E3B'], walls: ['#182B48', '#111F38', '#172D4C'], accent: '#ABE6FF', drift: 11, paint: paintFrozenBackdrop },
    { start: 10000, seed: 1433, sky: ['#1D1118', '#43221F', '#71301E'], walls: ['#361E24', '#2E1619', '#3C2022'], accent: '#FFAD66', drift: -15, paint: paintInfernoBackdrop },
    { start: 20000, seed: 2249, sky: ['#100C24', '#231947', '#151231'], walls: ['#251D42', '#1B1736', '#261C46'], accent: '#B9B1FF', drift: 0, paint: paintVoidBackdrop },
  ];
  // The triangular arrowhead follows the shared hitbox. Skins only decorate its interior.
  const WAVE_ICON_BODY = PLAYER_HITBOX_LOCAL;
  const SKINS = [
    // 01 · Open fold
    { lines: [[[26, 23], [59, 35], [26, 47]]] },
    // 02 · Split rails
    { facets: [[[17, 16], [62, 32], [29, 26]], [[17, 54], [62, 38], [29, 44]]] },
    // 03 · Diagonal plate
    { facets: [[[26, 20], [39, 24], [54, 43], [42, 48]]], lines: [[[47, 26], [57, 29], [64, 38]]] },
    // 04 · Diamond core
    { facets: [[[41, 35], [52, 27], [72, 35], [52, 43]]], lines: [[[20, 20], [37, 31]], [[20, 50], [37, 39]]] },
    // 05 · Triple chevron
    { lines: [[[24, 23], [40, 35], [24, 47]], [[39, 27], [53, 35], [39, 43]], [[55, 30], [66, 35], [55, 40]]] },
    // 06 · Prism fold
    { facets: [[[27, 25], [80, 35], [45, 35]]], lines: [[[45, 35], [28, 48]], [[45, 35], [64, 40]]] },
    // 07 · Forked circuit
    { lines: [[[19, 19], [33, 27], [46, 27], [57, 35], [78, 35]], [[19, 51], [33, 43], [46, 43], [57, 35]]] },
    // 08 · Cut bolt
    { facets: [[[27, 22], [52, 29], [43, 33], [72, 36], [32, 48], [44, 38], [33, 36]]] },
    // 09 · Faceted mosaic
    { facets: [[[19, 19], [42, 26], [28, 29]], [[46, 29], [63, 32], [53, 37]], [[28, 42], [43, 39], [21, 50]], [[48, 41], [63, 38], [42, 47]]] },
    // 10 · Swept keel
    { facets: [[[24, 47], [48, 36], [82, 35], [58, 40], [28, 50]]], lines: [[[20, 20], [56, 31]], [[26, 26], [44, 32]]] },
    // 11 · Vented cockpit
    { facets: [[[48, 32], [68, 35], [48, 38], [54, 35]]], lines: [[[22, 20], [41, 28], [46, 35], [41, 42], [22, 50]], [[32, 30], [37, 35], [32, 40]], [[73, 35], [81, 35]]] },
    // 12 · Stepped inlay
    { facets: [[[28, 24], [46, 24], [46, 29], [57, 29], [57, 33], [74, 33], [74, 37], [57, 37], [57, 41], [46, 41], [46, 46], [28, 46], [28, 42], [40, 42], [40, 28], [28, 28]]], lines: [[[47, 35], [52, 35]]] },
    // 13 · Interlocking plates
    { facets: [[[25, 20], [55, 30], [45, 33], [74, 35], [53, 39], [58, 35], [33, 32]], [[24, 49], [43, 34], [50, 38], [36, 41], [39, 45]]], lines: [[[22, 26], [28, 28]], [[41, 48], [56, 43]]] },
    // 14 · Three-point lattice
    { facets: [[[30, 25], [43, 29], [33, 33]], [[33, 37], [43, 41], [30, 45]], [[62, 32], [74, 35], [62, 38]]], lines: [[[20, 20], [48, 29], [59, 35], [48, 41], [20, 50]], [[44, 35], [53, 35]], [[78, 35], [84, 35]]] },
    // 15 · Triangular machine core with armored wings
    {
      facets: [[[17, 16], [49, 26], [39, 29], [25, 24]], [[17, 54], [49, 44], [39, 41], [25, 46]], [[47, 31], [64, 35], [47, 39]]],
      lines: [[[41, 29], [41, 41], [70, 35], [41, 29]], [[32, 31], [36, 33], [36, 37], [32, 39]], [[20, 24], [30, 29]], [[20, 46], [30, 41]], [[75, 33], [83, 35], [75, 37]]],
    },
    // 16 · Inset directional blade with keyed rails
    {
      facets: [[[37, 30], [52, 30], [61, 33], [78, 35], [61, 37], [52, 40], [37, 40], [45, 35]], [[22, 19], [46, 26], [33, 26]], [[22, 51], [46, 44], [33, 44]]],
      lines: [[[23, 26], [30, 30], [36, 30]], [[23, 44], [30, 40], [36, 40]], [[30, 33], [36, 35], [30, 37]], [[48, 26], [59, 30], [65, 30]], [[48, 44], [59, 40], [65, 40]]],
    },
    // 17 · Angular flame with split embers
    {
      facets: [[[24, 23], [49, 31], [44, 26], [68, 33], [82, 35], [61, 38], [51, 45], [54, 39], [31, 46], [38, 38], [32, 34], [43, 35]], [[18, 18], [28, 21], [22, 22]], [[20, 50], [29, 47], [25, 51]]],
      lines: [[[29, 28], [37, 31]], [[34, 49], [43, 46]], [[64, 40], [73, 37]]],
    },
  ];
  const NORMAL_ICON_COUNT = SKINS.length;
  const COLLECTOR_ICON_INDEX = NORMAL_ICON_COUNT;
  SKINS.push({
    facets: [[[18, 18], [44, 26], [30, 29]], [[18, 52], [44, 44], [30, 41]],
      [[45, 30], [53, 26], [60, 35], [53, 44], [45, 40], [50, 35]]],
    lines: [[[31, 25], [36, 32], [43, 35], [36, 38], [31, 45]],
      [[42, 28], [50, 23], [76, 35], [50, 47], [42, 42]], [[62, 31], [69, 35], [62, 39]],
      [[24, 23], [29, 26]], [[24, 47], [29, 44]], [[79, 35], [85, 35]]],
  });
  const ACHIEVEMENTS = [
    { id: 'first-flight', name: 'First Flight', metric: 'distance', target: 100, coins: 10 },
    { id: 'beginner', name: 'Beginner', metric: 'distance', target: 500, coins: 25 },
    { id: 'challenger', name: 'Challenger', metric: 'distance', target: 1000, coins: 50 },
    { id: 'wave-master', name: 'Wave Master', metric: 'distance', target: 2500, coins: 100 },
    { id: 'expert', name: 'Expert', metric: 'distance', target: 5000, coins: 250 },
    { id: 'beyond-infinity', name: 'Beyond Infinity', metric: 'distance', target: 10000, coins: 500 },
    { id: 'legendary', name: 'Legendary', metric: 'distance', target: 25000, coins: 1000 },
    { id: 'impossible', name: 'Impossible', metric: 'distance', target: 50000, coins: 2500 },
    { id: 'first-death', name: 'First Death', metric: 'deaths', target: 1, coins: 5 },
    { id: 'never-give-up', name: 'Never Give Up', metric: 'deaths', target: 100, coins: 50 },
    { id: 'determination', name: 'Determination', metric: 'deaths', target: 500, coins: 100 },
    { id: 'immortal-spirit', name: 'Immortal Spirit', metric: 'deaths', target: 1000, coins: 200 },
    { id: 'speed-demon', name: 'Speed Demon', metric: 'speed', target: 500, coins: 150 },
    { id: 'collector', name: 'Collector', metric: 'icons', target: NORMAL_ICON_COUNT, icon: COLLECTOR_ICON_INDEX },
  ];
  let waveIconBodyPath = null;
  const skinPathCache = [];
  const LEGACY_ICON_COLORS = [
    { id: 'snow', name: 'SNOW', color: '#FFFFFF', price: 0 },
    { id: 'ink', name: 'INK', color: '#151515', price: 0 },
    { id: 'cyan', name: 'CYAN', color: '#22D3EE', price: 3 },
    { id: 'violet', name: 'VIOLET', color: '#8B5CF6', price: 4 },
    { id: 'pink', name: 'PINK', color: '#F472B6', price: 5 },
    { id: 'lime', name: 'LIME', color: '#A3E635', price: 4 },
    { id: 'gold', name: 'GOLD', color: '#FACC15', price: 6 },
    { id: 'coral', name: 'CORAL', color: '#FB7185', price: 4 },
    { id: 'aqua', name: 'AQUA', color: '#2DD4BF', price: 5 },
  ];
  const LEGACY_TRAIL_COLORS = [
    { id: 'classic', name: 'WHITE', color: '#FFFFFF', price: 0 },
    { id: 'fine', name: 'CYAN', color: '#22D3EE', price: 3 },
    { id: 'dash', name: 'VIOLET', color: '#C4B5FD', price: 5 },
    { id: 'pulse', name: 'PINK', color: '#F9A8D4', price: 8 },
    { id: 'signal', name: 'GOLD', color: '#FDE047', price: 10 },
  ];
  const legacyIconByColor = new Map(LEGACY_ICON_COLORS.map(item => [item.color, item]));
  const legacyTrailByColor = new Map(LEGACY_TRAIL_COLORS.map(item => [item.color, item]));
  const COLOR_FAMILIES = [
    { family: 'red', shades: ['#FFF1F2', '#FFD1D6', '#FDA4AF', '#FB7185', '#FF4747', '#E92738', '#C91431', '#A30D2A', '#801A28', '#5E1922', '#361017'] },
    { family: 'orange', shades: ['#FFF3E5', '#FEDDB9', '#FDBA74', '#FF972B', '#FF790F', '#EB5D08', '#C7490A', '#A73F16', '#813A21', '#63341F', '#3C2014'] },
    { family: 'yellow', shades: ['#FFFBDD', '#FFF59C', '#FDE047', '#FFDA33', '#FACC15', '#EAB308', '#CD920A', '#AE730B', '#855C19', '#675123', '#3E331A'] },
    { family: 'green', shades: ['#F0FDD6', '#D8FAA2', '#BEF264', '#76EC38', '#A3E635', '#4CCA2B', '#35A72D', '#208131', '#246333', '#304F2C', '#18321D'] },
    { family: 'mint', shades: ['#DDFFF4', '#A7F3D0', '#6EE7B7', '#37E9BF', '#2DD4BF', '#16B8A6', '#079C8D', '#078477', '#226C63', '#28544D', '#193631'] },
    { family: 'blue', shades: ['#E0F2FF', '#A5DBFF', '#68BDFA', '#38A2FF', '#22D3EE', '#197EE9', '#2B59E9', '#2345C4', '#243796', '#242F66', '#182142'] },
    { family: 'purple', shades: ['#F4EAFE', '#E3CDFF', '#C4B5FD', '#AC83FF', '#8B5CF6', '#9333EA', '#7727D2', '#6420AA', '#502782', '#3E235C', '#2B173F'] },
    { family: 'pink', shades: ['#FFEAF6', '#FBCFE8', '#F9A8D4', '#FF81C6', '#F472B6', '#F33D9F', '#D51B83', '#AF176D', '#8A245B', '#632347', '#3D1A30'] },
    { family: 'gray', shades: ['#FFFFFF', '#F2F2F2', '#DDDDDD', '#C2C2C2', '#AAAAAA', '#909090', '#767676', '#5C5C5C', '#424242', '#292929', '#151515', '#000000'] },
  ].map(({ family, shades }) => ({
    family,
    items: shades.map((color, index) => {
      const legacyIcon = legacyIconByColor.get(color), legacyTrail = legacyTrailByColor.get(color);
      const price = index === 3 ? 0 : 2 + Math.floor(index / 3);
      return {
        id: legacyIcon?.id || color.slice(1).toLowerCase(),
        family, number: String(index + 1).padStart(2, '0'),
        color,
        iconPrice: legacyIcon?.price ?? price,
        trailPrice: legacyTrail?.price ?? price,
      };
    }),
  }));
  const COLOR_BY_ID = new Map(COLOR_FAMILIES.flatMap(family => family.items.map(item => [item.id, item])));
  const TRAIL_BY_ID = COLOR_BY_ID;
  const LEGACY_TRAIL_IDS = new Map(LEGACY_TRAIL_COLORS.map(legacy => [legacy.id, legacyIconByColor.get(legacy.color)?.id || legacy.color.slice(1).toLowerCase()]));
  const TRAIL_WIDTH = 4.5;
  const TRAIL_MITER_LIMIT = 3; // Keep the points on the steeper mini wave turns.
  const trailStroke = color => `fill="none" stroke="${color}" stroke-width="${TRAIL_WIDTH}" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="${TRAIL_MITER_LIMIT}"`;
  const defaults = {
    language: I18N.detectLanguage(),
    icon: 0,
    coins: 0,
    ownedIcons: Array.from({ length: 10 }, (_, i) => i),
    ownedColors: ['snow', 'ink'],
    mainColor: 'snow',
    secondaryColor: 'ink',
    ownedTrails: ['snow'],
    trailStyle: 'snow',
    controls: { riseKeys: ['w', 'arrowup'] },
    restartDelay: true,
    resumeCountdown: true,
    musicVolume: 35,
    sfxVolume: 65,
    fpsLimit: 60,
    showFps: false,
    showCps: false,
    showHitbox: false,
    decorations: true,
    noclip: false,
    bestDistance: 0,
    hardBestDistance: 0,
    achievementStats: { distance: 0, deaths: 0, speed: 0 },
    achievements: {},
  };
  const normalizeInputKey = (key, code = '') => {
    const value = String(key ?? '').toLowerCase();
    if (code === 'Space' || value === 'space' || value === 'spacebar') return ' ';
    return value;
  };
  const readSave = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (!saved) return structuredClone(defaults);
      const oldControls = saved.controls || {};
      const savedKeys = Array.isArray(oldControls.riseKeys) ? oldControls.riseKeys : [oldControls.rise ?? 'w', oldControls.up ?? 'arrowup'];
      const riseKeys = [...new Set(savedKeys.map(key => normalizeInputKey(key)).filter(key => key && key !== 'tab'))];
      const restored = { ...structuredClone(defaults), ...saved, controls: { riseKeys }, decorations: saved.decorations !== false,
        restartDelay: saved.restartDelay !== false, resumeCountdown: saved.resumeCountdown !== false };
      restored.language = I18N.resolveLanguage(saved.language) || defaults.language;
      restored.coins = Math.max(0, Math.floor(Number(restored.coins) || 0));
      restored.ownedIcons = [...new Set([...defaults.ownedIcons, ...(Array.isArray(saved.ownedIcons) ? saved.ownedIcons : [])])].filter(index => Number.isInteger(index) && index >= 0 && index < SKINS.length);
      restored.icon = Number.isInteger(restored.icon) && restored.icon >= 0 && restored.icon < SKINS.length && restored.ownedIcons.includes(restored.icon) ? restored.icon : 0;
      restored.ownedColors = [...new Set([...defaults.ownedColors, ...(Array.isArray(saved.ownedColors) ? saved.ownedColors : [])])].filter(id => COLOR_BY_ID.has(id));
      if (!restored.ownedColors.includes(restored.mainColor)) restored.mainColor = 'snow';
      if (!restored.ownedColors.includes(restored.secondaryColor)) restored.secondaryColor = 'ink';
      const migrateTrailId = id => LEGACY_TRAIL_IDS.get(id) ?? id;
      const savedTrails = Array.isArray(saved.ownedTrails) ? saved.ownedTrails.map(migrateTrailId) : [];
      restored.ownedTrails = [...new Set([...defaults.ownedTrails, ...savedTrails])].filter(id => TRAIL_BY_ID.has(id));
      restored.trailStyle = migrateTrailId(restored.trailStyle);
      if (!restored.ownedTrails.includes(restored.trailStyle)) restored.trailStyle = defaults.trailStyle;
      if (!FRAME_LIMITS.includes(Number(restored.fpsLimit))) restored.fpsLimit = defaults.fpsLimit;
      restored.fpsLimit = Number(restored.fpsLimit);
      const count = value => Number.isFinite(Number(value)) ? Math.max(0, Math.floor(Number(value))) : 0;
      restored.hardBestDistance = count(saved.hardBestDistance);
      restored.achievementStats = Object.fromEntries(['distance', 'deaths', 'speed']
        .map(key => [key, count(saved.achievementStats?.[key])]));
      restored.achievements = Object.fromEntries(ACHIEVEMENTS.map(item => {
        const state = saved.achievements?.[item.id];
        const progress = Math.min(item.target, count(state?.progress));
        const claimed = state?.claimed === true;
        return [item.id, { progress, unlocked: claimed || state?.unlocked === true || progress >= item.target, claimed }];
      }));
      if (restored.achievements.collector.claimed && !restored.ownedIcons.includes(COLLECTOR_ICON_INDEX)) {
        restored.ownedIcons.push(COLLECTOR_ICON_INDEX);
      }
      return restored;
    } catch { return structuredClone(defaults); }
  };
  let save = readSave();
  const t = (key, params) => I18N.translate(save.language, key, params);
  const achievementName = item => t(`achievement.${item.id}`);
  const colorName = item => t('colorName', { family: t(`color.${item.family}`), number: item.number });
  document.documentElement.lang = save.language;
  const persist = () => {
    localStorage.setItem(STORE, JSON.stringify(save));
    achievementsDirty = false;
  };
  const app = document.querySelector('#app');
  let settingsTab = 'keys';
  let currentView = 'home';
  let selectedGameMode = 'normal';
  let game = null;
  let menuHue = 205;
  let audioContext = null;
  let keyBindingListener = null;
  let backgroundGeometryCache = null;
  const backdropTiles = new Map();
  const achievementToastQueue = [];
  const claimingAchievements = new Set();
  let activeAchievementToast = null;
  let achievementToastTimer = null;
  let achievementsDirty = false;
  const consumedShortcuts = new Set();
  const obstaclePool = [];
  const effectPool = [];
  let obstaclePoolReuses = 0, effectPoolReuses = 0;

  const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const randomHue = () => PALETTE_HUES[Math.floor(Math.random() * PALETTE_HUES.length)];
  const setHue = hue => { app.style.setProperty('--hue', hue); };
  const button = (label, action, kind = '') => `<button class="arcade-button ${kind}" data-action="${action}">${label}</button>`;
  const colorValue = id => COLOR_BY_ID.get(id)?.color || '#FFFFFF';
  const coinIconMarkup = () => '<svg class="coin-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14.8 8.2c-.5-.8-1.5-1.2-2.7-1.2-1.7 0-2.8.8-2.8 2s1.1 1.8 2.8 2.1 2.8.8 2.8 2.1-1.2 2.1-3 2.1c-1.2 0-2.3-.4-3-1.2M12 5.8v12.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

  function playSfx(kind) {
    if (!save.sfxVolume) return;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!audioContext) audioContext = new Audio();
      if (audioContext.state === 'suspended') audioContext.resume();
      const uiHover = kind === 'ui-hover', uiClick = kind === 'ui-click', uiSound = uiHover || uiClick;
      const duration = uiHover ? .07 : uiClick ? .12 : kind === 'record' ? .72 : .34;
      const volume = uiHover ? .035 : uiClick ? .065 : .12;
      const now = audioContext.currentTime, master = audioContext.createGain();
      master.gain.setValueAtTime(save.sfxVolume / 100 * volume, now);
      master.gain.exponentialRampToValueAtTime(.001, now + duration);
      master.connect(audioContext.destination);
      const notes = uiHover ? [[740, 0]] : uiClick ? [[520, 0], [780, .035]] : kind === 'record' ? [[660, 0], [880, .12], [1108, .24]] : [[280, 0], [150, .08], [62, .17]];
      for (const [frequency, delay] of notes) {
        const oscillator = audioContext.createOscillator(), gain = audioContext.createGain(), start = now + delay;
        oscillator.type = kind === 'record' || uiSound ? 'triangle' : 'sawtooth';
        oscillator.frequency.setValueAtTime(frequency, start);
        if (!kind.startsWith('ui-') && kind !== 'record') oscillator.frequency.exponentialRampToValueAtTime(Math.max(35, frequency * .42), start + .2);
        gain.gain.setValueAtTime(uiHover ? .18 : uiClick ? .34 : .7, start); gain.gain.exponentialRampToValueAtTime(.001, start + (uiHover ? .065 : uiClick ? .1 : kind === 'record' ? .38 : .23));
        oscillator.connect(gain); gain.connect(master); oscillator.start(start); oscillator.stop(start + (uiHover ? .075 : uiClick ? .11 : kind === 'record' ? .4 : .25));
      }
    } catch { /* Audio is optional; gameplay remains available when browser audio is blocked. */ }
  }

  function svgPoints(points) {
    return points.map(point => point.join(',')).join(' ');
  }

  function iconDecorationMarkup(index) {
    const skin = SKINS[index] || SKINS[0];
    return {
      facets: (skin.facets || []).map(facet => `<polygon points="${svgPoints(facet)}"/>`).join(''),
      lines: (skin.lines || []).map(line => `<polyline points="${svgPoints(line)}"/>`).join(''),
    };
  }

  function iconMarkup(index, mainColor = save.mainColor, secondaryColor = save.secondaryColor) {
    const secondary = colorValue(secondaryColor);
    const { facets, lines } = iconDecorationMarkup(index);
    return `<svg class="icon-art" viewBox="0 0 100 70" role="img" aria-label="${t('iconNumber', { number: String(index + 1).padStart(2, '0') })}">
      <polygon points="${svgPoints(WAVE_ICON_BODY)}" fill="${colorValue(mainColor)}" stroke="${secondary}" stroke-width="${ICON_OUTLINE_WIDTH}" stroke-linejoin="miter" stroke-miterlimit="4"/>
      <g fill="${secondary}">${facets}</g>
      <g fill="none" stroke="${secondary}" stroke-width="${ICON_LINE_WIDTH}" stroke-linejoin="miter" stroke-miterlimit="4" stroke-linecap="butt">${lines}</g>
    </svg>`;
  }

  function trophyMarkup(className = '') {
    return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10v6a5 5 0 0 1-10 0V3Zm0 2H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5M12 14v5m-5 2h10m-8-2h6"/></svg>`;
  }

  function syncAchievements(notify = false) {
    save.achievementStats.distance = Math.max(save.achievementStats.distance, Math.floor(Number(save.bestDistance) || 0), save.hardBestDistance);
    const normalIcons = save.ownedIcons.filter(index => index < NORMAL_ICON_COUNT).length;
    const unlocked = [];
    for (const item of ACHIEVEMENTS) {
      const state = save.achievements[item.id] || (save.achievements[item.id] = { progress: 0, unlocked: false, claimed: false });
      const value = item.metric === 'icons' ? normalIcons : save.achievementStats[item.metric];
      const progress = Math.min(item.target, Math.max(state.progress, value));
      if (state.progress !== progress) {
        state.progress = progress;
        achievementsDirty = true;
      }
      if (!state.unlocked && progress >= item.target) {
        state.unlocked = true;
        unlocked.push(item.id);
        achievementsDirty = true;
        if (notify) achievementToastQueue.push(item);
      }
    }
    if (notify) showNextAchievementToast();
    return unlocked;
  }

  function showNextAchievementToast() {
    if (activeAchievementToast || !achievementToastQueue.length) return;
    const item = achievementToastQueue.shift();
    const element = document.createElement('aside');
    element.className = 'achievement-toast';
    element.setAttribute('role', 'status');
    element.setAttribute('aria-live', 'polite');
    element.innerHTML = `${trophyMarkup()}<div><small>${t('achievementUnlocked')}</small><strong>${achievementName(item)}</strong></div>`;
    document.body.append(element);
    activeAchievementToast = { id: item.id, element };
    achievementToastTimer = setTimeout(() => {
      element.remove();
      activeAchievementToast = null;
      achievementToastTimer = null;
      showNextAchievementToast();
    }, 3000);
  }

  function cancelRunAchievementToasts(ids) {
    for (let i = achievementToastQueue.length - 1; i >= 0; i--) {
      if (ids.includes(achievementToastQueue[i].id)) achievementToastQueue.splice(i, 1);
    }
    if (activeAchievementToast && ids.includes(activeAchievementToast.id)) {
      clearTimeout(achievementToastTimer);
      activeAchievementToast.element.remove();
      activeAchievementToast = null;
      achievementToastTimer = null;
      showNextAchievementToast();
    }
  }

  function captureRunAchievements() {
    if (!game || game.noclip || game.noclipUsed) return;
    const distance = Math.floor(game.distance / 10);
    const speedDistance = game.speedTier === 4 && game.achievementSpeedStart !== null
      ? Math.floor((game.distance - game.achievementSpeedStart) / 10) : 0;
    if (distance === game.achievementDistanceMarker && speedDistance === game.achievementSpeedMarker) return;
    game.achievementDistanceMarker = distance;
    game.achievementSpeedMarker = speedDistance;
    save.achievementStats.distance = Math.max(save.achievementStats.distance, distance);
    save.achievementStats.speed = Math.max(save.achievementStats.speed, speedDistance);
    const unlocked = syncAchievements(true);
    game.achievementUnlocks.push(...unlocked);
    if (achievementsDirty && (unlocked.length || game.worldTime - game.achievementSavedAt >= 1)) {
      persist();
      game.achievementSavedAt = game.worldTime;
    }
  }

  function invalidateRunAchievements() {
    if (!game?.achievementBaseline) return;
    save.achievementStats = structuredClone(game.achievementBaseline.stats);
    save.achievements = structuredClone(game.achievementBaseline.states);
    cancelRunAchievementToasts(game.achievementUnlocks);
    game.achievementUnlocks.length = 0;
    game.achievementSpeedStart = null;
    achievementsDirty = true;
  }

  function achievementCondition(item) {
    if (item.metric === 'distance') return t('distanceCondition', { count: item.target.toLocaleString() });
    if (item.metric === 'deaths') return item.target === 1 ? t('firstDeathCondition') : t('deathsCondition', { count: item.target.toLocaleString() });
    return item.metric === 'speed' ? t('speedCondition') : t('collectorCondition', { count: NORMAL_ICON_COUNT });
  }

  function achievementIcon(item) {
    if (item.metric === 'icons') return iconMarkup(COLLECTOR_ICON_INDEX);
    const paths = item.metric === 'deaths'
      ? '<path d="m4 4 16 16M20 4 4 20M8 4h8M8 20h8"/>'
      : item.metric === 'speed' ? '<path d="m3 5 6 7-6 7m6-14 6 7-6 7m6-14 6 7-6 7"/>'
      : '<path d="m3 15 6-6 5 5 7-9m-6 0h6v6"/>';
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  }

  function achievementAction(item) {
    const state = save.achievements[item.id];
    if (state.claimed) return `<span class="achievement-claimed">✓ ${t('claimed')}</span>`;
    if (state.unlocked) return `<button class="arcade-button achievement-claim" data-action="claim-achievement" data-achievement="${item.id}">${t('claim')}</button>`;
    return `<span class="achievement-locked">${t('inProgress')}</span>`;
  }

  function achievementCard(item) {
    const state = save.achievements[item.id];
    const unit = item.metric === 'distance' || item.metric === 'speed' ? 'm' : t(item.metric === 'deaths' ? 'deathUnit' : 'iconUnit');
    return `<article class="achievement-card ${state.unlocked ? 'unlocked' : ''}" data-achievement-card="${item.id}">
      <div class="achievement-icon">${achievementIcon(item)}</div>
      <div class="achievement-info"><h2>${state.unlocked ? `<span class="achievement-check" aria-label="${t('unlocked')}">✓</span>` : ''}${achievementName(item)}</h2>
        <p>${achievementCondition(item)}</p>
        <div class="achievement-progress"><progress value="${state.progress}" max="${item.target}" aria-label="${t('achievementProgress', { name: achievementName(item) })}"></progress><span>${state.progress.toLocaleString()} / ${item.target.toLocaleString()}${unit}</span></div>
      </div>
      <div class="achievement-reward"><span>${item.coins ? `${coinIconMarkup()}${t('coins', { count: item.coins.toLocaleString() })}` : t('limitedIcon')}</span><div class="achievement-action">${achievementAction(item)}</div></div>
    </article>`;
  }

  function showAchievements() {
    cancelKeyBinding();
    stopGame();
    currentView = 'achievements';
    syncAchievements();
    if (achievementsDirty) persist();
    const completed = ACHIEVEMENTS.filter(item => save.achievements[item.id].unlocked).length;
    shell(`<section class="page achievements-page">
      <button class="arcade-button back-button" data-action="home" aria-label="${t('back')}">←</button>
      <h1 class="screen-title">${t('achievements')}</h1>
      <div class="achievement-overview"><span>${trophyMarkup()}<strong>${completed} / ${ACHIEVEMENTS.length}</strong> ${t('completed')}</span><span>${Math.round(completed / ACHIEVEMENTS.length * 100)}%</span>
        <progress value="${completed}" max="${ACHIEVEMENTS.length}" aria-label="${t('totalProgress')}"></progress></div>
      <div class="achievement-balance" aria-label="${t('coinsLabel')}">${coinIconMarkup()}<strong id="achievement-coins">${save.coins.toLocaleString()}</strong></div>
      <div class="achievement-list" tabindex="0" aria-label="${t('achievementList')}">${ACHIEVEMENTS.map(achievementCard).join('')}</div>
      <p class="achievement-feedback" id="achievement-feedback" role="status"></p>
    </section>`);
  }

  async function claimAchievement(id) {
    const item = ACHIEVEMENTS.find(candidate => candidate.id === id);
    if (!item || claimingAchievements.has(id)) return;
    claimingAchievements.add(id);
    const button = app.querySelector(`[data-achievement="${id}"]`);
    if (button) button.disabled = true;
    try {
      const claim = () => {
        // Reload inside the lock so another tab's claim cannot be paid again.
        save = readSave();
        syncAchievements();
        const state = save.achievements[id];
        if (!state.unlocked || state.claimed) return;
        const previous = structuredClone(save);
        state.claimed = true;
        if (item.coins) save.coins += item.coins;
        else if (!save.ownedIcons.includes(item.icon)) save.ownedIcons.push(item.icon);
        try { persist(); }
        catch (error) { save = previous; throw error; }
      };
      if (typeof navigator !== 'undefined' && navigator.locks?.request) {
        await navigator.locks.request(`${STORE}-achievement-claim`, claim);
      } else claim();
      if (currentView === 'achievements') {
        const card = app.querySelector(`[data-achievement-card="${id}"]`);
        if (card) card.querySelector('.achievement-action').innerHTML = achievementAction(item);
        app.querySelector('#achievement-coins').textContent = save.coins.toLocaleString();
        app.querySelector('#achievement-feedback').textContent = save.achievements[id].claimed
          ? (item.coins ? t('coinClaimed', { count: item.coins.toLocaleString() }) : t('iconClaimed')) : '';
      }
    } catch {
      const feedback = app.querySelector('#achievement-feedback');
      if (feedback) feedback.textContent = t('claimFailed');
      if (button?.isConnected) button.disabled = false;
    } finally {
      claimingAchievements.delete(id);
    }
  }

  function particleField() {
    return `<div class="particle-field" aria-hidden="true">${Array.from({ length: 28 }, () => `<i class="menu-particle" style="--x:${Math.random() * 100}%;--y:${Math.random() * 100}%;--size:${1 + Math.random() * 2}px;--duration:${8 + Math.random() * 15}s;--delay:-${Math.random() * 18}s"></i>`).join('')}</div>`;
  }

  function menuBackdrop() {
    return `<div class="menu-backdrop" aria-hidden="true"><svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice"><path class="menu-wave-line wave-back" d="M-40 410 C140 290 250 530 430 410 S710 290 900 410 1130 530 1240 390"/><path class="menu-wave-line wave-front" d="M-40 470 C150 350 270 590 450 470 S730 350 920 470 1140 570 1240 450"/><path class="menu-geo geo-one" d="M140 160l34-20 34 20v40l-34 20-34-20zM1040 140l42 42-42 42-42-42zM810 560l28-48 28 48z"/><path class="menu-geo geo-two" d="M310 560l24-14 24 14v28l-24 14-24-14zM1010 340h64v4h-64zM100 330h44v4h-44z"/></svg><div class="menu-runner-course"><i class="menu-hazard hazard-block"></i><i class="menu-hazard hazard-spike"></i><i class="menu-hazard hazard-block second"></i><span class="menu-runner">${iconMarkup(save.icon)}</span></div></div>`;
  }

  function shell(markup, ambient = true) {
    const effects = ambient && save.decorations ? `${menuBackdrop()}${particleField()}` : '';
    app.innerHTML = `${effects}${markup}`;
  }

  function animateBestCounter(element, target) {
    if (!element) return;
    const animation = {};
    element.bestCounterAnimation = animation;
    const value = Math.max(0, Math.floor(Number(target) || 0));
    if (!value || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { element.textContent = String(value); return; }
    const started = performance.now(), duration = 900;
    const tick = now => {
      if (element.bestCounterAnimation !== animation) return;
      if (typeof element.isConnected === 'boolean' && !element.isConnected) return;
      const progress = Math.min(1, (now - started) / duration), eased = 1 - (1 - progress) ** 3;
      element.textContent = String(Math.floor(value * eased));
      if (progress < 1) requestAnimationFrame(tick);
    };
    element.textContent = '0'; requestAnimationFrame(tick);
  }

  function syncFullscreenButton() {
    const toggle = app.querySelector('.home-fullscreen-toggle');
    if (!toggle) return;
    const active = Boolean(document.fullscreenElement);
    const label = t(active ? 'fullscreenExit' : 'fullscreenEnter');
    const corners = active ? 'M4 9h5V4 M20 9h-5V4 M4 15h5v5 M20 15h-5v5' : 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5';
    toggle.setAttribute('aria-pressed', String(active));
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    toggle.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${corners}"/></svg>`;
  }

  function bestForMode(mode) {
    return save[GAME_MODES[mode].recordKey];
  }

  function selectGameMode(mode) {
    if (currentView !== 'home' || !Object.hasOwn(GAME_MODES, mode)) return;
    selectedGameMode = mode;
    for (const button of app.querySelectorAll('[data-game-mode]')) {
      button.setAttribute('aria-pressed', String(button.dataset.gameMode === mode));
    }
    app.querySelector('#home-mode-detail').textContent = mode === 'hard'
      ? t('hardDescription') : t('endless');
    animateBestCounter(app.querySelector('#home-best-value'), bestForMode(mode));
  }

  function showHome() {
    cancelKeyBinding();
    stopGame(); currentView = 'home'; menuHue = randomHue(); setHue(menuHue);
    shell(`<section class="page home-page">
      <h1 class="game-title" aria-label="Infinity Wave"><span class="logo-mark" aria-hidden="true">∞</span><span class="logo-copy"><span>INFINITY</span><strong>WAVE</strong></span></h1>
      <div class="home-coin-balance" aria-label="${t('balance', { count: save.coins })}">${coinIconMarkup()}<span>${save.coins}</span></div>
      <section class="home-play-panel" aria-label="${t('endless')}">
        <div class="home-mode-selector" role="group" aria-label="${t('modeSelect')}">
          <button class="home-mode-button" data-action="select-game-mode" data-game-mode="normal" aria-pressed="${selectedGameMode === 'normal'}">${t('normalMode')}</button>
          <button class="home-mode-button" data-action="select-game-mode" data-game-mode="hard" aria-pressed="${selectedGameMode === 'hard'}">${t('hardMode')}</button>
        </div>
        <div class="home-mode-detail" id="home-mode-detail">${selectedGameMode === 'hard' ? t('hardDescription') : t('endless')}</div>
        <div class="home-best"><span>${t('highscore')}</span><strong><span id="home-best-value">${bestForMode(selectedGameMode)}</span><small>m</small></strong></div>
        <div class="home-action-row">
          ${button(`<span class="start-glyph">▶</span> ${t('start')}`, 'infinite', 'start-button')}
          <div class="home-noclip-panel"><strong>${t('noclip')}</strong><button class="noclip-toggle ${save.noclip ? 'active' : ''}" data-action="toggle-noclip" aria-pressed="${save.noclip}"><span class="noclip-knob"></span><span>${t(save.noclip ? 'on' : 'off')}</span></button></div>
        </div>
        <div class="home-start-hint">${t('startHint')}</div>
      </section>
      <p class="home-tagline">${t('tagline')}</p>
      <nav class="home-footer">${button(`<span class="footer-icon skin-footer-icon">${iconMarkup(save.icon)}</span><span>${t('skin')}</span>`, 'icons', 'footer-button skin-footer-button')}${button(`${trophyMarkup('footer-icon')}<span>${t('achievements')}</span>`, 'achievements', 'footer-button achievement-footer-button')}${button(`<svg class="footer-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 14 5l2.4-.2.9 2.2 2 1.3-.6 2.4.6 2.4-2 1.3-.9 2.2L14 16.4 12 18l-2-1.6-2.4.2-.9-2.2-2-1.3.6-2.4-.6-2.4 2-1.3.9-2.2L10 5z"/><circle cx="12" cy="10.8" r="3.1"/></svg><span>${t('settings')}</span>`, 'settings', 'footer-button')}</nav>
      <button class="arcade-button home-fullscreen-toggle" type="button" data-action="toggle-fullscreen"></button>
    </section>`);
    syncFullscreenButton();
    animateBestCounter(app.querySelector('#home-best-value'), bestForMode(selectedGameMode));
  }

  function showIcons(initialCategory = 'ICON', initialTarget = 'main') {
    cancelKeyBinding();
    stopGame(); currentView = 'icons'; setHue(menuHue);
    let category = initialCategory, colorTarget = initialTarget, previewColor = null;
    let previewIcon = save.icon;
    const iconPrice = index => index < 10 ? 0 : [10, 50, 100, 150][index - 10] ?? ({ 14: 500, 15: 350, 16: 250 }[index] || 150);
    const iconNumber = index => String(index + 1).padStart(2, '0');
    const lockMarkup = '<svg class="shop-lock" viewBox="0 0 20 20" aria-hidden="true"><rect x="3.5" y="8" width="13" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6.5 8V5.8a3.5 3.5 0 0 1 7 0V8" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
    const colorKey = () => category === 'TRAIL' ? 'trailStyle' : colorTarget === 'main' ? 'mainColor' : 'secondaryColor';
    const colorOwners = () => category === 'TRAIL' ? save.ownedTrails : save.ownedColors;
    const colorPrice = item => category === 'TRAIL' ? item.trailPrice : item.iconPrice;
    const colorDescription = (item, locked) => `${colorName(item)} ${item.color}${locked ? ` · ${t('coins', { count: colorPrice(item) })}` : ''}`;

    shell(`<section class="page skin-page customization-page">
      <button class="arcade-button back-button" data-action="home" aria-label="${t('back')}">←</button>
      <h1 class="screen-title">${t('customize')}</h1>
      <nav class="custom-categories" aria-label="${t('categories')}">
        <button class="custom-category" data-custom-category="ICON">${t('icon')}</button>
        <button class="custom-category" data-custom-category="COLOR">${t('color')}</button>
        <button class="custom-category" data-custom-category="TRAIL">${t('trail')}</button>
      </nav>
      <div class="custom-coin-balance" aria-label="${t('balance', { count: save.coins })}">${coinIconMarkup()}<span>${save.coins}</span></div>
      <div class="skin-layout custom-layout">
        <section class="skin-preview-panel">
          <div class="skin-preview-scene"><div class="skin-preview-trail" aria-hidden="true"><svg viewBox="0 0 500 160"><polyline points="0,122 92,122 176,38 260,122 332,50 404,122 500,122" ${trailStroke(colorValue(save.trailStyle))}/></svg></div><div class="skin-preview-icon" id="icon-preview">${iconMarkup(save.icon)}</div></div>
          <div class="color-targets" aria-label="${t('colorTargets')}" hidden><button class="color-target" data-color-target="main">${t('main')}</button><button class="color-target" data-color-target="secondary">${t('secondary')}</button></div>
          <h2 class="skin-name" id="skin-name"></h2>
          <div class="custom-feedback" id="custom-feedback" aria-live="polite"></div>
        </section>
        <section class="skin-picker"></section>
      </div>
    </section>`);

    const page = app.querySelector('.customization-page');
    const picker = page.querySelector('.skin-picker');
    const categories = page.querySelectorAll('[data-custom-category]');
    const targets = page.querySelectorAll('[data-color-target]');
    const targetControls = page.querySelector('.color-targets');
    const preview = page.querySelector('#icon-preview .icon-art');
    const [previewBody, previewFacets, previewLines] = preview.children;
    const trail = page.querySelector('.skin-preview-trail polyline');
    const name = page.querySelector('#skin-name');
    const feedback = page.querySelector('#custom-feedback');
    const balance = page.querySelector('.custom-coin-balance');
    const balanceNumber = balance.querySelector('span');

    const setAttribute = (element, key, value) => {
      if (element.getAttribute(key) !== value) element.setAttribute(key, value);
    };
    const setText = (element, value) => {
      if (element.textContent !== value) element.textContent = value;
    };
    function purchase(price) {
      if (save.coins < price) return false;
      if (price) {
        save.coins -= price;
        setText(balanceNumber, String(save.coins));
        setAttribute(balance, 'aria-label', t('balance', { count: save.coins }));
      }
      return true;
    }
    function updatePreview() {
      const key = colorKey();
      const main = colorValue(key === 'mainColor' && previewColor ? previewColor : save.mainColor);
      const secondary = colorValue(key === 'secondaryColor' && previewColor ? previewColor : save.secondaryColor);
      setAttribute(previewBody, 'fill', main);
      setAttribute(previewBody, 'stroke', secondary);
      setAttribute(previewFacets, 'fill', secondary);
      setAttribute(previewLines, 'stroke', secondary);
      setAttribute(trail, 'stroke', colorValue(key === 'trailStyle' && previewColor ? previewColor : save.trailStyle));
      if (previewIcon !== save.icon) {
        const { facets, lines } = iconDecorationMarkup(save.icon);
        previewFacets.innerHTML = facets;
        previewLines.innerHTML = lines;
        setAttribute(preview, 'aria-label', t('iconNumber', { number: iconNumber(save.icon) }));
        previewIcon = save.icon;
      }
      if (category === 'ICON') {
        setText(name, t('iconNumber', { number: iconNumber(save.icon) }));
      } else {
        const selection = COLOR_BY_ID.get(previewColor || save[key]);
        const targetName = t(key === 'trailStyle' ? 'trail' : key === 'mainColor' ? 'main' : 'secondary');
        setText(name, `${targetName} · ${colorName(selection)}`);
      }
      setText(feedback, previewColor ? t('previewInsufficient') : '');
    }
    function updateSelection(button, previousValue, dataKey) {
      const previous = picker.querySelector(`[${dataKey}="${previousValue}"]`);
      if (previous && previous !== button) {
        previous.setAttribute('aria-pressed', 'false');
        previous.classList.remove('selected');
      }
      setAttribute(button, 'aria-pressed', 'true');
      if (dataKey === 'data-shop-icon') button.classList.add('selected');
    }
    function updateTabs() {
      for (const tab of categories) {
        const active = tab.dataset.customCategory === category;
        tab.classList.toggle('active', active);
        setAttribute(tab, 'aria-pressed', String(active));
      }
      for (const target of targets) {
        const active = target.dataset.colorTarget === colorTarget;
        target.classList.toggle('active', active);
        setAttribute(target, 'aria-pressed', String(active));
      }
    }
    function populatePicker() {
      const paletteView = category !== 'ICON';
      page.classList.toggle('palette-view', paletteView);
      picker.classList.toggle('palette-picker', paletteView);
      targetControls.hidden = category !== 'COLOR';
      if (paletteView) {
        const ownership = colorOwners(), selected = save[colorKey()];
        const families = COLOR_FAMILIES.map(({ family, items }) => {
          const label = t(`color.${family}`);
          const swatches = items.map(item => {
            const price = colorPrice(item), locked = price > 0 && !ownership.includes(item.id);
            const description = colorDescription(item, locked);
            return `<button class="palette-swatch" data-palette-color="${item.id}" style="--swatch:${item.color}" title="${description}" aria-label="${description}" aria-pressed="${selected === item.id}">${locked ? `<span class="palette-price" aria-hidden="true">${price}</span>` : ''}</button>`;
          }).join('');
          return `<section class="palette-family" aria-label="${label}"><h3>${label}</h3><div class="palette-swatches">${swatches}</div></section>`;
        }).join('');
        picker.innerHTML = `<div class="color-palette" aria-label="${t('colorPalette', { target: t(category === 'TRAIL' ? 'trail' : 'icon') })}">${families}</div>`;
      } else {
        const cards = SKINS.map((_, index) => {
          const owned = save.ownedIcons.includes(index), selected = save.icon === index, price = iconPrice(index);
          const limited = index === COLLECTOR_ICON_INDEX;
          const number = iconNumber(index);
          return `<button class="shop-card shop-card-icon ${selected ? 'selected' : ''} ${owned ? '' : 'locked'}" data-shop-icon="${index}" aria-label="${t('iconNumber', { number })} ${owned ? t('owned') : limited ? t('collectorReward') : t('coins', { count: price })}" aria-pressed="${selected}">
            <span class="icon-selection-check" aria-hidden="true">✓</span>
            ${iconMarkup(index)}<strong>#${number}</strong>
            ${owned ? `<span class="shop-owned">${t('owned')}</span>` : limited ? `<span class="shop-price">${achievementName(ACHIEVEMENTS.find(item => item.id === 'collector'))}</span>` : `<span class="shop-price">${lockMarkup}${price} ${coinIconMarkup()}</span>`}
          </button>`;
        }).join('');
        picker.innerHTML = `<div class="custom-item-grid" aria-label="${t('items')}">${cards}</div>`;
      }
      picker.scrollTop = 0;
      updateTabs();
      updatePreview();
    }

    for (const tab of categories) tab.addEventListener('click', () => {
      if (category === tab.dataset.customCategory) return;
      category = tab.dataset.customCategory;
      previewColor = null;
      populatePicker();
    });
    for (const target of targets) target.addEventListener('click', () => {
      if (colorTarget === target.dataset.colorTarget) return;
      const previous = save[colorKey()];
      colorTarget = target.dataset.colorTarget;
      previewColor = null;
      const selected = picker.querySelector(`[data-palette-color="${save[colorKey()]}"]`);
      updateSelection(selected, previous, 'data-palette-color');
      updateTabs();
      updatePreview();
    });
    picker.addEventListener('click', event => {
      const iconButton = event.target.closest('[data-shop-icon]');
      if (iconButton) {
        const index = Number(iconButton.dataset.shopIcon);
        if (save.icon === index) {
          setText(feedback, '');
          return;
        }
        if (!save.ownedIcons.includes(index)) {
          if (index === COLLECTOR_ICON_INDEX) {
            setText(feedback, t('collectorHint'));
            return;
          }
          if (!purchase(iconPrice(index))) {
            setText(feedback, t('insufficientCoins'));
            return;
          }
          save.ownedIcons.push(index);
          iconButton.classList.remove('locked');
          setAttribute(iconButton, 'aria-label', `${t('iconNumber', { number: iconNumber(index) })} ${t('owned')}`);
          const info = iconButton.querySelector('.shop-price');
          info.className = 'shop-owned';
          info.textContent = t('owned');
        }
        const previous = save.icon;
        save.icon = index;
        syncAchievements(true);
        persist();
        updateSelection(iconButton, previous, 'data-shop-icon');
        updatePreview();
        return;
      }
      const swatch = event.target.closest('[data-palette-color]');
      if (!swatch) return;
      const item = COLOR_BY_ID.get(swatch.dataset.paletteColor);
      const ownership = colorOwners(), key = colorKey();
      const newlyOwned = !ownership.includes(item.id);
      if (newlyOwned) {
        if (!purchase(colorPrice(item))) {
          previewColor = item.id;
          updatePreview();
          return;
        }
        ownership.push(item.id);
        swatch.querySelector('.palette-price')?.remove();
        const description = colorDescription(item, false);
        setAttribute(swatch, 'title', description);
        setAttribute(swatch, 'aria-label', description);
      }
      const previous = save[key];
      previewColor = null;
      save[key] = item.id;
      if (previous !== item.id || newlyOwned) persist();
      updateSelection(swatch, previous, 'data-palette-color');
      updatePreview();
    });
    populatePicker();
  }

  function keyLabel(key) {
    const labels = { arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', ' ': 'SPACE', '.': 'PERIOD', ',': 'COMMA', '/': 'SLASH', ';': 'SEMICOLON', "'": 'QUOTE', '`': 'BACKTICK', enter: 'ENTER', shift: 'SHIFT', control: 'CTRL', alt: 'ALT', tab: 'TAB', backspace: 'BACKSPACE' };
    return labels[key] || (key.length === 1 ? key.toUpperCase() : key.toUpperCase());
  }

  function cancelKeyBinding() {
    if (keyBindingListener) window.removeEventListener('keydown', keyBindingListener);
    keyBindingListener = null;
  }

  function captureControlKey(buttonEl, onKey) {
    cancelKeyBinding();
    buttonEl.textContent = t('pressKey');
    keyBindingListener = event => {
      const key = normalizeInputKey(event.key, event.code);
      if (event.repeat) { event.preventDefault(); return; }
      if (key === 'tab') { event.preventDefault(); buttonEl.textContent = t('tabReserved'); return; }
      if (key === 'escape') { event.preventDefault(); cancelKeyBinding(); showSettings(); return; }
      if (!key || key === 'unidentified') { event.preventDefault(); buttonEl.textContent = t('invalidKey'); return; }
      event.preventDefault();
      if (onKey(key)) cancelKeyBinding();
    };
    window.addEventListener('keydown', keyBindingListener);
  }

  function setLanguage(value) {
    const language = I18N.resolveLanguage(value);
    if (!language || language === save.language) return;
    save.language = language;
    persist();
    document.documentElement.lang = language;
    if (activeAchievementToast) {
      const item = ACHIEVEMENTS.find(candidate => candidate.id === activeAchievementToast.id);
      activeAchievementToast.element.querySelector('small').textContent = t('achievementUnlocked');
      activeAchievementToast.element.querySelector('strong').textContent = achievementName(item);
    }
    const scrollTop = app.querySelector('.settings-page')?.scrollTop || 0;
    showSettings();
    app.querySelector('.settings-page').scrollTop = scrollTop;
    app.querySelector('#language-select').focus({ preventScroll: true });
  }

  function showSettings() {
    cancelKeyBinding();
    stopGame(); currentView = 'settings'; setHue(menuHue);
    const tabs = [['keys', t('controls')], ['sound', t('sound')], ['display', t('display')]];
    let content = '';
    if (settingsTab === 'keys') content = `<div class="setting-row controls-heading"><div><label>${t('riseKeys')}</label><small>${t('riseHelp')}</small></div>${button(t('addKey'), 'add-control', 'add-control-button')}</div><div class="control-key-list">${save.controls.riseKeys.length ? save.controls.riseKeys.map((key, index) => `<div class="control-key-row"><button class="key-bind" data-bind-index="${index}">${esc(keyLabel(key))}　${t('changeKey')}</button><button class="remove-control" data-remove-control="${index}" aria-label="${esc(t('removeKey', { key: keyLabel(key) }))}">×</button></div>`).join('') : `<p class="empty-controls">${t('noKeys')}</p>`}</div>`;
    if (settingsTab === 'keys') content += [
      ['restartDelay', 'toggle-restart-delay', 'restartDelay', 'restartDelayHelp'],
      ['resumeCountdown', 'toggle-resume-countdown', 'resumeCountdown', 'resumeCountdownHelp'],
    ].map(([key, action, label, description]) => `<div class="setting-row"><div><label>${t(label)}</label><small>${t(description)}</small></div><button class="setting-toggle ${save[key] ? 'on' : ''}" data-action="${action}" aria-label="${t(label)}" aria-pressed="${save[key]}">${t(save[key] ? 'on' : 'off')}</button></div>`).join('');
    if (settingsTab === 'sound') content = `<div class="setting-row"><div><label>${t('musicVolume')}</label></div><div class="range-control"><input type="range" min="0" max="100" value="${save.musicVolume}" data-setting="musicVolume"><output>${save.musicVolume}%</output></div></div><div class="setting-row"><div><label>${t('sfxVolume')}</label></div><div class="range-control"><input type="range" min="0" max="100" value="${save.sfxVolume}" data-setting="sfxVolume"><output>${save.sfxVolume}%</output></div></div>`;
    if (settingsTab === 'display') content = `<div class="setting-row"><div><label>${t('frameLimit')}</label></div><select data-setting="fpsLimit" aria-label="${t('frameLimit')}">${FRAME_LIMITS.map(limit => `<option value="${limit}" ${save.fpsLimit === limit ? 'selected' : ''}>${limit ? `${limit} FPS` : t('unlimited')}</option>`).join('')}</select></div><div class="setting-row"><div><label>${t('showFps')}</label></div><input type="checkbox" data-setting="showFps" aria-label="${t('showFps')}" ${save.showFps ? 'checked' : ''}></div><div class="setting-row"><div><label>${t('showCps')}</label><small>${t('cpsHelp')}</small></div><button class="setting-toggle ${save.showCps ? 'on' : ''}" data-action="toggle-cps">${t(save.showCps ? 'on' : 'off')}</button></div><div class="setting-row"><div><label>${t('showHitbox')}</label><small>${t('hitboxHelp')}</small></div><button class="setting-toggle ${save.showHitbox ? 'on' : ''}" data-action="toggle-hitbox">${t(save.showHitbox ? 'on' : 'off')}</button></div><div class="setting-row"><div><label>${t('decorations')}</label><small>${t('decorationsHelp')}</small></div><button class="setting-toggle ${save.decorations ? 'on' : ''}" data-action="toggle-decorations">${t(save.decorations ? 'on' : 'off')}</button></div>`;
    shell(`<section class="page settings-page"><button class="arcade-button back-button" data-action="home" aria-label="${t('back')}">←</button><h1 class="screen-title">${t('settings')}</h1><div class="settings-layout"><nav class="settings-tabs">${tabs.map(([id, label]) => `<button class="settings-tab ${settingsTab === id ? 'active' : ''}" data-tab="${id}">${label}</button>`).join('')}</nav><section class="settings-panel"><div class="setting-row language-setting"><div><label for="language-select">${t('language')}</label><small>${t('languageHelp')}</small></div><select id="language-select">${I18N.languages.map(({ code, label }) => `<option value="${code}" ${save.language === code ? 'selected' : ''}>${label}</option>`).join('')}</select></div><h2>${tabs.find(([id]) => id === settingsTab)[1]}</h2>${content}<div class="settings-reset">${button(t('resetSettings'), 'reset-settings')}<small>${t('resetHelp')}</small></div></section></div></section>`);
    app.querySelector('#language-select').addEventListener('change', event => setLanguage(event.target.value));
    app.querySelectorAll('[data-tab]').forEach(el => el.addEventListener('click', () => { settingsTab = el.dataset.tab; showSettings(); }));
    app.querySelectorAll('[data-setting]').forEach(el => el.addEventListener('input', () => {
      const key = el.dataset.setting; save[key] = el.type === 'checkbox' ? el.checked : Number(el.value);
      if (el.type === 'range') el.parentElement.querySelector('output').textContent = `${el.value}%`;
      persist();
    }));
    app.querySelectorAll('[data-bind-index]').forEach(el => el.addEventListener('click', () => {
      const index = Number(el.dataset.bindIndex);
      captureControlKey(el, key => {
        if (save.controls.riseKeys.some((existing, i) => existing === key && i !== index)) { el.textContent = t('duplicateKey'); return false; }
        save.controls.riseKeys[index] = key; persist(); showSettings(); return true;
      });
    }));
    app.querySelectorAll('[data-remove-control]').forEach(el => el.addEventListener('click', () => {
      save.controls.riseKeys.splice(Number(el.dataset.removeControl), 1); persist(); showSettings();
    }));
  }

  document.addEventListener('fullscreenchange', () => {
    syncFullscreenButton();
    if (game) game.resize?.();
  });

  function worldRandom(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function between(random, minimum, maximum) {
    return minimum + Math.floor(random() * (maximum - minimum + 1));
  }
  function initializeWorld() {
    const seed = Math.floor(Math.random() * 4294967296);
    game.portalRandom = worldRandom(seed ^ 0x829b13f7);
    game.terrainRandom = worldRandom(seed ^ 0x6e2d8c45);
    game.obstacleRandom = worldRandom(seed ^ 0xbd154bea);
    game.portalChoices = [];
    game.portals = [];
    game.portalStateAtStart = { mini: game.mini, speedTier: game.speedTier };
    game.plannedSpeedTier = game.speedTier;
    const hard = game.mode === 'hard';
    game.nextPortalX = hard ? between(game.portalRandom, 760, 1100) : between(game.portalRandom, 1700, 2450);
    game.nextPortalExit = null;
    game.terrainStyle = 'open';
    const hardHalfGap = 56 * HARD_PASSAGE_SCALE;
    game.terrainNodes = hard
      ? [passageNode(-20000, 250 - hardHalfGap, 250 + hardHalfGap, 'hard-click'), passageNode(0, 250 - hardHalfGap, 250 + hardHalfGap, 'hard-click')]
      : [passageNode(-20000, 108, 392, 'open'), passageNode(0, 108, 392, 'open')];
    game.routeSegments = [{ x0: -20000, x1: 0, y0: 250, y1: 250 }];
    game.routeY = 250;
    game.routeDirection = game.terrainRandom() < .5 ? -1 : 1;
    if (hard) {
      game.hardSectionsUntilRest = between(game.terrainRandom, 3, 5);
      game.hardRestSpans = [];
    }
    game.nextPatternX = hard ? 96 : 570;
    game.nextPatternIndex = 0;
    game.obstacleBalance = 2;
  }
  function plannedModeAt(x) {
    let { mini, speedTier } = game.portalStateAtStart;
    for (const portal of game.portals) {
      if (portal.x > x) break;
      if (portal.type === 'mini') mini = true;
      if (portal.type === 'normal') mini = false;
      if (portal.type === 'speed') speedTier = portal.speedTier;
    }
    return { mini, speedMultiplier: SPEED_PORTAL_RATES[speedTier] };
  }
  function difficultyAtX(x) {
    const meters = Math.max(0, x / 10);
    if (meters < 100) return 0;
    if (meters < 300) return 1;
    if (meters < 500) return 2;
    if (meters < 1000) return 3;
    return 4 + Math.floor((meters - 1000) / 500);
  }
  function passageNode(x, top, bottom, style) {
    return { x, top, bottom, style, center: (top + bottom) / 2, gap: bottom - top };
  }
  function routeAt(x) {
    const segments = game.routeSegments;
    let low = 0, high = segments.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (segments[mid].x1 < x) low = mid + 1; else high = mid;
    }
    const segment = segments[low];
    const t = segment.x1 === segment.x0 ? 0 : Math.max(0, Math.min(1, (x - segment.x0) / (segment.x1 - segment.x0)));
    return segment.y0 + (segment.y1 - segment.y0) * t;
  }
  function addGuideSpan(start, end, targetY, mode, amplitude) {
    const slope = mode.mini ? 2 : 1;
    const length = end - start;
    const segments = Math.ceil(length / Math.max(8, 2 * amplitude / slope));
    const firstY = game.routeY;
    let direction = game.routeDirection;
    for (let i = 0; i < segments; i++) {
      const x0 = start + length * i / segments, x1 = start + length * (i + 1) / segments;
      const y0 = game.routeY, y1 = firstY + (targetY - firstY) * (i + 1) / segments;
      const firstRun = Math.max(0, Math.min(x1 - x0, ((x1 - x0) + direction * (y1 - y0) / slope) / 2));
      const turnX = x0 + firstRun, turnY = y0 + direction * slope * firstRun;
      if (turnX > x0 + 1e-8) game.routeSegments.push({ x0, x1: turnX, y0, y1: turnY });
      if (x1 > turnX + 1e-8) game.routeSegments.push({ x0: turnX, x1, y0: turnY, y1 });
      game.routeY = y1;
      if (game.mode === 'hard') direction = -direction;
    }
    if (game.mode === 'hard') game.routeDirection = direction;
  }
  function passageTail() {
    return game.terrainNodes[game.terrainNodes.length - 1];
  }
  function appendPassage(distance, top, bottom, style, guideTop = top, guideBottom = bottom) {
    const previous = passageTail(), end = previous.x + distance;
    game.terrainNodes.push(passageNode(end, top, bottom, style));
    if (distance === 0) return;
    const startY = game.routeY;
    const target = (guideTop + guideBottom) / 2;
    const endY = Math.max(startY - distance, Math.min(startY + distance, target));
    const clearance = Math.min(startY - previous.top, previous.bottom - startY, endY - guideTop, guideBottom - endY);
    const amplitude = game.mode === 'hard'
      ? Math.max(8, Math.min(style === 'hard-rest' ? 70 : 32, clearance - 26))
      : Math.max(4, clearance - 54);
    let head = previous.x;
    // Split guide spans at mode portals so the route always uses the actual input angle.
    for (const portal of game.portals) {
      if (portal.x <= head + 1e-8) continue;
      if (portal.x >= end) break;
      addGuideSpan(head, portal.x, startY + (endY - startY) * (portal.x - previous.x) / distance,
        plannedModeAt(head + 1e-8), amplitude);
      head = portal.x;
    }
    addGuideSpan(head, end, endY, plannedModeAt(head + 1e-8), amplitude);
  }

  function holdPassage(distance, style, guideTop, guideBottom) {
    if (distance <= 0) return;
    const { top, bottom } = passageTail();
    appendPassage(distance, top, bottom, style, guideTop, guideBottom);
  }
  function moveWalls(top, bottom, budget, style) {
    // Let each wall finish independently. Interpolating directly between target
    // widths here would allow arbitrary slopes.
    let remaining = budget;
    while (remaining > 0) {
      const previous = passageTail(), dt = top - previous.top, db = bottom - previous.bottom;
      if (dt === 0 && db === 0) return;
      const distance = Math.min(remaining, Math.abs(dt) || Infinity, Math.abs(db) || Infinity);
      appendPassage(distance, previous.top + Math.sign(dt) * distance, previous.bottom + Math.sign(db) * distance, style);
      remaining -= distance;
    }
  }
  function moveOpening(center, gap, budget, style) {
    const top = Math.max(18, Math.min(WORLD.height - gap - 18, Math.round(center - gap / 2)));
    moveWalls(top, top + gap, budget, style);
  }
  function makeHardTerrainSection(budget) {
    const random = game.terrainRandom;
    if (game.hardSectionsUntilRest === 0) {
      const start = passageTail().x;
      const end = start + Math.min(budget, between(random, 160, 230));
      const gap = Math.max(passageTail().gap, 116 * HARD_PASSAGE_SCALE);
      game.terrainStyle = 'hard-rest';
      moveOpening(passageTail().center, gap, end - start, 'hard-rest');
      holdPassage(end - passageTail().x, 'hard-rest');
      game.hardRestSpans.push({ start, end });
      game.hardSectionsUntilRest = between(random, 3, 5);
      return;
    }
    game.hardSectionsUntilRest--;
    const styles = ['hard-zigzag', 'hard-chicane', 'hard-rise', 'hard-fall', 'hard-pinch'];
    const choices = styles.filter(style => style !== game.terrainStyle);
    const style = game.terrainStyle !== 'hard-click' && random() < .06
      ? 'hard-click' : choices[between(random, 0, choices.length - 1)];
    game.terrainStyle = style;
    const end = passageTail().x + Math.min(budget, between(random, 180, 330));
    let direction = random() < .5 ? -1 : 1;
    while (passageTail().x < end - 1e-7) {
      const previous = passageTail();
      const length = Math.min(end - previous.x, style === 'hard-click' ? between(random, 54, 82) : between(random, 44, 78));
      let gap = between(random, 100, 116), center = previous.center;
      if (style === 'hard-click') {
        gap = between(random, 94, 104);
        center += between(random, -5, 5);
      } else if (style === 'hard-pinch') {
        gap = direction > 0 ? between(random, 90, 98) : between(random, 110, 120);
        center += direction * between(random, 8, 16);
      } else if (style === 'hard-rise' || style === 'hard-fall') {
        const slope = style === 'hard-rise' ? -1 : 1;
        center += slope * between(random, 18, 32);
        if (center < 115 || center > 385) center = 250;
      } else {
        center = 250 + direction * between(random, 18, style === 'hard-chicane' ? 42 : 32);
      }
      moveOpening(center, gap * HARD_PASSAGE_SCALE, length, style);
      // Keep precision sections short; dedicated recovery spans separate groups.
      holdPassage(end > passageTail().x ? Math.min(end - passageTail().x, length - (passageTail().x - previous.x)) : 0, style);
      direction = -direction;
    }
  }

  function makeTerrainSection(budget) {
    if (game.mode === 'hard') { makeHardTerrainSection(budget); return; }
    const random = game.terrainRandom, start = passageTail().x;
    const level = difficultyAtX(start);
    const previousIndex = TERRAIN_STYLES.indexOf(game.terrainStyle);
    const roll = between(random, 0, TERRAIN_STYLES.length - 2);
    const zigzagChance = Math.min(.36, .12 + level * .035);
    const style = game.terrainStyle !== 'zigzag' && random() < zigzagChance
      ? 'zigzag'
      : TERRAIN_STYLES[roll + (roll >= previousIndex ? 1 : 0)];
    game.terrainStyle = style;
    const end = start + Math.min(budget, between(random, 490, 860));
    const mode = plannedModeAt(start);
    const smallest = Math.max(129, 192 - 11 * level) + Math.round((mode.speedMultiplier - 1) * 20);
    const direction = random() < .5 ? -1 : 1;
    const length = () => Math.max(0, end - passageTail().x);
    const shift = (center, gap, budget = length()) => moveOpening(center, gap, Math.min(length(), budget), style);
    const hold = (distance, guideTop, guideBottom) => holdPassage(Math.min(length(), distance), style, guideTop, guideBottom);

    if (style === 'open' || style === 'arena') {
      shift(between(random, 190, 310), between(random, style === 'open' ? 263 : 241, 325));
    } else if (style === 'zigzag') {
      const gap = smallest + between(random, 0, 20), jump = between(random, 55, 104);
      shift(250 - direction * jump, gap, length() * .37 | 0);
      for (const sign of [direction, -direction, direction]) {
        shift(250 + sign * jump, gap, length() * .65 | 0);
        hold(between(random, 24, 62));
      }
    } else if (style === 'rise' || style === 'fall') {
      const slope = style === 'rise' ? -1 : 1, gap = Math.max(smallest, between(random, 182, 238));
      const rise = between(random, 68, 115);
      shift(250 - slope * rise, gap, length() * .42 | 0);
      hold(between(random, 70, 125));
      shift(250 + slope * rise, gap);
    } else if (style === 'steps') {
      const gap = Math.max(smallest + 34, between(random, 216, 280)), step = between(random, 20, 36);
      shift(250 - direction * step, gap, length() * .4 | 0);
      for (const sign of [direction, direction, -direction]) {
        if (length() < 76) break;
        const { top, bottom } = passageTail(), dy = sign * step;
        if (top + dy < 18 || bottom + dy > WORLD.height - 18) break;
        const commonTop = Math.max(top, top + dy), commonBottom = Math.min(bottom, bottom + dy);
        hold(between(random, 76, 116), commonTop, commonBottom);
        appendPassage(0, top + dy, bottom + dy, style);
        hold(between(random, 50, 80), commonTop, commonBottom);
      }
    } else if (style === 'asymmetric') {
      const gap = Math.max(smallest + 42, between(random, 220, 277));
      shift(between(random, 219, 281), gap, length() * .44 | 0);
      const { top, bottom } = passageTail(), cut = Math.min(bottom - top - smallest, between(random, 38, 82));
      if (cut > 0) {
        moveWalls(top + (direction > 0 ? cut : 0), bottom - (direction < 0 ? cut : 0), length(), style);
        hold(between(random, 95, 170));
        moveWalls(top, bottom, length(), style);
      }
    } else {
      const center = between(random, 215, 285), narrow = smallest + between(random, 0, 18), wide = between(random, 256, 318);
      const first = direction > 0 ? narrow : wide, second = direction > 0 ? wide : narrow;
      shift(center, first, length() * .4 | 0);
      hold(between(random, 45, 100));
      shift(center, second);
    }
    hold(length());
  }
  function terrainAt(x) {
    const nodes = game.terrainNodes;
    let right = nodes.length - 1, low = 1;
    while (low < right) {
      const middle = (low + right) >> 1;
      if (nodes[middle].x < x) low = middle + 1; else right = middle;
    }
    if (nodes[right]?.x === x) {
      let last = right;
      while (last + 1 < nodes.length && nodes[last + 1].x === x) last++;
      if (last > right) {
        const top = Math.max(nodes[right].top, nodes[last].top), bottom = Math.min(nodes[right].bottom, nodes[last].bottom);
        if (bottom > top) return passageNode(x, top, bottom, nodes[last].style);
      }
    }
    const a = nodes[Math.max(0, right - 1)], b = nodes[Math.min(nodes.length - 1, right)];
    const t = b.x === a.x ? 0 : Math.max(0, Math.min(1, (x - a.x) / (b.x - a.x)));
    return passageNode(x, a.top + (b.top - a.top) * t, a.bottom + (b.bottom - a.bottom) * t, b.style);
  }
  function terrainBoundarySegment(x, side, base) {
    const nodes = game.terrainNodes, field = side === 'ceiling' ? 'top' : 'bottom';
    let best = null, bestAdjustment = Infinity;
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1], b = nodes[i], dx = b.x - a.x;
      if (dx <= 0) continue;
      const slope = (b[field] - a[field]) / dx;
      // Keep both the base and the tip over the same wall segment.
      const halfX = base * Math.max(.5, Math.abs(slope) * SPIKE_HEIGHT_RATIO) / Math.sqrt(1 + slope * slope);
      const low = a.x + halfX, high = b.x - halfX;
      if (low > high) continue;
      const centerX = Math.max(low, Math.min(high, x)), adjustment = Math.abs(centerX - x);
      if (adjustment >= bestAdjustment) continue;
      bestAdjustment = adjustment;
      best = { x: centerX, slope, y: a[field] + slope * (centerX - a.x) };
    }
    return bestAdjustment <= 12 ? best : null;
  }
  function ensureTerrain(viewWidth) {
    const nodes = game.terrainNodes;
    const horizon = game.distance + viewWidth + 2500;
    if (passageTail().x < horizon) {
      // The extra lookahead covers a complete terrain section and the next portal approach.
      buildPortalPlan(horizon + 2300);
      while (passageTail().x < horizon) {
        const x = passageTail().x;
        const portal = game.portals.find(item => item.x + item.after > x + 1e-5);
        const clearFrom = portal ? portal.x - portal.before : Infinity;
        const hard = game.mode === 'hard';
        const budget = clearFrom - x - (hard ? 44 : 260);
        if (budget >= (hard ? 110 : 450)) {
          makeTerrainSection(budget);
          continue;
        }
        if (clearFrom > x) moveOpening(passageTail().center, portal.passageHeight, clearFrom - x, 'portal');
        holdPassage(portal.x + portal.after - passageTail().x, 'portal');
      }
    }
    const retainFrom = game.distance - Math.max(3600, viewWidth / 2 + 380);
    if (game.mode === 'hard') {
      while (game.hardRestSpans.length && game.hardRestSpans[0].end < retainFrom) game.hardRestSpans.shift();
    }
    while (nodes.length > 14 && nodes[3].x < retainFrom) nodes.shift();
    while (game.routeSegments.length > 5 && game.routeSegments[1].x1 < retainFrom) game.routeSegments.shift();
  }

  function routeClears(points, { left, right, top, bottom }) {
    const center = (left + right) / 2, mode = plannedModeAt(center);
    const pace = BASE_WAVE_VELOCITY * mode.speedMultiplier;
    const inputTravel = pace * PHYSICS_STEP * (mode.mini ? 2 : 1);
    const clearance = (mode.mini ? 13 : 22) + inputTravel + 5;
    for (let x = left - clearance; x <= right + clearance; x += 4) {
      const y = routeAt(x);
      if (y + clearance < top || y - clearance > bottom) continue;
      if (circleHitsPolygon(x, y, clearance, points)) return false;
    }
    return true;
  }
  function chooseHazardSide(x) {
    const passage = terrainAt(x), routeY = routeAt(x);
    const ceilingSpace = routeY - ROUTE_CLEARANCE - passage.top;
    const floorSpace = passage.bottom - routeY - ROUTE_CLEARANCE;
    return ceilingSpace > floorSpace ? 'ceiling' : 'floor';
  }
  function makeObstacleShell(type, side, points, bounds, centerY, radius) {
    const pooledObstacle = obstaclePool.pop();
    const obstacle = pooledObstacle || { triangles: [], polygons: [] };
    if (pooledObstacle) obstaclePoolReuses++;
    obstacle.type = type;
    obstacle.side = side;
    obstacle.x = (bounds.left + bounds.right) / 2;
    obstacle.width = bounds.right - bounds.left;
    obstacle.y = centerY;
    obstacle.radius = radius;
    obstacle.bounds = bounds;
    (type === 'spike' ? obstacle.triangles : obstacle.polygons).push(points);
    return obstacle;
  }
  function recycleObstacle(obstacle) {
    obstacle.triangles.length = 0;
    obstacle.polygons.length = 0;
    obstaclePool.push(obstacle);
  }

  function spikePoints(x, side, base) {
    const boundary = terrainBoundarySegment(x, side, base);
    if (!boundary) return null;
    x = boundary.x;
    const cos = 1 / Math.sqrt(1 + boundary.slope * boundary.slope), sin = boundary.slope * cos;
    const tangentX = cos * base / 2, tangentY = sin * base / 2;
    const height = base * SPIKE_HEIGHT_RATIO;
    const inward = side === 'ceiling' ? 1 : -1;
    return [
      [x - tangentX, boundary.y - tangentY],
      [x + tangentX, boundary.y + tangentY],
      [x - inward * sin * height, boundary.y + inward * cos * height],
    ];
  }

  function floatingObstacleY(x, side, radius, inset) {
    const left = terrainAt(x - radius), right = terrainAt(x + radius);
    let top = Math.max(left.top, right.top), bottom = Math.min(left.bottom, right.bottom);
    for (const node of game.terrainNodes) {
      if (node.x < x - radius) continue;
      if (node.x > x + radius) break;
      top = Math.max(top, node.top);
      bottom = Math.min(bottom, node.bottom);
    }
    const low = top + radius + 6, high = bottom - radius - 6;
    if (low > high) return null;
    const offset = Math.min(inset, (high - low) / 3);
    return side === 'ceiling' ? low + offset : high - offset;
  }

  function obstacleBounds(points) {
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const [x, y] of points) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    return { left, right, top, bottom };
  }

  function overlapsHazard(points, bounds, hazards) {
    for (const hazard of hazards) {
      const other = hazard.bounds;
      if (other.right + 4 < bounds.left || other.left - 4 > bounds.right ||
          other.bottom + 4 < bounds.top || other.top - 4 > bounds.bottom) continue;
      if (polygonsTouch(points, hazard.triangles[0] || hazard.polygons[0], 4)) return true;
    }
    return false;
  }

  function placeHazard(type, x, preferred, base, inset, angle, nearby, cluster) {
    const opposite = preferred === 'ceiling' ? 'floor' : 'ceiling';
    for (const side of [preferred, opposite]) {
      for (const size of [1, .86]) {
        let points, y = null, radius = null;
        if (type === 'spike') {
          points = spikePoints(x, side, Math.max(game.mode === 'hard' ? 18 : 31, base * size));
          if (!points) continue;
        } else {
          radius = game.mode === 'hard'
            ? Math.max(12, Math.min(23, base * (type === 'saw' ? .79 : .68) * size))
            : Math.max(24, Math.min(39, base * (type === 'saw' ? .79 : .68) * size));
          y = floatingObstacleY(x, side, radius, inset * size);
          if (y === null) continue;
          if (type === 'saw') {
            const cos = Math.cos(angle), sin = Math.sin(angle);
            points = SAW_TEETH.map(([u, v]) => [x + (u * cos - v * sin) * radius, y + (u * sin + v * cos) * radius]);
          } else {
            points = [[x - radius, y + radius * .12], [x - radius * .26, y - radius * .78],
              [x + radius * .36, y - radius * .57], [x + radius, y - radius * .08],
              [x + radius * .17, y + radius * .8], [x - radius * .52, y + radius * .57]];
          }
        }
        const bounds = obstacleBounds(points);
        if (game.mode === 'hard' && game.hardRestSpans.some(span => bounds.right + 4 >= span.start && bounds.left - 4 <= span.end)) continue;
        if (nearby && bounds.right + 4 >= nearby.x - nearby.before && bounds.left - 4 <= nearby.x + nearby.after) continue;
        if (overlapsHazard(points, bounds, cluster) || overlapsHazard(points, bounds, game.obstacles) ||
            !routeClears(points, bounds)) continue;
        return makeObstacleShell(type, side, points, bounds, y, radius);
      }
    }
    return null;
  }

  function hardHazardPosition(x) {
    const segments = game.routeSegments;
    const reach = 18;
    let low = 0, high = segments.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (segments[middle].x1 < x - reach) low = middle + 1;
      else high = middle;
    }
    const passage = terrainAt(x), route = routeAt(x);
    let chosen = x, score = Math.max(route - passage.top, passage.bottom - route);
    for (let i = low; i < segments.length && segments[i].x1 <= x + reach; i++) {
      const segment = segments[i], wall = terrainAt(segment.x1);
      const room = Math.max(segment.y1 - wall.top, wall.bottom - segment.y1) - Math.abs(segment.x1 - x) * .25;
      if (room > score) { chosen = segment.x1; score = room; }
    }
    return chosen;
  }

  function makeHardObstaclePattern(startX) {
    const random = game.obstacleRandom, obstacles = [];
    const count = between(random, 14, 22);
    const nearby = game.portals.find(portal => portal.x + portal.after + 46 > startX);
    const sideRun = between(random, 1, 2);
    let x = startX;
    for (let i = 0; i < count; i++) {
      if (nearby && x + 20 >= nearby.x - nearby.before) {
        x = nearby.x + nearby.after + 46;
        break;
      }
      const rest = game.hardRestSpans.find(span => x + 46 >= span.start && x - 46 <= span.end);
      if (rest) {
        x = rest.end + 46;
        continue;
      }
      const base = between(random, 22, 32);
      const side = Math.floor(i / sideRun) % 2 ? 'ceiling' : 'floor';
      const special = game.obstacleBalance >= 4;
      const type = special ? (random() < .12 ? 'shard' : 'saw') : 'spike';
      const angle = random() * Math.PI / 4;
      const placementX = hardHazardPosition(x);
      const inset = between(random, 0, 5);
      let obstacle = null;
      for (const candidate of placementX === x ? [x] : [placementX, x]) {
        obstacle = placeHazard(type, candidate, side, base, inset, angle, nearby, obstacles) ||
          (special ? placeHazard('spike', candidate, side, base, 0, 0, nearby, obstacles) : null);
        if (obstacle) break;
      }
      if (obstacle) {
        obstacles.push(obstacle);
        game.obstacleBalance = Math.min(10, game.obstacleBalance + (obstacle.type === 'spike' ? 1 : -4));
      }
      const rapid = terrainAt(x).style === 'hard-click';
      x += rapid ? between(random, 16, 24) : between(random, 46, 62);
    }
    obstacles.sort((a, b) => a.x - b.x);
    return { obstacles, nextX: x + between(random, 18, 32) };
  }

  function makeObstaclePattern(index, startX) {
    if (game.mode === 'hard') return makeHardObstaclePattern(startX);
    const random = game.obstacleRandom;
    const level = difficultyAtX(startX), mode = plannedModeAt(startX);
    const pressure = 1 - Math.exp(-level / 6);
    const speedSpacing = 1 + (mode.speedMultiplier - 1) * .44;
    const count = between(random, 8, 11) + Math.round(7 * pressure) + (mode.mini ? 1 : 0);
    const tempo = (43 - pressure * 22) * speedSpacing * (mode.mini ? .87 : 1);
    const sideRun = between(random, 1, 4);
    const firstSide = random() < .5 ? 0 : 1;
    const obstacles = [];
    let x = startX;
    const nearby = game.portals.find(portal => portal.x + portal.after + 45 > x);
    for (let i = 0; i < count; i++) {
      if (nearby && x + 16 >= nearby.x - nearby.before) {
        x = nearby.x + nearby.after + 45;
        break;
      }
      const passage = terrainAt(x);
      const scale = Math.max(1.44, Math.min(2.15, 1.36 + passage.gap * .0019 + (random() - .5) * .48));
      const base = SPIKE_BASE * scale;
      const preferred = passage.style === 'zigzag' || index % 4 === 0
        ? chooseHazardSide(x)
        : (Math.floor(i / sideRun) + firstSide) % 2 ? 'ceiling' : 'floor';
      // Advance the balance only on successful placements. One extra hazard
      // spends the credit from four spikes, even when a candidate cannot fit.
      const useSpecial = game.obstacleBalance >= 3 && (game.obstacleBalance >= 5 || random() < .45);
      const type = useSpecial ? (random() < (passage.style === 'arena' ? .32 : .11) ? 'shard' : 'saw') : 'spike';
      const inset = between(random, 0, passage.gap > 245 ? 38 : 16), angle = random() * Math.PI / 4;
      const obstacle = placeHazard(type, x, preferred, base, inset, angle, nearby, obstacles) ||
        (useSpecial ? placeHazard('spike', x, preferred, base, 0, 0, nearby, obstacles) : null);
      if (obstacle) {
        obstacles.push(obstacle);
        game.obstacleBalance = Math.min(10, game.obstacleBalance + (obstacle.type === 'spike' ? 1 : -4));
      }
      x += Math.max(18, tempo * (.73 + random() * .52));
    }
    obstacles.sort((a, b) => a.x - b.x);
    const rest = between(random, 27, 62) * speedSpacing;
    return { obstacles, nextX: x + (obstacles.length ? rest : 0) };
  }
  function pickPortalKind() {
    if (game.mode === 'hard') return 'gravity-inverted';
    const choices = game.portalChoices, random = game.portalRandom;
    if (!choices.length) {
      choices.push('mini', 'gravity-inverted', 'speed', 'speed');
      for (let i = choices.length - 1; i > 0; i--) {
        const j = between(random, 0, i);
        [choices[i], choices[j]] = [choices[j], choices[i]];
      }
    }
    return choices.pop();
  }
  function pickSpeedTier(previousTier) {
    const weights = SPEED_PORTAL_TIERS.map((tier, i) => tier === previousTier ? 0 : SPEED_PORTAL_WEIGHTS[i]);
    let draw = game.portalRandom() * weights.reduce((sum, weight) => sum + weight, 0);
    for (let i = 0; i < weights.length; i++) {
      draw -= weights[i];
      if (draw < 0) return SPEED_PORTAL_TIERS[i];
    }
    return 1;
  }
  function buildPortalPlan(untilX) {
    while (game.nextPortalX <= untilX) {
      const x = game.nextPortalX, type = game.nextPortalExit || pickPortalKind();
      const previousTier = game.plannedSpeedTier;
      const speedTier = type === 'speed' ? pickSpeedTier(previousTier) : previousTier;
      const beforeRate = SPEED_PORTAL_RATES[previousTier];
      const afterRate = SPEED_PORTAL_RATES[speedTier];
      const hard = game.mode === 'hard';
      const passageHeight = hard ? 124 * HARD_PASSAGE_SCALE : Math.round(302 + Math.max(beforeRate, afterRate) * 13);
      const artworkClearance = Math.ceil(portalArtwork(type, passageHeight).halfWidth) + 3;
      const before = Math.max(hard ? 60 : 130, artworkClearance, Math.ceil(BASE_WAVE_VELOCITY * beforeRate * (hard ? .17 : .23)));
      const after = Math.max(hard ? 78 : 160, artworkClearance, Math.ceil(BASE_WAVE_VELOCITY * afterRate * (hard ? .22 : .30)));
      const portal = { x, type, applied: false, before, after, passageHeight };
      if (type === 'speed') portal.speedTier = speedTier;
      game.portals.push(portal);
      game.plannedSpeedTier = speedTier;
      if (type === 'mini' || type === 'gravity-inverted') {
        game.nextPortalExit = type === 'mini' ? 'normal' : 'gravity-normal';
        game.nextPortalX = x + (hard ? between(game.portalRandom, 880, 1320) : between(game.portalRandom, 1450, 2280));
      } else {
        game.nextPortalExit = null;
        game.nextPortalX = x + (hard ? between(game.portalRandom, 1100, 1650) : between(game.portalRandom, 1520, 2560));
      }
    }
  }
  function ensurePortals(untilX, leftWorld) {
    buildPortalPlan(untilX);
    while (game.portals.length && game.portals[0].x < leftWorld) {
      const first = game.portals[0];
      if (first.x + portalGeometry(first).halfWidth >= leftWorld) break;
      const portal = game.portals.shift();
      if (portal.type === 'mini') game.portalStateAtStart.mini = true;
      if (portal.type === 'normal') game.portalStateAtStart.mini = false;
      if (portal.type === 'speed') game.portalStateAtStart.speedTier = portal.speedTier;
    }
  }

  function queueHeldState(held, timestamp = performance.now()) {
    if (!game || game.held === held) return;
    game.held = held;
    game.inputChanges.push({ time: Number.isFinite(timestamp) ? timestamp : performance.now(), held });
  }

  function createBackgroundGeometry() {
    if (backgroundGeometryCache) return backgroundGeometryCache;
    const random = worldRandom(37041);
    backgroundGeometryCache = Array.from({ length: 30 }, () => ({
      x: random(), y: random(), size: 1 + 2.5 * random(), depth: .09 + .14 * random(), phase: random() * Math.PI * 2,
    }));
    return backgroundGeometryCache;
  }

  function mapBackdropIndex(distance) {
    for (let i = MAP_BACKDROPS.length - 1; i > 0; i--) {
      if (distance >= MAP_BACKDROPS[i].start) return i;
    }
    return 0;
  }

  function backdropBlendAt(distance, index) {
    if (index === 0) return 1;
    const progress = Math.min(1, (distance - MAP_BACKDROPS[index].start) / BACKDROP_BLEND_DISTANCE);
    return progress * progress * (3 - 2 * progress);
  }

  function blendMapColor(previous, next, blend) {
    if (blend >= 1) return next;
    if (blend <= 0) return previous;
    const from = Number.parseInt(previous.slice(1), 16), to = Number.parseInt(next.slice(1), 16);
    const channel = shift => Math.round(((from >> shift) & 255) * (1 - blend) + ((to >> shift) & 255) * blend);
    return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
  }

  function emitPortalBurst(x, y, color) {
    if (!save.decorations || !game) return;
    const count = 12;
    for (let i = 0; i < count; i++) {
      const angle = Math.PI * 2 * i / count + Math.random() * .16;
      const speed = 18 + Math.random() * 22;
      const pooledParticle = effectPool.pop();
      const particle = pooledParticle || {};
      if (pooledParticle) effectPoolReuses++;
      particle.x = x; particle.y = y; particle.vx = Math.cos(angle) * speed; particle.vy = Math.sin(angle) * speed;
      particle.life = .38 + Math.random() * .16; particle.maxLife = .54;
      particle.size = (1.4 + Math.random() * 1.3) * PORTAL_PARTICLE_SIZE_SCALE; particle.color = color;
      game.effects.push(particle);
    }
  }

  function updateVisualEffects(dt) {
    if (!game.effects.length) return;
    let write = 0;
    for (let i = 0; i < game.effects.length; i++) {
      const particle = game.effects[i];
      particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.life -= dt;
      if (particle.life > 0) game.effects[write++] = particle;
      else effectPool.push(particle);
    }
    game.effects.length = write;
  }

  function startGame(mode = game?.mode ?? selectedGameMode) {
    if (!Object.hasOwn(GAME_MODES, mode)) mode = 'normal';
    stopGame(); currentView = 'game'; const hue = randomHue(); setHue(hue);
    selectedGameMode = mode;
    const settings = GAME_MODES[mode], best = bestForMode(mode);
    game = { mode, paused: false, ended: false, y: 250, previousY: 250, angle: 0, distance: 0, previousDistance: 0, speedTier: settings.speedTier, speedMultiplier: SPEED_PORTAL_RATES[settings.speedTier], mini: settings.mini, gravityInverted: false, wallSlide: null, noclip: save.noclip, noclipUsed: save.noclip, obstacles: [], cameraY: 250, cameraZoom: 1, cameraAt: null, worldTime: 0, trailCapacity: TRAIL_INITIAL_CAPACITY, trailDistances: new Float64Array(TRAIL_INITIAL_CAPACITY), trailYs: new Float64Array(TRAIL_INITIAL_CAPACITY), trailStart: 0, trailCount: 0, effects: [], backgroundGeometry: createBackgroundGeometry(), held: false, physicsHeld: false, inputChanges: [], simulationTime: null, pointerHeld: false, heldKeys: new Set(), clickTimes: [], clickCount: 0, maxCps: 0, accumulator: 0, lastFrameAt: null, lastRenderAt: null, fps: 0, fpsFrames: 0, fpsSampleAt: null, renderCostMs: 0, maxRenderCostMs: 0, physicsCostMs: 0, physicsSamples: 0, overBudgetFrames: 0, newRecord: false, runCoins: 0, coinMilestone: 0, hexPattern: null, ui: null };
    initializeWorld();
    game.achievementBaseline = { stats: structuredClone(save.achievementStats), states: structuredClone(save.achievements) };
    game.achievementUnlocks = [];
    game.achievementSpeedStart = settings.speedTier === 4 ? 0 : null;
    game.achievementDistanceMarker = -1;
    game.achievementSpeedMarker = -1;
    game.achievementSavedAt = 0;
    appendTrailPoint(game.distance, game.y);
    game.visualAngle = 0; game.visualAngleFrom = 0; game.visualAngleTarget = 0; game.visualAngleElapsed = 0;
    game.displayedDistance = -1; game.displayedBest = null; game.displayedNoclip = null; game.cpsDisplayText = '';
    shell(`<section class="game-page"><div class="game-wrap"><canvas id="game-canvas" aria-label="${t('gameCanvas')}"></canvas>
      <header class="game-hud">
        <button class="pause-trigger" data-action="pause-toggle" aria-label="${t('pause')}"><span></span><span></span></button>
        <strong id="progress" class="current-distance">0<span>m</span></strong>
        <div class="right-hud">
          <div class="highscore"><div class="highscore-heading"><small>${t('highscore')}</small><span class="noclip-status-dot" id="noclip-status-dot" data-active="${game.noclip ? 'true' : 'false'}" role="status" aria-label="${t(game.noclip ? 'noclipOn' : 'noclipOff')}"></span></div><strong id="best">${best}m</strong></div>
          ${save.showFps ? '<div class="fps" id="fps">0 FPS</div>' : ''}${save.showCps ? '<div class="game-cps" id="cps">0/0/0 CPS</div>' : ''}
        </div>
      </header>
      <div class="game-overlay" id="overlay" hidden><div class="confetti" id="confetti" aria-hidden="true"></div><div class="game-state-panel"><h2 id="overlay-title">${t('pause')}</h2><div class="overlay-scores"><div><small>${t('score')}</small><strong id="overlay-score">0m</strong></div><div><small>${t('highscore')}</small><strong id="overlay-best">${best}m</strong></div></div><div class="run-coin-reward" id="run-coin-reward" hidden aria-label="${t('coinsLabel')}">${coinIconMarkup()}<span id="run-coin-count">+0</span></div><div class="new-record" id="new-record" hidden>${t('newBest')}</div><div class="overlay-actions" id="overlay-actions"></div></div></div>
      <div class="resume-countdown" id="resume-countdown" aria-live="polite" aria-atomic="true" hidden></div>
    </div></section>`, false);
    const canvas = app.querySelector('#game-canvas'); const ctx = canvas.getContext('2d', { alpha: false });
    game.ui = { canvas, progress: app.querySelector('#progress'), best: app.querySelector('#best'), fps: app.querySelector('#fps'), cps: app.querySelector('#cps'), noclipDot: app.querySelector('#noclip-status-dot') };
    const resize = () => {
      const rect = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      const width = Math.max(1, Math.round(rect.width * dpr)), height = Math.max(1, Math.round(rect.height * dpr));
      const sizeChanged = canvas.width !== width || canvas.height !== height;
      if (sizeChanged) { canvas.width = width; canvas.height = height; game.hexPattern = createHexPattern(ctx); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (sizeChanged && game.paused && game.renderFrozen) game.renderFrozen();
    };
    resize(); const observer = new ResizeObserver(resize); observer.observe(canvas); window.addEventListener('resize', resize);
    game.resize = resize; game.resizeObserver = observer;
    const activeGame = game;
    activeGame.frame = timestamp => {
      if (currentView !== 'game' || game !== activeGame || activeGame.paused || activeGame.ended) return;
      const elapsed = activeGame.lastFrameAt === null ? 0 : Math.min(.25, Math.max(0, (timestamp - activeGame.lastFrameAt) / 1000));
      if (activeGame.lastFrameAt === null) activeGame.simulationTime = timestamp;
      activeGame.lastFrameAt = timestamp;
      activeGame.accumulator += elapsed;
      let steps = 0;
      while (activeGame.accumulator + 1e-9 >= PHYSICS_STEP && steps < 30 && !activeGame.ended) {
        while (activeGame.inputChanges.length && activeGame.inputChanges[0].time <= activeGame.simulationTime + .001) {
          activeGame.physicsHeld = activeGame.inputChanges.shift().held;
        }
        activeGame.simulationTime += PHYSICS_STEP * 1000;
        const physicsStarted = performance.now();
        updatePhysics(PHYSICS_STEP, canvas);
        activeGame.physicsCostMs += performance.now() - physicsStarted;
        activeGame.physicsSamples++;
        activeGame.accumulator = Math.max(0, activeGame.accumulator - PHYSICS_STEP);
        steps++;
      }
      if (steps === 30) activeGame.accumulator = Math.min(activeGame.accumulator, PHYSICS_STEP);
      const frameCap = save.fpsLimit ? 1000 / save.fpsLimit : 0;
      if (!frameCap || activeGame.lastRenderAt === null || timestamp - activeGame.lastRenderAt >= frameCap - .2 || activeGame.ended) {
        const renderStarted = performance.now();
        renderGame(timestamp, ctx, canvas);
        activeGame.lastRenderAt = timestamp;
        const cost = performance.now() - renderStarted;
        activeGame.renderCostMs += cost;
        activeGame.maxRenderCostMs = Math.max(activeGame.maxRenderCostMs, cost);
        if (cost > (frameCap || 1000 / 60)) activeGame.overBudgetFrames++;
      }
      if (activeGame.ended) return;
      activeGame.rafId = requestAnimationFrame(activeGame.frame);
    };
    activeGame.renderFrozen = () => {
      const scale = Math.min(canvas.clientWidth / WORLD.width, canvas.clientHeight / WORLD.height);
      if (scale <= 0) return;
      const viewWorldWidth = canvas.clientWidth / (scale * .97);
      ensureTerrain(viewWorldWidth);
      ensurePortals(activeGame.distance + viewWorldWidth / 2 + 320, activeGame.distance - viewWorldWidth / 2);
      while (activeGame.nextPatternX < activeGame.distance + viewWorldWidth / 2 + 300) {
        const pattern = makeObstaclePattern(activeGame.nextPatternIndex++, activeGame.nextPatternX);
        activeGame.obstacles.push(...pattern.obstacles);
        activeGame.nextPatternX = pattern.nextX;
      }
      // Draw the prepared scene once, with no camera easing or physics advance.
      activeGame.cameraAt = null;
      renderGame(performance.now(), ctx, canvas);
      activeGame.cameraAt = null;
    };
    activeGame.renderFrozen();
    startInitialCountdown();
  }

  function tracePolygon(ctx, points) {
    if (!points.length) return;
    ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
  }

  function createHexPattern(ctx) {
    const tile = document.createElement('canvas');
    tile.width = 46; tile.height = 40;
    const patternCtx = tile.getContext('2d');
    patternCtx.strokeStyle = 'rgba(255,255,255,.14)';
    patternCtx.lineWidth = .8;
    const radius = 13;
    for (let row = -1; row <= 1; row++) {
      const cy = row * 20;
      for (let col = -1; col <= 2; col++) {
        const cx = col * 23 + (Math.abs(row) % 2 ? 11.5 : 0);
        patternCtx.beginPath();
        for (let side = 0; side < 6; side++) {
          const angle = Math.PI / 3 * side + Math.PI / 6;
          const px = cx + radius * Math.cos(angle), py = cy + radius * Math.sin(angle);
          if (!side) patternCtx.moveTo(px, py); else patternCtx.lineTo(px, py);
        }
        patternCtx.closePath(); patternCtx.stroke();
      }
    }
    return ctx.createPattern(tile, 'repeat');
  }

  function fillPatternPolygon(ctx, points, color, bounds, scale, timestamp) {
    ctx.save(); tracePolygon(ctx, points); ctx.fillStyle = color; ctx.fill(); ctx.clip();
    if (game.hexPattern && bounds.width > 0 && bounds.height > 0) { ctx.fillStyle = game.hexPattern; ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height); }
    if (save.decorations && bounds.width > 8 * scale && bounds.height > 8 * scale) {
      const bevel = Math.min(bounds.height * .18, 7 * scale);
      ctx.globalAlpha = .1; ctx.fillStyle = '#FFFFFF'; ctx.fillRect(bounds.x, bounds.y, bounds.width, bevel);
      ctx.globalAlpha = .16; ctx.fillStyle = '#000000'; ctx.fillRect(bounds.x, bounds.y + bounds.height - bevel, bounds.width, bevel);
      ctx.globalAlpha = .18; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(.7, scale);
      ctx.beginPath(); ctx.moveTo(bounds.x + bounds.width * .2, bounds.y + bounds.height * .38); ctx.lineTo(bounds.x + bounds.width * .8, bounds.y + bounds.height * .38);
      ctx.moveTo(bounds.x + bounds.width * .32, bounds.y + bounds.height * .58); ctx.lineTo(bounds.x + bounds.width * .68, bounds.y + bounds.height * .58); ctx.stroke();
    }
    ctx.restore();
    ctx.save(); tracePolygon(ctx, points);
    const outlineWidth = Math.max(1.4, 2.4 * scale);
    if (save.decorations) {
      ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = outlineWidth; ctx.stroke();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(.8, outlineWidth * .55); ctx.stroke();
    } else { ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = outlineWidth; ctx.stroke(); }
    ctx.restore();
  }

  function traceTerrainBand(ctx, first, last, upper, canvasHeight, scale, offsetY, playerX) {
    const nodes = game.terrainNodes, x0 = playerX + (nodes[first].x - game.distance) * scale, x1 = playerX + (nodes[last].x - game.distance) * scale;
    ctx.beginPath();
    if (upper) {
      ctx.moveTo(x0, 0); ctx.lineTo(x1, 0);
      for (let i = last; i >= first; i--) ctx.lineTo(playerX + (nodes[i].x - game.distance) * scale, offsetY + nodes[i].top * scale);
    } else {
      ctx.moveTo(x0, offsetY + nodes[first].bottom * scale);
      for (let i = first + 1; i <= last; i++) ctx.lineTo(playerX + (nodes[i].x - game.distance) * scale, offsetY + nodes[i].bottom * scale);
      ctx.lineTo(x1, canvasHeight); ctx.lineTo(x0, canvasHeight);
    }
    ctx.closePath();
  }

  function fillTerrainBand(ctx, first, last, upper, canvasHeight, scale, offsetY, playerX, color, bounds) {
    ctx.save(); traceTerrainBand(ctx, first, last, upper, canvasHeight, scale, offsetY, playerX);
    ctx.fillStyle = color; ctx.fill(); ctx.clip();
    if (game.hexPattern && bounds.width > 0 && bounds.height > 0) { ctx.fillStyle = game.hexPattern; ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height); }
    ctx.restore();
    ctx.save(); traceTerrainBand(ctx, first, last, upper, canvasHeight, scale, offsetY, playerX);
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(1.4, 2.4 * scale); ctx.stroke(); ctx.restore();
  }

  function fillBackdropShape(ctx, points) {
    tracePolygon(ctx, points);
    ctx.fill();
  }

  function wrapBackdropMotif(x, reach, paint) {
    paint(x);
    if (x < reach) paint(x + BACKDROP_WIDTH);
    if (x > BACKDROP_WIDTH - reach) paint(x - BACKDROP_WIDTH);
  }

  function paintForestBackdrop(ctx, random, accent) {
    ctx.fillStyle = accent;
    ctx.globalAlpha = .065;
    for (let i = 0; i < 5; i++) {
      const x = i * 192 + random() * 100;
      wrapBackdropMotif(x, 185, px => fillBackdropShape(ctx, [[px, 0], [px + 25, 0], [px + 172, 420], [px + 102, 375]]));
    }
    for (let layer = 0; layer < 2; layer++) {
      ctx.fillStyle = layer === 0 ? '#142D20' : '#081E16';
      ctx.globalAlpha = layer === 0 ? .72 : .78;
      for (let i = 0; i < 15; i++) {
        const x = i * 64 + random() * 42;
        const h = 112 + random() * 125, y = 408 + layer * 72 + random() * 38;
        const w = h * (.15 + random() * .10), tip = y - h;
        wrapBackdropMotif(x, w + 8, px => {
          ctx.fillRect(px - 3, tip + h * .55, 6, h * .45);
          fillBackdropShape(ctx, [[px, tip], [px + w * .58, tip + h * .40], [px + w * .32, tip + h * .38],
            [px + w * .86, tip + h * .63], [px + w * .48, tip + h * .59], [px + w, tip + h * .83],
            [px - w, tip + h * .83], [px - w * .48, tip + h * .59], [px - w * .86, tip + h * .63],
            [px - w * .32, tip + h * .38], [px - w * .58, tip + h * .40]]);
        });
      }
    }
  }

  function paintFrozenBackdrop(ctx, random, accent) {
    for (let i = 0; i < 7; i++) {
      const x = i * 137 + random() * 66, y = 134 + random() * 148;
      const w = 60 + random() * 105, floor = 480;
      wrapBackdropMotif(x, w * 1.3, px => {
        ctx.fillStyle = '#487AA4'; ctx.globalAlpha = .27;
        fillBackdropShape(ctx, [[px - w, floor], [px - w * .56, y + 91], [px, y], [px + w * .50, y + 73], [px + w * 1.25, floor]]);
        ctx.fillStyle = accent; ctx.globalAlpha = .13;
        fillBackdropShape(ctx, [[px - w * .56, y + 91], [px, y], [px - w * .05, y + 151], [px - w * .25, y + 124]]);
      });
    }
    ctx.strokeStyle = accent; ctx.lineWidth = 1.2; ctx.globalAlpha = .17; ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const x = (i + .5) * 60, y = 82 + random() * 309, r = 4 + random() * 11;
      for (let ray = 0; ray < 3; ray++) {
        const angle = ray * Math.PI / 3, dx = r * Math.cos(angle), dy = r * Math.sin(angle);
        ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx, y + dy);
      }
    }
    ctx.stroke();
  }

  function paintInfernoBackdrop(ctx, random, accent) {
    for (let i = 0; i < 10; i++) {
      const x = i * 96 + random() * 66, y = 150 + random() * 200, w = 24 + random() * 65;
      wrapBackdropMotif(x, w + 10, px => {
        ctx.fillStyle = '#191318'; ctx.globalAlpha = .61;
        fillBackdropShape(ctx, [[px - w, 500], [px - w, y + 59], [px - w * .42, y + 38], [px, y],
          [px + w * .52, y + 17], [px + w * .6, y + 70], [px + w, y + 87], [px + w, 500]]);
        ctx.strokeStyle = accent; ctx.globalAlpha = .22; ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(px + w * .06, y + 66); ctx.lineTo(px + w * .42, y + 105);
        ctx.lineTo(px - w * .12, y + 153); ctx.lineTo(px + w * .23, 500); ctx.stroke();
      });
    }
    for (let i = 0; i < 3; i++) {
      const y = 385 + i * 39;
      ctx.strokeStyle = accent; ctx.lineWidth = 2 + i; ctx.globalAlpha = .16 + i * .04;
      ctx.beginPath(); ctx.moveTo(0, y);
      for (let x = 60; x < BACKDROP_WIDTH; x += 60) ctx.lineTo(x, y + random() * 18 - 9);
      ctx.lineTo(BACKDROP_WIDTH, y); ctx.stroke();
    }
  }

  function paintVoidBackdrop(ctx, random, accent) {
    ctx.strokeStyle = '#8574E4'; ctx.lineWidth = 1; ctx.globalAlpha = .19; ctx.beginPath();
    for (let x = -192; x < BACKDROP_WIDTH; x += 96) {
      ctx.moveTo(x, 270); ctx.lineTo(x + 192, WORLD.height);
    }
    for (const y of [300, 338, 387, 452]) { ctx.moveTo(0, y); ctx.lineTo(BACKDROP_WIDTH, y); }
    ctx.stroke();
    for (const [x, y, r] of [[200, 178, 66], [633, 246, 99], [887, 139, 37]]) {
      wrapBackdropMotif(x, r * 1.6, px => {
        ctx.fillStyle = '#16122C'; ctx.globalAlpha = .45; ctx.beginPath();
        ctx.arc(px, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = accent; ctx.globalAlpha = .23; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(px, y, r * 1.56, r * .33, -.38, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = .13;
        ctx.beginPath(); ctx.arc(px, y, r, 0, Math.PI * 2); ctx.stroke();
      });
    }
    ctx.fillStyle = accent; ctx.globalAlpha = .35;
    for (let i = 0; i < 44; i++) {
      const x = 3 + random() * (BACKDROP_WIDTH - 6), y = 35 + random() * 395;
      ctx.fillRect(x, y, 1 + (i % 3) * .7, 1 + (i % 3) * .7);
    }
  }

  function getBackdropTile(theme) {
    let tile = backdropTiles.get(theme);
    if (tile) return tile;
    tile = document.createElement('canvas');
    tile.width = BACKDROP_WIDTH;
    tile.height = WORLD.height;
    const art = tile.getContext('2d');
    if (!art) return null;
    const sky = art.createLinearGradient(0, 0, 0, tile.height);
    sky.addColorStop(0, theme.sky[0]); sky.addColorStop(.54, theme.sky[1]); sky.addColorStop(1, theme.sky[2]);
    art.fillStyle = sky;
    art.fillRect(0, 0, tile.width, tile.height);
    theme.paint(art, worldRandom(theme.seed), theme.accent);
    backdropTiles.set(theme, tile);
    return tile;
  }

  function drawBackdropLayer(ctx, width, height, theme, alpha) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const tile = save.decorations ? getBackdropTile(theme) : null;
    if (tile) {
      const scale = height / tile.height, tileWidth = Math.max(1, Math.round(tile.width * scale));
      const offset = Math.floor((game.distance * .075 * scale) % tileWidth);
      for (let x = -offset; x < width; x += tileWidth) ctx.drawImage(tile, x, 0, tileWidth, height);
      const spanX = width + 24, spanY = height + 24;
      ctx.globalAlpha = alpha * .36; ctx.fillStyle = theme.accent; ctx.beginPath();
      for (const mote of game.backgroundGeometry) {
        const x = ((mote.x * spanX - game.distance * mote.depth * scale) % spanX + spanX) % spanX - 12;
        const flow = (game.worldTime * theme.drift + Math.sin(game.worldTime * .48 + mote.phase) * 8) * scale;
        const y = ((mote.y * spanY + flow) % spanY + spanY) % spanY - 12;
        const size = Math.max(.7, mote.size * scale);
        if (x < -size || x > width + size || y < -size || y > height + size) continue;
        ctx.moveTo(x, y - size); ctx.lineTo(x + size, y);
        ctx.lineTo(x, y + size); ctx.lineTo(x - size, y); ctx.closePath();
      }
      ctx.fill();
    } else {
      ctx.fillStyle = theme.sky[1]; ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  function drawTerrainDetails(ctx, first, last, scale, offsetY, playerX) {
    if (!save.decorations) return;
    const nodes = game.terrainNodes;
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.19)'; ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = Math.max(.8, scale);
    for (let i = first; i <= last; i++) {
      const node = nodes[i], x = playerX + (node.x - game.distance) * scale;
      if (x < -16 || x > playerX * 2 + 16) continue;
      const top = offsetY + node.top * scale, bottom = offsetY + node.bottom * scale;
      const inset = Math.min(19, Math.max(7, node.gap * .1)) * scale, half = 4 * scale;
      const topMark = top - inset, bottomMark = bottom + inset;
      ctx.beginPath(); ctx.moveTo(x - half, topMark + half * .45); ctx.lineTo(x, topMark); ctx.lineTo(x + half, topMark + half * .45);
      ctx.moveTo(x - half, bottomMark - half * .45); ctx.lineTo(x, bottomMark); ctx.lineTo(x + half, bottomMark - half * .45); ctx.stroke();
      ctx.fillRect(x - scale, topMark - 6 * scale, 2 * scale, 2 * scale);
      ctx.fillRect(x - scale, bottomMark + 4 * scale, 2 * scale, 2 * scale);
    }
    ctx.restore();
  }

  function drawTerrain(ctx, canvasWidth, canvasHeight, scale, offsetY, playerX, ceilingColor, floorColor) {
    const leftWorld = game.distance - playerX / scale - 220, rightWorld = game.distance + (canvasWidth - playerX) / scale + 220;
    const nodes = game.terrainNodes;
    let first = 0; while (first < nodes.length - 2 && nodes[first + 1].x < leftWorld) first++;
    let last = first + 1; while (last < nodes.length - 1 && nodes[last].x < rightWorld) last++;
    const x0 = playerX + (nodes[first].x - game.distance) * scale, x1 = playerX + (nodes[last].x - game.distance) * scale;
    let maxTop = 0, minBottom = canvasHeight;
    for (let i = first; i <= last; i++) { maxTop = Math.max(maxTop, offsetY + nodes[i].top * scale); minBottom = Math.min(minBottom, offsetY + nodes[i].bottom * scale); }
    fillTerrainBand(ctx, first, last, true, canvasHeight, scale, offsetY, playerX, ceilingColor, { x: x0, y: 0, width: x1 - x0, height: maxTop });
    fillTerrainBand(ctx, first, last, false, canvasHeight, scale, offsetY, playerX, floorColor, { x: x0, y: minBottom, width: x1 - x0, height: canvasHeight - minBottom });
    ctx.save(); ctx.beginPath();
    for (let i = first; i <= last; i++) { const x = playerX + (nodes[i].x - game.distance) * scale, y = offsetY + nodes[i].top * scale; if (i === first) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.moveTo(playerX + (nodes[first].x - game.distance) * scale, offsetY + nodes[first].bottom * scale);
    for (let i = first + 1; i <= last; i++) ctx.lineTo(playerX + (nodes[i].x - game.distance) * scale, offsetY + nodes[i].bottom * scale);
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(2, 3 * scale); ctx.stroke(); ctx.restore();
    drawTerrainDetails(ctx, first, last, scale, offsetY, playerX);
  }

  function drawSolidObstacle(ctx, points, scale, timestamp) {
    fillPatternPolygon(ctx, points, game.obstacleFill, points.screenBounds, scale, timestamp);
  }

  function drawSaw(ctx, points, x, y, radius, scale, worldX) {
    ctx.save();
    tracePolygon(ctx, points);
    ctx.fillStyle = '#111729';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.4, 2.4 * scale);
    ctx.stroke();

    ctx.translate(x, y);
    ctx.strokeStyle = '#9BA9C7';
    ctx.lineWidth = Math.max(.8, 1.5 * scale);
    ctx.beginPath();
    ctx.arc(0, 0, radius * .3, 0, Math.PI * 2);
    ctx.stroke();
    if (save.decorations) {
      ctx.rotate(game.worldTime * 2.8 + worldX * .01);
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const angle = i * Math.PI * 2 / 3, dx = Math.cos(angle) * radius, dy = Math.sin(angle) * radius;
        ctx.moveTo(dx * .38, dy * .38);
        ctx.lineTo(dx * .58, dy * .58);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function screenPolygon(points, offsetX, offsetY, scale, playerX) {
    const screen = points.screenPoints || (points.screenPoints = []);
    let worldBounds = points.worldBounds;
    if (!worldBounds) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const point of points) { minX = Math.min(minX, point[0]); minY = Math.min(minY, point[1]); maxX = Math.max(maxX, point[0]); maxY = Math.max(maxY, point[1]); }
      worldBounds = points.worldBounds = { minX, minY, maxX, maxY };
    }
    for (let i = 0; i < points.length; i++) {
      const point = points[i], cached = screen[i] || (screen[i] = [0, 0]);
      cached[0] = offsetX + playerX + (point[0] - game.distance) * scale;
      cached[1] = offsetY + point[1] * scale;
    }
    screen.length = points.length;
    const bounds = screen.screenBounds || (screen.screenBounds = { x: 0, y: 0, width: 0, height: 0 });
    bounds.x = offsetX + playerX + (worldBounds.minX - game.distance) * scale;
    bounds.y = offsetY + worldBounds.minY * scale;
    bounds.width = (worldBounds.maxX - worldBounds.minX) * scale;
    bounds.height = (worldBounds.maxY - worldBounds.minY) * scale;
    return screen;
  }
  function drawObstacles(ctx, timestamp, scale, offsetX, offsetY, playerX, width, height) {
    let drawn = 0;
    ctx.save();
    ctx.lineJoin = 'round';
    for (const obstacle of game.obstacles) {
      const screenX = offsetX + playerX + (obstacle.x - game.distance) * scale;
      const outline = Math.max(1, 1.2 * scale);
      const halfWidth = obstacle.width * scale / 2 + outline;
      if (screenX + halfWidth < 0 || screenX - halfWidth > width) continue;
      if (offsetY + obstacle.bounds.bottom * scale + outline < 0 ||
          offsetY + obstacle.bounds.top * scale - outline > height) continue;
      drawn++;
      for (const triangle of obstacle.triangles) {
        const points = screenPolygon(triangle, offsetX, offsetY, scale, playerX);
        tracePolygon(ctx, points); ctx.fillStyle = '#090B10'; ctx.fill();
        const spikeOutline = Math.max(1.5, 2.2 * scale);
        if (save.decorations) {
          ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = spikeOutline; ctx.stroke();
          ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(.8, spikeOutline * .52); ctx.stroke();
        } else { tracePolygon(ctx, points); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = spikeOutline; ctx.stroke(); }
        if (save.decorations) {
          const baseX = (points[0][0] + points[1][0]) / 2, baseY = (points[0][1] + points[1][1]) / 2;
          ctx.beginPath(); ctx.moveTo(baseX, baseY); ctx.lineTo(points[2][0] * .55 + baseX * .45, points[2][1] * .55 + baseY * .45);
          ctx.strokeStyle = 'rgba(255,255,255,.19)'; ctx.lineWidth = Math.max(.8, scale); ctx.stroke();
        }
      }
      for (const polygon of obstacle.polygons) {
        const points = screenPolygon(polygon, offsetX, offsetY, scale, playerX);
        if (obstacle.type === 'saw') {
          drawSaw(ctx, points, screenX, offsetY + obstacle.y * scale, obstacle.radius * scale, scale, obstacle.x);
        } else {
          drawSolidObstacle(ctx, points, scale, timestamp);
        }
      }
    }
    ctx.restore();
    game.drawnObstacleCount = drawn;
  }

  function portalArtwork(type, gap) {
    const art = type === 'speed' ? PORTAL_ART.speed : PORTAL_ART.mode;
    const artScale = gap * PORTAL_HEIGHT_RATIO / art.rimHeight;
    return { artScale, halfWidth: art.halfWidth * artScale };
  }

  function portalGeometry(portal) {
    const passage = terrainAt(portal.x);
    return { passage, ...portalArtwork(portal.type, passage.gap) };
  }

  function portalColor(portal) {
    if (portal.type === 'speed') return SPEED_PORTAL_COLORS[portal.speedTier];
    if (portal.type === 'mini') return '#F36BD9';
    if (portal.type === 'normal') return '#72E38D';
    return portal.type === 'gravity-inverted' ? '#FFD33D' : '#4A9BFF';
  }

  function drawSpeedPortal(ctx, speedTier, scale, color) {
    const halfWidth = 15 * scale, halfHeight = 39 * scale, bevel = 8 * scale;
    ctx.beginPath();
    ctx.moveTo(-halfWidth + bevel, -halfHeight);
    ctx.lineTo(halfWidth - bevel, -halfHeight);
    ctx.lineTo(halfWidth, -halfHeight + bevel);
    ctx.lineTo(halfWidth, halfHeight - bevel);
    ctx.lineTo(halfWidth - bevel, halfHeight);
    ctx.lineTo(-halfWidth + bevel, halfHeight);
    ctx.lineTo(-halfWidth, halfHeight - bevel);
    ctx.lineTo(-halfWidth, -halfHeight + bevel);
    ctx.closePath();
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 5.5 * scale;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.3 * scale;
    ctx.stroke();

    ctx.beginPath();
    const spacing = 5.9, chevronWidth = 4.6;
    const firstX = -((speedTier - 1) * spacing + chevronWidth) / 2;
    for (let i = 0; i < speedTier; i++) {
      const x = firstX + i * spacing;
      ctx.moveTo(x * scale, -9 * scale);
      ctx.lineTo((x + chevronWidth) * scale, 0);
      ctx.lineTo(x * scale, 9 * scale);
    }
    ctx.lineWidth = 1.9 * scale;
    ctx.stroke();
  }

  function drawPortals(ctx, viewScale, offsetX, offsetY, playerX, width) {
    let drawn = 0;
    for (const portal of game.portals) {
      const x = offsetX + playerX + (portal.x - game.distance) * viewScale;
      const { passage, artScale, halfWidth } = portalGeometry(portal);
      if (x + halfWidth * viewScale < 0 || x - halfWidth * viewScale > width) continue;
      drawn++;
      const y = offsetY + passage.center * viewScale, scale = artScale * viewScale;
      const color = portalColor(portal);
      ctx.save(); ctx.translate(x, y);
      if (portal.type === 'speed') {
        drawSpeedPortal(ctx, portal.speedTier, scale, color);
        ctx.restore();
        continue;
      }
      if (save.decorations) ctx.rotate(Math.sin(game.worldTime * .55 + portal.x) * .08);
      if (save.decorations) { ctx.globalAlpha = .14; ctx.strokeStyle = color; ctx.lineWidth = 10 * scale; ctx.beginPath(); ctx.ellipse(0, 0, 15 * scale, 40 * scale, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.5 * scale;
      ctx.beginPath(); ctx.ellipse(0, 0, 15 * scale, 40 * scale, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = 6 * scale;
      ctx.beginPath(); ctx.ellipse(0, 0, 11 * scale, 34 * scale, 0, 0, Math.PI * 2); ctx.stroke();
      if (save.decorations) {
        ctx.save(); ctx.rotate(game.worldTime * 1.5 + portal.x * .01); ctx.setLineDash([4 * scale, 7 * scale]);
        ctx.strokeStyle = 'rgba(255,255,255,.72)'; ctx.lineWidth = 1.4 * scale;
        ctx.beginPath(); ctx.ellipse(0, 0, 13 * scale, 36 * scale, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
      ctx.globalAlpha = .8; ctx.fillStyle = color; ctx.fillRect(-2 * scale, -21 * scale, 4 * scale, 42 * scale);
      ctx.restore();
    }
    game.drawnPortalCount = drawn;
  }

  function drawVisualEffects(ctx, scale, offsetX, offsetY, playerX, width) {
    if (!save.decorations || !game.effects.length) { game.drawnEffectCount = 0; return; }
    let drawn = 0;
    for (const particle of game.effects) {
      const x = offsetX + playerX + (particle.x - game.distance) * scale;
      if (x < -12 || x > width + 12) continue;
      drawn++;
      const y = offsetY + particle.y * scale, alpha = Math.max(0, particle.life / particle.maxLife);
      ctx.save(); ctx.translate(x, y); ctx.rotate((1 - alpha) * 2.4); ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.color; ctx.beginPath(); ctx.moveTo(0, -particle.size * scale); ctx.lineTo(particle.size * scale, 0); ctx.lineTo(0, particle.size * scale); ctx.lineTo(-particle.size * scale, 0); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    game.drawnEffectCount = drawn;
  }

  function drawHitboxes(ctx, scale, offsetX, offsetY, playerX, width) {
    const convert = ([x, y]) => [offsetX + playerX + (x - game.distance) * scale, offsetY + y * scale];
    const draw = (points, fill, stroke) => {
      if (!points.length) return;
      ctx.beginPath();
      const [firstX, firstY] = convert(points[0]); ctx.moveTo(firstX, firstY);
      for (let i = 1; i < points.length; i++) { const [x, y] = convert(points[i]); ctx.lineTo(x, y); }
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1, 1.6 * scale); ctx.stroke();
    };
    const player = playerHitboxAt(game.distance, game.y, game.angle);
    draw(player.points, 'rgba(41,255,153,.14)', '#29FF99');
    for (const obstacle of game.obstacles) {
      const screenX = offsetX + playerX + (obstacle.x - game.distance) * scale;
      const halfWidth = obstacle.width * scale / 2 + 2;
      if (screenX + halfWidth < 0 || screenX - halfWidth > width) continue;
      for (const triangle of obstacle.triangles) draw(triangle, 'rgba(255,47,77,.12)', '#FF4561');
      for (const polygon of obstacle.polygons) draw(polygon, 'rgba(255,47,77,.12)', '#FF4561');
    }
  }

  function circleHitsPolygon(cx, cy, radius, points) {
    let inside = false;
    for (let i=0,j=points.length-1;i<points.length;j=i++) {
      const [xi,yi]=points[i],[xj,yj]=points[j];
      const intersects=((yi>cy)!==(yj>cy))&&(cx<(xj-xi)*(cy-yi)/(yj-yi+Number.EPSILON)+xi);
      if(intersects)inside=!inside;
    }
    if(inside)return true;
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;
      const t=length?Math.max(0,Math.min(1,((cx-a[0])*dx+(cy-a[1])*dy)/length)):0;
      if(Math.hypot(cx-(a[0]+dx*t),cy-(a[1]+dy*t))<=radius)return true;
    }
    return false;
  }

  function playerHitboxAt(x, y, angle, mini = game.mini) {
    const unit = PLAYER_ICON_WIDTH * (mini ? .5 : 1) / 100;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const points = PLAYER_HITBOX_LOCAL.map(([px, py]) => {
      const localX = (px - 50) * unit, localY = (py - 35) * unit;
      return [x + localX * cos - localY * sin, y + localX * sin + localY * cos];
    });
    return { points, strokeRadius: 2.5 * unit };
  }

  function pointInPolygon(x, y, points) {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [xi, yi] = points[i], [xj, yj] = points[j];
      if (((yi > y) !== (yj > y)) && x < (xj - xi) * (y - yi) / (yj - yi + Number.EPSILON) + xi) inside = !inside;
    }
    return inside;
  }

  function segmentCross(p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); }
  function pointOnSegment(p, q, r) {
    return r[0] >= Math.min(p[0], q[0]) - 1e-8 && r[0] <= Math.max(p[0], q[0]) + 1e-8 && r[1] >= Math.min(p[1], q[1]) - 1e-8 && r[1] <= Math.max(p[1], q[1]) + 1e-8;
  }
  function segmentsIntersect(a, b, c, d) {
    const c1 = segmentCross(a, b, c), c2 = segmentCross(a, b, d), c3 = segmentCross(c, d, a), c4 = segmentCross(c, d, b);
    if (((c1 > 0 && c2 < 0) || (c1 < 0 && c2 > 0)) && ((c3 > 0 && c4 < 0) || (c3 < 0 && c4 > 0))) return true;
    return (Math.abs(c1) <= 1e-8 && pointOnSegment(a, b, c)) || (Math.abs(c2) <= 1e-8 && pointOnSegment(a, b, d)) || (Math.abs(c3) <= 1e-8 && pointOnSegment(c, d, a)) || (Math.abs(c4) <= 1e-8 && pointOnSegment(c, d, b));
  }

  function pointSegmentDistanceSquared(point, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], length = dx * dx + dy * dy;
    const t = length ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / length)) : 0;
    const x = point[0] - (a[0] + dx * t), y = point[1] - (a[1] + dy * t);
    return x * x + y * y;
  }

  function polygonsTouch(a, b, padding = 0) {
    let aMinX = Infinity, aMaxX = -Infinity, aMinY = Infinity, aMaxY = -Infinity;
    let bMinX = Infinity, bMaxX = -Infinity, bMinY = Infinity, bMaxY = -Infinity;
    for (const [x, y] of a) { aMinX = Math.min(aMinX, x); aMaxX = Math.max(aMaxX, x); aMinY = Math.min(aMinY, y); aMaxY = Math.max(aMaxY, y); }
    for (const [x, y] of b) { bMinX = Math.min(bMinX, x); bMaxX = Math.max(bMaxX, x); bMinY = Math.min(bMinY, y); bMaxY = Math.max(bMaxY, y); }
    if (aMaxX + padding < bMinX || bMaxX + padding < aMinX || aMaxY + padding < bMinY || bMaxY + padding < aMinY) return false;
    for (let i = 0; i < a.length; i++) {
      const p = a[i], q = a[(i + 1) % a.length];
      for (let j = 0; j < b.length; j++) {
        const r = b[j], s = b[(j + 1) % b.length];
        if (segmentsIntersect(p, q, r, s)) return true;
        if (padding > 0) {
          const limit = padding * padding;
          if (pointSegmentDistanceSquared(p, r, s) <= limit || pointSegmentDistanceSquared(q, r, s) <= limit || pointSegmentDistanceSquared(r, p, q) <= limit || pointSegmentDistanceSquared(s, p, q) <= limit) return true;
        }
      }
    }
    return pointInPolygon(a[0][0], a[0][1], b) || pointInPolygon(b[0][0], b[0][1], a);
  }

  function terrainContactKindAt(x, side) {
    const nodes = game.terrainNodes, field = side === 'ceiling' ? 'top' : 'bottom';
    let low = 1, high = nodes.length - 1;
    while (low < high) { const mid = (low + high) >> 1; if (nodes[mid].x < x) low = mid + 1; else high = mid; }
    let kind = 'horizontal';
    for (let i = Math.max(1, low - 1); i <= Math.min(nodes.length - 1, low + 2); i++) {
      const a = nodes[i - 1], b = nodes[i];
      if (x < Math.min(a.x, b.x) - 1e-7 || x > Math.max(a.x, b.x) + 1e-7) continue;
      const dx = b.x - a.x;
      if (Math.abs(dx) < 1e-7) {
        if (Math.abs(b[field] - a[field]) > 1e-7 && Math.abs(x - a.x) < 1e-7) return 'vertical';
      } else if (Math.abs((b[field] - a[field]) / dx) > .015) kind = 'slope';
    }
    return kind;
  }

  function playerWallContact(points, strokeRadius) {
    let minX = Infinity, maxX = -Infinity;
    for (const point of points) { minX = Math.min(minX, point[0]); maxX = Math.max(maxX, point[0]); }
    let ceilingDepth = -Infinity, floorDepth = -Infinity, ceilingKind = 'horizontal', floorKind = 'horizontal';
    const inspect = x => {
      let minY = Infinity, maxY = -Infinity;
      for (let i = 0; i < points.length; i++) {
        const a = points[i], b = points[(i + 1) % points.length], lowX = Math.min(a[0], b[0]), highX = Math.max(a[0], b[0]);
        if (x < lowX - 1e-7 || x > highX + 1e-7) continue;
        if (Math.abs(b[0] - a[0]) < 1e-7) {
          if (Math.abs(x - a[0]) < 1e-7) { minY = Math.min(minY, a[1], b[1]); maxY = Math.max(maxY, a[1], b[1]); }
        } else {
          const t = (x - a[0]) / (b[0] - a[0]), y = a[1] + (b[1] - a[1]) * t;
          minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        }
      }
      if (minY === Infinity) return;
      const passage = terrainAt(x);
      const currentCeilingDepth = passage.top - (minY - strokeRadius), currentFloorDepth = (maxY + strokeRadius) - passage.bottom;
      const currentCeilingKind = terrainContactKindAt(x, 'ceiling'), currentFloorKind = terrainContactKindAt(x, 'floor');
      const ceilingKindPriority = currentCeilingKind === 'vertical' ? 2 : currentCeilingKind === 'slope' ? 1 : 0;
      const floorKindPriority = currentFloorKind === 'vertical' ? 2 : currentFloorKind === 'slope' ? 1 : 0;
      const knownCeilingPriority = ceilingKind === 'vertical' ? 2 : ceilingKind === 'slope' ? 1 : 0;
      const knownFloorPriority = floorKind === 'vertical' ? 2 : floorKind === 'slope' ? 1 : 0;
      if (currentCeilingDepth > ceilingDepth + 1e-7 || (Math.abs(currentCeilingDepth - ceilingDepth) <= 1e-7 && ceilingKindPriority > knownCeilingPriority)) { ceilingDepth = currentCeilingDepth; ceilingKind = currentCeilingKind; }
      if (currentFloorDepth > floorDepth + 1e-7 || (Math.abs(currentFloorDepth - floorDepth) <= 1e-7 && floorKindPriority > knownFloorPriority)) { floorDepth = currentFloorDepth; floorKind = currentFloorKind; }
    };
    // Both the icon outline and the tunnel walls are piecewise linear. Their
    // vertical clearance can only reach an extremum at one of these vertices.
    const breakpoints = points.map(point => point[0]);
    for (const node of game.terrainNodes) if (node.x > minX && node.x < maxX) breakpoints.push(node.x);
    breakpoints.push(minX, maxX);
    breakpoints.sort((a, b) => a - b);
    let lastX = NaN;
    for (const x of breakpoints) {
      if (Math.abs(x - lastX) < 1e-7) continue;
      inspect(x);
      lastX = x;
    }
    return { ceiling: ceilingDepth >= 0, floor: floorDepth >= 0, ceilingDepth: Math.max(0, ceilingDepth), floorDepth: Math.max(0, floorDepth), ceilingSeparation: ceilingDepth, floorSeparation: floorDepth, ceilingKind, floorKind };
  }

  function sweepTerrainContact(startX, startY, endX, endY, angle, strokeRadius, side) {
    let low = 0, high = 1;
    for (let i = 0; i < 14; i++) {
      const t = (low + high) / 2, x = startX + (endX - startX) * t, y = startY + (endY - startY) * t;
      const shape = playerHitboxAt(x, y, angle), wall = playerWallContact(shape.points, shape.strokeRadius + strokeRadius);
      if (side === 'ceiling' ? wall.ceiling : wall.floor) high = t; else low = t;
    }
    return { x: startX + (endX - startX) * high, y: startY + (endY - startY) * high };
  }

  function resizeTrailBuffer(capacity) {
    if (capacity === game.trailCapacity) return;
    const distances = new Float64Array(capacity), ys = new Float64Array(capacity), copyCount = Math.min(game.trailCount, capacity);
    for (let i = 0; i < copyCount; i++) {
      const source = (game.trailStart + i) % game.trailCapacity;
      distances[i] = game.trailDistances[source]; ys[i] = game.trailYs[source];
    }
    game.trailDistances = distances; game.trailYs = ys; game.trailStart = 0; game.trailCount = copyCount; game.trailCapacity = capacity;
  }
  function pruneTrailBefore(leftWorld) {
    const capacity = game.trailCapacity;
    while (game.trailCount > 1) {
      const first = game.trailStart, second = (first + 1) % capacity;
      const x0 = game.trailDistances[first], x1 = game.trailDistances[second];
      if (x1 <= leftWorld + 1e-9) {
        game.trailStart = second; game.trailCount--;
        continue;
      }
      if (x0 < leftWorld && x1 > x0) {
        const t = Math.max(0, Math.min(1, (leftWorld - x0) / (x1 - x0)));
        game.trailDistances[first] = leftWorld;
        game.trailYs[first] += (game.trailYs[second] - game.trailYs[first]) * t;
      }
      break;
    }
    while (game.trailCapacity > TRAIL_INITIAL_CAPACITY && game.trailCount < game.trailCapacity / 4) resizeTrailBuffer(Math.max(TRAIL_INITIAL_CAPACITY, game.trailCapacity / 2));
  }
  function appendTrailPoint(x, y) {
    let capacity = game.trailCapacity;
    if (game.trailCount) {
      const last = (game.trailStart + game.trailCount - 1) % capacity;
      if (Math.abs(game.trailDistances[last] - x) < 1e-8 && Math.abs(game.trailYs[last] - y) < 1e-8) return;
      if (game.trailCount > 1) {
        const previous = (last + capacity - 1) % capacity;
        const firstDx = game.trailDistances[last] - game.trailDistances[previous];
        const firstDy = game.trailYs[last] - game.trailYs[previous];
        const nextDx = x - game.trailDistances[last], nextDy = y - game.trailYs[last];
        const cross = firstDx * nextDy - firstDy * nextDx;
        const sameDirection = firstDx * nextDx + firstDy * nextDy > 0;
        const scale = Math.hypot(firstDx, firstDy) * Math.hypot(nextDx, nextDy);
        // Keep only true corners. Collinear physics samples describe the same
        // exact segment and would otherwise make the trail look heavy.
        if (sameDirection && Math.abs(cross) <= scale * 1e-7) game.trailCount--;
      }
    }
    if (game.trailCount === capacity) { resizeTrailBuffer(capacity * 2); capacity = game.trailCapacity; }
    const index = (game.trailStart + game.trailCount) % capacity;
    game.trailDistances[index] = x; game.trailYs[index] = y;
    game.trailCount++;
  }
  function drawTrailPath(ctx, scale, offsetX, offsetY, playerX) {
    if (game.trailCount < 2) return;
    const capacity = game.trailCapacity;
    ctx.beginPath();
    for (let i = 0; i < game.trailCount; i++) {
      const index = (game.trailStart + i) % capacity;
      const x = offsetX + playerX + (game.trailDistances[index] - game.distance) * scale;
      const y = offsetY + game.trailYs[index] * scale;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    const selectedTrail = TRAIL_BY_ID.get(save.trailStyle) || TRAIL_BY_ID.get('snow');
    ctx.globalAlpha = 1;
    ctx.strokeStyle = selectedTrail.color;
    ctx.lineWidth = Math.max(1.5, TRAIL_WIDTH * scale);
    ctx.lineJoin = 'miter';
    ctx.miterLimit = TRAIL_MITER_LIMIT;
    ctx.lineCap = 'butt';
    ctx.stroke();
  }
  function sweptPlayerTouches(start, end, obstacle, padding) {
    if (polygonsTouch(start, obstacle, padding) || polygonsTouch(end, obstacle, padding)) return true;
    // The start polygon and the swept edges cover the exact translation,
    // including the indentation at the back of the wave.
    for (let i = 0; i < start.length; i++) {
      const j = (i + 1) % start.length;
      if (polygonsTouch([start[i], start[j], end[j], end[i]], obstacle, padding)) return true;
    }
    return false;
  }

  function waveObstacleContact(x, y, angle, scale) {
    if (game.noclip || game.obstacles.length === 0) return null;
    const sweep = game.speedMultiplier > 1 && x > game.distance;
    const startX = sweep ? game.distance : x;
    const minY = sweep ? Math.min(y, game.y) : y;
    const maxY = sweep ? Math.max(y, game.y) : y;
    const radius = PLAYER_RADIUS * (game.mini ? .5 : 1) + Math.max(1.5, 2.4 * scale) / (2 * scale) + 5;
    let endShape, startShape, contact = null;
    const inspect = (points, padding, cause) => {
      if (!sweep) {
        if (polygonsTouch(endShape.points, points, padding)) contact = { fraction: 1, cause };
        return;
      }
      if (!sweptPlayerTouches(startShape.points, endShape.points, points, padding)) return;
      let low = 0, high = 1;
      for (let i = 0; i < 9; i++) {
        const middle = (low + high) / 2;
        const sample = playerHitboxAt(startX + (x - startX) * middle, game.y + (y - game.y) * middle, angle);
        if (sweptPlayerTouches(startShape.points, sample.points, points, padding)) high = middle;
        else low = middle;
      }
      if (!contact || high < contact.fraction) contact = { fraction: high, cause };
    };

    for (const obstacle of game.obstacles) {
      const bounds = obstacle.bounds;
      if (bounds.left - radius > x || bounds.right + radius < startX ||
          bounds.top - radius > maxY || bounds.bottom + radius < minY) continue;
      endShape ??= playerHitboxAt(x, y, angle);
      if (sweep) startShape ??= playerHitboxAt(startX, game.y, angle);
      const spikePadding = endShape.strokeRadius + Math.max(1.5, 2.2 * scale) / (2 * scale);
      const blockPadding = endShape.strokeRadius + Math.max(1.4, 2.4 * scale) / (2 * scale);
      for (const points of obstacle.triangles) inspect(points, spikePadding, 'spike');
      const polygonCause = obstacle.type === 'saw' ? 'saw' : 'block';
      for (const points of obstacle.polygons) inspect(points, blockPadding, polygonCause);
      if (contact && !sweep) break;
    }
    return contact;
  }

  function moveWaveTo(x, y, angle, scale) {
    const contact = waveObstacleContact(x, y, angle, scale);
    if (contact) {
      x = game.distance + (x - game.distance) * contact.fraction;
      y = game.y + (y - game.y) * contact.fraction;
      game.deathCause = contact.cause;
    }
    game.distance = x;
    game.y = y;
    game.angle = angle;
    appendTrailPoint(x, y);
    return !contact;
  }

  function fatalWallSide(wall) {
    const ceiling = wall.ceiling && wall.ceilingKind !== 'horizontal';
    const floor = wall.floor && wall.floorKind !== 'horizontal';
    if (ceiling && (!floor || wall.ceilingDepth >= wall.floorDepth)) return 'ceiling';
    return floor ? 'floor' : null;
  }

  function sampleFatalWall(startX, startY, endX, endY, angle, shape, wall, wallStrokeRadius) {
    let side = fatalWallSide(wall), sampleX = endX, sampleY = endY;
    if (game.speedMultiplier > 1) {
      const dx = endX - startX;
      // Between a hitbox vertex and a terrain corner crossing, clearance
      // varies linearly. Check those crossings as well as the endpoint.
      for (const node of game.terrainNodes) {
        if (node.x < startX - PLAYER_RADIUS - 2) continue;
        if (node.x > endX + PLAYER_RADIUS + 2) break;
        for (const point of shape.points) {
          const x = endX + node.x - point[0];
          if (x <= startX || x >= sampleX) continue;
          const y = startY + (endY - startY) * (x - startX) / dx;
          const candidate = playerHitboxAt(x, y, angle);
          const hit = fatalWallSide(playerWallContact(candidate.points, candidate.strokeRadius + wallStrokeRadius));
          if (hit) { side = hit; sampleX = x; sampleY = y; }
        }
      }
    }
    if (!side) return null;
    return sweepTerrainContact(startX, startY, sampleX, sampleY, angle, wallStrokeRadius, side);
  }

  function advanceWaveSegment(endX, scale) {
    const startX = game.distance, startY = game.y, dx = endX - startX;
    if (dx <= 1e-9) return true;
    const wallStrokeRadius = Math.max(2, 3 * scale) / (2 * scale);
    const verticalDirection = game.physicsHeld ? (game.gravityInverted ? 1 : -1) : (game.gravityInverted ? -1 : 1);
    const verticalRatio = game.mini ? 2 : 1;
    const movementAngle = Math.atan2(verticalDirection * verticalRatio, 1);
    const previousSlide = game.wallSlide;
    const pushesPreviousWall = (previousSlide === 'ceiling' && verticalDirection < 0) || (previousSlide === 'floor' && verticalDirection > 0);
    let candidateY = pushesPreviousWall ? startY : startY + verticalDirection * dx * verticalRatio;
    let candidateAngle = pushesPreviousWall ? 0 : movementAngle;
    let playerShape = playerHitboxAt(endX, candidateY, candidateAngle);
    let wall = playerWallContact(playerShape.points, playerShape.strokeRadius + wallStrokeRadius);

    if (pushesPreviousWall) {
      const separation = previousSlide === 'ceiling' ? wall.ceilingSeparation : wall.floorSeparation;
      const stillFollowingFlatWall = terrainContactKindAt(endX, previousSlide) === 'horizontal' && separation >= -PLAYER_RADIUS;
      if (stillFollowingFlatWall) {
        const contact = game.noclip ? null : sampleFatalWall(startX, startY, endX, startY, 0, playerShape, wall, wallStrokeRadius);
        if (!contact) return moveWaveTo(endX, startY, 0, scale);
        if (moveWaveTo(contact.x, contact.y, 0, scale)) game.deathCause = 'terrain';
        return false;
      }
      // The boundary ended or turned. Leave it from the current world point;
      // never push the player away by rewriting its position.
      game.wallSlide = null;
      candidateY = startY + verticalDirection * dx * verticalRatio; candidateAngle = movementAngle;
      playerShape = playerHitboxAt(endX, candidateY, candidateAngle);
      wall = playerWallContact(playerShape.points, playerShape.strokeRadius + wallStrokeRadius);
    }

    const fatalContact = game.noclip ? null : sampleFatalWall(startX, startY, endX, candidateY, candidateAngle, playerShape, wall, wallStrokeRadius);
    if (fatalContact) {
      game.wallSlide = null;
      if (moveWaveTo(fatalContact.x, fatalContact.y, candidateAngle, scale)) game.deathCause = 'terrain';
      return false;
    }

    const enteringSide = verticalDirection < 0 && wall.ceiling ? 'ceiling' : verticalDirection > 0 && wall.floor ? 'floor' : null;
    if (enteringSide) {
      const contactKind = enteringSide === 'ceiling' ? wall.ceilingKind : wall.floorKind;
      if (contactKind === 'horizontal') {
        const contact = sweepTerrainContact(startX, startY, endX, candidateY, candidateAngle, wallStrokeRadius, enteringSide);
        // Finish the same fixed tick horizontally from the first wall-touch
        // point, rather than moving diagonally and snapping back afterward.
        if (!moveWaveTo(contact.x, contact.y, candidateAngle, scale)) return false;
        game.wallSlide = enteringSide;
        return moveWaveTo(endX, contact.y, 0, scale);
      }
      if (game.noclip) {
        const contact = sweepTerrainContact(startX, startY, endX, candidateY, candidateAngle, wallStrokeRadius, enteringSide);
        appendTrailPoint(contact.x, contact.y);
        candidateAngle = 0; game.wallSlide = enteringSide;
        for (let pass = 0; pass < 4; pass++) {
          playerShape = playerHitboxAt(endX, candidateY, candidateAngle);
          wall = playerWallContact(playerShape.points, playerShape.strokeRadius + wallStrokeRadius);
          const penetration = enteringSide === 'ceiling' ? wall.ceilingDepth : wall.floorDepth;
          if (penetration <= 1e-7) break;
          if (enteringSide === 'ceiling') candidateY += penetration; else candidateY -= penetration;
        }
      }
    } else {
      game.wallSlide = null;
    }
    return moveWaveTo(endX, candidateY, candidateAngle, scale);
  }

  function advanceWaveTo(endX, maxStep, scale) {
    while (endX - game.distance > maxStep + 1e-9) {
      if (!advanceWaveSegment(game.distance + maxStep, scale)) return false;
    }
    return advanceWaveSegment(endX, scale);
  }

  function applyPortal(portal, centerY) {
    if (game.mode === 'hard' && portal.type !== 'gravity-inverted' && portal.type !== 'gravity-normal') {
      portal.applied = true;
      return;
    }
    captureRunAchievements();
    const wasMini = game.mini, wasInverted = game.gravityInverted, previousTier = game.speedTier;
    switch (portal.type) {
      case 'mini': game.mini = true; break;
      case 'normal': game.mini = false; break;
      case 'gravity-inverted': game.gravityInverted = true; break;
      case 'gravity-normal': game.gravityInverted = false; break;
      case 'speed':
        game.speedTier = portal.speedTier;
        game.speedMultiplier = SPEED_PORTAL_RATES[portal.speedTier];
        break;
    }
    portal.applied = true;
    if (previousTier !== game.speedTier) {
      game.achievementSpeedStart = game.speedTier === 4 ? game.distance : null;
      game.achievementSpeedMarker = -1;
    }
    if (wasMini !== game.mini || wasInverted !== game.gravityInverted || previousTier !== game.speedTier) {
      emitPortalBurst(portal.x, centerY, portalColor(portal));
    }
  }

  function advanceWaveTime(dt, scale) {
    let remainingTime = dt;
    const maxStep = BASE_WAVE_VELOCITY * PHYSICS_STEP;
    for (const portal of game.portals) {
      if (portal.applied || portal.x < game.distance - 1e-8) continue;
      const velocity = BASE_WAVE_VELOCITY * game.speedMultiplier;
      const timeToPortal = Math.max(0, portal.x - game.distance) / velocity;
      if (timeToPortal > remainingTime + 1e-10) break;
      if (!advanceWaveTo(portal.x, maxStep, scale)) return false;
      remainingTime = Math.max(0, remainingTime - timeToPortal);
      // The ring stops short of the walls, but the trigger covers those
      // margins too, so even a mini wave against a wall crosses the gate.
      const passage = terrainAt(portal.x);
      if (game.y >= passage.top && game.y <= passage.bottom) applyPortal(portal, passage.center);
    }
    return advanceWaveTo(game.distance + BASE_WAVE_VELOCITY * game.speedMultiplier * remainingTime, maxStep, scale);
  }

  function updatePhysics(dt, canvas) {
    if (!game || game.paused || game.ended) return;
    const width = canvas.clientWidth, scale = Math.min(width / WORLD.width, canvas.clientHeight / WORLD.height);
    if (scale <= 0) return;
    const viewWorldWidth = width / (scale * .97);
    ensureTerrain(viewWorldWidth);
    game.previousDistance = game.distance;
    game.previousY = game.y;
    const farthestX = game.distance + BASE_WAVE_VELOCITY * MAX_SPEED_MULTIPLIER * dt;
    ensurePortals(farthestX + viewWorldWidth / 2 + 320, game.distance - viewWorldWidth / 2);
    while (game.nextPatternX < farthestX + viewWorldWidth / 2 + 300) {
      const pattern = makeObstaclePattern(game.nextPatternIndex++, game.nextPatternX);
      game.obstacles.push(...pattern.obstacles);
      game.nextPatternX = pattern.nextX;
    }
    const alive = advanceWaveTime(dt, scale);
    game.worldTime += dt;
    captureRunAchievements();
    updateVisualEffects(dt);
    const reachedCoinMilestone = Math.floor(game.distance / 1000);
    if (reachedCoinMilestone > game.coinMilestone) {
      const earned = reachedCoinMilestone - game.coinMilestone;
      game.coinMilestone = reachedCoinMilestone;
      if (!game.noclipUsed) { game.runCoins += earned; save.coins += earned; persist(); }
    }
    const trailScale = scale * game.cameraZoom;
    pruneTrailBefore(game.distance - width / (2 * trailScale) - 16 / trailScale);
    if (!alive) { endGame(); return; }

    let retained = 0;
    const removeBefore = game.distance - viewWorldWidth / 2 - 160;
    for (let i = 0; i < game.obstacles.length; i++) {
      const obstacle = game.obstacles[i];
      if (obstacle.x + obstacle.width < removeBefore) recycleObstacle(obstacle);
      else game.obstacles[retained++] = obstacle;
    }
    game.obstacles.length = retained;
    if (game.visualAngleTarget !== game.angle) {
      game.visualAngleFrom = game.visualAngle;
      game.visualAngleTarget = game.angle;
      game.visualAngleElapsed = 0;
    }
    if (game.visualAngleElapsed < SKIN_ROTATION_LERP_SECONDS) {
      game.visualAngleElapsed = Math.min(SKIN_ROTATION_LERP_SECONDS, game.visualAngleElapsed + dt);
      const rotationProgress = game.visualAngleElapsed / SKIN_ROTATION_LERP_SECONDS;
      game.visualAngle = game.visualAngleFrom + (game.visualAngleTarget - game.visualAngleFrom) * rotationProgress;
    } else {
      game.visualAngle = game.visualAngleTarget;
    }
    if (game.ui?.noclipDot && game.displayedNoclip !== game.noclip) {
      game.ui.noclipDot.dataset.active = game.noclip ? 'true' : 'false';
      game.ui.noclipDot.setAttribute('aria-label', t(game.noclip ? 'noclipOn' : 'noclipOff'));
      game.displayedNoclip = game.noclip;
    }

    refreshCpsDisplay();
  }

  function renderGame(timestamp, ctx, canvas) {
    if (!game) return;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    const baseScale = Math.min(width / WORLD.width, height / WORLD.height);
    const cameraElapsed = game.cameraAt === null ? 0 : Math.min(.1, Math.max(0, (timestamp - game.cameraAt) / 1000));
    game.cameraAt = timestamp;
    const targetRouteY = routeAt(game.distance + 220);
    const visibleHalfHeight = height / (2 * baseScale * game.cameraZoom);
    const playerOffset = game.y - game.cameraY, playerDistance = Math.abs(playerOffset);
    const followThreshold = visibleHalfHeight * .48, followRest = visibleHalfHeight * .62;
    let targetCameraY = game.cameraY;
    if (playerDistance > followThreshold) {
      const restingOffset = Math.sign(playerOffset) * Math.min(followRest, followThreshold + (playerDistance - followThreshold) * .28);
      targetCameraY = game.y - restingOffset;
    }
    const routeOffset = targetRouteY - game.cameraY, routeThreshold = visibleHalfHeight * .58;
    if (Math.abs(routeOffset) > routeThreshold) {
      const routeTarget = targetRouteY - Math.sign(routeOffset) * (routeThreshold + 12);
      targetCameraY += Math.max(-18, Math.min(18, (routeTarget - targetCameraY) * .12));
    }
    targetCameraY = Math.max(95, Math.min(WORLD.height - 95, targetCameraY));
    const targetGap = terrainAt(game.distance + 260).gap;
    const targetZoom = Math.max(.97, Math.min(1.03, 1 + (150 - targetGap) * .00014));
    const cameraEase = 1 - Math.exp(-1.35 * cameraElapsed), zoomEase = 1 - Math.exp(-.9 * cameraElapsed);
    game.cameraY += (targetCameraY - game.cameraY) * cameraEase;
    game.cameraZoom += (targetZoom - game.cameraZoom) * zoomEase;
    const scale = baseScale * game.cameraZoom, offsetX = 0;
    const offsetY = (height - WORLD.height * scale) / 2 + (WORLD.height / 2 - game.cameraY) * scale;
    const playerX = width / 2;
    const backdropIndex = mapBackdropIndex(game.distance);
    const theme = MAP_BACKDROPS[backdropIndex], previousTheme = MAP_BACKDROPS[Math.max(0, backdropIndex - 1)];
    const blend = backdropBlendAt(game.distance, backdropIndex);
    const ceilingColor = blendMapColor(previousTheme.walls[0], theme.walls[0], blend);
    const floorColor = blendMapColor(previousTheme.walls[1], theme.walls[1], blend);
    game.obstacleFill = blendMapColor(previousTheme.walls[2], theme.walls[2], blend);
    ctx.clearRect(0, 0, width, height);
    if (blend < 1) drawBackdropLayer(ctx, width, height, previousTheme, 1);
    drawBackdropLayer(ctx, width, height, theme, blend);
    drawTerrain(ctx, width, height, scale, offsetY, playerX, ceilingColor, floorColor);
    drawObstacles(ctx, timestamp, scale, offsetX, offsetY, playerX, width, height);
    drawPortals(ctx, scale, offsetX, offsetY, playerX, width);
    drawVisualEffects(ctx, scale, offsetX, offsetY, playerX, width);

    const playerScreenX = offsetX + playerX, playerScreenY = offsetY + game.y * scale;
    drawTrailPath(ctx, scale, offsetX, offsetY, playerX);
    ctx.save(); ctx.translate(playerScreenX, playerScreenY); ctx.rotate(game.visualAngle); drawWaveIcon(ctx, save.icon, PLAYER_ICON_WIDTH * scale * (game.mini ? .5 : 1)); ctx.restore();
    if (save.showHitbox) drawHitboxes(ctx, scale, offsetX, offsetY, playerX, width);
    const displayedDistance = Math.floor(game.distance / 10);
    if (game.ui.progress && game.displayedDistance !== displayedDistance) {
      game.ui.progress.firstChild.nodeValue = String(displayedDistance); game.displayedDistance = displayedDistance;
    }
    const modeBest = bestForMode(game.mode);
    const displayedBest = game.noclipUsed ? modeBest : Math.max(modeBest, displayedDistance);
    if (game.ui.best && game.displayedBest !== displayedBest) { game.ui.best.textContent = `${displayedBest}m`; game.displayedBest = displayedBest; }
    if (game.ui.noclipDot && game.displayedNoclip !== game.noclip) {
      game.ui.noclipDot.dataset.active = game.noclip ? 'true' : 'false';
      game.ui.noclipDot.setAttribute('aria-label', t(game.noclip ? 'noclipOn' : 'noclipOff'));
      game.displayedNoclip = game.noclip;
    }
    game.fpsFrames++;
    if (game.fpsSampleAt === null) { game.fpsSampleAt = timestamp; game.fpsFrames = 0; }
    else if (timestamp - game.fpsSampleAt >= 500) {
      const sampleMs = timestamp - game.fpsSampleAt;
      game.fps = Math.round(game.fpsFrames * 1000 / sampleMs);
      if (game.ui.fps) game.ui.fps.textContent = `${game.fps} FPS`;
      window.infinityWavePerformance = {
        fps: game.fps,
        frameLimit: save.fpsLimit || 'unlimited',
        averageRenderMs: Number((game.renderCostMs / Math.max(1, game.fpsFrames)).toFixed(3)),
        maximumRenderMs: Number(game.maxRenderCostMs.toFixed(3)),
        averagePhysicsStepMs: Number((game.physicsCostMs / Math.max(1, game.physicsSamples)).toFixed(3)),
        overBudgetFrames: game.overBudgetFrames,
        activeObstacles: game.obstacles.length,
        visibleObstacles: game.drawnObstacleCount,
        activePortals: game.portals.length,
        visiblePortals: game.drawnPortalCount,
        activeParticles: game.effects.length,
        visibleParticles: game.drawnEffectCount,
        obstaclePoolSize: obstaclePool.length,
        particlePoolSize: effectPool.length,
        obstaclePoolReuses,
        particlePoolReuses: effectPoolReuses,
        distance: Math.floor(game.distance / 10),
        miniMode: game.mini,
        speedTier: game.speedTier,
        speedMultiplier: game.speedMultiplier,
        cameraY: Number(game.cameraY.toFixed(1)),
        cameraZoom: Number(game.cameraZoom.toFixed(3)),
      };
      game.fpsFrames = 0; game.fpsSampleAt = timestamp; game.renderCostMs = 0; game.maxRenderCostMs = 0; game.physicsCostMs = 0; game.physicsSamples = 0; game.overBudgetFrames = 0;
    }
  }

  function refreshCpsDisplay() {
    if (!game) return;
    const now = performance.now();
    while (game.clickTimes.length && now - game.clickTimes[0] >= 1000) game.clickTimes.shift();
    const current = game.clickTimes.length;
    game.maxCps = Math.max(game.maxCps, current);
    const display = `${current}/${game.clickCount}/${game.maxCps} CPS`;
    if (game.ui?.cps && game.cpsDisplayText !== display) { game.ui.cps.textContent = display; game.cpsDisplayText = display; }
  }
  function registerGameClick(){if(!game||game.paused||game.ended)return;game.clickTimes.push(performance.now());game.clickCount++;refreshCpsDisplay();}
  function traceIconShape(path, points, close = false) {
    path.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) path.lineTo(points[i][0], points[i][1]);
    if (close) path.closePath();
  }

  function drawWaveIcon(ctx, index, width) {
    const skin = SKINS[index] || SKINS[0];
    const secondary = colorValue(save.secondaryColor);
    ctx.save();
    ctx.scale(width / 100, width / 100);
    ctx.translate(-50, -35);
    ctx.fillStyle = colorValue(save.mainColor);
    ctx.strokeStyle = secondary;
    ctx.lineWidth = ICON_OUTLINE_WIDTH;
    ctx.lineJoin = 'miter';
    ctx.miterLimit = 4;
    ctx.lineCap = 'butt';

    let paths = skinPathCache[index];
    if (typeof Path2D !== 'undefined') {
      if (!waveIconBodyPath) {
        waveIconBodyPath = new Path2D();
        traceIconShape(waveIconBodyPath, WAVE_ICON_BODY, true);
      }
      if (!paths) {
        const facets = skin.facets ? new Path2D() : null;
        const lines = skin.lines ? new Path2D() : null;
        if (facets) for (const facet of skin.facets) traceIconShape(facets, facet, true);
        if (lines) for (const line of skin.lines) traceIconShape(lines, line);
        paths = skinPathCache[index] = { facets, lines };
      }
      ctx.fill(waveIconBodyPath);
      ctx.stroke(waveIconBodyPath);
      ctx.fillStyle = secondary;
      if (paths.facets) ctx.fill(paths.facets);
      ctx.lineWidth = ICON_LINE_WIDTH;
      if (paths.lines) ctx.stroke(paths.lines);
    } else {
      ctx.beginPath();
      traceIconShape(ctx, WAVE_ICON_BODY, true);
      ctx.fill();
      ctx.stroke();
      if (skin.facets) {
        ctx.beginPath();
        for (const facet of skin.facets) traceIconShape(ctx, facet, true);
        ctx.fillStyle = secondary;
        ctx.fill();
      }
      if (skin.lines) {
        ctx.beginPath();
        for (const line of skin.lines) traceIconShape(ctx, line);
        ctx.lineWidth = ICON_LINE_WIDTH;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function renderOverlay(){
    if(!game)return;const overlay=app.querySelector('#overlay');if(!overlay)return;overlay.hidden=Boolean(game.resumeCountdown||game.startCountdown)||(!game.paused&&!game.ended);if(overlay.hidden)return;
    const score=Math.floor(game.distance/10),modeBest=bestForMode(game.mode),best=game.noclipUsed?modeBest:Math.max(modeBest,score);
    app.querySelector('#overlay-title').textContent=t(game.ended?'gameOver':'pause');app.querySelector('#overlay-score').textContent=`${score}m`;app.querySelector('#overlay-best').textContent=`${best}m`;
    const coinReward = app.querySelector('#run-coin-reward');
    coinReward.hidden = !game.ended;
    if (game.ended) app.querySelector('#run-coin-count').textContent = `+${game.runCoins}`;
    app.querySelector('#new-record').hidden=!game.ended||!game.newRecord;
    const confetti=app.querySelector('#confetti');
    if (game.ended) {
      const burstY = Math.max(12, Math.min(88, game.y / WORLD.height * 100));
      const deathBurst = save.decorations ? Array.from({length:22},(_,i)=>`<i class="death-spark" style="--x:50%;--y:${burstY}%;--dx:${(Math.random()-.5)*280}px;--dy:${(Math.random()-.5)*260}px;--turn:${Math.random()*360}deg;--delay:${Math.random()*.12}s"></i>`).join('') : '';
      const fragments = save.decorations ? Array.from({length:12},(_,i)=>`<i class="death-fragment piece-${i%4}" style="--x:50%;--y:${burstY}%;--dx:${(Math.random()-.5)*230}px;--dy:${(Math.random()-.5)*190}px;--turn:${Math.random()*520-260}deg;--delay:${Math.random()*.06}s"></i>`).join('') : '';
      const recordBurst = save.decorations && game.newRecord ? Array.from({length:30},()=>`<i class="record-spark" style="--x:${Math.random()*100}%;--fall:${1+Math.random()*1.4}s;--delay:${Math.random()*.4}s;--turn:${Math.random()*360}deg"></i>`).join('') : '';
      confetti.innerHTML = deathBurst + fragments + recordBurst;
    } else confetti.innerHTML='';
    app.querySelector('#overlay-actions').innerHTML=game.ended
      ?`${button(`⌂　${t('home')}`,'home')}${button(`↻　${t('restart')}`,'retry','overlay-restart')}`
      :`${button(`⌂　${t('home')}`,'home')}${button(`↻　${t('restart')}`,'retry')}${button(`▶　${t('resume')}`,'resume','overlay-resume')}`;
  }
  function recordBest() {
    if (!game || game.noclipUsed) return false;
    const value = Math.floor(game.distance / 10), key = GAME_MODES[game.mode].recordKey;
    if (value <= save[key]) return false;
    save[key] = value;
    persist();
    return true;
  }
  function canRestartGame() {
    return game && (!game.ended || performance.now() >= game.restartAvailableAt);
  }
  function endGame() {
    if (!game || game.ended) return;
    cancelStartCountdown();
    const endedGame = game;
    captureRunAchievements();
    endedGame.ended = true;
    endedGame.restartAvailableAt = performance.now() + (save.restartDelay ? DEATH_RESTART_DELAY_MS : 0);
    if (endedGame.heldKeys.has(' ')) consumedShortcuts.add(' ');
    endedGame.newRecord = recordBest();
    if (!endedGame.noclip && !endedGame.noclipUsed) {
      save.achievementStats.deaths++;
      syncAchievements(true);
    }
    persist();
    playSfx(endedGame.newRecord ? 'record' : 'death');
    renderOverlay();

    const restartButton = app.querySelector('.overlay-restart');
    if (!restartButton) return;
    const remaining = endedGame.restartAvailableAt - performance.now();
    if (remaining <= 0) return;
    restartButton.disabled = true;
    endedGame.restartUnlockTimer = setTimeout(() => {
      if (game === endedGame) restartButton.disabled = false;
    }, Math.ceil(remaining));
  }
  function cancelStartCountdown() {
    const countdown = game?.startCountdown;
    if (!countdown) return;
    clearTimeout(countdown.timer);
    countdown.element.hidden = true;
    game.startCountdown = null;
  }
  function startInitialCountdown() {
    if (!game || game.ended || game.startCountdown) return;
    const activeGame = game;
    const countdown = { element: app.querySelector('#resume-countdown'), timer: null };
    activeGame.startCountdown = countdown;
    activeGame.paused = true;
    countdown.element.setAttribute('data-kind', 'start');
    countdown.element.hidden = false;
    renderOverlay();
    function showNumber(number) {
      const digit = document.createElement('span');
      digit.textContent = String(number);
      countdown.element.replaceChildren(digit);
      countdown.timer = setTimeout(() => {
        if (game !== activeGame || game.startCountdown !== countdown) return;
        if (number > 1) { showNumber(number - 1); return; }
        const word = document.createElement('span');
        word.className = 'countdown-start';
        word.textContent = t('startNow');
        countdown.element.replaceChildren(word);
        activeGame.held = activeGame.pointerHeld || activeGame.heldKeys.size > 0;
        activeGame.physicsHeld = activeGame.held;
        activeGame.inputChanges.length = 0;
        resumeGame();
        countdown.timer = setTimeout(() => {
          if (game === activeGame && game.startCountdown === countdown) cancelStartCountdown();
        }, 600);
      }, 1000);
    }
    showNumber(3);
  }
  function cancelResumeCountdown() {
    const countdown = game?.resumeCountdown;
    if (!countdown) return;
    clearTimeout(countdown.timer);
    countdown.element.hidden = true;
    game.resumeCountdown = null;
  }
  function resumeGame() {
    if (!game?.paused || game.ended) return;
    cancelResumeCountdown();
    game.paused = false;
    game.lastFrameAt = null;
    game.simulationTime = null;
    game.lastRenderAt = null;
    game.cameraAt = null;
    game.accumulator = 0;
    game.fpsFrames = 0;
    game.fpsSampleAt = null;
    game.rafId = requestAnimationFrame(game.frame);
    renderOverlay();
  }
  function startResumeCountdown() {
    if (!game?.paused || game.ended || game.resumeCountdown) return;
    if (!save.resumeCountdown) {
      resumeGame();
      return;
    }
    const activeGame = game;
    const countdown = { element: app.querySelector('#resume-countdown'), timer: null };
    game.resumeCountdown = countdown;
    countdown.element.setAttribute('data-kind', 'resume');
    renderOverlay();
    countdown.element.hidden = false;

    function showNumber(number) {
      const digit = document.createElement('span');
      digit.textContent = String(number);
      countdown.element.replaceChildren(digit);
      countdown.timer = setTimeout(() => {
        if (game !== activeGame || game.resumeCountdown !== countdown) return;
        if (number > 1) {
          showNumber(number - 1);
          return;
        }
        resumeGame();
      }, 1000);
    }
    showNumber(3);
  }
  function pauseGame() {
    if (!game || game.ended) return;
    if (game.startCountdown) {
      const wasWaiting = game.paused;
      cancelStartCountdown();
      if (wasWaiting) {
        game.held = game.pointerHeld || game.heldKeys.size > 0;
        game.physicsHeld = game.held;
        game.inputChanges.length = 0;
        renderOverlay();
        return;
      }
    }
    if (game.paused) {
      startResumeCountdown();
      return;
    }
    game.paused = true;
    cancelAnimationFrame(game.rafId);
    if (achievementsDirty) persist();
    renderOverlay();
  }
  function stopGame(){
    if(!game)return;
    captureRunAchievements();
    if (achievementsDirty) persist();
    cancelStartCountdown();
    cancelResumeCountdown();
    clearTimeout(game.restartUnlockTimer);
    recordBest(); cancelAnimationFrame(game.rafId); game.resizeObserver?.disconnect(); window.removeEventListener('resize',game.resize);
    for (const obstacle of game.obstacles) recycleObstacle(obstacle);
    for (const particle of game.effects) effectPool.push(particle);
    game.obstacles.length = 0; game.effects.length = 0; game = null;
  }

  document.addEventListener('keydown',event=>{
    const key=normalizeInputKey(event.key,event.code);
    if(key==='tab'){
      event.preventDefault();
      if (currentView === 'game' && game && !event.repeat) {
        if (game.startCountdown && game.paused) {
          pauseGame();
        } else if (game.resumeCountdown) {
          cancelResumeCountdown();
          renderOverlay();
        } else if (game.ended || game.paused) showHome();
        else pauseGame();
      }
      return;
    }
    if(key===' '&&currentView==='home'){
      event.preventDefault();
      if(!event.repeat){consumedShortcuts.add(key);startGame();}
      return;
    }
    if(currentView!=='game'||!game)return;
    if (game.startCountdown && game.paused) {
      if (key === ' ' || save.controls.riseKeys.includes(key)) event.preventDefault();
      if (save.controls.riseKeys.includes(key) && !consumedShortcuts.has(key)) game.heldKeys.add(key);
      return;
    }
    if(key==='r'&&!game.ended&&(game.paused||!save.controls.riseKeys.includes(key))){event.preventDefault();if(!event.repeat){consumedShortcuts.add(key);startGame();}return;}
    if(consumedShortcuts.has(key)){if(key===' ')event.preventDefault();return;}
    if(key===' '){
      event.preventDefault();
      if (game.ended) {
        if (!event.repeat) {
          consumedShortcuts.add(key);
          if (canRestartGame()) startGame();
        }
        return;
      }
      if(game.paused){if(!event.repeat&&!consumedShortcuts.has(key)){consumedShortcuts.add(key);pauseGame();}return;}
      if(!save.controls.riseKeys.includes(key))return;
      if(!game.heldKeys.has(key)){game.heldKeys.add(key);queueHeldState(true,event.timeStamp);registerGameClick();}
      return;
    }
    if(game.ended||game.paused)return;
    if(save.controls.riseKeys.includes(key)){event.preventDefault();if(!game.heldKeys.has(key)){game.heldKeys.add(key);queueHeldState(true,event.timeStamp);registerGameClick();}}
  });
  document.addEventListener('keyup',event=>{const key=normalizeInputKey(event.key,event.code);consumedShortcuts.delete(key);if(!game)return;game.heldKeys.delete(key);queueHeldState(game.pointerHeld||game.heldKeys.size>0,event.timeStamp);});
  document.addEventListener('pointerdown',event=>{if(currentView!=='game'||!game||game.ended||event.target.closest('button'))return;if(game.paused){if(game.startCountdown)game.pointerHeld=true;return;}if(!game.pointerHeld)registerGameClick();game.pointerHeld=true;queueHeldState(true,event.timeStamp);});
  document.addEventListener('pointerup',event=>{if(game){game.pointerHeld=false;queueHeldState(game.heldKeys.size>0,event.timeStamp);}});
  window.addEventListener('blur',event=>{consumedShortcuts.clear();if(game){game.pointerHeld=false;game.heldKeys.clear();queueHeldState(false,event.timeStamp);}});
  app.addEventListener('pointerover',event=>{const target=event.target.closest('button');if(target&&!target.disabled&&!target.contains(event.relatedTarget))playSfx('ui-hover');});
  app.addEventListener('click',event=>{
    if(event.target.closest('button'))playSfx('ui-click');
    const target=event.target.closest('[data-action]');if(!target)return;const action=target.dataset.action;
    if(action==='home')showHome();
    if(action==='select-game-mode')selectGameMode(target.dataset.gameMode);
    if(action==='icons')showIcons();
    if(action==='achievements')showAchievements();
    if(action==='claim-achievement')void claimAchievement(target.dataset.achievement);
    if(action==='settings')showSettings();
    if (action === 'toggle-fullscreen') {
      const result = document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.();
      result?.catch(() => {});
    }
    if(action==='toggle-cps'){save.showCps=!save.showCps;persist();showSettings();}
    if(action==='toggle-hitbox'){save.showHitbox=!save.showHitbox;persist();showSettings();}
    if(action==='toggle-restart-delay'){save.restartDelay=!save.restartDelay;persist();showSettings();}
    if(action==='toggle-resume-countdown'){save.resumeCountdown=!save.resumeCountdown;persist();showSettings();}
    if(action==='toggle-noclip'){
      save.noclip=!save.noclip;
      if(game){
        game.noclip=save.noclip;
        if(game.noclip&&!game.noclipUsed){invalidateRunAchievements();game.noclipUsed=true;save.coins=Math.max(0,save.coins-game.runCoins);game.runCoins=0;}
        if(game.ui?.noclipDot){game.ui.noclipDot.dataset.active=game.noclip?'true':'false';game.ui.noclipDot.setAttribute('aria-label',t(game.noclip?'noclipOn':'noclipOff'));game.displayedNoclip=game.noclip;}
      }
      else if(currentView==='home'){
        const toggle=app.querySelector('.noclip-toggle');
        if(toggle){toggle.classList.toggle('active',save.noclip);toggle.setAttribute('aria-pressed',String(save.noclip));toggle.innerHTML=`<span class="noclip-knob"></span><span>${t(save.noclip?'on':'off')}</span>`;}
      }
      else showSettings();
      persist();
    }
    if(action==='reset-settings'){save.controls=structuredClone(defaults.controls);save.restartDelay=defaults.restartDelay;save.resumeCountdown=defaults.resumeCountdown;save.musicVolume=defaults.musicVolume;save.sfxVolume=defaults.sfxVolume;save.fpsLimit=defaults.fpsLimit;save.showFps=defaults.showFps;save.showCps=defaults.showCps;save.showHitbox=defaults.showHitbox;save.decorations=defaults.decorations;persist();showSettings();}
    if(action==='add-control'){
      captureControlKey(target,key=>{
        if(save.controls.riseKeys.includes(key)){target.textContent=t('duplicateKey');return false;}
        save.controls.riseKeys.push(key);persist();showSettings();return true;
      });
    }
    if(action==='infinite')startGame();
    if(action==='retry'&&canRestartGame())startGame();
    if(action==='resume')startResumeCountdown();
    if(action==='pause-toggle')pauseGame();
    if(action==='toggle-decorations'){save.decorations=!save.decorations;persist();showSettings();}
  });
  window.addEventListener('pagehide', () => { if (achievementsDirty) persist(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && achievementsDirty) persist(); });
  syncAchievements();
  persist();
  showHome();
})();
