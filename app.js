// =========================================================================
// 1. SAFE IN-MEMORY & LOCALSTORAGE WRAPPER (ZERO BLANK SCREEN GUARANTEE)
// =========================================================================
const safeStorage = (() => {
  const mem = {};
  return {
    getItem(k) {
      try { return window.localStorage.getItem(k); }
      catch (_) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; }
    },
    setItem(k, v) {
      mem[k] = String(v);
      try { window.localStorage.setItem(k, String(v)); } catch (_) {}
    },
    removeItem(k) {
      delete mem[k];
      try { window.localStorage.removeItem(k); } catch (_) {}
    }
  };
})();

const STORAGE_KEY = 'niflheim_bestiario_v4_74';
const UI_KEY = 'niflheim_ui_v1';
const HISTORY_KEY = 'niflheim_history_v1';

function readJSON(key, fallback) {
  try { const raw = safeStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
  catch (_) { return fallback; }
}
function saveUI() {
  safeStorage.setItem(UI_KEY, JSON.stringify({ creature: currentCreatureId, category: activeCategory, tab: currentTab, audio: soundFX.enabled }));
}

// =========================================================================
// 2. RARITY CONFIGURATION & WEB AUDIO SYNTHESIZER
// =========================================================================
const RARITY_CONFIG = {
  comun: {
    label: 'Común',
    color: '#94a3b8',
    bg: 'rgba(148, 163, 184, 0.14)',
    border: 'rgba(148, 163, 184, 0.45)',
    glow: 'rgba(148, 163, 184, 0.25)',
    shake: ''
  },
  poco_comun: {
    label: 'Poco Común',
    color: '#34d399',
    bg: 'rgba(16, 185, 129, 0.16)',
    border: 'rgba(52, 211, 153, 0.55)',
    glow: 'rgba(52, 211, 153, 0.35)',
    shake: ''
  },
  raro: {
    label: 'Raro',
    color: '#38bdf8',
    bg: 'rgba(14, 165, 233, 0.18)',
    border: 'rgba(56, 189, 248, 0.65)',
    glow: 'rgba(56, 189, 248, 0.45)',
    shake: ''
  },
  epico: {
    label: 'Épico',
    color: '#c084fc',
    bg: 'rgba(168, 85, 247, 0.22)',
    border: 'rgba(192, 132, 252, 0.75)',
    glow: 'rgba(192, 132, 252, 0.55)',
    shake: 'shake-epic'
  },
  legendario: {
    label: 'Legendario',
    color: '#fbbf24',
    bg: 'rgba(245, 158, 11, 0.24)',
    border: 'rgba(251, 191, 36, 0.85)',
    glow: 'rgba(251, 191, 36, 0.65)',
    shake: 'shake-legendary'
  },
  mitico: {
    label: 'Mítico',
    color: '#fb7185',
    bg: 'rgba(244, 63, 94, 0.26)',
    border: 'rgba(251, 113, 133, 0.9)',
    glow: 'rgba(251, 113, 133, 0.75)',
    shake: 'shake-mythic'
  }
};

class GrimorioSoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }
  ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }
  playThrowWhoosh() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(130, now + 0.34);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }
  playDiceBounce(intensity = 1) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 260 + Math.random() * 140;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.08);
    gain.gain.setValueAtTime(0.22 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }
  playRarityFanfare(rarity) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chords = {
      comun: [220, 261.63],
      poco_comun: [293.66, 369.99, 440],
      raro: [329.63, 415.30, 493.88, 659.25],
      epico: [293.66, 349.23, 440, 587.33, 698.46],
      legendario: [261.63, 329.63, 392.00, 523.25, 659.25, 783.99],
      mitico: [220, 277.18, 329.63, 440, 554.37, 659.25, 880]
    };
    const notes = chords[rarity] || chords.comun;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = (rarity === 'legendario' || rarity === 'mitico') ? 'sawtooth' : 'triangle';
      const start = now + idx * 0.055;
      const dur = (rarity === 'legendario' || rarity === 'mitico') ? 0.75 : 0.45;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
  }
}
const soundFX = new GrimorioSoundFX();

// =========================================================================
// 3. SPECIFIC SVG ARTWORK FOR CREATURES & ALL 74 LOOT REWARD TYPES
// =========================================================================
function getCreaturePortraitSVG(category, name) {
  const n = (name || '').toLowerCase();
  const palettes = {
    'Humanoides': ['#f59e0b', '#78350f', '⚔️'],
    'Bestias': ['#84cc16', '#365314', '🐺'],
    'No muertos y constructos': ['#a855f7', '#3b0764', '💀'],
    'Criaturas de Fuego': ['#f97316', '#7c2d12', '🔥'],
    'Criaturas de Agua': ['#38bdf8', '#0c4a6e', '💧'],
    'Criaturas de Tierra': ['#d97706', '#451a03', '🪨'],
    'Criaturas de Viento': ['#2dd4bf', '#134e4a', '🌪️'],
    'Criaturas de Luz': ['#fde047', '#713f12', '☀️'],
    'Criaturas de Oscuridad': ['#818cf8', '#1e1b4b', '🌑'],
    'Guardianes elementales': ['#fbbf24', '#78350f', '🛡️'],
    'Jefes finales': ['#fb7185', '#881337', '👑']
  };
  let [c1, c2, glyph] = palettes[category] || ['#d4af37', '#1e293b', '🐉'];
  if (n.includes('ignavar')) { c1 = '#fb923c'; c2 = '#7c2d12'; glyph = '🐉'; }
  else if (n.includes('marenna')) { c1 = '#38bdf8'; c2 = '#0c4a6e'; glyph = '🧜‍♀️'; }
  else if (n.includes('zefirel')) { c1 = '#5eead4'; c2 = '#115e59'; glyph = '🧚'; }
  else if (n.includes('grondar')) { c1 = '#d6d3d1'; c2 = '#44403c'; glyph = '🗿'; }
  else if (n.includes('radiante') || n.includes('ángel')) { c1 = '#fef08a'; c2 = '#854d0e'; glyph = '👼'; }
  else if (n.includes('umbrío') || n.includes('primigenio')) { c1 = '#c084fc'; c2 = '#2e1065'; glyph = '👁️'; }

  return `<svg viewBox="0 0 100 100" class="w-full h-full">
    <defs>
      <radialGradient id="cg_${category.replace(/\s+/g,'')}" cx="50%" cy="45%" r="55%">
        <stop offset="0%" stop-color="${c1}" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="${c2}" stop-opacity="0.95"/>
      </radialGradient>
    </defs>
    <rect x="2" y="2" width="96" height="96" rx="16" fill="url(#cg_${category.replace(/\s+/g,'')})" stroke="${c1}" stroke-width="2"/>
    <circle cx="50" cy="50" r="36" fill="none" stroke="${c1}" stroke-opacity="0.35" stroke-width="1.2" stroke-dasharray="4 3"/>
    <polygon points="50,10 86,50 50,90 14,50" fill="none" stroke="${c1}" stroke-opacity="0.25" stroke-width="1"/>
    <text x="50" y="59" text-anchor="middle" font-size="36">${glyph}</text>
  </svg>`;
}

function getLootIllustrationSVG(itemName) {
  const t = (itemName || '').toLowerCase();

  // 1. Nada / Ceniza / Grava / Polvo / Escombros / Solo agua
  if (t.startsWith('nada') || t === 'ceniza' || t === 'grava' || t === 'polvo' || t === 'barro' || t === 'escombros' || t === 'solo agua' || t.includes('brisa que se disipa') || t.includes('brasas que se apagan') || t.includes('polvo brillante que se apaga')) {
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#131722"/>
      <path d="M16 46 Q32 34 48 46 Q38 52 26 52 Z" fill="#475569"/>
      <circle cx="24" cy="34" r="2" fill="#64748b"/>
      <circle cx="38" cy="28" r="1.5" fill="#64748b"/>
      <path d="M26 24 Q30 16 26 10 M36 22 Q40 15 36 9" stroke="#64748b" stroke-width="2" fill="none" stroke-linecap="round"/>
    </svg>`;
  }

  // 2. Tridente +1
  if (t.includes('tridente')) {
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#0c2438"/>
      <line x1="16" y1="50" x2="42" y2="24" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M36 18 L50 10 M42 24 L54 14 M46 28 L56 18" stroke="#bae6fd" stroke-width="3" stroke-linecap="round"/>
      <path d="M34 19 Q42 26 47 29" stroke="#d4af37" stroke-width="3" fill="none"/>
      <circle cx="48" cy="16" r="10" fill="#38bdf8" fill-opacity="0.18"/>
    </svg>`;
  }

  // 3. Martillo de guerra / Lucero del alba
  if (t.includes('martillo') || t.includes('lucero del alba')) {
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#231815"/>
      <line x1="16" y1="48" x2="44" y2="20" stroke="#92400e" stroke-width="4" stroke-linecap="round"/>
      <rect x="34" y="10" width="20" height="12" rx="3" transform="rotate(45 44 16)" fill="#cbd5e1" stroke="#f59e0b" stroke-width="1.5"/>
      <circle cx="44" cy="16" r="3" fill="#f97316"/>
    </svg>`;
  }

  // 4. Espada / Cimitarra / Daga / Arma +1
  if (t.includes('espada') || t.includes('cimitarra') || t.includes('daga') || t.includes('arma')) {
    const isMagic = t.includes('+1') || t.includes('runas');
    const bladeCol = isMagic ? '#38bdf8' : '#e2e8f0';
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#171c2b"/>
      <polygon points="48,12 52,16 26,42 22,38" fill="${bladeCol}"/>
      <line x1="18" y1="34" x2="30" y2="46" stroke="#d4af37" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="14" y1="50" x2="23" y2="41" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
      ${isMagic ? '<circle cx="44" cy="20" r="11" fill="#38bdf8" fill-opacity="0.22"/>' : ''}
    </svg>`;
  }

  // 5. Gran hacha
  if (t.includes('hacha')) {
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#1e1b18"/>
      <line x1="16" y1="50" x2="48" y2="18" stroke="#78350f" stroke-width="4" stroke-linecap="round"/>
      <path d="M36 14 Q52 14 52 30 L40 26 Z" fill="#94a3b8" stroke="#e2e8f0" stroke-width="1.5"/>
    </svg>`;
  }

  // 6. Arco / Ballesta / Honda / Flechas
  if (t.includes('arco') || t.includes('ballesta') || t.includes('honda') || t.includes('flecha') || t.includes('distancia')) {
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#17201b"/>
      <path d="M20 14 Q48 32 20 50" fill="none" stroke="#d97706" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="20" y1="14" x2="20" y2="50" stroke="#e2e8f0" stroke-width="1.2"/>
      <line x1="14" y1="32" x2="48" y2="32" stroke="#cbd5e1" stroke-width="2"/>
      <polygon points="48,32 42,29 42,35" fill="#38bdf8"/>
    </svg>`;
  }

  // 7. Lanza / Jabalina
  if (t.includes('lanza')) {
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#1c1917"/>
      <line x1="14" y1="50" x2="44" y2="20" stroke="#a16207" stroke-width="3" stroke-linecap="round"/>
      <polygon points="52,12 46,24 40,18" fill="#fde047"/>
    </svg>`;
  }

  // 8. Escudo / Armadura / Cota / Yelmo / Caparazón / Cuero
  if (t.includes('escudo') || t.includes('armadura') || t.includes('cota') || t.includes('yelmo') || t.includes('caparazón') || t.includes('cuero')) {
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#18202c"/>
      <path d="M32 12 L48 18 V32 C48 43 32 52 32 52 C32 52 16 43 16 32 V18 Z" fill="#475569" stroke="#d4af37" stroke-width="2.5"/>
      <path d="M32 17 V46 M21 28 H43" stroke="#d4af37" stroke-width="1.5"/>
    </svg>`;
  }

  // 9. Núcleos Elementales & Fragmentos de Núcleo
  if (t.includes('núcleo') || t.includes('fragmento de núcleo') || t.includes('fragmento solar') || t.includes('chispa cautiva') || t.includes('corazón de brasa') || t.includes('corazón de roca')) {
    let coreCol = '#fbbf24';
    if (t.includes('fuego') || t.includes('brasa') || t.includes('magma')) coreCol = '#f97316';
    else if (t.includes('agua') || t.includes('helada') || t.includes('hielo')) coreCol = '#38bdf8';
    else if (t.includes('tierra') || t.includes('roca') || t.includes('geoda')) coreCol = '#a8a29e';
    else if (t.includes('viento')) coreCol = '#2dd4bf';
    else if (t.includes('radiante') || t.includes('solar') || t.includes('cristalino') || t.includes('chispa')) coreCol = '#fde047';
    else if (t.includes('umbrío') || t.includes('sombra')) coreCol = '#a855f7';

    const isFrag = t.includes('fragmento') && !t.includes('solar');
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#10141f"/>
      <circle cx="32" cy="32" r="20" fill="${coreCol}" fill-opacity="0.22"/>
      ${isFrag
        ? `<polygon points="32,16 44,30 36,48 22,38" fill="${coreCol}" stroke="#ffffff" stroke-width="1.5"/>`
        : `<polygon points="32,12 48,26 42,48 22,48 16,26" fill="${coreCol}" stroke="#ffffff" stroke-width="2"/>
           <circle cx="32" cy="32" r="7" fill="#ffffff" fill-opacity="0.7"/>`
      }
    </svg>`;
  }

  // 10. Lingotes de Metales (Fantásticos y Comunes)
  if (t.includes('lingote') || t.includes('chatarra') || t.includes('hierro meteórico') || t.includes('mineral')) {
    let barCol = '#94a3b8';
    if (t.includes('ferrum')) barCol = '#ea580c';
    else if (t.includes('criostal')) barCol = '#38bdf8';
    else if (t.includes('electrum')) barCol = '#2dd4bf';
    else if (t.includes('verdigris')) barCol = '#65a30d';
    else if (t.includes('argentum')) barCol = '#fef08a';
    else if (t.includes('abisal')) barCol = '#7e22ce';
    else if (t.includes('lunacero')) barCol = '#818cf8';
    else if (t.includes('bronce') || t.includes('cobre')) barCol = '#d97706';
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#151924"/>
      <polygon points="18,24 46,24 52,42 12,42" fill="${barCol}" stroke="#f8fafc" stroke-width="1.5"/>
      <polygon points="22,20 42,20 46,24 18,24" fill="#ffffff" fill-opacity="0.45"/>
    </svg>`;
  }

  // 11. Glándulas / Veneno / Ácido / Glóbulo / Vial de sangre o vapor
  if (t.includes('glándula') || t.includes('veneno') || t.includes('glóbulo') || t.includes('vial') || t.includes('adhesivo') || t.includes('lágrima')) {
    let liqCol = '#22c55e';
    if (t.includes('ígnea') || t.includes('magma') || t.includes('sangre')) liqCol = '#ef4444';
    else if (t.includes('oscuridad') || t.includes('necrótica')) liqCol = '#9333ea';
    else if (t.includes('agua') || t.includes('vapor') || t.includes('lágrima')) liqCol = '#38bdf8';
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#121822"/>
      <rect x="27" y="12" width="10" height="7" rx="2" fill="#b45309"/>
      <path d="M24 20 H40 L46 38 C46 47 39 52 32 52 C25 52 18 47 18 38 Z" fill="${liqCol}" fill-opacity="0.85" stroke="#e2e8f0" stroke-width="1.8"/>
      <circle cx="28" cy="38" r="3" fill="#ffffff" fill-opacity="0.5"/>
    </svg>`;
  }

  // 12. Pociones
  if (t.includes('poción') || t.includes('pociones')) {
    let potCol = '#f43f5e';
    if (t.includes('resistencia')) potCol = '#f97316';
    else if (t.includes('respirar')) potCol = '#0ea5e9';
    else if (t.includes('trepar') || t.includes('crecimiento')) potCol = '#10b981';
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#181320"/>
      <rect x="28" y="11" width="8" height="6" rx="1.5" fill="#d4af37"/>
      <circle cx="32" cy="36" r="16" fill="${potCol}" stroke="#fef3c7" stroke-width="2"/>
      <path d="M24 30 A10 10 0 0 1 34 24" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" fill="none"/>
    </svg>`;
  }

  // 13. Pergaminos / Libros / Diarios / Mapas / Pistas
  if (t.includes('pergamino') || t.includes('libro') || t.includes('diario') || t.includes('mapa') || t.includes('carta') || t.includes('nota') || t.includes('profecía')) {
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#1c1915"/>
      <rect x="18" y="14" width="28" height="36" rx="4" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
      <line x1="23" y1="23" x2="41" y2="23" stroke="#78350f" stroke-width="2"/>
      <line x1="23" y1="30" x2="39" y2="30" stroke="#78350f" stroke-width="2"/>
      <line x1="23" y1="37" x2="35" y2="37" stroke="#78350f" stroke-width="2"/>
      <circle cx="40" cy="43" r="4" fill="#dc2626"/>
    </svg>`;
  }

  // 14. Plumas
  if (t.includes('pluma')) {
    const isGold = t.includes('iridiscente') || t.includes('pegaso') || t.includes('couatl');
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#131c24"/>
      <path d="M18 48 Q26 20 48 14 Q44 36 18 48 Z" fill="${isGold ? '#fde047' : '#5eead4'}" stroke="#ffffff" stroke-width="1.4"/>
      <line x1="15" y1="51" x2="44" y2="18" stroke="#ffffff" stroke-width="1.8"/>
    </svg>`;
  }

  // 15. Gemas / Diamantes / Perlas / Prismas / Lentes
  if (t.includes('gema') || t.includes('diamante') || t.includes('perla') || t.includes('prisma') || t.includes('lente') || t.includes('joya') || t.includes('baratijas')) {
    const isPearl = t.includes('perla');
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#141826"/>
      ${isPearl
        ? `<circle cx="32" cy="32" r="15" fill="#f8fafc" stroke="#38bdf8" stroke-width="2"/><circle cx="27" cy="27" r="4" fill="#bae6fd"/>`
        : `<polygon points="32,12 48,26 32,52 16,26" fill="#38bdf8" stroke="#e0f2fe" stroke-width="2"/>
           <polygon points="32,12 40,26 32,52 24,26" fill="#bae6fd" fill-opacity="0.45"/>`
      }
    </svg>`;
  }

  // 16. Anillos / Collares / Amuletos / Medallones / Símbolos
  if (t.includes('anillo') || t.includes('collar') || t.includes('medallón') || t.includes('símbolo') || t.includes('insignia') || t.includes('reliquia')) {
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#1d1812"/>
      <circle cx="32" cy="35" r="13" fill="none" stroke="#fbbf24" stroke-width="4"/>
      <polygon points="32,14 38,21 32,27 26,21" fill="#f43f5e" stroke="#fef08a" stroke-width="1.2"/>
    </svg>`;
  }

  // 17. Llaves
  if (t.includes('llave')) {
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#191612"/>
      <circle cx="22" cy="24" r="8" fill="none" stroke="#d4af37" stroke-width="3.5"/>
      <line x1="28" y1="30" x2="48" y2="50" stroke="#d4af37" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="42" y1="44" x2="47" y2="39" stroke="#d4af37" stroke-width="3"/>
      <line x1="46" y1="48" x2="51" y2="43" stroke="#d4af37" stroke-width="3"/>
    </svg>`;
  }

  // 18. Monedas (po / pp / pc)
  if (t.includes('po') || t.includes('pp') || t.includes('pc') || t.includes('monedas') || t.includes('tesoro')) {
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#1d1810"/>
      <circle cx="26" cy="36" r="12" fill="#d97706" stroke="#fde047" stroke-width="2"/>
      <circle cx="38" cy="28" r="12" fill="#f59e0b" stroke="#fef08a" stroke-width="2"/>
      <text x="38" y="32" text-anchor="middle" font-size="11" font-weight="bold" fill="#451a03">PO</text>
    </svg>`;
  }

  // 19. Seda / Cuerda / Capa / Alfombra / Retazo
  if (t.includes('seda') || t.includes('capa') || t.includes('alfombra') || t.includes('retazo')) {
    return `<svg viewBox="0 0 64 64" class="w-full h-full">
      <rect width="64" height="64" rx="12" fill="#181424"/>
      <path d="M22 14 L42 14 L48 50 L16 50 Z" fill="#6366f1" stroke="#c7d2fe" stroke-width="1.8"/>
      <path d="M26 14 L32 32 L38 14" fill="none" stroke="#fde047" stroke-width="1.8"/>
    </svg>`;
  }

  // 20. Escamas / Colmillos / Pieles / Uña / Falange / Huevo / Concha
  return `<svg viewBox="0 0 64 64" class="w-full h-full">
    <rect width="64" height="64" rx="12" fill="#161b26"/>
    <path d="M32 14 C44 14 48 28 44 42 C40 50 24 50 20 42 C16 28 20 14 32 14 Z" fill="#d4af37" fill-opacity="0.25" stroke="#d4af37" stroke-width="2"/>
    <circle cx="32" cy="32" r="6" fill="#fde047"/>
  </svg>`;
}

// =========================================================================
// 4. COMPLETE 74-CREATURE NIFLHEIM ANEXO B DATASET
// =========================================================================
// Tuple format: [id, name, category, cr, ps, ca, speed, type, stats, guaranteed, traits, actions, notes, lootRows]
// lootRows: [[min, max, name, rarity], ...]
const NIFLHEIM_DATA = [
  // --- HUMANOIDES (10) ---
  ['kobold', 'Kobold', 'Humanoides', '1/8', 5, 12, '30 pies', 'Humanoide pequeño (kobold), legal malvado', [7,15,9,8,7,8], '',
    'Sensibilidad a la luz solar. Tácticas de manada (ventaja si un aliado está a 5 pies).',
    'Daga: +4 al ataque, alcance 5 pies, 1d4+2 perforante.\nHonda: +4 al ataque, alcance 30/120 pies, 1d4+2 contundente.',
    'Botín Anexo B. CR 1/8: no realiza tirada extra de fragmento de reliquia.',
    [[1,35,'Nada útil (trapos, huesos de rata)','comun'],[36,60,'1d6 pc y 1d4 pp','comun'],[61,75,'Honda, 10 balas y 1d6 pp','comun'],[76,85,'«Huevo de dragón» de piedra pintada (un coleccionista paga 5 po)','poco_comun'],[86,93,'Escama de kobold (material de semi-raza dracónica; 5 po)','poco_comun'],[94,99,'Daga de cobre mellada (1 lingote de cobre al fundirla; 3 po)','poco_comun'],[100,100,'Poción de curación','raro']]],

  ['goblin', 'Goblin', 'Humanoides', '1/4', 7, 15, '30 pies', 'Humanoide pequeño (goblinoide), neutral malvado', [8,14,10,10,8,8], '',
    'Huida ágil: puede realizar Destrabarse o Esconderse como acción adicional.',
    'Cimitarra: +4 al ataque, alcance 5 pies, 1d6+2 cortante.\nArco corto: +4 al ataque, alcance 80/320 pies, 1d6+2 perforante.',
    'Botín Anexo B. CR 1/4: 1 tirada cada 2-3 criaturas en grupos débiles.',
    [[1,40,'Nada útil (dientes, cuerda podrida)','comun'],[41,65,'2d6 pc y 1d6 pp','comun'],[66,80,'Arco corto y 1d10 flechas','comun'],[81,90,'Mapa garabateado de la sala siguiente (ventaja en una prueba de Sigilo allí)','poco_comun'],[91,95,'Retazos de cuero curtido (1 unidad de cuero; 2 po)','poco_comun'],[96,100,'Poción de curación','raro']]],

  ['bandido', 'Bandido', 'Humanoides', '1/8', 11, 12, '30 pies', 'Humanoide mediano, cualquier alineamiento', [11,12,12,10,10,10], '',
    'Emboscador oportunista en caminos y ruinas.',
    'Cimitarra: +3 al ataque, alcance 5 pies, 1d6+1 cortante.\nBallesta ligera: +3 al ataque, alcance 80/320 pies, 1d8+1 perforante.',
    'Botín Anexo B. La plata del anillo puede fundirse como material funcional.',
    [[1,30,'1d6 pp','comun'],[31,55,'2d6 pp y 1d4 po','comun'],[56,70,'Ballesta ligera y 10 virotes','comun'],[71,82,'Carta de su jefe con una pista sobre el escondite','poco_comun'],[83,92,'Correas y cuero curtido (1 unidad de cuero; 2 po)','poco_comun'],[93,100,'Anillo de plata robado (25 po; plata como material funcional)','raro']]],

  ['cultista', 'Cultista', 'Humanoides', '1/8', 9, 12, '30 pies', 'Humanoide mediano, cualquier alineamiento no bueno', [11,12,10,10,11,10], '',
    'Devoción oscura: ventaja en tiradas de salvación contra ser hechizado o asustado.',
    'Cimitarra: +3 al ataque, alcance 5 pies, 1d6+1 cortante.',
    'Botín Anexo B. Las hierbas rituales sirven como base alquímica (Hb).',
    [[1,30,'Nada (túnica raída)','comun'],[31,55,'Símbolo sagrado tosco y 1d6 pp','comun'],[56,72,'2d4 po','comun'],[73,85,'Diario del culto con una pista sobre el jefe','poco_comun'],[86,93,'Hierbas y esporas rituales (componente menor; 2 pp)','poco_comun'],[94,100,'Pergamino de conjuro: escudo de fe','raro']]],

  ['hobgoblin', 'Hobgoblin', 'Humanoides', '1/2', 11, 18, '30 pies', 'Humanoide mediano (goblinoide), legal malvado', [13,12,12,10,10,9], '',
    'Ventaja marcial: una vez por turno inflige 2d6 de daño extra si un aliado está a 5 pies del objetivo.',
    'Espada larga: +3 al ataque, alcance 5 pies, 1d8+1 cortante.\nArco largo: +3 al ataque, alcance 150/600 pies, 1d8+1 perforante.',
    'CR 1/2: Tirar D100 extra al finalizar -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,30,'1d10 pp','comun'],[31,55,'2d6 po','comun'],[56,72,'Espada larga bien cuidada (15 po)','poco_comun'],[73,85,'Insignia de rango (ventaja en Engaño contra goblinoides)','poco_comun'],[86,93,'Cota de malla remendada: chatarra que da 1 lingote de hierro (5 po)','poco_comun'],[94,100,'Poción de curación','raro']]],

  ['orco', 'Orco', 'Humanoides', '1/2', 15, 13, '30 pies', 'Humanoide mediano (orco), caótico malvado', [16,12,16,7,11,10], '',
    'Agresivo: como acción adicional puede moverse hasta su velocidad (30 pies) hacia un enemigo.',
    'Gran hacha: +5 al ataque, alcance 5 pies, 1d12+3 cortante.\nJabalina: +5 al ataque, alcance 30/120 pies, 1d6+3 perforante.',
    'CR 1/2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,30,'Nada (pieles sucias)','comun'],[31,50,'1d10 pp','comun'],[51,65,'2d6 po','comun'],[66,78,'Gran hacha','poco_comun'],[79,88,'Colmillos de orco (puntas o collares; 5 po)','poco_comun'],[89,95,'Odre con sangre de orco (material de semi-raza; 5 po)','raro'],[96,100,'Collar de colmillos tallados (25 po)','raro']]],

  ['gnoll', 'Gnoll', 'Humanoides', '1/2', 22, 15, '30 pies', 'Humanoide mediano (gnoll), caótico malvado', [14,12,11,6,10,7], '',
    'Frenesí: al reducir una criatura a 0 PS con un ataque cuerpo a cuerpo, mueve hasta 15 pies y muerde.',
    'Mordisco: +4 al ataque, alcance 5 pies, 1d4+2 perforante.\nLanza: +4 al ataque, alcance 5 pies (o 20/60 pies), 1d6+2 perforante.',
    'CR 1/2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,30,'Nada (huesos roídos)','comun'],[31,50,'1d6 pp','comun'],[51,65,'Lanza y arco largo','comun'],[66,78,'Trofeos de víctimas: joyas por 3d6 po','poco_comun'],[79,90,'Piel de hiena curtida (cuero; 3 po)','poco_comun'],[91,100,'Poción de curación','raro']]],

  ['bugbear', 'Bugbear', 'Humanoides', '1', 27, 16, '30 pies', 'Humanoide mediano (goblinoide), caótico malvado', [15,14,13,8,11,9], '',
    'Bruto: añade un dado extra de daño con armas cuerpo a cuerpo. Ataque sorpresa: +2d6.',
    'Lucero del alba: +4 al ataque, alcance 5 pies, 2d8+2 perforante.\nJabalina: +4 al ataque, alcance 30/120 pies, 1d6+2 perforante.',
    'CR 1: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,25,'2d6 pp','comun'],[26,50,'3d6 po','comun'],[51,68,'Lucero del alba','poco_comun'],[69,85,'Saco con un objeto robado: gema (50 po)','raro'],[86,93,'Cadenas de hierro (1 lingote de hierro; 5 po)','poco_comun'],[94,100,'Poción de curación mayor','epico']]],

  ['fanatico_culto', 'Fanático del culto', 'Humanoides', '2', 33, 13, '30 pies', 'Humanoide mediano, cualquier alineamiento no bueno', [11,14,12,10,13,14], '',
    'Devoción oscura. Lanzamiento de conjuros de clérigo nivel 4 (CD 11, +3 al ataque).',
    'Multiataque: realiza dos ataques cuerpo a cuerpo con daga (+4, 1d4+2 perforante).',
    'CR 2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,25,'2d10 po','comun'],[26,45,'Símbolo sagrado de plata (25 po; plata funcional)','poco_comun'],[46,62,'Daga ceremonial con gemas (50 po)','raro'],[63,80,'Libro de rituales y pergamino de arma espiritual','raro'],[81,90,'Aceites y hierbas rituales (componentes menores; 5 po)','poco_comun'],[91,95,'Cuenco ritual de plata (30 po; plata funcional)','raro'],[96,100,'Poción de curación mayor y llave del santuario','epico']]],

  ['capitan_bandido', 'Capitán bandido', 'Humanoides', '2', 65, 15, '30 pies', 'Humanoide mediano, cualquier alineamiento no legal', [15,16,14,14,11,14], '',
    'Parada: añade +2 a su CA contra un ataque cuerpo a cuerpo que pueda ver.',
    'Multiataque: 2 ataques con cimitarra (+5, 1d6+3 cortante) y 1 con daga (+5, 1d4+3 perforante).',
    'CR 2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,25,'3d10 po','comun'],[26,45,'Mapa del escondite (1d4 × 50 po enterradas)','poco_comun'],[46,62,'Cuero tachonado y cimitarra de calidad (40 po)','poco_comun'],[63,78,'Gema (100 po)','raro'],[79,90,'Cimitarra de acero abollada (1 lingote de acero al fundirla; 15 po)','poco_comun'],[91,95,'Anillo de plata (25 po)','raro'],[96,100,'Cimitarra +1','epico']]],

  // --- BESTIAS (8) ---
  ['rata_gigante', 'Rata gigante', 'Bestias', '1/8', 7, 12, '30 pies', 'Bestia pequeña, sin alineamiento', [7,15,11,2,10,4], '',
    'Olfato agudo (ventaja en Percepción). Tácticas de manada a 5 pies.',
    'Mordisco: +4 al ataque, alcance 5 pies, 1d4+2 perforante.',
    'Botín Anexo B. La cola de rata sirve como componente alquímico menor.',
    [[1,50,'Nada','comun'],[51,75,'1d6 pc entre la basura del nido','comun'],[76,90,'Cola de rata (un alquimista paga 1 pp)','poco_comun'],[91,98,'Anillo de cobre (1 po)','poco_comun'],[99,100,'Llave perdida de otra sala de la mazmorra','raro']]],

  ['enjambre_ratas', 'Enjambre de ratas', 'Bestias', '1/4', 24, 10, '30 pies', 'Enjambre mediano de bestias diminutas, sin alineamiento', [9,11,9,2,10,3], '',
    'Enjambre: puede ocupar el espacio de otra criatura. Resistencia a contundente, perforante y cortante.',
    'Mordiscos: +2 al ataque, alcance 0 pies, 2d6 perforante (1d6 si tiene mitad de PS o menos).',
    'Botín Anexo B.',
    [[1,50,'Nada','comun'],[51,75,'2d6 pc y 1d4 pp en el nido','comun'],[76,85,'Colas de rata (un alquimista paga 1 pp)','poco_comun'],[86,95,'Bolsa podrida con 1d6 po','poco_comun'],[96,100,'Poción de curación intacta','raro']]],

  ['enjambre_murcielagos', 'Enjambre de murciélagos', 'Bestias', '1/4', 22, 12, '0 pies, vuelo 30 pies', 'Enjambre mediano de bestias diminutas, sin alineamiento', [5,15,10,2,12,4], '',
    'Ecolocalización (visión ciega 60 pies). Oído agudo.',
    'Mordiscos: +4 al ataque, alcance 0 pies, 2d4 perforante (1d4 a mitad de PS).',
    'Botín Anexo B. El guano es componente material de bola de fuego.',
    [[1,60,'Nada','comun'],[61,85,'Guano (componente de bola de fuego; 1 pp)','poco_comun'],[86,95,'1d6 pp en el suelo','comun'],[96,100,'Gema pequeña en una grieta (10 po)','raro']]],

  ['estirge', 'Estirge', 'Bestias', '1/8', 2, 14, '10 pies, vuelo 40 pies', 'Bestia diminuta, sin alineamiento', [4,16,11,2,8,6], '',
    'Drenaje de sangre: adherida al objetivo, inflige 1d4+3 de daño automático al inicio de su turno.',
    'Drenar sangre: +5 al ataque, alcance 5 pies, 1d4+3 perforante.',
    'Botín Anexo B.',
    [[1,70,'Nada','comun'],[71,90,'Probóscide (un alquimista paga 1 pp)','poco_comun'],[91,99,'1d4 pp','comun'],[100,100,'Vial de sangre robada y espesa (1 uso: bebida, cura 1d4 PS)','raro']]],

  ['ciempies_gigante', 'Ciempiés gigante', 'Bestias', '1/4', 4, 13, '30 pies, trepar 30 pies', 'Bestia pequeña, sin alineamiento', [5,14,12,1,7,3], '',
    'Visión ciega 30 pies.',
    'Mordisco: +4 al ataque, alcance 5 pies, 1d4+2 perforante + 3d6 veneno (TS Con CD 11 mitad).',
    'Botín Anexo B. Su veneno conservado añade 1d4 de veneno (1 uso).',
    [[1,60,'Nada','comun'],[61,85,'Veneno de ciempiés: glándula 1 uso (+1d4 veneno al siguiente impacto; 10 po)','poco_comun'],[86,95,'1d6 pp','comun'],[96,100,'Caparazón para un escudo decorado (10 po)','raro']]],

  ['arana_lobo_gigante', 'Araña lobo gigante', 'Bestias', '1/4', 11, 13, '40 pies, trepar 40 pies', 'Bestia mediana, sin alineamiento', [12,16,13,3,12,4], '',
    'Trepar como araña. Sentido de telaraña 10 pies.',
    'Mordisco: +3 al ataque, alcance 5 pies, 1d6+1 perforante + 2d6 veneno (TS Con CD 11 mitad).',
    'Botín Anexo B. Veneno de araña lobo (2d6, distinto del de ciempiés y araña gigante).',
    [[1,50,'Nada','comun'],[51,75,'Seda (5 pies de cuerda de seda)','poco_comun'],[76,90,'Veneno de araña lobo: glándula 1 uso (+2d6 veneno, TS Con CD 11 mitad; 25 po)','raro'],[91,98,'Restos de una víctima: 2d6 po','poco_comun'],[99,100,'Poción de trepar','raro']]],

  ['lobo', 'Lobo', 'Bestias', '1/4', 11, 13, '40 pies', 'Bestia mediana, sin alineamiento', [12,15,12,3,12,6], '',
    'Oído y olfato agudos. Tácticas de manada.',
    'Mordisco: +4 al ataque, alcance 5 pies, 2d4+2 perforante (TS Fue CD 11 o derribado).',
    'Botín Anexo B. Piel y colmillos útiles en marroquinería y puntas de hueso.',
    [[1,50,'Nada','comun'],[51,80,'Piel de lobo (cuero; 2 po)','poco_comun'],[81,95,'Colmillos de lobo para un amuleto (5 pp)','poco_comun'],[96,99,'Collar de un antiguo dueño con un nombre grabado (pista)','raro'],[100,100,'Piel de lobo invernal (5 po; ventaja en TS contra frío extremo)','raro']]],

  ['arana_gigante', 'Araña gigante', 'Bestias', '1', 26, 14, '30 pies, trepar 30 pies', 'Bestia grande, sin alineamiento', [14,16,12,2,11,4], '',
    'Trepar como araña. Caminar por telaraña. Sentido de telaraña 60 pies.',
    'Mordisco: +5 al ataque, alcance 5 pies, 1d8+3 perforante + 2d8 veneno (TS Con CD 11 mitad).\nTelaraña (Recarga 5-6): +5 al ataque, alcance 30/60 pies, apresado (CD 12 Fue).',
    'CR 1: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,30,'Nada','comun'],[31,60,'Seda (50 pies de cuerda de seda)','poco_comun'],[61,80,'Veneno de araña gigante: glándula 1 uso (+2d8 veneno, TS Con CD 11 mitad; 40 po)','raro'],[81,95,'Capullo con una víctima: 3d6 po y su equipo','raro'],[96,100,'Capullo con una poción de trepar y un anillo de plata (25 po)','epico']]],

  // --- NO MUERTOS Y CONSTRUCTOS (10) ---
  ['esqueleto', 'Esqueleto', 'No muertos y constructos', '1/4', 13, 13, '30 pies', 'No muerto mediano, legal malvado', [10,14,15,6,8,5], '',
    'Vulnerable a contundente. Inmune a veneno y agotamiento.',
    'Espada corta: +4 al ataque, alcance 5 pies, 1d6+2 perforante.\nArco corto: +4 al ataque, alcance 80/320 pies, 1d6+2 perforante.',
    'Botín Anexo B.',
    [[1,40,'Nada','comun'],[41,65,'Espada corta o arco corto viejos','comun'],[66,85,'2d6 pp antiguas','comun'],[86,95,'Medallón antiguo con una pista histórica (10 po)','poco_comun'],[96,100,'Falange encantada (brilla débilmente si hay no muertos a 30 pies)','raro']]],

  ['zombi', 'Zombi', 'No muertos y constructos', '1/4', 22, 8, '20 pies', 'No muerto mediano, neutral malvado', [13,6,16,3,6,5], '',
    'Fortaleza de no muerto: al caer a 0 PS, TS Con (CD 5 + daño recibido) para quedar a 1 PS (salvo radiante o crítico).',
    'Golpe: +3 al ataque, alcance 5 pies, 1d6+1 contundente.',
    'Botín Anexo B.',
    [[1,50,'Nada','comun'],[51,75,'1d10 pc en un bolsillo','comun'],[76,90,'Llave de la cripta','poco_comun'],[91,98,'Anillo de bodas (10 po; su familia daría una recompensa)','raro'],[99,100,'Poción de curación','raro']]],

  ['gul', 'Gul', 'No muertos y constructos', '1', 22, 12, '30 pies', 'No muerto mediano, caótico malvado', [13,15,10,7,10,6], '',
    'Inmune a veneno, hechizado y agotamiento.',
    'Mordisco: +2 al ataque, alcance 5 pies, 2d6+2 perforante.\nGarras: +4 al ataque, alcance 5 pies, 2d4+2 cortante (TS Con CD 10 o paralizado 1 minuto; elfos y no muertos inmunes).',
    'CR 1: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. Uña de gul: 1 uso, TS Con CD 10.',
    [[1,30,'Nada','comun'],[31,55,'2d6 pp','comun'],[56,75,'Joya de una víctima (25 po)','poco_comun'],[76,87,'Adorno o anillo de una víctima (10 po)','poco_comun'],[88,95,'Uña de gul (1 uso: siguiente impacto TS Con CD 10 o paralizado 1 turno; 120 po)','epico'],[96,100,'Poción de curación mayor','epico']]],

  ['espada_voladora', 'Espada voladora', 'No muertos y constructos', '1/4', 17, 17, '0 pies, vuelo 50 pies (levitar)', 'Constructo pequeño, sin alineamiento', [12,15,11,1,5,1], '',
    'Apariencia falsa: indistinguible de una espada normal inmóvil. Susceptibilidad antimagia.',
    'Espada larga: +3 al ataque, alcance 5 pies, 1d8+1 cortante.',
    'Botín Anexo B (sin armas +1 en CR 1/4; entrega fragmentos del encantamiento).',
    [[1,45,'Espada larga normal','comun'],[46,70,'Espada larga de acero de buena factura (1 lingote de acero; 25 po)','poco_comun'],[71,90,'Espada con runas grabadas (un mago paga 50 po)','raro'],[91,98,'Fragmento del encantamiento: componente arcano (25 po)','raro'],[99,100,'Fragmento del encantamiento mayor: componente arcano (50 po)','epico']]],

  ['armadura_animada', 'Armadura animada', 'No muertos y constructos', '1', 33, 18, '25 pies', 'Constructo mediano, sin alineamiento', [14,11,13,1,3,1], '',
    'Apariencia falsa. Susceptibilidad antimagia. Visión ciega 60 pies.',
    'Multiataque: realiza dos ataques cuerpo a cuerpo de golpe (+4, 1d6+2 contundente).',
    'CR 1: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,35,'Chatarra de hierro (1 lingote de hierro al fundirla; 3 po)','comun'],[36,65,'Piezas sueltas de armadura (se venden por 20 po)','poco_comun'],[66,85,'Yelmo intacto con un emblema (pista sobre su dueño)','poco_comun'],[86,95,'Cota de malla reparable (75 po; un herrero la arregla en 1 día)','raro'],[96,100,'Escudo de acero de calidad (1 lingote de acero; 50 po)','raro']]],

  ['cieno_gris', 'Cieno gris', 'No muertos y constructos', '1/2', 22, 8, '10 pies, trepar 10 pies', 'Cieno mediano, sin alineamiento', [12,6,16,1,6,2], '',
    'Amorfo (pasa por espacios de 1 pulgada). Corroer metal (-1 acumulativo a armas o armaduras no mágicas).',
    'Pseudópodo: +3 al ataque, alcance 5 pies, 1d6+1 contundente + 2d6 ácido.',
    'CR 1/2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,60,'Nada','comun'],[61,85,'Monedas que no pudo corroer: 2d10 pp','poco_comun'],[86,95,'Gema intacta (25 po)','raro'],[96,100,'Anillo de plata impecable (50 po)','raro']]],

  ['mimico', 'Mímico', 'No muertos y constructos', '2', 58, 12, '15 pies', 'Monstruosidad mediana (cambiaformas), neutral', [17,12,15,5,13,8], '',
    'Cambiaformas (objeto o amorfo). Adhesivo (criaturas tocadas quedan apresadas, CD 13). Apariencia falsa.',
    'Pseudópodo: +5 al ataque, alcance 5 pies, 1d8+3 contundente + apresa.\nMordisco: +5 al ataque, alcance 5 pies, 1d8+3 perforante + 1d8 ácido.',
    'CR 2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,20,'Nada','comun'],[21,50,'Monedas pegadas a su cuerpo: 3d10 po','poco_comun'],[51,75,'Gema (50 po)','raro'],[76,90,'Frasco de adhesivo de mímico (1 uso: pega dos objetos o criatura, CD 13)','raro'],[91,98,'Poción de curación mayor','epico'],[99,100,'Bolsa con 2d4 gemas de 10 po y un pergamino de identificar','epico']]],

  ['alfombra_asfixiante', 'Alfombra asfixiante', 'No muertos y constructos', '2', 33, 12, '10 pies', 'Constructo grande, sin alineamiento', [17,14,10,1,3,1], '',
    'Apariencia falsa. Transferencia de daño: recibe mitad del daño mientras envuelve a una criatura.',
    'Asfixiar: +5 al ataque, alcance 5 pies, objetivo mediano o menor apresado, cegado y asfixiado (2d6+3 contundente por turno).',
    'CR 2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,40,'Restos de tela','comun'],[41,70,'Alfombra rasgada pero bonita (10 po)','poco_comun'],[71,90,'Debajo de ella: 2d10 po','poco_comun'],[91,98,'Trampilla oculta con un cofre: 2 pociones de curación','raro'],[99,100,'Retazo encantado: como capa, da ventaja en una prueba de Sigilo (1 uso)','epico']]],

  ['cubo_gelatinoso', 'Cubo gelatinoso', 'No muertos y constructos', '2', 84, 6, '15 pies', 'Cieno grande, sin alineamiento', [14,3,20,1,6,1], '',
    'Cubo de cieno (ocupa un cubo de 10 pies). Transparente (Percepción CD 15 para detectarlo). Engullir.',
    'Pseudópodo: +4 al ataque, alcance 5 pies, 3d6 ácido.\nEngullir: avanza 15 pies, TS Des CD 12 o queda dentro recibiendo 6d6 ácido por turno.',
    'CR 2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. 2% de Arma +1 intacta.',
    [[1,20,'Nada','comun'],[21,50,'4d10 po flotando dentro','poco_comun'],[51,75,'Restos metálicos de aventureros: hebillas, una daga y 2d6 po','poco_comun'],[76,90,'Gema (100 po)','raro'],[91,98,'Poción de curación mayor','epico'],[99,100,'Arma +1 intacta','legendario']]],

  ['chillon', 'Chillón', 'No muertos y constructos', '0', 13, 5, '0 pies', 'Planta mediana, sin alineamiento', [1,1,10,1,3,1], '',
    'Apariencia falsa (hongo violeta gigante).',
    'Alarido: al detectar luz brillante o movimiento a 30 pies, emite un chillido audible a 300 pies durante 1d4 asaltos.',
    'Botín Anexo B.',
    [[1,50,'Nada','comun'],[51,80,'Esporas (un alquimista paga 1 pp)','poco_comun'],[81,95,'Trozo comestible (equivale a 1 ración)','comun'],[96,100,'Saco de esporas chillonas (1 uso: alarma audible 8 horas)','raro']]],

  // --- CRIATURAS DE FUEGO (7) ---
  ['escarabajo_fuego', 'Escarabajo de fuego gigante', 'Criaturas de Fuego', '0', 4, 13, '30 pies', 'Bestia pequeña, sin alineamiento', [8,10,12,1,7,3], '',
    'Iluminación: sus glándulas emiten luz brillante en un radio de 10 pies y luz tenue 10 pies más.',
    'Mordisco: +1 al ataque, alcance 5 pies, 1d6-1 cortante.',
    'Botín Anexo B.',
    [[1,50,'Nada','comun'],[51,90,'2 glándulas luminosas (luz brillante 10 pies durante 1d6 días)','poco_comun'],[91,100,'Caparazón rojo brillante (2 po)','poco_comun']]],

  ['brasa_saltarina', 'Brasa saltarina', 'Criaturas de Fuego', '1/8', 7, 13, '30 pies', 'Elemental pequeño, caótico neutral', [6,16,12,4,8,7], '',
    'Salto ígneo: puede saltar hasta 20 pies sin provocar ataques de oportunidad. Iluminación 10 pies.',
    'Toque ardiente: +5 al ataque, alcance 5 pies, 1d4+3 fuego.',
    'Elemental menor: 10 Fragmentos de núcleo de fuego = 1 Núcleo de fuego (250 po).',
    [[1,35,'Ceniza','comun'],[36,60,'Brasa eterna (enciende fuegos como un yesquero durante 1 día)','poco_comun'],[61,75,'1d6 pp medio fundidas','comun'],[76,95,'Fragmento de núcleo de fuego (10 po; 10 forman un núcleo de fuego)','raro'],[96,100,'Carbón vivo (1 uso: frotado en un arma, +1d4 fuego durante 1 minuto)','epico']]],

  ['mefit_magma', 'Mefit de magma', 'Criaturas de Fuego', '1/2', 22, 11, '30 pies, vuelo 30 pies', 'Elemental pequeño, neutral malvado', [8,12,12,7,10,10], '',
    'Estallido mortal: al morir explota en magma (radio 5 pies, 2d6 fuego, TS Des CD 11 mitad).',
    'Garras: +3 al ataque, alcance 5 pies, 1d4+1 cortante + 1d4 fuego.\nAliento de fuego (Recarga 6): cono de 15 pies, 2d6 fuego (TS Des CD 11 mitad).',
    'CR 1/2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. Elemental menor (fragmento de fuego).',
    [[1,30,'Nada','comun'],[31,50,'Trozo de obsidiana (10 po)','poco_comun'],[51,70,'Glóbulo de magma (1 uso: lanzado a 20 pies, radio 5 pies, 2d6 fuego, TS Des CD 11 mitad)','raro'],[71,92,'Fragmento de núcleo de fuego (10 po; 10 forman un núcleo de fuego)','raro'],[93,98,'Gema rojiza (50 po)','epico'],[99,100,'Poción de resistencia (fuego)','epico']]],

  ['perro_ceniza', 'Perro de ceniza', 'Criaturas de Fuego', '1', 27, 13, '40 pies', 'Monstruosidad mediana, neutral malvado', [15,14,14,6,12,6], '',
    'Aura de ceniza: criaturas a 5 pies tienen desventaja en Percepción visual. Inmune al fuego.',
    'Mordisco ígneo: +4 al ataque, alcance 5 pies, 1d8+2 perforante + 1d6 fuego.',
    'CR 1: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,40,'Ceniza','comun'],[41,70,'Colmillos humeantes (5 po)','poco_comun'],[71,90,'Corazón de brasa (componente arcano, 25 po)','raro'],[91,98,'Collar con una runa ígnea (pista sobre quién lo invocó)','raro'],[99,100,'Poción de resistencia (fuego)','epico']]],

  ['azer', 'Azer', 'Criaturas de Fuego', '2', 39, 17, '30 pies', 'Elemental mediano, legal neutral', [17,12,15,12,13,10], '',
    'Cuerpo caldeado: tocarlo o golpearlo a 5 pies inflige 1d10 fuego. Armas calentadas (+1d6 fuego).',
    'Martillo de guerra: +5 al ataque, alcance 5 pies, 1d8+3 contundente + 1d6 fuego.',
    'CR 2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. 00 = Núcleo elemental de fuego (250 po).',
    [[1,25,'Martillo de guerra siempre tibio','poco_comun'],[26,50,'2d6 po en monedas de bronce azer','poco_comun'],[51,70,'Herramientas de herrero de gran calidad (40 po; +5 al D100)','raro'],[71,84,'Lingote de bronce azer (10 po)','poco_comun'],[85,93,'Gema ígnea (100 po)','raro'],[94,95,'Corazón de brasa (25 po)','raro'],[96,99,'Martillo de guerra +1 forjado por azer','epico'],[100,100,'Núcleo elemental de fuego (250 po)','legendario']]],

  ['sabueso_infernal', 'Sabueso infernal', 'Criaturas de Fuego', '3', 45, 15, '50 pies', 'Infernal mediano, legal malvado', [17,12,14,6,13,6], '',
    'Oído y olfato agudos. Tácticas de manada. Inmune al fuego.',
    'Mordisco: +5 al ataque, alcance 5 pies, 1d8+3 perforante + 2d6 fuego.\nAliento ígneo (Recarga 5-6): cono de 15 pies, 6d6 fuego (TS Des CD 12 mitad).',
    'CR 3: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. Fuente de glándula ígnea.',
    [[1,35,'Nada','comun'],[36,65,'Colmillos ennegrecidos (10 po)','poco_comun'],[66,82,'Glándula ígnea (1 uso: cono 15 pies, 3d6 fuego, TS Des CD 12 mitad; 150 po)','epico'],[83,93,'Collar infernal (50 po; pista sobre quién lo invocó)','raro'],[94,98,'2 pociones de resistencia (fuego)','epico'],[99,100,'Núcleo elemental de fuego (250 po)','legendario']]],

  ['elemental_fuego', 'Elemental de fuego (jefe)', 'Criaturas de Fuego', '5', 102, 13, '50 pies', 'Elemental grande, neutral', [10,17,16,6,10,7], '',
    'Forma de fuego: puede moverse por espacios de 1 pulgada. Prende todo lo que toca (1d10 fuego continuo). Susceptibilidad al agua.',
    'Multiataque: 2 ataques de toque (+6, alcance 5 pies, 2d6+3 fuego e incendia al objetivo).',
    'CR 5 (Jefe elemental): Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia (+10 si es élite).',
    [[1,20,'Brasas que se apagan','comun'],[21,45,'Gema de fuego (100 po)','raro'],[46,65,'Poción de resistencia (fuego) y 2d6 × 10 po en el altar','raro'],[66,84,'2 corazones de brasa (25 po cada uno)','epico'],[85,95,'Núcleo elemental de fuego (250 po)','legendario'],[96,100,'Arma +1 que emite luz como una antorcha a voluntad','mitico']]],

  // --- CRIATURAS DE AGUA (8) ---
  ['gota_viviente', 'Gota viviente', 'Criaturas de Agua', '1/8', 8, 12, '20 pies, nadar 40 pies', 'Elemental pequeño, neutral', [8,14,12,4,10,6], '',
    'Forma acuosa: puede entrar en el espacio de una criatura hostil y detenerse allí. Anfibio.',
    'Azote acuático: +4 al ataque, alcance 5 pies, 1d4+2 contundente.',
    'Elemental menor: 10 Fragmentos de núcleo de agua = 1 Núcleo de agua (250 po).',
    [[1,35,'Solo agua','comun'],[36,55,'Frasco de agua pura (puede convertirse en agua bendita en un templo)','poco_comun'],[56,70,'1d6 pp que tenía dentro','comun'],[71,95,'Fragmento de núcleo de agua (10 po; 10 forman un núcleo de agua)','raro'],[96,100,'Perla pequeña (25 po)','epico']]],

  ['mefit_vapor', 'Mefit de vapor', 'Criaturas de Agua', '1/4', 21, 10, '30 pies, vuelo 30 pies', 'Elemental pequeño, neutral malvado', [5,11,10,11,10,12], '',
    'Estallido mortal: al morir explota en vapor (radio 5 pies, 1d8 fuego, TS Des CD 10 mitad).',
    'Garras: +2 al ataque, alcance 5 pies, 1d4 cortante + 1d4 fuego.\nAliento de vapor (Recarga 6): cono de 15 pies, 1d8 fuego (TS Des CD 10 mitad).',
    'Elemental menor: 10 Fragmentos de núcleo de agua = 1 Núcleo de agua (250 po).',
    [[1,25,'Nada','comun'],[26,45,'Vial de vapor (1 uso: nube de 10 pies de radio oscurece ligeramente 1 min)','poco_comun'],[46,65,'1d10 pp','comun'],[66,90,'Fragmento de núcleo de agua (10 po; 10 forman un núcleo de agua)','raro'],[91,97,'Gema azulada (25 po)','raro'],[98,100,'Poción de curación','epico']]],

  ['rana_gigante', 'Rana gigante', 'Criaturas de Agua', '1/4', 18, 11, '30 pies, nadar 30 pies', 'Bestia mediana, sin alineamiento', [12,13,11,2,10,3], '',
    'Anfibio. Salto sin carrera (20 pies largo, 10 pies alto).',
    'Mordisco: +3 al ataque, alcance 5 pies, 1d6+1 perforante y apresa (CD 11).\nTragar: traga un objetivo pequeño apresado (2d4 ácido por turno).',
    'Botín Anexo B.',
    [[1,50,'Nada','comun'],[51,80,'Ancas (equivalen a 2 raciones)','comun'],[81,95,'Algo que se tragó: 1d10 po','poco_comun'],[96,100,'Poción de respirar bajo el agua en su estómago','raro']]],

  ['mefit_hielo', 'Mefit de hielo', 'Criaturas de Agua', '1/2', 21, 11, '30 pies, vuelo 30 pies', 'Elemental pequeño, neutral malvado', [7,13,10,9,11,12], '',
    'Estallido mortal: al morir estalla en esquirlas heladas (radio 5 pies, 1d8 cortante, TS Des CD 10 mitad).',
    'Garras: +3 al ataque, alcance 5 pies, 1d4+1 cortante + 1d4 frío.\nAliento de escarcha (Recarga 6): cono de 15 pies, 2d4 frío (TS Des CD 10 mitad).',
    'CR 1/2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. Elemental menor (fragmento de agua).',
    [[1,25,'Nada','comun'],[26,45,'Hielo que no se derrite en 1 día (conserva comida o enfría una herida)','poco_comun'],[46,65,'Esquirla helada (1 uso: lanzada a 20 pies, 2d4 frío y -10 pies velocidad 1 asalto)','raro'],[66,90,'Fragmento de núcleo de agua (10 po; 10 forman un núcleo de agua)','raro'],[91,97,'Gema blanca (25 po)','epico'],[98,100,'Poción de resistencia (frío)','epico']]],

  ['sahuagin', 'Sahuagin', 'Criaturas de Agua', '1/2', 22, 12, '30 pies, nadar 40 pies', 'Humanoide mediano (sahuagin), legal malvado', [13,11,12,12,13,9], '',
    'Frenesí de sangre: ventaja en ataques cuerpo a cuerpo contra criaturas heridas. Telepatía con tiburones (120 pies).',
    'Multiataque: 1 mordisco (+3, 1d4+1) y 1 con garras o lanza (+3, 1d6+1 o 1d8+1 a dos manos).',
    'CR 1/2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,30,'Nada','comun'],[31,55,'Lanza de coral','poco_comun'],[56,75,'Joyas de concha (2d10 po)','poco_comun'],[76,90,'Perla pequeña (25 po)','raro'],[91,97,'Perla (100 po)','epico'],[98,100,'Poción de respirar bajo el agua','epico']]],

  ['ondina_charco', 'Ondina de charco', 'Criaturas de Agua', '1', 26, 13, '30 pies, nadar 40 pies', 'Feérico mediano, caótico neutral', [10,16,12,11,13,14], '',
    'Anfibia. Paso acuático: puede teletransportarse 30 pies entre dos masas de agua como acción adicional.',
    'Toque congelante: +5 al ataque, alcance 5 pies, 2d6+3 frío.\nCorriente envolvente (Recarga 5-6): línea de 20 pies, 2d8 contundente y derriba (TS Fue CD 12).',
    'CR 1: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,40,'Nada','comun'],[41,70,'Vial de agua viva (1 uso: bebida, cura 1d4 PS; 20 po)','poco_comun'],[71,90,'Perla de río (50 po)','raro'],[91,98,'Concha que susurra una pista al acercarla al oído','raro'],[99,100,'Poción de curación mayor','epico']]],

  ['rareza_acuatica', 'Rareza acuática', 'Criaturas de Agua', '3', 58, 13, '30 pies, nadar 60 pies', 'Elemental grande, neutral', [18,16,15,11,10,10], '',
    'Invisible en el agua. Atada al agua: muere si abandona su fuente acuática.',
    'Multiataque: realiza dos ataques de constricción (+6, alcance 10 pies, 3d6+4 contundente y apresa, CD 14).',
    'CR 3: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. 99-00 = Núcleo elemental de agua (250 po).',
    [[1,25,'Nada','comun'],[26,50,'Monedas del fondo de la fuente: 3d10 po','poco_comun'],[51,68,'Ofrendas sumergidas: joyas (100 po)','raro'],[69,82,'Perla de ofrenda (100 po)','raro'],[83,94,'Poción de respirar bajo el agua y 2d6 po','raro'],[95,98,'Arma +1 arrojada hace siglos como ofrenda','epico'],[99,100,'Núcleo elemental de agua (250 po)','legendario']]],

  ['elemental_agua', 'Elemental de agua (jefe)', 'Criaturas de Agua', '5', 114, 14, '30 pies, nadar 90 pies', 'Elemental grande, neutral', [18,14,18,5,10,8], '',
    'Forma de agua (espacios de 1 pulgada). Congelación: si recibe frío, su velocidad baja 20 pies.',
    'Multiataque: 2 ataques de golpe (+7, alcance 5 pies, 2d8+4 contundente).\nArrollar (Recarga 4-6): engulle criaturas en su espacio (2d8+4 contundente y asfixia, TS Fue CD 15).',
    'CR 5 (Jefe elemental): Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. 96-00 = Tridente +1.',
    [[1,20,'Solo agua','comun'],[21,45,'Perla grande (100 po)','raro'],[46,62,'2 pociones de respirar bajo el agua y 2d6 × 10 po','raro'],[63,84,'2 viales de agua viva (20 po cada uno) y una esquirla helada','epico'],[85,95,'Núcleo elemental de agua (250 po)','legendario'],[96,100,'Tridente +1','mitico']]],

  // --- CRIATURAS DE TIERRA (6) ---
  ['piedrecilla_terrosa', 'Piedrecilla terrosa', 'Criaturas de Tierra', '1/8', 11, 14, '20 pies, excavar 20 pies', 'Elemental pequeño, neutral', [13,8,14,4,10,5], '',
    'Deslizamiento terrestre: excava tierra y piedra no trabajada sin alterarla.',
    'Puñetazo pétreo: +3 al ataque, alcance 5 pies, 1d6+1 contundente.',
    'Elemental menor: 10 Fragmentos de núcleo de tierra = 1 Núcleo de tierra (250 po).',
    [[1,35,'Grava','comun'],[36,55,'Mineral de cobre (1 po)','comun'],[56,70,'Geoda (10 po)','poco_comun'],[71,95,'Fragmento de núcleo de tierra (10 po; 10 forman un núcleo de tierra)','raro'],[96,100,'Gema en bruto (50 po)','epico']]],

  ['gargola', 'Gárgola', 'Criaturas de Tierra', '2', 52, 15, '30 pies, vuelo 60 pies', 'Elemental mediano, caótico malvado', [15,11,16,6,11,7], '',
    'Apariencia falsa (estatua inanimada). Resistencia a armas no mágicas que no sean de adamantina.',
    'Multiataque: 1 mordisco (+4, 1d6+2 perforante) y 1 con garras (+4, 1d6+2 cortante).',
    'CR 2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,30,'Escombros','comun'],[31,60,'Ojos de cristal tallado (5 po)','poco_comun'],[61,80,'Monedas escondidas en su pedestal: 3d10 po','poco_comun'],[81,95,'Gema auténtica incrustada en la frente (50 po)','raro'],[96,100,'Compartimento secreto en el pedestal: poción de crecimiento','epico']]],

  ['ankheg', 'Ankheg', 'Criaturas de Tierra', '2', 39, 14, '30 pies, excavar 10 pies', 'Monstruosidad grande, sin alineamiento', [17,11,13,1,13,6], '',
    'Sentido de vibración 60 pies. Fuente única de glándula ácida y caparazón de ankheg.',
    'Mordisco: +5 al ataque, alcance 5 pies, 2d6+3 cortante + 1d6 ácido y apresa (CD 13).\nRociada ácida (Recarga 6): línea de 30 × 5 pies, 3d6 ácido (TS Des CD 13 mitad).',
    'CR 2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. Caparazón no acumula +1 CA con otras mejoras de CA.',
    [[1,30,'Nada','comun'],[31,60,'Placas de caparazón (20 po a un armero)','poco_comun'],[61,78,'Glándula de ácido (1 uso: línea 30 × 5 pies, 3d6 ácido, TS Des CD 13 mitad; 150 po)','epico'],[79,92,'Restos de una víctima en su túnel: 2d10 po','poco_comun'],[93,100,'Caparazón entero intacto (100 po; +1 CA en armadura o escudo)','epico']]],

  ['bruton_barro', 'Brutón de barro', 'Criaturas de Tierra', '2', 45, 11, '20 pies, nadar 20 pies', 'Elemental grande, neutral', [16,8,16,5,9,6], '',
    'Cuerpo fangoso: terreno difícil a 5 pies de él. Inmune a veneno y agotamiento.',
    'Multiataque: 2 golpes de barro (+5, alcance 5 pies, 2d6+3 contundente; TS Fue CD 12 o velocidad reducida a 0 hasta fin de su siguiente turno).',
    'CR 2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. 99-00 = Núcleo elemental de tierra (250 po).',
    [[1,40,'Barro','comun'],[41,68,'Objetos atrapados en el barro: 2d6 pp','comun'],[69,88,'Arcilla mágica (moldea una figurita que se mueve torpemente durante 1 día)','raro'],[89,95,'Arma perdida de un aventurero (con su nombre: pista)','raro'],[96,98,'Poción de curación mayor','epico'],[99,100,'Núcleo elemental de tierra (250 po)','legendario']]],

  ['xorn', 'Xorn', 'Criaturas de Tierra', '5', 73, 19, '20 pies, excavar 20 pies', 'Elemental mediano, neutral', [17,10,22,11,10,11], '',
    'Deslizamiento terrestre. Sentido del tesoro (huele gemas y metales a 60 pies). Camuflaje pétreo.',
    'Multiataque: 3 ataques con garras (+6, 1d6+3 cortante) y 1 mordisco (+6, 3d6+3 perforante).',
    'CR 5: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. Única fuente de esquirla de hierro meteórico.',
    [[1,20,'Nada (ya se lo comió todo)','comun'],[21,45,'Gemas sin digerir: 2d4 × 10 po','raro'],[46,68,'Gema (100 po)','raro'],[69,84,'2 gemas (100 po cada una)','epico'],[85,93,'Diamante (250 po)','epico'],[94,97,'Esquirla de hierro meteórico (100 po; +1 daño contra extraplanares)','legendario'],[98,100,'Núcleo elemental de tierra (250 po)','legendario']]],

  ['elemental_tierra', 'Elemental de tierra (jefe)', 'Criaturas de Tierra', '5', 126, 17, '30 pies, excavar 30 pies', 'Elemental grande, neutral', [20,8,20,5,10,5], '',
    'Deslizamiento terrestre. Monstruo de asedio (doble daño a objetos y estructuras). Vulnerable al trueno.',
    'Multiataque: realiza dos ataques de golpe (+8, alcance 10 pies, 2d8+5 contundente).',
    'CR 5 (Jefe elemental): Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,20,'Rocas','comun'],[21,45,'Gemas en bruto: 2d6 × 10 po','raro'],[46,62,'Geoda con 3 gemas (50 po cada una)','raro'],[63,84,'2 corazones de roca y un trozo de obsidiana (10 po cada uno)','epico'],[85,95,'Núcleo elemental de tierra (250 po)','legendario'],[96,100,'Martillo de guerra +1 o escudo +1','mitico']]],

  // --- CRIATURAS DE VIENTO (6) ---
  ['halcon_sangriento', 'Halcón sangriento', 'Criaturas de Viento', '1/8', 7, 12, '10 pies, vuelo 60 pies', 'Bestia pequeña, sin alineamiento', [6,14,10,3,14,5], '',
    'Vista aguda (ventaja en Percepción visual). Tácticas de manada.',
    'Pico: +4 al ataque, alcance 5 pies, 1d4+2 perforante.',
    'Botín Anexo B. Pluma de halcón sangriento otorga ventaja en Percepción (1 uso).',
    [[1,60,'Nada','comun'],[61,90,'Plumas para emplumar flechas (1 pp)','poco_comun'],[91,99,'Anilla de mensajero con una nota (pista)','raro'],[100,100,'Pluma de halcón sangriento (1 uso: ventaja en una prueba de Percepción)','raro']]],

  ['remolino_menor', 'Remolino menor', 'Criaturas de Viento', '1/4', 14, 13, '0 pies, vuelo 50 pies (levitar)', 'Elemental pequeño, neutral', [8,16,11,5,10,7], '',
    'Forma aérea: puede entrar en espacios de criaturas hostiles sin provocar ataques de oportunidad.',
    'Ráfaga cortante: +5 al ataque, alcance 5 pies, 1d4+3 contundente y empuja 5 pies.',
    'Elemental menor: 10 Fragmentos de núcleo de viento = 1 Núcleo de viento (250 po).',
    [[1,30,'Polvo','comun'],[31,55,'Viento embotellado (1 uso: empuja 10 pies a una criatura a 5 pies, TS Fue CD 11)','poco_comun'],[56,70,'1d6 pp que arrastraba','comun'],[71,95,'Fragmento de núcleo de viento (10 po; 10 forman un núcleo de viento)','raro'],[96,100,'Pluma de viento (1 uso: caída de pluma sobre quien la sostiene)','raro']]],

  ['mefit_polvo', 'Mefit de polvo', 'Criaturas de Viento', '1/2', 17, 12, '30 pies, vuelo 30 pies', 'Elemental pequeño, neutral malvado', [5,14,10,9,11,10], '',
    'Estallido mortal: al morir estalla en una nube de polvo (radio 5 pies, TS Con CD 10 o cegado 1 min).',
    'Garras: +4 al ataque, alcance 5 pies, 1d4+2 cortante.\nAliento cegador (Recarga 6): cono de 15 pies, TS Des CD 10 o cegado 1 minuto.',
    'CR 1/2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. Elemental menor (fragmento de viento).',
    [[1,25,'Polvo','comun'],[26,45,'Saquito de polvo cegador (1 uso: criatura a 5 pies, TS Con CD 10 o cegada 1 turno)','poco_comun'],[46,62,'1d10 pp','comun'],[63,88,'Fragmento de núcleo de viento (10 po; 10 forman un núcleo de viento)','raro'],[89,96,'Gema parda (25 po)','raro'],[97,100,'Polvo de sueño (1 uso: lanza dormir a nivel 1)','epico']]],

  ['arpia', 'Arpía', 'Criaturas de Viento', '1', 38, 11, '20 pies, vuelo 40 pies', 'Monstruosidad mediana, caótico malvado', [12,13,12,7,10,13], '',
    'Canción cautivadora: humanoides y gigantes a 300 pies deben superar TS Sab CD 11 o quedan encantados.',
    'Multiataque: 1 ataque con garras (+3, 2d4+1 cortante) y 1 con garrote (+3, 1d4+1 contundente).',
    'CR 1: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,30,'Nada','comun'],[31,60,'Plumas grasientas (5 pp)','poco_comun'],[61,80,'Baratijas brillantes de su nido: 2d10 po','poco_comun'],[81,95,'Joya robada (50 po)','raro'],[96,100,'Pergamino de hechizar persona','epico']]],

  ['silfo_tormentoso', 'Silfo tormentoso', 'Criaturas de Viento', '2', 42, 15, '10 pies, vuelo 60 pies', 'Elemental mediano, caótico neutral', [10,18,12,12,13,14], '',
    'Evasión aérea. Resistencia a relámpago y trueno.',
    'Multiataque: 2 descargas de viento (+6, alcance 30 pies, 1d8+4 relámpago y empuja 10 pies).',
    'CR 2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. 99-00 = Núcleo elemental de viento (250 po).',
    [[1,35,'Nada','comun'],[36,60,'Viento embotellado (2 usos; empuja 10 pies a criatura a 5 pies, TS Fue CD 11)','poco_comun'],[61,80,'Gema azul chispeante (50 po)','raro'],[81,93,'2 plumas de sílfide (caída de pluma, 1 uso cada una; 10 po cada una)','raro'],[94,98,'Pergamino de paso brumoso','epico'],[99,100,'Núcleo elemental de viento (250 po)','legendario']]],

  ['elemental_aire', 'Elemental de aire (jefe)', 'Criaturas de Viento', '5', 90, 15, '0 pies, vuelo 90 pies (levitar)', 'Elemental grande, neutral', [14,20,14,6,10,6], '',
    'Forma de aire (espacios de 1 pulgada). Resistencia a relámpago, trueno y armas no mágicas.',
    'Multiataque: 2 ataques de golpe (+8, alcance 5 pies, 2d8+5 contundente).\nTorbellino (Recarga 4-6): criaturas en su espacio sufren 3d8+2 contundente y salen despedidas 20 pies (TS Fue CD 13).',
    'CR 5 (Jefe elemental): Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,20,'Una brisa que se disipa','comun'],[21,45,'Gema (100 po)','raro'],[46,62,'Pergamino de paso brumoso y 2d6 × 10 po','raro'],[63,84,'2 plumas de sílfide (25 po cada una) y viento embotellado','epico'],[85,95,'Núcleo elemental de viento (250 po)','legendario'],[96,100,'Arma a distancia +1','mitico']]],

  // --- CRIATURAS DE LUZ (5) ---
  ['motita_luminosa', 'Motita luminosa', 'Criaturas de Luz', '1/8', 6, 13, '0 pies, vuelo 40 pies (levitar)', 'Elemental diminuto, legal bueno', [4,16,10,8,12,12], '',
    'Iluminación cálida (luz brillante 15 pies). Inmune a radiante.',
    'Destello: +4 al ataque, alcance 20 pies, 1d4+2 radiante.',
    'Elemental menor de luz: 10 Fragmentos de núcleo radiante = 1 Núcleo radiante (250 po).',
    [[1,30,'Polvo brillante que se apaga','comun'],[31,55,'Polvo luminoso (luz tenue en 5 pies durante 1 hora)','poco_comun'],[56,70,'Lágrima de luz (1 uso: bebida, cura 1d4 PS)','poco_comun'],[71,95,'Fragmento de núcleo radiante (10 po; 10 forman un núcleo radiante)','raro'],[96,100,'Frasco con una chispa cautiva: emite luz como el truco luz de forma permanente','epico']]],

  ['centinela_prismatico', 'Centinela prismático', 'Criaturas de Luz', '1/2', 24, 15, '25 pies', 'Constructo mediano, legal neutral', [12,12,14,8,12,8], '',
    'Refracción cristalina: ventaja en tiradas de salvación contra conjuros de un solo objetivo.',
    'Rayo prismático: +4 al ataque, alcance 30 pies, 1d8+2 radiante.',
    'CR 1/2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. Elemental menor de luz.',
    [[1,20,'Cristales rotos','comun'],[21,40,'Prisma pequeño (10 po)','poco_comun'],[41,55,'Núcleo cristalino (50 po)','raro'],[56,75,'Fragmento de núcleo radiante (10 po; 10 forman un núcleo radiante)','raro'],[76,95,'Lente prismática (1 uso: línea de 30 × 5 pies, 2d8 radiante, TS Des CD 11 mitad)','epico'],[96,100,'Gema solar (100 po)','epico']]],

  ['pegaso', 'Pegaso (recompensa)', 'Criaturas de Luz', '2', 59, 12, '60 pies, vuelo 90 pies', 'Celestial grande, caótico bueno', [18,15,16,10,15,13],
    'Tabla de recompensa si el grupo lo libera (matar a un pegaso es un acto malvado).',
    'Resistencia mágica. Aliado noble de los cielos.',
    'Cascos: +6 al ataque, alcance 5 pies, 2d6+4 contundente.',
    'CR 2 (Recompensa por rescate, no saqueo): Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,50,'Gratitud: aparecerá una vez en el futuro para llevar a un PJ volando','raro'],[51,80,'Una pluma que deja caer (un mago paga 50 po)','raro'],[81,95,'Las cadenas encantadas que lo ataban (100 po)','epico'],[96,100,'Pluma de pegaso (3 usos: caída de pluma)','legendario']]],

  ['guardian_solar', 'Guardián solar', 'Criaturas de Luz', '3', 60, 16, '30 pies', 'Constructo mediano, legal bueno', [16,12,16,10,14,12], '',
    'Aura radiante: emite luz brillante 15 pies. Resistencia a radiante y necrótico.',
    'Multiataque: 2 ataques con lanza solar (+5, alcance 5 pies, 1d8+3 perforante + 1d6 radiante).',
    'CR 3: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. 99-00 = Núcleo radiante (250 po).',
    [[1,25,'Nada (se desvanece en luz)','comun'],[26,50,'Su lanza, ya apagada (lanza común)','comun'],[51,72,'Fragmento solar (100 po)','raro'],[73,90,'2 pociones de curación','raro'],[91,95,'Chispa cautiva (50 po)','epico'],[96,98,'Lanza +1 que da luz brillante en 10 pies a voluntad','epico'],[99,100,'Núcleo radiante (250 po)','legendario']]],

  ['couatl', 'Couatl (aliado)', 'Criaturas de Luz', '4', 97, 19, '30 pies, vuelo 90 pies', 'Celestial mediano, legal bueno', [16,20,17,18,20,18],
    'Tabla de recompensa como aliado sagrado (no un saqueo).',
    'Mente escudada. Armas mágicas. Lanzamiento de conjuros innato (CD 14).',
    'Mordisco: +8 al ataque, alcance 5 pies, 1d6+5 perforante + veneno soporífero (TS Con CD 13).\nConstreñir: +6 al ataque, alcance 10 pies, 2d6+3 contundente.',
    'CR 4 (Aliado): Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,40,'Bendición sobre todo el grupo durante el siguiente combate','raro'],[41,65,'Cura todas las heridas del grupo antes del jefe','raro'],[66,85,'Una profecía o pista importante para la campaña','epico'],[86,95,'Pluma de couatl (1 uso: restablecimiento menor)','epico'],[96,100,'Pluma iridiscente (250 po; +1d4 radiante contra malignos)','legendario']]],

  // --- CRIATURAS DE OSCURIDAD (6) ---
  ['vastago_penumbra', 'Vástago de penumbra', 'Criaturas de Oscuridad', '1/8', 7, 13, '30 pies', 'Elemental pequeño, caótico malvado', [6,16,10,6,10,8], '',
    'Sigilo sombrío: puede Esconderse como acción adicional en luz tenue u oscuridad. Sensibilidad a la luz solar.',
    'Zarpazo umbrío: +4 al ataque, alcance 5 pies, 1d4+2 necrótico.',
    'Elemental menor de oscuridad: 10 Fragmentos de núcleo umbrío = 1 Núcleo umbrío (250 po).',
    [[1,35,'Nada','comun'],[36,55,'Vial de esencia de sombra (1 pp)','poco_comun'],[56,70,'1d6 pp','comun'],[71,95,'Fragmento de núcleo umbrío (10 po; 10 forman un núcleo umbrío)','raro'],[96,100,'Fragmento de sombra (1 uso: ventaja en una prueba de Sigilo)','epico']]],

  ['sombra', 'Sombra', 'Criaturas de Oscuridad', '1/2', 16, 12, '40 pies', 'No muerto mediano, caótico malvado', [6,14,13,6,10,8], '',
    'Amorfo. Sigilo en las sombras. Debilidad a la luz solar. Vulnerable a radiante.',
    'Drenar fuerza: +4 al ataque, alcance 5 pies, 2d6+2 necrótico y reduce 1d4 la Fuerza del objetivo.',
    'CR 1/2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. Entrega esencia de sombra.',
    [[1,50,'Nada','comun'],[51,75,'Pertenencias de su última víctima: 2d6 po','poco_comun'],[76,90,'Esencia de sombra (un mago paga 25 po)','raro'],[91,98,'Anillo de su vida pasada (pista sobre quién era)','raro'],[99,100,'Poción de curación mayor','epico']]],

  ['mantoscuro', 'Mantoscuro', 'Criaturas de Oscuridad', '1/2', 22, 11, '10 pies, vuelo 30 pies', 'Monstruosidad pequeña, sin alineamiento', [16,12,10,2,10,5], '',
    'Ecolocalización. Apariencia falsa (estalactita). Transferencia de daño mientras cubre la cabeza.',
    'Aplastar: +5 al ataque, alcance 5 pies, 1d6+3 contundente y se adhiere cegando y asfixiando.',
    'CR 1/2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. Fuente de glándula de oscuridad.',
    [[1,45,'Nada','comun'],[46,75,'Tentáculos (un alquimista paga 1 pp)','poco_comun'],[76,90,'Objetos de una víctima en el techo: 2d10 po','poco_comun'],[91,98,'Glándula de oscuridad (1 uso: oscuridad mágica de 15 pies de radio durante 1 min; 120 po)','epico'],[99,100,'Esencia de sombra (25 po)','epico']]],

  ['espectro', 'Espectro', 'Criaturas de Oscuridad', '1', 22, 12, '0 pies, vuelo 50 pies (levitar)', 'No muerto mediano, caótico malvado', [1,14,11,10,10,11], '',
    'Movimiento incorporal (atraviesa objetos como terreno difícil). Sensibilidad a la luz solar.',
    'Drenar vida: +4 al ataque, alcance 5 pies, 3d6 necrótico (TS Con CD 10 o reduce PS máximos).',
    'CR 1: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,40,'Nada','comun'],[41,70,'Objetos de su tumba: 2d10 po','poco_comun'],[71,90,'Joya funeraria (50 po)','raro'],[91,98,'Diario de su vida (pista)','raro'],[99,100,'Pergamino de protección contra el bien y el mal','epico']]],

  ['fuego_fatuo', 'Fuego fatuo', 'Criaturas de Oscuridad', '2', 22, 19, '0 pies, vuelo 50 pies (levitar)', 'No muerto diminuto, caótico malvado', [1,28,10,13,14,11], '',
    'Consumir vida. Efímero (no puede vestir ni llevar nada). Iluminación variable (5 a 20 pies).',
    'Descarga: +4 al ataque, alcance 5 pies, 2d8 relámpago.',
    'CR 2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia.',
    [[1,30,'Nada','comun'],[31,60,'Tesoro de sus víctimas en el pantano: 3d10 po','poco_comun'],[61,80,'Gema (50 po)','raro'],[81,95,'Linterna fatua (lanza luces danzantes 1 vez al día)','epico'],[96,100,'2 pociones de curación mayor','epico']]],

  ['tejesombras', 'Tejesombras', 'Criaturas de Oscuridad', '2', 44, 15, '30 pies, trepar 30 pies', 'Monstruosidad grande, neutral malvado', [14,16,13,6,12,8], '',
    'Caminar por telaraña sombría. Paso entre sombras (1/turno 30 pies en oscuridad).',
    'Mordisco necrótico: +5 al ataque, alcance 5 pies, 1d8+3 perforante + 2d6 necrótico.',
    'CR 2: Tirar D100 extra -> 93-00 = 1 Fragmento de Reliquia. 99-00 = Núcleo umbrío (250 po).',
    [[1,25,'Nada','comun'],[26,50,'Seda sombría (50 pies de cuerda casi invisible en penumbra; 25 po)','poco_comun'],[51,68,'Glándula necrótica (1 uso: siguiente impacto +2d6 necrótico; 120 po)','raro'],[69,85,'Capullo con una víctima: 3d10 po','raro'],[86,93,'Esencia de sombra (25 po)','raro'],[94,98,'Capa de sombra (ventaja Sigilo en penumbra; 1/día TP 30 pies entre sombras)','epico'],[99,100,'Núcleo umbrío (250 po)','legendario']]],

  // --- GUARDIANES ELEMENTALES (6) ---
  ['ignavar', 'Ignavar, Dragón del Brasero', 'Guardianes elementales', '2', 68, 16, '30 pies, vuelo 60 pies', 'Dragón mediano (guardián de fuego), caótico neutral', [17,12,16,10,12,14],
    'Orbe de fuego, núcleo elemental de fuego (250 po) y una escama de dragón auténtica (material de semi-raza dracónica).',
    'Guardián del Brasero. Inmune al fuego. Escamas incandescentes.',
    'Multiataque: 1 mordisco (+5, 1d10+3 perforante + 1d4 fuego) y 1 con garras (+5, 1d6+3 cortante).\nAliento del Brasero (Recarga 5-6): cono de 15 pies, 4d6 fuego (TS Des CD 13 mitad).',
    'Guardián elemental (Sección 19): suma +10 en la tirada extra de Fragmento de Reliquia (83-00). 67-70 = Lingote de ferrum volcánico.',
    [[1,15,'2d8 × 10 po','poco_comun'],[16,28,'2 pociones de curación mayor','raro'],[29,40,'2 gemas pequeñas (50 po cada una)','raro'],[41,55,'2 corazones de brasa (25 po cada uno) y obsidiana (10 po)','raro'],[56,66,'Escama íntegra de Ignavar (componente dracónico auténtico; 150 po)','epico'],[67,70,'Lingote de ferrum volcánico (180 po; +1 daño de fuego 1er impacto/turno)','legendario'],[71,85,'Arma o armadura +1 con tema de fuego','legendario'],[86,95,'2 fragmentos de reliquia','legendario'],[96,100,'Reliquia directa (tirada de reliquia, sección 15.1)','mitico']]],

  ['marenna', 'Marenna, Ondina del Pozo', 'Guardianes elementales', '2', 64, 15, '30 pies, nadar 50 pies', 'Feérico mediano (guardiana de agua), neutral', [12,16,15,12,14,16],
    'Orbe de agua, núcleo elemental de agua (250 po) y material de semi-raza (lágrima de ondina o equivalente).',
    'Guardiana del Pozo. Anfibia. Regeneración acuática (5 PS/turno sumergida).',
    'Multiataque: 2 ataques con lanza de hielo (+5, alcance 5 pies, 1d8+3 perforante + 1d4 frío).\nOleada del Pozo (Recarga 5-6): radio de 15 pies, 3d6 contundente y derriba (TS Fue CD 13).',
    'Guardián elemental (Sección 19): suma +10 en tirada extra de Fragmento de Reliquia. 67-70 = Lingote de criostal.',
    [[1,15,'2d8 × 10 po','poco_comun'],[16,28,'2 pociones de curación mayor','raro'],[29,40,'2 gemas pequeñas (50 po cada una)','raro'],[41,55,'2 lágrimas de ondina (20 po cada una) y una esquirla de hielo eterno (25 po)','raro'],[56,66,'Perla de Marenna (100 po)','epico'],[67,70,'Lingote de criostal (180 po; +1d4 frío 1/turno)','legendario'],[71,85,'Arma o armadura +1 con tema de agua','legendario'],[86,95,'2 fragmentos de reliquia','legendario'],[96,100,'Reliquia directa (tirada de reliquia, sección 15.1)','mitico']]],

  ['zefirel', 'Zefirel, Sílfide de las Corrientes', 'Guardianes elementales', '2', 58, 16, '20 pies, vuelo 60 pies', 'Elemental mediano (guardián de viento), caótico neutral', [11,18,14,12,13,15],
    'Orbe de viento, núcleo elemental de viento (250 po) y material de semi-raza (pluma de sílfide o equivalente).',
    'Guardián de las Corrientes. No provoca ataques de oportunidad al volar.',
    'Multiataque: 2 filos de vendaval (+6, alcance 30 pies, 1d8+4 cortante).\nRáfaga Ciclónica (Recarga 5-6): línea de 30 pies, 3d6 contundente y empuja 15 pies (TS Fue CD 13).',
    'Guardián elemental (Sección 19): suma +10 en tirada extra de Fragmento de Reliquia. 67-70 = Lingote de electrum tormentoso.',
    [[1,15,'2d8 × 10 po','poco_comun'],[16,28,'2 pociones de curación mayor','raro'],[29,40,'2 gemas pequeñas (50 po cada una)','raro'],[41,55,'3 plumas de sílfide (25 po cada una)','raro'],[56,66,'2 plumas de sílfide perfectas (50 po cada una)','epico'],[67,70,'Lingote de electrum tormentoso (200 po; conduce descargas)','legendario'],[71,85,'Arma o armadura +1 con tema de viento','legendario'],[86,95,'2 fragmentos de reliquia','legendario'],[96,100,'Reliquia directa (tirada de reliquia, sección 15.1)','mitico']]],

  ['grondar', 'Grondar, Coloso de Roca', 'Guardianes elementales', '2', 76, 17, '25 pies', 'Elemental grande (guardián de tierra), legal neutral', [18,8,18,8,12,8],
    'Orbe de tierra, núcleo elemental de tierra (250 po) y material de semi-raza (corazón de roca o equivalente).',
    'Guardián de Roca. Piel pétrea (resistencia a daño no mágico). Monstruo de asedio.',
    'Multiataque: 2 puños telúricos (+6, alcance 5 pies, 1d10+4 contundente).\nTemblor (Recarga 5-6): radio de 15 pies, 3d6 contundente y derriba (TS Des CD 13).',
    'Guardián elemental (Sección 19): suma +10 en tirada extra de Fragmento de Reliquia. 67-70 = Lingote de verdigris.',
    [[1,15,'2d8 × 10 po','poco_comun'],[16,28,'2 pociones de curación mayor','raro'],[29,40,'2 gemas pequeñas (50 po cada una)','raro'],[41,55,'2 corazones de roca y un trozo de obsidiana (10 po cada uno)','raro'],[56,66,'Geoda con 3 gemas (50 po cada una)','epico'],[67,70,'Lingote de verdigris (180 po; efectos corrosivos/tóxicos)','legendario'],[71,85,'Arma o armadura +1 con tema de tierra','legendario'],[86,95,'2 fragmentos de reliquia','legendario'],[96,100,'Reliquia directa (tirada de reliquia, sección 15.1)','mitico']]],

  ['centinela_radiante', 'Centinela Radiante (gólem de luz)', 'Guardianes elementales', '2', 66, 17, '30 pies', 'Constructo mediano (guardián de luz), legal neutral', [16,12,16,10,14,12],
    'Orbe de luz, núcleo radiante (250 po) y material de semi-raza.',
    'Gólem de Luz. Aura solar (luz brillante 20 pies). Resistencia a radiante y armas no mágicas.',
    'Multiataque: 2 golpes solares (+5, alcance 5 pies, 1d8+3 contundente + 1d4 radiante).\nHaz Cegador (Recarga 5-6): línea de 30 pies, 3d6 radiante y cegado 1 turno (TS Con CD 13).',
    'Guardián elemental (Sección 19): +10 en tirada extra. Argentum solar excede grado A (reservar para Piso 1).',
    [[1,15,'2d8 × 10 po','poco_comun'],[16,28,'2 pociones de curación mayor','raro'],[29,40,'2 gemas pequeñas (50 po cada una)','raro'],[41,55,'Fragmento solar (100 po) y chispa cautiva (50 po)','raro'],[56,66,'Núcleo cristalino (50 po) y lente prismática','epico'],[67,70,'Lingote de argentum solar (500 po; excede grado A: reservar Piso 1)','legendario'],[71,85,'Arma o armadura +1 con tema de luz','legendario'],[86,95,'2 fragmentos de reliquia','legendario'],[96,100,'Reliquia directa (tirada de reliquia, sección 15.1)','mitico']]],

  ['centinela_umbrio', 'Centinela Umbrío (gólem de oscuridad)', 'Guardianes elementales', '2', 66, 16, '30 pies', 'Constructo mediano (guardián de oscuridad), neutral', [16,14,16,10,12,10],
    'Orbe de oscuridad, núcleo umbrío (250 po) y material de semi-raza.',
    'Gólem de Oscuridad. Manto de penumbra (ventaja en Sigilo en oscuridad). Resistencia a necrótico.',
    'Multiataque: 2 filos sombríos (+5, alcance 5 pies, 1d8+3 cortante + 1d4 necrótico).\nPulso Abisal (Recarga 5-6): radio de 15 pies, 3d6 necrótico y oscuridad mágica 1 turno (TS Con CD 13).',
    'Guardián elemental (Sección 19): +10 en tirada extra. Acero abisal excede grado A (reservar para Piso 1).',
    [[1,15,'2d8 × 10 po','poco_comun'],[16,28,'2 pociones de curación mayor','raro'],[29,40,'2 gemas pequeñas (50 po cada una)','raro'],[41,55,'2 esencias de sombra (25 po cada una) y una glándula necrótica (120 po)','raro'],[56,66,'Capa de sombra (ventaja en Sigilo; 1/día TP 30 pies entre sombras)','epico'],[67,70,'Lingote de acero abisal (500 po; excede grado A: reservar Piso 1)','legendario'],[71,85,'Arma o armadura +1 con tema de oscuridad','legendario'],[86,95,'2 fragmentos de reliquia','legendario'],[96,100,'Reliquia directa (tirada de reliquia, sección 15.1)','mitico']]],

  // --- JEFES FINALES (2) ---
  ['el_primigenio', 'El Primigenio (jefe final)', 'Jefes finales', '6', 142, 17, '30 pies, vuelo 40 pies (levitar)', 'Aberración grande (jefe final), caótico malvado', [18,14,18,16,15,18],
    'Sello de Ascenso, elección de clase, 1d6 × 100 po, 2d4 de Esencia de reliquia y tirada de reliquia con +20.',
    'Resistencia legendaria (2/día). Aura entrópica (10 pies: 1d6 necrótico al iniciar el turno).',
    'Multiataque: 3 ataques con zarcillos abisales (+7, alcance 10 pies, 2d6+4 contundente + 1d6 necrótico).\nCataclismo Primigenio (Recarga 5-6): radio de 20 pies, 5d6 necrótico (TS Con CD 15 mitad).',
    'Jefe final (Sección 21): los materiales de la tabla D100 se suman a las recompensas fijas.',
    [[1,18,'3 esencias de sombra (25 po cada una)','raro'],[19,36,'2 glándulas necróticas (120 po cada una)','raro'],[37,52,'Un componente de cada elemento: corazón de brasa, lágrima de ondina, pluma de sílfide, corazón de roca, chispa cautiva y esencia de sombra','epico'],[53,68,'Núcleo umbrío (250 po)','epico'],[69,80,'3 gemas corruptas (100 po cada una)','epico'],[81,90,'Lingote de acero abisal (500 po; excede grado A: reservar Piso 1)','legendario'],[91,96,'Lingote de lunacero (450 po; excede grado A: reservar Piso 1)','legendario'],[97,100,'Arma o armadura +1 con tema umbrío','mitico']]],

  ['el_angel_guia', 'El Ángel Guía (jefe oculto)', 'Jefes finales', '7', 156, 18, '30 pies, vuelo 90 pies', 'Celestial grande (jefe oculto), legal neutral', [20,16,18,17,20,20],
    'Gracia del Serafín, una reliquia de Rango A, Pluma del Serafín, título Cazador de lo Oculto y XP.',
    'Resistencia legendaria (3/día). Armas angelicales (+2d8 radiante). Visión verdadera 120 pies.',
    'Multiataque: 2 ataques con espada solar (+8, alcance 5 pies, 2d6+5 cortante + 2d8 radiante).\nJuicio Celestial (Recarga 5-6): línea de 60 × 5 pies, 6d6 radiante (TS Des CD 16 mitad).',
    'Jefe oculto (Sección 22): los materiales de la tabla D100 se suman a las recompensas fijas.',
    [[1,18,'2 fragmentos solares (100 po cada uno)','raro'],[19,36,'2 chispas cautivas (50 po cada una)','raro'],[37,54,'Núcleo radiante (250 po)','epico'],[55,70,'Pluma iridiscente (250 po)','epico'],[71,84,'3 plumas de pegaso (50 po cada una)','epico'],[85,92,'Lingote de argentum solar (500 po; excede grado A: reservar Piso 1)','legendario'],[93,97,'Lingote de lunacero (450 po; excede grado A: reservar Piso 1)','legendario'],[98,100,'Arma o armadura +1 con tema radiante','mitico']]]
];

function hydrateBestiary() {
  return NIFLHEIM_DATA.map(row => ({
    id: row[0],
    name: row[1],
    category: row[2],
    cr: row[3],
    psMax: row[4],
    psCurrent: row[4],
    ca: row[5],
    speed: row[6],
    type: row[7],
    abilities: {
      str: row[8][0], dex: row[8][1], con: row[8][2],
      int: row[8][3], wis: row[8][4], cha: row[8][5]
    },
    guaranteed: row[9],
    traits: row[10],
    actions: row[11],
    notes: row[12],
    init: (Math.floor((row[8][1] - 10) / 2) >= 0 ? '+' : '') + Math.floor((row[8][1] - 10) / 2),
    prof: (['5','6','7'].includes(row[3]) ? '+3' : '+2'),
    imageUrl: '',
    loot: row[13].map(l => ({ min: l[0], max: l[1], name: l[2], rarity: l[3] }))
  }));
}

const CATEGORY_ORDER = [
  'Humanoides',
  'Bestias',
  'No muertos y constructos',
  'Criaturas de Fuego',
  'Criaturas de Agua',
  'Criaturas de Tierra',
  'Criaturas de Viento',
  'Criaturas de Luz',
  'Criaturas de Oscuridad',
  'Guardianes elementales',
  'Jefes finales'
];

// =========================================================================
// 5. APPLICATION STATE & PERSISTENCE
// =========================================================================
let bestiary = [];
let currentCreatureId = '';
let activeCategory = 'ALL';
let rollHistory = [];
let lastRollCount = 1;
let isEditingCreature = false;

function sanitizeBestiary(list) {
  const clean = [];
  list.forEach((c, i) => {
    if (!c || typeof c !== 'object' || !c.name) return;
    const ab = c.abilities || {};
    const psMax = Math.max(1, parseInt(c.psMax, 10) || 10);
    clean.push({
      id: String(c.id || ('imp_' + Date.now() + '_' + i)),
      name: String(c.name),
      category: CATEGORY_ORDER.includes(c.category) ? c.category : 'Humanoides',
      cr: String(c.cr == null ? '1' : c.cr),
      psMax,
      psCurrent: Number.isFinite(parseInt(c.psCurrent, 10)) ? Math.max(0, Math.min(psMax, parseInt(c.psCurrent, 10))) : psMax,
      ca: parseInt(c.ca, 10) || 10,
      speed: String(c.speed || '30 pies'),
      type: String(c.type || ''),
      abilities: { str: +ab.str || 10, dex: +ab.dex || 10, con: +ab.con || 10, int: +ab.int || 10, wis: +ab.wis || 10, cha: +ab.cha || 10 },
      guaranteed: String(c.guaranteed || ''),
      traits: String(c.traits || ''),
      actions: String(c.actions || ''),
      notes: String(c.notes || ''),
      init: String(c.init || '+0'),
      prof: String(c.prof || '+2'),
      imageUrl: String(c.imageUrl || ''),
      loot: (Array.isArray(c.loot) && c.loot.length ? c.loot : [{ min: 1, max: 100, name: 'Nada útil', rarity: 'comun' }])
        .map(l => ({ min: Math.max(1, +l.min || 1), max: Math.min(100, +l.max || 100), name: String(l.name || '—'), rarity: RARITY_CONFIG[l.rarity] ? l.rarity : 'comun' }))
    });
  });
  return clean;
}

function loadBestiaryState() {
  const raw = safeStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        bestiary = sanitizeBestiary(parsed);
        if (bestiary.length > 0) return;
      }
    } catch (_) {}
  }
  bestiary = hydrateBestiary();
  saveBestiaryState();
}

function saveBestiaryState() {
  safeStorage.setItem(STORAGE_KEY, JSON.stringify(bestiary));
}

function getCurrentCreature() {
  return bestiary.find(c => c.id === currentCreatureId) || bestiary[0];
}

// =========================================================================
// 6. TRUE 3D 100-FACETED ZOCCHIHEDRON DIE ENGINE (TOP CROWN ALIGNMENT)
// =========================================================================
// Build a geodesic 100-triangle spherical Zocchihedron mesh
const ZocchihedronMesh = (() => {
  // 52 vertices distributed uniformly in latitude rings to form 100 clean triangular facets
  // Ring layout: North Pole (1), Ring1 (10), Ring2 (10), Equator (10), Ring4 (10), Ring5 (10), South Pole (1) = 52 vertices -> 100 triangles!
  const verts = [];
  const faces = [];

  // Vertex 0: North pole
  verts.push([0, 1, 0]);
  // Rings 1..5 at latitudes
  const lats = [
    { y: 0.8090, count: 10, phase: 0 },
    { y: 0.3090, count: 10, phase: Math.PI / 10 },
    { y: 0.0000, count: 10, phase: 0 },
    { y: -0.3090, count: 10, phase: Math.PI / 10 },
    { y: -0.8090, count: 10, phase: 0 }
  ];
  lats.forEach(r => {
    const rad = Math.sqrt(Math.max(0, 1 - r.y * r.y));
    for (let i = 0; i < r.count; i++) {
      const a = r.phase + (i * 2 * Math.PI) / r.count;
      verts.push([rad * Math.cos(a), r.y, rad * Math.sin(a)]);
    }
  });
  // Vertex 51: South pole
  const southIdx = verts.length;
  verts.push([0, -1, 0]);

  // Top cap: 10 triangles (0 -> Ring1)
  for (let i = 0; i < 10; i++) {
    const a = 1 + i;
    const b = 1 + ((i + 1) % 10);
    faces.push([0, b, a]);
  }
  // 4 bands of 20 triangles each (4 * 20 = 80 triangles)
  for (let band = 0; band < 4; band++) {
    const rTop = 1 + band * 10;
    const rBot = 1 + (band + 1) * 10;
    const evenBand = (band % 2 === 0);
    for (let i = 0; i < 10; i++) {
      const t0 = rTop + i;
      const t1 = rTop + ((i + 1) % 10);
      const b0 = rBot + i;
      const b1 = rBot + ((i + 1) % 10);
      if (evenBand) {
        faces.push([t0, t1, b0]);
        faces.push([t1, b1, b0]);
      } else {
        faces.push([t0, b1, b0]);
        faces.push([t0, t1, b1]);
      }
    }
  }
  // Bottom cap: 10 triangles (Ring5 -> South pole)
  const rLast = 1 + 4 * 10;
  for (let i = 0; i < 10; i++) {
    const a = rLast + i;
    const b = rLast + ((i + 1) % 10);
    faces.push([southIdx, a, b]);
  }

  // Assign deterministic shuffled numbers 1..100 across the 100 faces
  const nums = Array.from({ length: 100 }, (_, i) => i + 1);
  // Deterministic stride shuffle so adjacent faces have contrasting numbers
  const labels = new Array(100);
  for (let i = 0; i < 100; i++) {
    labels[i] = nums[(i * 37 + 13) % 100];
  }

  // Precompute face centroids, outward normals, and local tangent 'up' vectors
  const enrichedFaces = faces.map((tri, idx) => {
    const v0 = verts[tri[0]], v1 = verts[tri[1]], v2 = verts[tri[2]];
    let cx = (v0[0] + v1[0] + v2[0]) / 3;
    let cy = (v0[1] + v1[1] + v2[1]) / 3;
    let cz = (v0[2] + v1[2] + v2[2]) / 3;
    const clen = Math.hypot(cx, cy, cz) || 1;
    const normal = [cx / clen, cy / clen, cz / clen];

    // Vector from centroid toward vertex 0 projected onto tangent plane as local "up"
    let ux = v0[0] - cx, uy = v0[1] - cy, uz = v0[2] - cz;
    const dot = ux * normal[0] + uy * normal[1] + uz * normal[2];
    ux -= dot * normal[0];
    uy -= dot * normal[1];
    uz -= dot * normal[2];
    const ulen = Math.hypot(ux, uy, uz) || 1;
    const up = [ux / ulen, uy / ulen, uz / ulen];

    return {
      idx,
      tri,
      num: labels[idx],
      labelStr: labels[idx] === 100 ? '00' : String(labels[idx]).padStart(2, '0'),
      normal,
      up
    };
  });

  return { verts, faces: enrichedFaces };
})();

// Vector & Quaternion Math Helpers for Exact Top-Crown Alignment
const V3 = {
  cross: (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]],
  dot: (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2],
  norm: (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0]/l, a[1]/l, a[2]/l];
  }
};

function matrixToQuat(m00, m01, m02, m10, m11, m12, m20, m21, m22) {
  const tr = m00 + m11 + m22;
  let qw, qx, qy, qz;
  if (tr > 0) {
    const S = Math.sqrt(tr + 1.0) * 2;
    qw = 0.25 * S;
    qx = (m21 - m12) / S;
    qy = (m02 - m20) / S;
    qz = (m10 - m01) / S;
  } else if ((m00 > m11) && (m00 > m22)) {
    const S = Math.sqrt(1.0 + m00 - m11 - m22) * 2;
    qw = (m21 - m12) / S;
    qx = 0.25 * S;
    qy = (m01 + m10) / S;
    qz = (m02 + m20) / S;
  } else if (m11 > m22) {
    const S = Math.sqrt(1.0 + m11 - m00 - m22) * 2;
    qw = (m02 - m20) / S;
    qx = (m01 + m10) / S;
    qy = 0.25 * S;
    qz = (m12 + m21) / S;
  } else {
    const S = Math.sqrt(1.0 + m22 - m00 - m11) * 2;
    qw = (m10 - m01) / S;
    qx = (m02 + m20) / S;
    qy = (m12 + m21) / S;
    qz = 0.25 * S;
  }
  const l = Math.hypot(qw, qx, qy, qz) || 1;
  return [qx/l, qy/l, qz/l, qw/l];
}

function quatSlerp(qa, qb, t) {
  let [ax, ay, az, aw] = qa;
  let [bx, by, bz, bw] = qb;
  let cosHalf = ax*bx + ay*by + az*bz + aw*bw;
  if (cosHalf < 0) {
    bx = -bx; by = -by; bz = -bz; bw = -bw;
    cosHalf = -cosHalf;
  }
  if (cosHalf >= 0.9995) {
    const rx = ax + t*(bx - ax);
    const ry = ay + t*(by - ay);
    const rz = az + t*(bz - az);
    const rw = aw + t*(bw - aw);
    const l = Math.hypot(rx, ry, rz, rw) || 1;
    return [rx/l, ry/l, rz/l, rw/l];
  }
  const halfTheta = Math.acos(Math.min(1, Math.max(-1, cosHalf)));
  const sinHalf = Math.sqrt(1 - cosHalf*cosHalf);
  const ratioA = Math.sin((1 - t) * halfTheta) / sinHalf;
  const ratioB = Math.sin(t * halfTheta) / sinHalf;
  return [
    ax*ratioA + bx*ratioB,
    ay*ratioA + by*ratioB,
    az*ratioA + bz*ratioB,
    aw*ratioA + bw*ratioB
  ];
}

function quatToMatrix(q) {
  const [x, y, z, w] = q;
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2;
  const yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  return [
    1 - (yy + zz), xy - wz, xz + wy,
    xy + wz, 1 - (xx + zz), yz - wx,
    xz - wy, yz + wx, 1 - (xx + yy)
  ];
}

// Top Crown Axis: tilted upward toward the zenith camera so the top-most facet is both on top (arriba) and clearly readable!
const TOP_CROWN_AXIS = V3.norm([0, 0.78, 0.625]);
const SCREEN_UP_AXIS = V3.norm([0, 0.625, -0.78]);
const SCREEN_RIGHT_AXIS = [1, 0, 0];

function computeTargetQuatForFace(face) {
  // Build orthonormal basis on the die: fN (outward), fU (local up), fR (right)
  const fN = face.normal;
  const fU = face.up;
  const fR = V3.norm(V3.cross(fU, fN));
  const fU2 = V3.cross(fN, fR);

  // Desired world basis: fR -> SCREEN_RIGHT_AXIS, fU2 -> SCREEN_UP_AXIS, fN -> TOP_CROWN_AXIS
  // R = W * F^T
  const W = [SCREEN_RIGHT_AXIS, SCREEN_UP_AXIS, TOP_CROWN_AXIS];
  const F = [fR, fU2, fN];
  const m = new Array(9);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      m[r * 3 + c] = W[0][r]*F[0][c] + W[1][r]*F[1][c] + W[2][r]*F[2][c];
    }
  }
  return matrixToQuat(m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8]);
}

function eulerToQuat(rx, ry, rz) {
  const cx = Math.cos(rx/2), sx = Math.sin(rx/2);
  const cy = Math.cos(ry/2), sy = Math.sin(ry/2);
  const cz = Math.cos(rz/2), sz = Math.sin(rz/2);
  return [
    sx*cy*cz - cx*sy*sz,
    cx*sy*cz + sx*cy*sz,
    cx*cy*sz - sx*sy*cz,
    cx*cy*cz + sx*sy*sz
  ];
}

let animFrameId = null;

function runZocchihedronThrowAnimation(targetNum, onComplete) {
  const canvas = document.getElementById('zocchi-canvas');
  if (!canvas) return;
  if (animFrameId) cancelAnimationFrame(animFrameId);

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const W = Math.max(280, rect.width || 340);
  const H = Math.max(210, rect.height || 260);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  // Find exact facet matching targetNum
  const targetFace = ZocchihedronMesh.faces.find(f => f.num === targetNum) || ZocchihedronMesh.faces[0];
  const targetQuat = computeTargetQuatForFace(targetFace);

  const startTime = performance.now();
  const duration = 1850; // ms
  let bounce1Played = false;
  let bounce2Played = false;
  const sparks = [];
  const trail = [];

  function spawnSparks(x, y, count) {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI + Math.random() * Math.PI;
      const spd = 2 + Math.random() * 5;
      sparks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        life: 1.0,
        color: Math.random() > 0.4 ? '#fbbf24' : '#38bdf8'
      });
    }
  }

  soundFX.playThrowWhoosh();

  function frame(now) {
    const elapsed = now - startTime;
    const p = Math.min(1, elapsed / duration);

    ctx.clearRect(0, 0, W, H);

    // Draw subtle runic table grid & center summoning circle
    const centerX = W * 0.5;
    const centerY = H * 0.52;
    ctx.save();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(centerX, centerY + 42, W * 0.34, H * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(centerX, centerY + 42, W * 0.22, H * 0.10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Parabolic throw trajectory from bottom-left to center with 2 bounces
    let dieX = centerX;
    let dieY = centerY;
    let bounceHeight = 0;
    let scale = 1.0;

    if (p < 0.48) {
      // Initial arc from bottom-left (-0.36W, +0.35H) to center
      const t = p / 0.48;
      const easeX = 1 - Math.pow(1 - t, 2);
      dieX = (centerX - W * 0.34) + (W * 0.34) * easeX;
      bounceHeight = Math.sin(t * Math.PI) * (H * 0.34);
      scale = 0.72 + 0.28 * easeX;
    } else if (p < 0.74) {
      // Bounce 1
      if (!bounce1Played) {
        bounce1Played = true;
        soundFX.playDiceBounce(1.0);
        spawnSparks(centerX, centerY + 38, 16);
      }
      const t = (p - 0.48) / 0.26;
      bounceHeight = Math.sin(t * Math.PI) * (H * 0.14);
    } else if (p < 0.90) {
      // Bounce 2
      if (!bounce2Played) {
        bounce2Played = true;
        soundFX.playDiceBounce(0.55);
        spawnSparks(centerX, centerY + 38, 9);
      }
      const t = (p - 0.74) / 0.16;
      bounceHeight = Math.sin(t * Math.PI) * (H * 0.045);
    } else {
      bounceHeight = 0;
    }

    dieY = centerY - bounceHeight;

    // Motion trail during throw
    if (p < 0.75) {
      trail.push({ x: dieX, y: dieY, alpha: 0.32 });
      if (trail.length > 7) trail.shift();
    } else if (trail.length > 0) {
      trail.shift();
    }
    trail.forEach((tr, idx) => {
      const r = (24 + idx * 4) * scale;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(212, 175, 55, ${(idx / 10) * 0.14})`;
      ctx.fill();
    });

    // Dynamic Ground Shadow
    const shadowScale = Math.max(0.45, 1 - bounceHeight / (H * 0.45));
    ctx.beginPath();
    ctx.ellipse(dieX, centerY + 46, 56 * shadowScale * scale, 18 * shadowScale * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.58 * shadowScale})`;
    ctx.fill();

    // Orientation Quaternion: Spin freely in first 52%, then SLERP smoothly into exact TOP_CROWN_AXIS alignment
    const spinT = Math.max(0, 1 - p / 0.72);
    const spinQuat = eulerToQuat(
      spinT * 13.5 + 0.6,
      spinT * 17.2 + 0.9,
      spinT * 9.4 + 0.3
    );
    const blend = p < 0.45 ? 0 : Math.pow((p - 0.45) / 0.55, 1.55);
    const curQuat = quatSlerp(spinQuat, targetQuat, Math.min(1, blend));
    const rotMat = quatToMatrix(curQuat);

    // Rotate all 52 vertices
    const dieRadius = Math.min(W, H) * 0.27 * scale;
    const fov = 360;
    const rotVerts = ZocchihedronMesh.verts.map(v => {
      const rx = rotMat[0]*v[0] + rotMat[1]*v[1] + rotMat[2]*v[2];
      const ry = rotMat[3]*v[0] + rotMat[4]*v[1] + rotMat[5]*v[2];
      const rz = rotMat[6]*v[0] + rotMat[7]*v[1] + rotMat[8]*v[2];
      const persp = fov / (fov - rz * dieRadius * 0.65);
      return {
        rx, ry, rz,
        sx: dieX + rx * dieRadius * persp,
        sy: dieY - ry * dieRadius * persp
      };
    });

    // Evaluate all 100 triangular facets, sort back-to-front, and detect topMostFacet against TOP_CROWN_AXIS
    let topMostFacet = null;
    let maxCrownDot = -Infinity;

    const visibleFaces = [];
    ZocchihedronMesh.faces.forEach(f => {
      const n = f.normal;
      const rnx = rotMat[0]*n[0] + rotMat[1]*n[1] + rotMat[2]*n[2];
      const rny = rotMat[3]*n[0] + rotMat[4]*n[1] + rotMat[5]*n[2];
      const rnz = rotMat[6]*n[0] + rotMat[7]*n[1] + rotMat[8]*n[2];

      const crownDot = rnx * TOP_CROWN_AXIS[0] + rny * TOP_CROWN_AXIS[1] + rnz * TOP_CROWN_AXIS[2];
      if (crownDot > maxCrownDot) {
        maxCrownDot = crownDot;
        topMostFacet = f;
      }

      if (rnz > -0.12) {
        const p0 = rotVerts[f.tri[0]];
        const p1 = rotVerts[f.tri[1]];
        const p2 = rotVerts[f.tri[2]];
        const avgZ = (p0.rz + p1.rz + p2.rz) / 3;
        visibleFaces.push({ f, p0, p1, p2, rnx, rny, rnz, avgZ, crownDot });
      }
    });

    visibleFaces.sort((a, b) => a.avgZ - b.avgZ);

    const isSettled = (p >= 1.0);
    const lightDir = V3.norm([-0.35, 0.72, 0.60]);

    // Draw each visible triangular facet of the 100-sided polyhedron
    visibleFaces.forEach(item => {
      const { f, p0, p1, p2, rnx, rny, rnz } = item;
      const isWinnerTop = isSettled && topMostFacet && (f.idx === topMostFacet.idx);

      const diff = Math.max(0.18, rnx*lightDir[0] + rny*lightDir[1] + rnz*lightDir[2]);
      ctx.beginPath();
      ctx.moveTo(p0.sx, p0.sy);
      ctx.lineTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.closePath();

      if (isWinnerTop) {
        ctx.fillStyle = '#fde047';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      } else {
        const shade = Math.round(24 + diff * 46);
        const blueTint = Math.round(38 + diff * 68);
        ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${blueTint})`;
        ctx.fill();
        ctx.lineWidth = 0.85;
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
        ctx.stroke();
      }

      // Render crisp facet number on front-facing triangles
      if (rnz > 0.28) {
        const cx = (p0.sx + p1.sx + p2.sx) / 3;
        const cy = (p0.sy + p1.sy + p2.sy) / 3;
        ctx.save();
        ctx.translate(cx, cy);
        const fSize = isWinnerTop ? Math.max(13, dieRadius * 0.21) : Math.max(7.5, dieRadius * 0.115 * rnz);
        ctx.font = `800 ${fSize.toFixed(1)}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isWinnerTop ? '#0b0d13' : `rgba(243, 229, 171, ${Math.min(0.95, rnz * 1.15)})`;
        ctx.fillText(f.labelStr, 0, 0);
        ctx.restore();
      }
    });

    // Zenith Crown Light Beam on the top-most facet when settled
    if (isSettled && topMostFacet) {
      const p0 = rotVerts[topMostFacet.tri[0]];
      const p1 = rotVerts[topMostFacet.tri[1]];
      const p2 = rotVerts[topMostFacet.tri[2]];
      const cx = (p0.sx + p1.sx + p2.sx) / 3;
      const cy = (p0.sy + p1.sy + p2.sy) / 3;

      const grad = ctx.createLinearGradient(cx, 0, cx, cy);
      grad.addColorStop(0, 'rgba(253, 224, 71, 0.0)');
      grad.addColorStop(1, 'rgba(253, 224, 71, 0.34)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx - 26, 0);
      ctx.lineTo(cx + 26, 0);
      ctx.lineTo(cx + 12, cy);
      ctx.lineTo(cx - 12, cy);
      ctx.closePath();
      ctx.fill();
    }

    // Update and render impact sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vy += 0.25;
      sp.life -= 0.045;
      if (sp.life <= 0) {
        sparks.splice(i, 1);
      } else {
        ctx.globalAlpha = sp.life;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    if (p < 1) {
      animFrameId = requestAnimationFrame(frame);
    } else {
      // Resolve result strictly from the top-most facet of the 3D Zocchihedron!
      const resolvedNumber = topMostFacet ? topMostFacet.num : targetNum;
      onComplete(resolvedNumber);
    }
  }

  animFrameId = requestAnimationFrame(frame);
}

// =========================================================================
// 7. LOOT ROLLING & REVEAL UI
// =========================================================================
function findLootForRoll(creature, d100) {
  const found = creature.loot.find(item => d100 >= item.min && d100 <= item.max);
  if (found) return found;
  return creature.loot[creature.loot.length - 1] || { min: 1, max: 100, name: 'Nada', rarity: 'comun' };
}

function triggerLootRoll(count = 1) {
  lastRollCount = count;
  const creature = getCurrentCreature();
  if (!creature) return;

  const overlay = document.getElementById('dice-overlay');
  const resultsBox = document.getElementById('reveal-results-container');
  const actionsBox = document.getElementById('reveal-actions');
  const sunburst = document.getElementById('reveal-sunburst');
  const shockwave = document.getElementById('reveal-shockwave');
  const crownPill = document.getElementById('top-crown-pill');

  overlay.classList.remove('hidden');
  resultsBox.classList.add('hidden');
  actionsBox.classList.add('hidden');
  sunburst.classList.add('hidden');
  shockwave.classList.add('hidden');
  crownPill.classList.add('hidden');

  document.getElementById('dice-stage-subtitle').textContent = `Botín de ${creature.name} (CR ${creature.cr})`;
  document.getElementById('dice-stage-title').textContent = count > 1 ? `Lanzando D100 (×${count} tiradas)...` : 'Lanzando Zocchihedron D100...';

  const initialRoll = Math.floor(Math.random() * 100) + 1;

  runZocchihedronThrowAnimation(initialRoll, (topFaceNumber) => {
    // Build results starting with the exact top-most facet number
    const rolls = [topFaceNumber];
    for (let i = 1; i < count; i++) {
      rolls.push(Math.floor(Math.random() * 100) + 1);
    }

    const outcomes = rolls.map(r => ({
      roll: r,
      rollLabel: r === 100 ? '00' : String(r).padStart(2, '0'),
      item: findLootForRoll(creature, r)
    }));

    // Determine highest rarity among results for fanfare & visual effects
    const rarityRank = { comun: 1, poco_comun: 2, raro: 3, epico: 4, legendario: 5, mitico: 6 };
    let bestOutcome = outcomes[0];
    outcomes.forEach(o => {
      if ((rarityRank[o.item.rarity] || 1) > (rarityRank[bestOutcome.item.rarity] || 1)) {
        bestOutcome = o;
      }
    });

    const rCfg = RARITY_CONFIG[bestOutcome.item.rarity] || RARITY_CONFIG.comun;

    // Top crown indicator pill
    document.getElementById('top-crown-number').textContent = outcomes[0].rollLabel;
    crownPill.classList.remove('hidden');

    // Sunburst & shockwave colored by rarity
    document.getElementById('sunburst-group').setAttribute('fill', rCfg.color);
    sunburst.classList.remove('hidden');

    shockwave.style.borderColor = rCfg.color;
    shockwave.classList.remove('hidden');
    shockwave.classList.remove('shockwave-ring');
    void shockwave.offsetWidth;
    shockwave.classList.add('shockwave-ring');

    // Screen shake on Epic, Legendary, or Mythic
    const stage = document.getElementById('dice-stage');
    stage.classList.remove('shake-epic', 'shake-legendary', 'shake-mythic');
    if (rCfg.shake) {
      void stage.offsetWidth;
      stage.classList.add(rCfg.shake);
    }

    // Play synthesized Web Audio fanfare
    soundFX.playRarityFanfare(bestOutcome.item.rarity);

    document.getElementById('dice-stage-title').textContent =
      count > 1 ? `¡Botín Triple Obtenido (${outcomes.map(o => o.rollLabel).join(' / ')})!` : `¡Resultado Superior: ${outcomes[0].rollLabel}!`;

    // Render revealed loot cards with 96x96px custom SVG artwork
    resultsBox.innerHTML = outcomes.map(o => {
      const cfg = RARITY_CONFIG[o.item.rarity] || RARITY_CONFIG.comun;
      return `
        <div class="reveal-card-anim rounded-2xl p-3.5 border-2 flex items-center gap-3.5 shadow-xl" style="background: linear-gradient(135deg, #151a28 0%, #0e121c 100%); border-color: ${cfg.border}; box-shadow: 0 0 24px ${cfg.glow};">
          <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden shrink-0 border border-white/15 shadow-inner">
            ${getLootIllustrationSVG(o.item.name)}
          </div>
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="px-2 py-0.5 rounded-md text-xs font-extrabold bg-black/60 text-amber-300 border border-amber-500/40">D100: ${o.rollLabel}</span>
              <span class="px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider" style="background: ${cfg.bg}; color: ${cfg.color}; border: 1px solid ${cfg.border};">${cfg.label}</span>
            </div>
            <p class="text-sm sm:text-base font-bold text-slate-100 leading-snug">${escapeHtml(o.item.name)}</p>
          </div>
        </div>
      `;
    }).join('');

    resultsBox.classList.remove('hidden');
    actionsBox.classList.remove('hidden');

    // Record in history
    outcomes.forEach(o => {
      rollHistory.unshift({
        creatureName: creature.name,
        rollLabel: o.rollLabel,
        itemName: o.item.name,
        rarity: o.item.rarity
      });
    });
    if (rollHistory.length > 25) rollHistory.length = 25;
    safeStorage.setItem(HISTORY_KEY, JSON.stringify(rollHistory));
    renderRollHistory();
  });
}

function rerollCurrent() {
  triggerLootRoll(lastRollCount);
}

function closeDiceOverlay() {
  if (animFrameId) cancelAnimationFrame(animFrameId);
  document.getElementById('dice-overlay').classList.add('hidden');
}

// =========================================================================
// 8. UI RENDERING (DRAWER, CREATURE CARD, LOOT TABLE, HISTORY)
// =========================================================================
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toggleCategoryDrawer(open) {
  const drawer = document.getElementById('category-drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  if (open) {
    renderDrawerCategories();
    backdrop.classList.remove('hidden');
    requestAnimationFrame(() => {
      backdrop.classList.remove('opacity-0');
      drawer.classList.remove('-translate-x-full');
    });
  } else {
    backdrop.classList.add('opacity-0');
    drawer.classList.add('-translate-x-full');
    setTimeout(() => backdrop.classList.add('hidden'), 240);
  }
}

function renderDrawerCategories() {
  const container = document.getElementById('drawer-content');
  const q = (document.getElementById('drawer-search').value || '').trim().toLowerCase();

  if (q.length > 0) {
    const matches = bestiary.filter(c =>
      c.name.toLowerCase().includes(q) ||
      (`cr ${c.cr}`).toLowerCase().includes(q) ||
      c.cr.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    );
    if (matches.length === 0) {
      container.innerHTML = `<p class="text-xs text-slate-400 text-center py-6">No se encontraron criaturas para "${escapeHtml(q)}".</p>`;
      return;
    }
    container.innerHTML = `
      <div class="text-[11px] font-bold uppercase tracking-wider text-amber-400 px-1 pb-1">Resultados (${matches.length})</div>
      ${matches.map(c => `
        <button onclick="selectCreatureFromDrawer('${c.id}')" class="w-full text-left p-2.5 rounded-xl border ${c.id === currentCreatureId ? 'bg-amber-500/20 border-amber-400 text-amber-100' : 'bg-slate-900/80 border-slate-800 text-slate-200 hover:border-amber-500/40'} flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-sm font-semibold truncate">${escapeHtml(c.name)}</div>
            <div class="text-[11px] text-slate-400 truncate">${escapeHtml(c.category)}</div>
          </div>
          <span class="px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-950/80 text-rose-200 border border-rose-500/30 shrink-0">CR ${escapeHtml(c.cr)}</span>
        </button>
      `).join('')}
    `;
    return;
  }

  // Render "Todas" + 11 Niflheim Categories
  const allBtn = `
    <button onclick="filterByCategory('ALL')" class="w-full text-left px-3.5 py-3 rounded-xl border font-semibold text-sm flex items-center justify-between ${activeCategory === 'ALL' ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-slate-900/90 border-slate-800 text-slate-200 hover:border-amber-500/40'}">
      <span>📜 Todas las criaturas</span>
      <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-800 text-amber-300">${bestiary.length}</span>
    </button>
  `;

  const catButtons = CATEGORY_ORDER.map(cat => {
    const list = bestiary.filter(c => c.category === cat);
    const isSelected = activeCategory === cat;
    return `
      <div class="space-y-1">
        <button onclick="filterByCategory('${escapeHtml(cat)}')" class="w-full text-left px-3.5 py-2.5 rounded-xl border text-sm font-semibold flex items-center justify-between ${isSelected ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-slate-900/75 border-slate-800/90 text-slate-300 hover:border-amber-500/35'}">
          <span class="truncate pr-2">${escapeHtml(cat)}</span>
          <span class="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-950 text-amber-300/90 shrink-0">${list.length}</span>
        </button>
        ${isSelected ? `
          <div class="pl-2.5 pr-1 py-1 space-y-1 border-l-2 border-amber-500/40 ml-2">
            ${list.map(c => `
              <button onclick="selectCreatureFromDrawer('${c.id}')" class="w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between gap-2 ${c.id === currentCreatureId ? 'bg-amber-400/20 text-amber-200 font-bold' : 'text-slate-300 hover:bg-slate-800/80'}">
                <span class="truncate">${escapeHtml(c.name)}</span>
                <span class="text-[10px] text-rose-300 font-bold shrink-0">CR ${escapeHtml(c.cr)}</span>
              </button>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }).join('');

  container.innerHTML = allBtn + catButtons;
}

function filterByCategory(cat) {
  activeCategory = cat;
  const filtered = cat === 'ALL' ? bestiary : bestiary.filter(c => c.category === cat);
  if (filtered.length > 0 && !filtered.some(c => c.id === currentCreatureId)) {
    currentCreatureId = filtered[0].id;
  }
  renderCreatureSelect();
  renderDrawerCategories();
  renderCurrentCreature();
  saveUI();
}

function selectCreatureFromDrawer(id) {
  currentCreatureId = id;
  renderCreatureSelect();
  renderCurrentCreature();
  toggleCategoryDrawer(false);
  setTab('ficha');
  saveUI();
}

function selectCreature(id) {
  currentCreatureId = id;
  renderCurrentCreature();
  saveUI();
}

function renderCreatureSelect() {
  const sel = document.getElementById('creature-select');
  const filtered = activeCategory === 'ALL' ? bestiary : bestiary.filter(c => c.category === activeCategory);
  document.getElementById('active-category-subtitle').textContent =
    activeCategory === 'ALL' ? `Todas las criaturas (${bestiary.length})` : `${activeCategory} (${filtered.length})`;

  sel.innerHTML = filtered.map(c =>
    `<option value="${c.id}" ${c.id === currentCreatureId ? 'selected' : ''}>[CR ${escapeHtml(c.cr)}] ${escapeHtml(c.name)}</option>`
  ).join('');
}

function renderCurrentCreature() {
  const c = getCurrentCreature();
  if (!c) return;
  if (c.id !== renderCurrentCreature._last) { window.scrollTo(0, 0); renderCurrentCreature._last = c.id; }

  // Portrait
  const portraitBox = document.getElementById('creature-portrait-box');
  if (c.imageUrl && c.imageUrl.trim()) {
    portraitBox.innerHTML = `<img src="${escapeHtml(c.imageUrl)}" alt="${escapeHtml(c.name)}" onerror="this.parentElement.innerHTML=getCreaturePortraitSVG('${escapeHtml(c.category)}','${escapeHtml(c.name)}')" class="w-full h-full object-cover rounded-xl" />`;
  } else {
    portraitBox.innerHTML = getCreaturePortraitSVG(c.category, c.name);
  }

  document.getElementById('creature-name').textContent = c.name;
  document.getElementById('creature-category-badge').textContent = c.category;
  document.getElementById('creature-cr-badge').textContent = `CR ${c.cr}`;
  document.getElementById('creature-type-line').textContent = c.type;

  // Guaranteed / Fixed Rewards Banner
  const gBox = document.getElementById('guaranteed-loot-box');
  if (c.guaranteed && c.guaranteed.trim()) {
    gBox.classList.remove('hidden');
    document.getElementById('guaranteed-loot-text').textContent = c.guaranteed;
  } else {
    gBox.classList.add('hidden');
  }

  // Puntos de Salud (PS)
  const pct = Math.max(0, Math.min(100, Math.round((c.psCurrent / Math.max(1, c.psMax)) * 100)));
  document.getElementById('ps-badge').textContent = `${c.psCurrent} / ${c.psMax} PS`;
  document.getElementById('ps-bar').style.width = `${pct}%`;

  // Vital Stats
  document.getElementById('stat-ca').textContent = c.ca;
  document.getElementById('stat-init').textContent = c.init || '+0';
  document.getElementById('stat-speed').textContent = c.speed || '30 pies';
  document.getElementById('stat-prof').textContent = c.prof || '+2';

  // 6 Ability Scores
  const abList = [
    ['FUE', c.abilities.str],
    ['DES', c.abilities.dex],
    ['CON', c.abilities.con],
    ['INT', c.abilities.int],
    ['SAB', c.abilities.wis],
    ['CAR', c.abilities.cha]
  ];
  document.getElementById('abilities-grid').innerHTML = abList.map(([lbl, val]) => {
    const mod = Math.floor((val - 10) / 2);
    const modStr = mod >= 0 ? `+${mod}` : `${mod}`;
    return `
      <div class="ability-cell">
        <span class="ability-lbl">${lbl}</span>
        <span class="ability-val">${val}</span>
        <span class="ability-mod">${modStr}</span>
      </div>`;
  }).join('');

  document.getElementById('creature-traits').textContent = c.traits || '—';
  document.getElementById('creature-actions').textContent = c.actions || '—';
  document.getElementById('creature-notes').textContent = c.notes || '—';

  renderLootTable(c);
}

function adjustPS(delta) {
  const c = getCurrentCreature();
  if (!c) return;
  if (delta === 'full') {
    c.psCurrent = c.psMax;
  } else {
    c.psCurrent = Math.max(0, Math.min(c.psMax, c.psCurrent + delta));
  }
  saveBestiaryState();
  renderCurrentCreature();
}

let lootEditMode = false;
function toggleLootEdit() {
  lootEditMode = !lootEditMode;
  const c = getCurrentCreature();
  if (c) renderLootTable(c);
}

function renderLootTable(creature) {
  const listEl = document.getElementById('loot-table-list');
  const distBar = document.getElementById('loot-distribution-bar');
  const covBadge = document.getElementById('loot-coverage-badge');
  const tools = document.getElementById('loot-edit-tools');
  const toggleBtn = document.getElementById('btn-loot-edit');
  tools.classList.toggle('hidden', !lootEditMode);
  toggleBtn.setAttribute('aria-pressed', String(lootEditMode));
  toggleBtn.classList.toggle('is-on', lootEditMode);

  let totalSpan = 0;
  creature.loot.forEach(item => { totalSpan += Math.max(0, item.max - item.min + 1); });
  covBadge.textContent = totalSpan === 100 ? '100% ✓' : `${totalSpan}% cubierto`;
  covBadge.className = 'chip ' + (totalSpan === 100 ? 'chip-ok' : 'chip-warn');

  distBar.innerHTML = creature.loot.map(item => {
    const span = Math.max(1, item.max - item.min + 1);
    const cfg = RARITY_CONFIG[item.rarity] || RARITY_CONFIG.comun;
    return `<div style="width:${span}%;background-color:${cfg.color}" title="${escapeHtml(item.name)} (${span}%)"></div>`;
  }).join('');

  listEl.innerHTML = creature.loot.map((item, idx) => {
    const cfg = RARITY_CONFIG[item.rarity] || RARITY_CONFIG.comun;
    const minStr = item.min === 100 ? '00' : String(item.min).padStart(2, '0');
    const maxStr = item.max === 100 ? '00' : String(item.max).padStart(2, '0');
    const rangeStr = minStr === maxStr ? minStr : `${minStr}–${maxStr}`;
    const pct = Math.max(1, item.max - item.min + 1);
    return `
      <div class="loot-row" style="--rc:${cfg.color}">
        <div class="loot-art">${getLootIllustrationSVG(item.name)}</div>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-0.5">
            <span class="loot-range">${rangeStr}</span>
            <span class="loot-rarity" style="color:${cfg.color}">${cfg.label}</span>
            <span class="text-[11px] text-slate-500">${pct}%</span>
          </div>
          <p class="text-[13px] sm:text-sm text-slate-100 leading-snug break-words">${escapeHtml(item.name)}</p>
        </div>
        ${lootEditMode ? `
        <div class="flex flex-col gap-1 shrink-0">
          <button onclick="openLootItemModal(${idx})" class="mini-btn" aria-label="Editar fila">✎</button>
          <button onclick="deleteLootItem(${idx})" class="mini-btn mini-btn-danger" aria-label="Eliminar fila">✕</button>
        </div>` : ''}
      </div>`;
  }).join('');
}

function renderRollHistory() {
  const sec = document.getElementById('roll-history-section');
  const list = document.getElementById('roll-history-list');
  document.getElementById('history-count').textContent = rollHistory.length;
  if (rollHistory.length === 0) {
    sec.classList.add('hidden');
    return;
  }
  sec.classList.remove('hidden');
  list.innerHTML = rollHistory.map(h => {
    const cfg = RARITY_CONFIG[h.rarity] || RARITY_CONFIG.comun;
    return `
      <div class="rounded-lg bg-slate-950/75 border border-slate-800/80 px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs">
        <div class="min-w-0 truncate">
          <span class="font-bold text-amber-300 mr-1">[${h.rollLabel}]</span>
          <span class="text-slate-400">${escapeHtml(h.creatureName)}:</span>
          <span class="text-slate-100 font-medium">${escapeHtml(h.itemName)}</span>
        </div>
        <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${cfg.color}"></span>
      </div>
    `;
  }).join('');
}

function clearRollHistory() {
  rollHistory = [];
  safeStorage.setItem(HISTORY_KEY, '[]');
  renderRollHistory();
}

// =========================================================================
// 9. CRUD MODALS & JSON IMPORT/EXPORT
// =========================================================================
function showToast(msg) {
  const box = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'px-4 py-2.5 rounded-xl bg-slate-900/95 border border-amber-400/60 text-amber-100 text-xs font-semibold shadow-2xl';
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => { el.remove(); }, 2800);
}

function toggleAudio() {
  soundFX.enabled = !soundFX.enabled;
  document.getElementById('audio-icon').textContent = soundFX.enabled ? '🔊' : '🔇';
  document.getElementById('audio-label').textContent = soundFX.enabled ? 'Audio' : 'Mudo';
  if (soundFX.enabled) soundFX.playDiceBounce(0.7);
  saveUI();
  showToast(soundFX.enabled ? 'Efectos de sonido activados' : 'Audio silenciado');
}

function openCreatureModal(editMode) {
  isEditingCreature = editMode;
  const modal = document.getElementById('creature-modal');
  const catSel = document.getElementById('f-category');
  catSel.innerHTML = CATEGORY_ORDER.map(cat => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join('');

  const delBtn = document.getElementById('btn-delete-creature');
  if (editMode) {
    const c = getCurrentCreature();
    document.getElementById('creature-modal-title').textContent = `Editar: ${c.name}`;
    document.getElementById('f-name').value = c.name;
    catSel.value = c.category;
    document.getElementById('f-cr').value = c.cr;
    document.getElementById('f-ps').value = c.psMax;
    document.getElementById('f-ca').value = c.ca;
    document.getElementById('f-speed').value = c.speed;
    document.getElementById('f-init').value = c.init;
    document.getElementById('f-prof').value = c.prof;
    document.getElementById('f-type').value = c.type;
    document.getElementById('f-str').value = c.abilities.str;
    document.getElementById('f-dex').value = c.abilities.dex;
    document.getElementById('f-con').value = c.abilities.con;
    document.getElementById('f-int').value = c.abilities.int;
    document.getElementById('f-wis').value = c.abilities.wis;
    document.getElementById('f-cha').value = c.abilities.cha;
    document.getElementById('f-img').value = c.imageUrl || '';
    document.getElementById('f-guaranteed').value = c.guaranteed || '';
    document.getElementById('f-traits').value = c.traits || '';
    document.getElementById('f-actions').value = c.actions || '';
    document.getElementById('f-notes').value = c.notes || '';
    delBtn.classList.remove('hidden');
  } else {
    document.getElementById('creature-modal-title').textContent = 'Nueva Criatura en Niflheim';
    document.getElementById('creature-form').reset();
    if (activeCategory !== 'ALL') catSel.value = activeCategory;
    delBtn.classList.add('hidden');
  }
  modal.classList.remove('hidden');
}

function closeCreatureModal() {
  document.getElementById('creature-modal').classList.add('hidden');
}

function saveCreatureForm(e) {
  e.preventDefault();
  const psVal = Math.max(1, parseInt(document.getElementById('f-ps').value, 10) || 10);
  const data = {
    name: document.getElementById('f-name').value.trim(),
    category: document.getElementById('f-category').value,
    cr: document.getElementById('f-cr').value.trim() || '1',
    psMax: psVal,
    psCurrent: psVal,
    ca: parseInt(document.getElementById('f-ca').value, 10) || 12,
    speed: document.getElementById('f-speed').value.trim() || '30 pies',
    init: document.getElementById('f-init').value.trim() || '+0',
    prof: document.getElementById('f-prof').value.trim() || '+2',
    type: document.getElementById('f-type').value.trim() || 'Criatura mediana',
    abilities: {
      str: parseInt(document.getElementById('f-str').value, 10) || 10,
      dex: parseInt(document.getElementById('f-dex').value, 10) || 10,
      con: parseInt(document.getElementById('f-con').value, 10) || 10,
      int: parseInt(document.getElementById('f-int').value, 10) || 10,
      wis: parseInt(document.getElementById('f-wis').value, 10) || 10,
      cha: parseInt(document.getElementById('f-cha').value, 10) || 10
    },
    imageUrl: document.getElementById('f-img').value.trim(),
    guaranteed: document.getElementById('f-guaranteed').value.trim(),
    traits: document.getElementById('f-traits').value.trim(),
    actions: document.getElementById('f-actions').value.trim(),
    notes: document.getElementById('f-notes').value.trim()
  };

  if (isEditingCreature) {
    const idx = bestiary.findIndex(c => c.id === currentCreatureId);
    if (idx !== -1) {
      const prev = bestiary[idx];
      const keepHp = Math.min(data.psMax, prev.psCurrent);
      bestiary[idx] = { ...prev, ...data, psCurrent: keepHp };
    }
    showToast('Criatura actualizada');
  } else {
    const newId = 'custom_' + Date.now();
    bestiary.unshift({
      id: newId,
      ...data,
      loot: [
        { min: 1, max: 50, name: 'Nada útil', rarity: 'comun' },
        { min: 51, max: 85, name: '2d6 po', rarity: 'poco_comun' },
        { min: 86, max: 100, name: 'Gema (50 po)', rarity: 'raro' }
      ]
    });
    currentCreatureId = newId;
    activeCategory = 'ALL';
    showToast('Nueva criatura añadida al grimorio');
  }

  saveBestiaryState();
  closeCreatureModal();
  renderCreatureSelect();
  renderCurrentCreature();
}

function deleteCurrentCreature() {
  if (!confirm('¿Eliminar "' + getCurrentCreature().name + '" del grimorio?')) return;
  if (bestiary.length <= 1) {
    showToast('Debe quedar al menos una criatura en el grimorio');
    return;
  }
  bestiary = bestiary.filter(c => c.id !== currentCreatureId);
  currentCreatureId = bestiary[0].id;
  saveBestiaryState();
  closeCreatureModal();
  renderCreatureSelect();
  renderCurrentCreature();
  showToast('Criatura eliminada');
}

function openLootItemModal(idx = -1) {
  const c = getCurrentCreature();
  const modal = document.getElementById('loot-modal');
  document.getElementById('l-index').value = idx;
  if (idx >= 0 && c.loot[idx]) {
    const item = c.loot[idx];
    document.getElementById('loot-modal-title').textContent = 'Editar Fila de Botín';
    document.getElementById('l-min').value = item.min;
    document.getElementById('l-max').value = item.max;
    document.getElementById('l-name').value = item.name;
    document.getElementById('l-rarity').value = item.rarity;
  } else {
    document.getElementById('loot-modal-title').textContent = 'Añadir Fila de Botín';
    const lastMax = c.loot.length > 0 ? Math.min(100, c.loot[c.loot.length - 1].max + 1) : 1;
    document.getElementById('l-min').value = lastMax;
    document.getElementById('l-max').value = 100;
    document.getElementById('l-name').value = '';
    document.getElementById('l-rarity').value = 'poco_comun';
  }
  modal.classList.remove('hidden');
}

function closeLootItemModal() {
  document.getElementById('loot-modal').classList.add('hidden');
}

function saveLootItemForm(e) {
  e.preventDefault();
  const c = getCurrentCreature();
  const idx = parseInt(document.getElementById('l-index').value, 10);
  const minV = Math.max(1, Math.min(100, parseInt(document.getElementById('l-min').value, 10) || 1));
  const maxV = Math.max(minV, Math.min(100, parseInt(document.getElementById('l-max').value, 10) || minV));
  const entry = {
    min: minV,
    max: maxV,
    name: document.getElementById('l-name').value.trim(),
    rarity: document.getElementById('l-rarity').value
  };
  if (idx >= 0 && c.loot[idx]) {
    c.loot[idx] = entry;
  } else {
    c.loot.push(entry);
  }
  c.loot.sort((a, b) => a.min - b.min);
  saveBestiaryState();
  closeLootItemModal();
  renderLootTable(c);
  showToast('Tabla de botín actualizada');
}

function deleteLootItem(idx) {
  const c = getCurrentCreature();
  if (!confirm('¿Eliminar esta fila de la tabla de botín?')) return;
  if (c.loot.length <= 1) {
    showToast('La tabla debe conservar al menos 1 entrada');
    return;
  }
  c.loot.splice(idx, 1);
  saveBestiaryState();
  renderLootTable(c);
  showToast('Fila eliminada');
}

function autoNormalizeRanges() {
  const c = getCurrentCreature();
  const n = c.loot.length;
  if (n === 0) return;
  const weights = c.loot.map(it => Math.max(1, it.max - it.min + 1));
  const sumW = weights.reduce((a, b) => a + b, 0);
  let cursor = 1;
  c.loot.forEach((it, i) => {
    if (i === n - 1) {
      it.min = cursor;
      it.max = 100;
    } else {
      const span = Math.max(1, Math.round((weights[i] / sumW) * 100));
      it.min = cursor;
      it.max = Math.min(100 - (n - 1 - i), cursor + span - 1);
      cursor = it.max + 1;
    }
  });
  saveBestiaryState();
  renderLootTable(c);
  showToast('Rangos D100 ajustados exactamente de 01 a 00');
}

function openJsonModal() {
  document.getElementById('json-textarea').value = JSON.stringify(bestiary, null, 2);
  document.getElementById('json-modal').classList.remove('hidden');
}

function closeJsonModal() {
  document.getElementById('json-modal').classList.add('hidden');
}

function copyJsonToClipboard() {
  const ta = document.getElementById('json-textarea');
  const fallback = () => {
    ta.select();
    try { document.execCommand('copy'); showToast('JSON copiado al portapapeles'); }
    catch (_) { showToast('No se pudo copiar automáticamente'); }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(ta.value).then(() => showToast('JSON copiado al portapapeles'), fallback);
  } else fallback();
}

function importJsonFromTextarea() {
  try {
    const parsed = JSON.parse(document.getElementById('json-textarea').value);
    if (!Array.isArray(parsed) || parsed.length === 0) throw new Error('Formato inválido');
    const clean = sanitizeBestiary(parsed);
    if (clean.length === 0) throw new Error('Sin criaturas válidas');
    bestiary = clean;
    currentCreatureId = bestiary[0].id;
    activeCategory = 'ALL';
    saveBestiaryState();
    closeJsonModal();
    renderCreatureSelect();
    renderCurrentCreature();
    showToast(`Importadas ${bestiary.length} criaturas correctamente`);
  } catch (_) {
    showToast('Error: JSON inválido');
  }
}

function resetDefaultBestiary() {
  if (!confirm('Esto reemplaza TODO tu bestiario (incluidas criaturas y ediciones propias) por las 74 originales. ¿Continuar?')) return;
  bestiary = hydrateBestiary();
  currentCreatureId = bestiary[0].id;
  activeCategory = 'ALL';
  saveBestiaryState();
  closeJsonModal();
  renderCreatureSelect();
  renderCurrentCreature();
  showToast('Restauradas las 74 criaturas originales de Niflheim');
}

// =========================================================================
// 10. SAFE INITIALIZATION ON DOMCONTENTLOADED
// =========================================================================
function applyAudioUI() {
  document.getElementById('audio-icon').textContent = soundFX.enabled ? '🔊' : '🔇';
  document.getElementById('audio-label').textContent = soundFX.enabled ? 'Sonido activado' : 'Sonido silenciado';
}

function initGrimorio() {
  try {
    loadBestiaryState();
    const ui = readJSON(UI_KEY, {});
    rollHistory = (readJSON(HISTORY_KEY, []) || []).slice(0, 25);
    if (typeof ui.audio === 'boolean') soundFX.enabled = ui.audio;
    activeCategory = (ui.category === 'ALL' || CATEGORY_ORDER.includes(ui.category)) ? ui.category : 'ALL';
    currentCreatureId = bestiary.some(c => c.id === ui.creature) ? ui.creature : bestiary[0].id;
    currentTab = ui.tab === 'botin' ? 'botin' : 'ficha';
  } catch (err) {
    bestiary = hydrateBestiary();
    currentCreatureId = bestiary[0].id;
  }
  applyAudioUI();
  renderCreatureSelect();
  renderCurrentCreature();
  renderRollHistory();
  setTab(currentTab, true);
  initShell();
}

// =========================================================================
// 11. APP SHELL: TABS, MENU, OVERLAYS, PWA
// =========================================================================
let currentTab = 'ficha';
function setTab(tab, silent) {
  currentTab = tab;
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('is-active', p.dataset.tab === tab));
  document.querySelectorAll('[data-nav]').forEach(b => {
    const on = b.dataset.nav === tab;
    b.classList.toggle('is-active', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (!silent) { window.scrollTo({ top: 0 }); saveUI(); }
}

function toggleMenu(force) {
  const menu = document.getElementById('app-menu');
  const open = typeof force === 'boolean' ? force : menu.classList.contains('hidden');
  menu.classList.toggle('hidden', !open);
  document.getElementById('btn-menu').setAttribute('aria-expanded', String(open));
}
function menuAction(fn) { toggleMenu(false); fn(); }

const OVERLAY_IDS = ['dice-overlay', 'creature-modal', 'loot-modal', 'json-modal'];
function initShell() {
  // Bloquea el scroll del fondo mientras haya un overlay abierto
  const sync = () => {
    const anyOpen = OVERLAY_IDS.some(id => !document.getElementById(id).classList.contains('hidden'))
      || !document.getElementById('category-drawer').classList.contains('-translate-x-full');
    document.body.classList.toggle('no-scroll', anyOpen);
  };
  const obs = new MutationObserver(sync);
  OVERLAY_IDS.concat('category-drawer').forEach(id =>
    obs.observe(document.getElementById(id), { attributes: true, attributeFilter: ['class'] }));

  // Cerrar con clic en el fondo (modales de edición) y con Escape
  ['creature-modal', 'loot-modal', 'json-modal'].forEach(id => {
    document.getElementById(id).addEventListener('mousedown', e => {
      if (e.target.id === id) document.getElementById(id).classList.add('hidden');
    });
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!document.getElementById('app-menu').classList.contains('hidden')) return toggleMenu(false);
    for (const id of ['loot-modal', 'json-modal', 'creature-modal']) {
      const el = document.getElementById(id);
      if (!el.classList.contains('hidden')) return el.classList.add('hidden');
    }
    if (!document.getElementById('dice-overlay').classList.contains('hidden')) return closeDiceOverlay();
    if (!document.getElementById('category-drawer').classList.contains('-translate-x-full')) toggleCategoryDrawer(false);
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('#app-menu') && !e.target.closest('#btn-menu')) toggleMenu(false);
  });

  // PWA: instalación + service worker
  const installItem = document.getElementById('menu-install');
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    installItem.classList.remove('hidden');
  });
  installItem.addEventListener('click', async () => {
    toggleMenu(false);
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice.catch(() => {});
    deferredPrompt = null;
    installItem.classList.add('hidden');
  });
  window.addEventListener('appinstalled', () => { installItem.classList.add('hidden'); showToast('Grimorio instalado'); });

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (isIOS && !standalone) document.getElementById('menu-ios-hint').classList.remove('hidden');

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGrimorio);
} else {
  initGrimorio();
}
