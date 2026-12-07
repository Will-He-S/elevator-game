import * as THREE from 'three';
import { CHARACTER_LIST, createCharacterMesh, animateCharacter } from './characters.js?v=2';
import { buildFloorEnvironment } from './environments.js?v=2';

const FLOOR_HEIGHT = 4.5;

// --- 自訂電梯設定與套組 ---
const ELEVATOR_PRESETS = [
  {
    id: 'home', name: '🏠 一般住宅 / 公寓', desc: '15人 正方形・雙邊兩片・B1~5F',
    config: {
      persons: 15, shape: 'square', doorMode: 'center', doorPanels: 2,
      doorMatType: 'steel', doorColor: '#3b82f6', cabMatType: 'steel', cabColor: '#cbd5e1',
      minFloor: -1, maxFloor: 5, skip4: false, useLobby: false, useRoof: false
    }
  },
  {
    id: 'hospital', name: '🏥 醫院病床無障礙', desc: '24人 直列長式・側邊兩片・無4樓',
    config: {
      persons: 24, shape: 'deep', doorMode: 'side', doorPanels: 2,
      doorMatType: 'matte', doorColor: '#60a5fa', cabMatType: 'matte', cabColor: '#f1f5f9',
      minFloor: -2, maxFloor: 10, skip4: true, useLobby: false, useRoof: false
    }
  },
  {
    id: 'hotel', name: '🏨 五星飯店景觀梯', desc: '18人 景觀玻璃・四片對開・L~R樓',
    config: {
      persons: 18, shape: 'square', doorMode: 'center', doorPanels: 4,
      doorMatType: 'mirror', doorColor: '#d4af37', cabMatType: 'scenic', cabColor: '#fef3c7',
      minFloor: -3, maxFloor: 16, skip4: false, useLobby: true, useRoof: true
    }
  },
  {
    id: 'office', name: '🏢 商辦大樓高速梯', desc: '24人 橫列長式・鏡面黑門・木紋',
    config: {
      persons: 24, shape: 'wide', doorMode: 'center', doorPanels: 4,
      doorMatType: 'mirror', doorColor: '#1f2937', cabMatType: 'wood', cabColor: '#78350f',
      minFloor: -4, maxFloor: 16, skip4: false, useLobby: true, useRoof: false
    }
  },
  {
    id: 'mall', name: '🛍️ 百貨商場寬敞梯', desc: '30人 橫列長式・六片玻璃・B3~12F',
    config: {
      persons: 30, shape: 'wide', doorMode: 'center', doorPanels: 6,
      doorMatType: 'glass', doorColor: '#bae6fd', cabMatType: 'scifi', cabColor: '#1e293b',
      minFloor: -3, maxFloor: 12, skip4: false, useLobby: false, useRoof: false
    }
  },
  {
    id: 'cargo', name: '📦 工業大型貨梯', desc: '36人 正方形・上往下開門・B2~6F',
    config: {
      persons: 36, shape: 'square', doorMode: 'vertical', doorPanels: 2,
      doorMatType: 'matte', doorColor: '#ca8a04', cabMatType: 'matte', cabColor: '#475569',
      minFloor: -2, maxFloor: 6, skip4: false, useLobby: false, useRoof: false
    }
  }
];

let elevConfig = { ...ELEVATOR_PRESETS[0].config };
let activePresetId = 'home';
let lastEnvTheme = 'home';

function buildFloorList(cfg) {
  const list = [];
  for (let n = cfg.minFloor; n <= cfg.maxFloor; n++) {
    if (n === 0) continue;
    if (n === 4 && cfg.skip4) continue;
    if (n < 0) list.push(`B${Math.abs(n)}`);
    else if (n === 1 && cfg.useLobby) list.push('L');
    else list.push(`${n}F`);
  }
  if (cfg.useRoof) list.push('R');
  if (list.length === 0) list.push('1F');
  return list;
}

let FLOORS = buildFloorList(elevConfig);
const getFloorY = (index) => index * FLOOR_HEIGHT;
const calcKg = (persons) => Math.round((persons * 66.7) / 50) * 50;

// --- 8 種語言與方言設定 + B8~16F/L/R 完整語音腳本 ---
const LANG_OPTIONS = [
  { code: 'zh-TW', label: '繁體中文(台)' },
  { code: 'en-US', label: 'English' },
  { code: 'zh-CN', label: '簡體中文' },
  { code: 'ja-JP', label: '日本語' },
  { code: 'ko-KR', label: '한국어' },
  { code: 'zh-HK', label: '粵語' },
  { code: 'nan-TW', label: '台語' },
  { code: 'hak-TW', label: '客家語' }
];

let selectedLangOrder = ['zh-TW', 'en-US'];

function buildVoiceScripts() {
  const zhNums = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六'];
  const enOrds = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth'];
  const enCard = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
  const koNums = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구', '십', '십일', '십이', '십삼', '십사', '십오', '십육'];

  const scripts = {
    'zh-TW': { open: '開門中', close: '關門中', up: '現在上樓', down: '現在下樓', hold: '開門延長中', floor_L: '一樓大廳到了', floor_R: '頂樓到了' },
    'zh-CN': { open: '门开了', close: '关门中，请注意安全', up: '上行', down: '下行', hold: '开门延长中', floor_L: '一层大堂到了', floor_R: '顶层到了' },
    'en-US': { open: 'Doors opening', close: 'Doors closing', up: 'Going up', down: 'Going down', hold: 'Door hold extended', floor_L: 'Lobby floor', floor_R: 'Roof, top floor' },
    'ja-JP': { open: 'ドアが開きます', close: 'ドアが閉まります', up: '上にまいります', down: '下にまいります', hold: '開延長します', floor_L: 'ロビー階です', floor_R: '屋上階です' },
    'ko-KR': { open: '문이 열립니다', close: '문이 닫힙니다', up: '올라갑니다', down: '내려갑니다', hold: '문 열림 연장', floor_L: '로비 층입니다', floor_R: '옥상 층입니다' },
    'zh-HK': { open: '開門', close: '關門，請小心', up: '上樓', down: '落樓', hold: '延長開門', floor_L: '大堂到咗', floor_R: '天台到咗' },
    'nan-TW': { open: '電梯門欲開矣', close: '電梯門欲關矣', up: '起去頂樓', down: '落去樓跤', hold: '開門延長中', floor_L: '大廳到矣', floor_R: '頂樓到矣' },
    'hak-TW': { open: '電梯門愛開哩', close: '電梯門愛關哩', up: '上樓', down: '落樓', hold: '開門延長中', floor_L: '大廳到哩', floor_R: '天台到哩' }
  };

  for (let b = 1; b <= 8; b++) {
    const k = `floor_B${b}`;
    scripts['zh-TW'][k] = `地下${zhNums[b]}樓到了`;
    scripts['zh-CN'][k] = `地下${zhNums[b]}层到了`;
    scripts['en-US'][k] = `Basement ${enCard[b]}`;
    scripts['ja-JP'][k] = `地下${b}階です`;
    scripts['ko-KR'][k] = `지하 ${koNums[b]}층입니다`;
    scripts['zh-HK'][k] = `地下${zhNums[b]}樓到咗`;
    scripts['nan-TW'][k] = `地下${zhNums[b]}樓到矣`;
    scripts['hak-TW'][k] = `地下${zhNums[b]}樓到哩`;
  }
  for (let f = 1; f <= 16; f++) {
    const k = `floor_${f}F`;
    scripts['zh-TW'][k] = `${zhNums[f]}樓到了`;
    scripts['zh-CN'][k] = `${zhNums[f]}层到了`;
    scripts['en-US'][k] = `${enOrds[f]} floor`;
    scripts['ja-JP'][k] = `${f}階です`;
    scripts['ko-KR'][k] = `${koNums[f]}층입니다`;
    scripts['zh-HK'][k] = `${zhNums[f]}樓到咗`;
    scripts['nan-TW'][k] = `${zhNums[f]}樓到矣`;
    scripts['hak-TW'][k] = `${zhNums[f]}樓到哩`;
  }
  return scripts;
}
const VOICE_SCRIPTS = buildVoiceScripts();

const langChipsEl = document.getElementById('lang-chips');
const langOrderTextEl = document.getElementById('lang-order-text');

function renderLangChips() {
  langChipsEl.innerHTML = '';
  LANG_OPTIONS.forEach((opt) => {
    const orderIdx = selectedLangOrder.indexOf(opt.code);
    const btn = document.createElement('button');
    btn.className = 'lang-chip' + (orderIdx !== -1 ? ' selected' : '');
    btn.textContent = orderIdx !== -1 ? `${orderIdx + 1}. ${opt.label}` : opt.label;
    btn.onclick = () => {
      if (orderIdx !== -1) selectedLangOrder.splice(orderIdx, 1);
      else selectedLangOrder.push(opt.code);
      renderLangChips();
    };
    langChipsEl.appendChild(btn);
  });

  if (selectedLangOrder.length === 0) {
    langOrderTextEl.textContent = '播報順序：靜音（一般無語音電梯）';
  } else {
    const names = selectedLangOrder.map((code, i) => {
      const found = LANG_OPTIONS.find((o) => o.code === code);
      return `${i + 1}. ${found ? found.label : code}`;
    });
    langOrderTextEl.textContent = '播報順序：' + names.join(' → ');
  }
}
renderLangChips();

let subtitleTimer = null;
let currentAudio = null;
let currentUtter = null;
let speechToken = 0;
const voiceFileCache = new Map();
const CUSTOM_AUDIO_LANGS = new Set(['nan-TW', 'hak-TW']);

function showSubtitle(text) {
  const box = document.getElementById('subtitle-box');
  box.textContent = `🔊 ${text}`;
  box.classList.add('show');
  if (subtitleTimer) clearTimeout(subtitleTimer);
  subtitleTimer = setTimeout(() => box.classList.remove('show'), 2800);
}

async function resolveVoiceFile(langCode, eventKey) {
  const cacheKey = `${langCode}/${eventKey}`;
  if (voiceFileCache.has(cacheKey)) return voiceFileCache.get(cacheKey);
  const exts = ['wav', 'mp3', 'm4a', 'ogg'];
  const checks = await Promise.all(
    exts.map(async (ext) => {
      const audioPath = `./voices/${langCode}/${eventKey}.${ext}`;
      try {
        const res = await fetch(audioPath, { method: 'HEAD', cache: 'no-store' });
        return res.ok ? audioPath : null;
      } catch (e) {
        return null;
      }
    })
  );
  const found = checks.find(Boolean) || null;
  voiceFileCache.set(cacheKey, found);
  return found;
}

function playSingleLang(langCode, text, eventKey, token) {
  return new Promise(async (resolve) => {
    if (token !== speechToken) return resolve();

    if (CUSTOM_AUDIO_LANGS.has(langCode)) {
      const audioPath = await resolveVoiceFile(langCode, eventKey);
      if (token !== speechToken) return resolve();
      if (audioPath) {
        if (currentAudio) currentAudio.pause();
        currentAudio = new Audio(audioPath);
        currentAudio.onended = resolve;
        currentAudio.onerror = resolve;
        currentAudio.play().catch(resolve);
        return;
      }
      setTimeout(resolve, 250);
      return;
    }

    if ('speechSynthesis' in window) {
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        clearTimeout(safetyTimer);
        resolve();
      };
      const safetyTimer = setTimeout(done, Math.max(4500, text.length * 500));

      const utter = new SpeechSynthesisUtterance(text);
      currentUtter = utter;
      utter.lang = langCode;
      utter.rate = 1.0;
      utter.onend = done;
      utter.onerror = done;
      window.speechSynthesis.speak(utter);
    } else {
      resolve();
    }
  });
}

async function speakElevator(eventKey) {
  if (selectedLangOrder.length === 0) return;
  speechToken++;
  const myToken = speechToken;

  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  if ('speechSynthesis' in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
    window.speechSynthesis.cancel();
    await new Promise((r) => setTimeout(r, 60));
  }
  if (myToken !== speechToken) return;

  const allTexts = selectedLangOrder
    .map((code) => (VOICE_SCRIPTS[code] && VOICE_SCRIPTS[code][eventKey]) || '')
    .filter(Boolean);
  if (allTexts.length > 0) showSubtitle(allTexts.join(' / '));

  for (let i = 0; i < selectedLangOrder.length; i++) {
    if (myToken !== speechToken) break;
    const langCode = selectedLangOrder[i];
    const text = VOICE_SCRIPTS[langCode] && VOICE_SCRIPTS[langCode][eventKey];
    if (text) {
      await playSingleLang(langCode, text, eventKey, myToken);
      if (i < selectedLangOrder.length - 1 && myToken === speechToken) {
        await new Promise((r) => setTimeout(r, 150));
      }
    }
  }
}

document.getElementById('test-voice-btn').addEventListener('click', () => {
  speakElevator(`floor_${FLOORS[currentFloorIdx]}`);
});

// --- 音效合成 ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playDingDong() {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const now = audioCtx.currentTime;
  const playTone = (freq, start, dur) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.25, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + dur);
  };
  playTone(784, now, 0.45);
  playTone(659.25, now + 0.28, 0.7);
}

function playButtonBeep(freq = 1100) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

function playAlarmBell() {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const now = audioCtx.currentTime;
  for (let i = 0; i < 6; i++) {
    const t = now + i * 0.14;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(i % 2 === 0 ? 1560 : 1480, t);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }
}

function playPhoneRing() {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const now = audioCtx.currentTime;
  [0, 0.35].forEach((offset) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now + offset);
    gain.gain.setValueAtTime(0.18, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.25);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.25);
  });
}

// --- 貼圖與按鈕工具 ---
function createTextTexture(text, bgColor = '#111827', textColor = '#f59e0b', fontSize = 80) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  drawTextOnCanvas(ctx, canvas, text, bgColor, textColor, fontSize);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return { tex, canvas, ctx };
}

function drawTextOnCanvas(ctx, canvas, text, bgColor, textColor, fontSize) {
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = textColor;
  ctx.font = `bold ${fontSize}px "Microsoft JhengHei", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
}

function createAdaIconTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 170px "Segoe UI Symbol", "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('♿', 128, 138);
  return new THREE.CanvasTexture(canvas);
}

function createSpecPlateTexture(persons, kg) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`載重 ${kg} kg   乘載 ${persons} 人`, 256, 52);
  ctx.font = 'bold 24px monospace';
  ctx.fillStyle = '#475569';
  ctx.fillText(`CAPACITY ${kg}KG  ${persons} PERSONS`, 256, 96);
  return new THREE.CanvasTexture(canvas);
}

function create3DButton(label, size = 0.14, baseBg = '#1e293b', fontSize = 46) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const drawState = (lit) => {
    ctx.fillStyle = lit ? '#f59e0b' : baseBg;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = lit ? '#fef08a' : '#94a3b8';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 120, 120);
    ctx.fillStyle = lit ? '#111827' : '#f8fafc';
    ctx.font = `bold ${fontSize}px "Microsoft JhengHei", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 64, 66);
  };
  drawState(false);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color(0xf59e0b),
    emissiveMap: tex,
    emissiveIntensity: 0
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, 0.04), mat);

  mesh.userData.lit = false;
  mesh.userData.setLit = (lit) => {
    mesh.userData.lit = lit;
    drawState(lit);
    tex.needsUpdate = true;
    mat.emissiveIntensity = lit ? 0.65 : 0;
  };
  return mesh;
}

function makeMaterialByStyle(style, hexColor) {
  const col = new THREE.Color(hexColor);
  if (style === 'glass' || style === 'scenic') {
    return new THREE.MeshStandardMaterial({
      color: col, metalness: 0.15, roughness: 0.08, transparent: true, opacity: 0.32, side: THREE.DoubleSide
    });
  }
  if (style === 'mirror') {
    return new THREE.MeshStandardMaterial({ color: col, metalness: 0.92, roughness: 0.08 });
  }
  if (style === 'matte' || style === 'wood') {
    return new THREE.MeshStandardMaterial({ color: col, metalness: 0.08, roughness: 0.78 });
  }
  if (style === 'scifi') {
    return new THREE.MeshStandardMaterial({
      color: col, metalness: 0.55, roughness: 0.25, emissive: new THREE.Color(0x0ea5e9), emissiveIntensity: 0.14
    });
  }
  return new THREE.MeshStandardMaterial({ color: col, metalness: 0.68, roughness: 0.25 });
}

// --- 門組建構器（支援 雙邊/側邊/上往下 × 1/2/4/6 片） ---
function createDoorSet(parentGroup, doorW, doorH, zPos, doorMat, rubberMat, mode, panelCount) {
  const panels = [];
  const count = mode === 'center' && panelCount === 1 ? 2 : panelCount;

  if (mode === 'vertical') {
    if (count === 1) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.06), doorMat);
      p.position.set(0, doorH / 2, zPos);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.04, 0.07), rubberMat);
      edge.position.set(0, -doorH / 2 + 0.02, 0);
      p.add(edge);
      parentGroup.add(p);
      panels.push({ mesh: p, baseY: doorH / 2, dirY: 1, travel: doorH - 0.12 });
    } else {
      const half = count / 2;
      const ph = (doorH / 2) / half;
      for (let i = 0; i < half; i++) {
        const up = new THREE.Mesh(new THREE.BoxGeometry(doorW, ph, 0.055), doorMat);
        const upBaseY = doorH / 2 + (i + 0.5) * ph;
        up.position.set(0, upBaseY, zPos + i * 0.015);
        const upEdge = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.025, 0.065), rubberMat);
        upEdge.position.set(0, -ph / 2 + 0.01, 0);
        up.add(upEdge);
        parentGroup.add(up);
        panels.push({ mesh: up, baseY: upBaseY, dirY: 1, travel: (half - i) * ph * 0.94 });

        const dn = new THREE.Mesh(new THREE.BoxGeometry(doorW, ph, 0.055), doorMat);
        const dnBaseY = doorH / 2 - (i + 0.5) * ph;
        dn.position.set(0, dnBaseY, zPos + i * 0.015);
        const dnEdge = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.025, 0.065), rubberMat);
        dnEdge.position.set(0, ph / 2 - 0.01, 0);
        dn.add(dnEdge);
        parentGroup.add(dn);
        panels.push({ mesh: dn, baseY: dnBaseY, dirY: -1, travel: (half - i) * ph * 0.94 });
      }
    }
    return (openAmt) => {
      panels.forEach((p) => { p.mesh.position.y = p.baseY + p.dirY * p.travel * openAmt; });
    };
  }

  if (mode === 'side') {
    const pw = doorW / count;
    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(pw, doorH, 0.055), doorMat);
      const baseX = -doorW / 2 + (i + 0.5) * pw;
      p.position.set(baseX, doorH / 2, zPos + i * 0.014);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.028, doorH, 0.065), rubberMat);
      edge.position.set(-pw / 2 + 0.014, 0, 0);
      p.add(edge);
      parentGroup.add(p);
      panels.push({ mesh: p, baseX, travel: (count - i) * pw * 0.94 });
    }
    return (openAmt) => {
      panels.forEach((p) => { p.mesh.position.x = p.baseX + p.travel * openAmt; });
    };
  }

  // mode === 'center' (雙邊對開)
  const half = Math.max(1, Math.floor(count / 2));
  const pw = doorW / (half * 2);
  for (let i = 0; i < half; i++) {
    const lp = new THREE.Mesh(new THREE.BoxGeometry(pw, doorH, 0.055), doorMat);
    const lBaseX = -(i + 0.5) * pw;
    lp.position.set(lBaseX, doorH / 2, zPos + i * 0.014);
    const lEdge = new THREE.Mesh(new THREE.BoxGeometry(0.028, doorH, 0.065), rubberMat);
    lEdge.position.set(pw / 2 - 0.014, 0, 0);
    lp.add(lEdge);
    parentGroup.add(lp);
    panels.push({ mesh: lp, baseX: lBaseX, dirX: -1, travel: (half - i) * pw * 0.93 });

    const rp = new THREE.Mesh(new THREE.BoxGeometry(pw, doorH, 0.055), doorMat);
    const rBaseX = (i + 0.5) * pw;
    rp.position.set(rBaseX, doorH / 2, zPos + i * 0.014);
    const rEdge = new THREE.Mesh(new THREE.BoxGeometry(0.028, doorH, 0.065), rubberMat);
    rEdge.position.set(-pw / 2 + 0.014, 0, 0);
    rp.add(rEdge);
    parentGroup.add(rp);
    panels.push({ mesh: rp, baseX: rBaseX, dirX: 1, travel: (half - i) * pw * 0.93 });
  }
  return (openAmt) => {
    panels.forEach((p) => { p.mesh.position.x = p.baseX + p.dirX * p.travel * openAmt; });
  };
}

// --- 1. 場景、相機與渲染器 ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcfe2f3);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.25, 110);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.78));
const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
dirLight.position.set(8, 35, 12);
dirLight.castShadow = true;
scene.add(dirLight);

const floorColors = [0x64748b, 0xe2e8f0, 0xfef3c7, 0xdcfce7, 0xe0e7ff, 0xfce7f3];
const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 });
const panelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.2 });
const rubberEdgeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
const sillMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.3 });
const outerAdaTex = createAdaIconTexture();

const worldGroup = new THREE.Group();
scene.add(worldGroup);

const elevatorCab = new THREE.Group();
scene.add(elevatorCab);

let landingDoors = [];
let hallIndicators = [];
let hallButtons = [];
let cabFloorButtons = [];
let adaFloorButtons = [];
let cabLed = null;
let adaLed = null;
let btnHold3D = null;
let adaHoldBtn = null;
let curtainLedMat = null;
let updateCabDoors = () => {};

let cabW = 3.6;
let cabD = 3.6;
let doorW = 3.3;
let hallPanelX = 2.3;
let copWorldZ = -5.2;
let adaWorldZ = -5.2;

// --- 2. 動態重建整棟大樓與電梯車廂 ---
function rebuildElevatorWorld() {
  FLOORS = buildFloorList(elevConfig);
  const kg = calcKg(elevConfig.persons);
  document.getElementById('cop-spec-plate').textContent = `載重 ${kg} 公斤 ｜ 乘載人數 ${elevConfig.persons} 人`;

  if (activePresetId) lastEnvTheme = activePresetId;

  while (worldGroup.children.length > 0) worldGroup.remove(worldGroup.children[0]);
  while (elevatorCab.children.length > 0) elevatorCab.remove(elevatorCab.children[0]);

  landingDoors = [];
  hallIndicators = [];
  hallButtons = [];
  cabFloorButtons = [];
  adaFloorButtons = [];

  const baseSide = Math.max(2.3, Math.sqrt(elevConfig.persons * 0.54));
  if (elevConfig.shape === 'deep') {
    cabW = Math.max(2.2, baseSide * 0.78);
    cabD = Math.min(6.4, baseSide * 1.38);
  } else if (elevConfig.shape === 'wide') {
    cabW = Math.min(6.4, baseSide * 1.38);
    cabD = Math.max(2.2, baseSide * 0.78);
  } else {
    cabW = baseSide;
    cabD = baseSide;
  }

  doorW = Math.min(cabW - 0.24, Math.max(1.5, cabW * 0.88));
  hallPanelX = doorW / 2 + 0.55;
  const cabCenterZ = -4.05 - cabD / 2;

  const doorMat = makeMaterialByStyle(elevConfig.doorMatType, elevConfig.doorColor);
  const cabWallMat = makeMaterialByStyle(elevConfig.cabMatType, elevConfig.cabColor);
  const cabDarkMat = new THREE.MeshStandardMaterial({ color: 0x1f2937 });

  const sideWallW = Math.max(1.0, (16 - doorW) / 2);
  const sideWallCenter = doorW / 2 + sideWallW / 2;
  const startFloorLabel = FLOORS[getStartFloorIdx()];

  FLOORS.forEach((label, idx) => {
    const y = getFloorY(idx);
    const group = new THREE.Group();
    group.position.y = y;
    worldGroup.add(group);

    const isBasement = label.startsWith('B');
    const floorMatColor = isBasement ? 0x334155 : floorColors[idx % floorColors.length];
    const hallFloor = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.2, 14),
      new THREE.MeshStandardMaterial({ color: floorMatColor })
    );
    hallFloor.position.set(0, -0.1, 3);
    hallFloor.receiveShadow = true;
    group.add(hallFloor);

    // 呼叫外部場景模組，建立該樓層對應套組的室內大廳與裝潢
    buildFloorEnvironment({
      group,
      label,
      idx,
      presetId: lastEnvTheme,
      floorHeight: FLOOR_HEIGHT
    });

    const hallSill = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.2, 0.04, 0.22), sillMat);
    hallSill.position.set(0, 0.01, -4.05);
    group.add(hallSill);

    const leftHallWall = new THREE.Mesh(new THREE.BoxGeometry(sideWallW, FLOOR_HEIGHT, 0.3), frameMat);
    leftHallWall.position.set(-sideWallCenter, FLOOR_HEIGHT / 2, -4);
    group.add(leftHallWall);

    const rightHallWall = new THREE.Mesh(new THREE.BoxGeometry(sideWallW, FLOOR_HEIGHT, 0.3), frameMat);
    rightHallWall.position.set(sideWallCenter, FLOOR_HEIGHT / 2, -4);
    group.add(rightHallWall);

    const topHeader = new THREE.Mesh(new THREE.BoxGeometry(doorW, 1.3, 0.3), frameMat);
    topHeader.position.set(0, FLOOR_HEIGHT - 0.65, -4);
    group.add(topHeader);

    const { tex: signTex } = createTextTexture(label, '#1e293b', '#ffffff', 80);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshBasicMaterial({ map: signTex }));
    sign.position.set(-hallPanelX - 0.3, 2.3, -3.84);
    group.add(sign);

    const outerAdaSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, 0.65),
      new THREE.MeshBasicMaterial({ map: outerAdaTex })
    );
    outerAdaSign.position.set(hallPanelX, 2.15, -3.84);
    group.add(outerAdaSign);

    const hallLed = createTextTexture(startFloorLabel, '#090d16', '#f59e0b', 72);
    const hallLedMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.5),
      new THREE.MeshBasicMaterial({ map: hallLed.tex })
    );
    hallLedMesh.position.set(0, 3.65, -3.84);
    group.add(hallLedMesh);
    hallIndicators.push(hallLed);

    const hallPanelBack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.04), panelMat);
    hallPanelBack.position.set(hallPanelX, 1.3, -3.83);
    group.add(hallPanelBack);

    let upBtn = null;
    let downBtn = null;
    if (idx < FLOORS.length - 1) {
      upBtn = create3DButton('▲', 0.14);
      upBtn.position.set(hallPanelX, idx === 0 ? 1.3 : 1.4, -3.79);
      group.add(upBtn);
    }
    if (idx > 0) {
      downBtn = create3DButton('▼', 0.14);
      downBtn.position.set(hallPanelX, idx === FLOORS.length - 1 ? 1.3 : 1.2, -3.79);
      group.add(downBtn);
    }
    hallButtons.push({ upBtn, downBtn });

    const updateLanding = createDoorSet(
      group, doorW, 3.2, -4.05, doorMat, rubberEdgeMat,
      elevConfig.doorMode, elevConfig.doorPanels
    );
    landingDoors.push({ update: updateLanding, openAmount: 0 });
  });

  // 建立車廂本體
  const startIdx = getStartFloorIdx();
  elevatorCab.position.set(0, getFloorY(startIdx), cabCenterZ);

  const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.2, cabD), cabDarkMat);
  cabFloor.position.y = -0.1;
  elevatorCab.add(cabFloor);

  const frontZ = cabD / 2;
  const cabSill = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.04, 0.2), sillMat);
  cabSill.position.set(0, 0.01, frontZ - 0.05);
  elevatorCab.add(cabSill);

  const cabCeiling = new THREE.Mesh(new THREE.BoxGeometry(cabW, 0.15, cabD), cabDarkMat);
  cabCeiling.position.y = 3.25;
  elevatorCab.add(cabCeiling);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(cabW, 3.2, 0.14), cabWallMat);
  backWall.position.set(0, 1.6, -frontZ + 0.07);
  elevatorCab.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, cabD), cabWallMat);
  leftWall.position.set(-cabW / 2 + 0.07, 1.6, 0);
  elevatorCab.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, cabD), cabWallMat);
  rightWall.position.set(cabW / 2 - 0.07, 1.6, 0);
  elevatorCab.add(rightWall);

  if (elevConfig.cabMatType === 'scifi') {
    const neonMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.2, 0.05, 0.05), neonMat);
    strip.position.set(0, 3.05, -frontZ + 0.16);
    elevatorCab.add(strip);
  }

  const cabLight = new THREE.PointLight(0xfffbeb, 2.6, Math.max(9, cabD + 4));
  cabLight.position.set(0, 2.9, 0);
  elevatorCab.add(cabLight);

  updateCabDoors = createDoorSet(
    elevatorCab, doorW, 3.2, frontZ - 0.02, doorMat, rubberEdgeMat,
    elevConfig.doorMode, elevConfig.doorPanels
  );

  // 光幕感應條
  curtainLedMat = new THREE.MeshStandardMaterial({
    color: 0x10b981, emissive: new THREE.Color(0x10b981), emissiveIntensity: 0.8
  });
  const curtainX = doorW / 2 - 0.05;
  const leftCurtain = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.8, 0.06), rubberEdgeMat);
  leftCurtain.position.set(-curtainX, 1.45, frontZ - 0.08);
  const leftCurtainStrip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.6, 0.02), curtainLedMat);
  leftCurtainStrip.position.set(0.03, 0, 0);
  leftCurtain.add(leftCurtainStrip);
  elevatorCab.add(leftCurtain);

  const rightCurtain = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.8, 0.06), rubberEdgeMat);
  rightCurtain.position.set(curtainX, 1.45, frontZ - 0.08);
  const rightCurtainStrip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.6, 0.02), curtainLedMat);
  rightCurtainStrip.position.set(-0.03, 0, 0);
  rightCurtain.add(rightCurtainStrip);
  elevatorCab.add(rightCurtain);

  // 右側 3D 主控制面板
  const panelLocalZ = Math.max(-frontZ + 0.85, frontZ - 1.1);
  copWorldZ = cabCenterZ + panelLocalZ;
  adaWorldZ = copWorldZ;

  const copGroup = new THREE.Group();
  copGroup.position.set(cabW / 2 - 0.15, 1.38, panelLocalZ);
  copGroup.rotation.y = -Math.PI / 2;
  elevatorCab.add(copGroup);

  const cols = FLOORS.length > 12 ? 4 : 2;
  const rows = Math.ceil(FLOORS.length / cols);
  const copBackH = Math.max(1.55, 1.05 + rows * 0.14);
  const copBackW = cols === 4 ? 0.68 : 0.56;
  const copBackplate = new THREE.Mesh(new THREE.BoxGeometry(copBackW, copBackH, 0.04), panelMat);
  copGroup.add(copBackplate);

  cabLed = createTextTexture(startFloorLabel, '#090d16', '#f59e0b', 72);
  const cabLedMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.18), new THREE.MeshBasicMaterial({ map: cabLed.tex }));
  cabLedMesh.position.set(0, copBackH / 2 - 0.16, 0.025);
  copGroup.add(cabLedMesh);

  const specPlateMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.12),
    new THREE.MeshBasicMaterial({ map: createSpecPlateTexture(elevConfig.persons, kg) })
  );
  specPlateMesh.position.set(0, copBackH / 2 - 0.34, 0.025);
  copGroup.add(specPlateMesh);

  const btnAlarm3D = create3DButton('🔔', 0.12, '#991b1b');
  btnAlarm3D.position.set(-0.11, copBackH / 2 - 0.50, 0.02);
  copGroup.add(btnAlarm3D);

  const btnPhone3D = create3DButton('📞', 0.12, '#92400e');
  btnPhone3D.position.set(0.11, copBackH / 2 - 0.50, 0.02);
  copGroup.add(btnPhone3D);

  const btnSz = cols === 4 ? 0.105 : 0.125;
  const stepX = cols === 4 ? 0.14 : 0.22;
  const stepY = cols === 4 ? 0.13 : 0.16;
  const gridTopY = copBackH / 2 - 0.68;

  for (let i = 0; i < FLOORS.length; i++) {
    const revIdx = FLOORS.length - 1 - i;
    const r = Math.floor(revIdx / cols);
    const c = revIdx % cols;
    const btn = create3DButton(FLOORS[i], btnSz, '#1e293b', FLOORS[i].length >= 3 ? 34 : 44);
    const bx = (c - (cols - 1) / 2) * stepX;
    const by = gridTopY - r * stepY;
    btn.position.set(bx, by, 0.02);
    copGroup.add(btn);
    cabFloorButtons[i] = btn;
  }

  const bottomY = -copBackH / 2 + 0.15;
  const btnOpen3D = create3DButton('◀▶', 0.11);
  btnOpen3D.position.set(-0.16, bottomY, 0.02);
  copGroup.add(btnOpen3D);

  btnHold3D = create3DButton('HOLD', 0.11, '#065f46', 32);
  btnHold3D.position.set(0, bottomY, 0.02);
  copGroup.add(btnHold3D);

  const btnClose3D = create3DButton('▶◀', 0.11);
  btnClose3D.position.set(0.16, bottomY, 0.02);
  copGroup.add(btnClose3D);

  // 左側無障礙低位面板
  const adaGroup = new THREE.Group();
  adaGroup.position.set(-cabW / 2 + 0.15, 0.92, panelLocalZ);
  adaGroup.rotation.y = Math.PI / 2;
  elevatorCab.add(adaGroup);

  const adaCols = Math.min(13, Math.max(6, Math.ceil(FLOORS.length / 2)));
  const adaW = Math.max(1.24, 0.6 + adaCols * 0.11);
  const adaBackplate = new THREE.Mesh(new THREE.BoxGeometry(adaW, 0.56, 0.04), panelMat);
  adaGroup.add(adaBackplate);

  const adaSignMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshBasicMaterial({ map: outerAdaTex }));
  adaSignMesh.position.set(-adaW / 2 + 0.18, 0.10, 0.025);
  adaGroup.add(adaSignMesh);

  adaLed = createTextTexture(startFloorLabel, '#090d16', '#f59e0b', 72);
  const adaLedMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), new THREE.MeshBasicMaterial({ map: adaLed.tex }));
  adaLedMesh.position.set(-adaW / 2 + 0.18, -0.14, 0.025);
  adaGroup.add(adaLedMesh);

  const adaOpenBtn = create3DButton('◀▶', 0.09);
  adaOpenBtn.position.set(-adaW / 2 + 0.44, 0.13, 0.02);
  adaGroup.add(adaOpenBtn);

  adaHoldBtn = create3DButton('HOLD', 0.09, '#065f46', 30);
  adaHoldBtn.position.set(-adaW / 2 + 0.56, 0.13, 0.02);
  adaGroup.add(adaHoldBtn);

  const adaCloseBtn = create3DButton('▶◀', 0.09);
  adaCloseBtn.position.set(-adaW / 2 + 0.68, 0.13, 0.02);
  adaGroup.add(adaCloseBtn);

  for (let i = 0; i < FLOORS.length; i++) {
    const r = FLOORS.length > 10 ? Math.floor(i / adaCols) : 0;
    const c = FLOORS.length > 10 ? i % adaCols : i;
    const btn = create3DButton(FLOORS[i], 0.088, '#1e293b', 34);
    btn.position.set(-adaW / 2 + 0.40 + c * 0.10, -0.04 - r * 0.11, 0.02);
    adaGroup.add(btn);
    adaFloorButtons[i] = btn;
  }

  rebuildModalFloorGrid();

  currentFloorIdx = startIdx;
  playerFloorIdx = startIdx;
  targetQueue.length = 0;
  state = 'IDLE';
  cabDoorOpenAmount = 0;
  openTimer = 0;
  direction = 0;
  isHoldExtended = false;
  player.position.set(0, getFloorY(startIdx), 2);
  yaw = 0;
  updateAllDisplays(FLOORS[startIdx]);
}

function getStartFloorIdx() {
  const i1 = FLOORS.indexOf('1F');
  if (i1 !== -1) return i1;
  const iL = FLOORS.indexOf('L');
  if (iL !== -1) return iL;
  return 0;
}

function updateAllDisplays(text) {
  if (!cabLed || !adaLed) return;
  drawTextOnCanvas(cabLed.ctx, cabLed.canvas, text, '#090d16', '#f59e0b', 72);
  cabLed.tex.needsUpdate = true;
  drawTextOnCanvas(adaLed.ctx, adaLed.canvas, text, '#090d16', '#f59e0b', 72);
  adaLed.tex.needsUpdate = true;
  hallIndicators.forEach((ind) => {
    drawTextOnCanvas(ind.ctx, ind.canvas, text, '#090d16', '#f59e0b', 72);
    ind.tex.needsUpdate = true;
  });
  document.getElementById('hall-modal-led').textContent = text;
  document.getElementById('cop-modal-led').textContent = text;
}

// --- 3. 玩家角色 (預設 🐷 佩佩豬) ---
const player = new THREE.Group();
player.position.set(0, 0, 2);
scene.add(player);

let currentCharId = 'peppa';
let playerCharMesh = null;

function setPlayerCharacter(charId) {
  currentCharId = charId;
  if (playerCharMesh) player.remove(playerCharMesh);
  playerCharMesh = createCharacterMesh(charId);
  player.add(playerCharMesh);

  const info = CHARACTER_LIST.find((c) => c.id === charId);
  document.getElementById('current-char-name').textContent = info ? `${info.icon} ${info.name}` : charId;
  renderCharCards();
}

const charModal = document.getElementById('char-modal');
const charGrid = document.getElementById('char-grid');

function renderCharCards() {
  charGrid.innerHTML = '';
  CHARACTER_LIST.forEach((c) => {
    const card = document.createElement('button');
    card.className = 'char-card' + (c.id === currentCharId ? ' active' : '');
    card.innerHTML = `<span class="char-icon">${c.icon}</span><b>${c.name}</b>`;
    card.onclick = () => {
      playButtonBeep(1200);
      setPlayerCharacter(c.id);
      isThirdPerson = true;
      player.visible = true;
      closeZoomModal();
    };
    charGrid.appendChild(card);
  });
}

document.getElementById('open-char-btn').onclick = () => openZoomModal('char');
document.getElementById('close-char-modal').onclick = closeZoomModal;
setPlayerCharacter('peppa');

// --- 4. 電梯狀態機 ---
let currentFloorIdx = 0;
let playerFloorIdx = 0;
const targetQueue = [];
let state = 'IDLE';
let cabDoorOpenAmount = 0;
let openTimer = 0;
let direction = 0;
let isHoldExtended = false;
let curtainAlertTimer = 0;
const lastFloorClickTime = {};

function getNextTargetFloor() {
  if (targetQueue.length === 0) return null;
  const exactFloor = elevatorCab.position.y / FLOOR_HEIGHT;

  if (direction >= 0) {
    const above = targetQueue.filter((f) => f >= exactFloor - 0.05).sort((a, b) => a - b);
    if (above.length > 0) return above[0];
    const below = targetQueue.filter((f) => f < exactFloor - 0.05).sort((a, b) => b - a);
    return below[0];
  } else {
    const below = targetQueue.filter((f) => f <= exactFloor + 0.05).sort((a, b) => b - a);
    if (below.length > 0) return below[0];
    const above = targetQueue.filter((f) => f > exactFloor + 0.05).sort((a, b) => a - b);
    return above[0];
  }
}

function startOpening(withVoice = true, duration = 8.0) {
  if (state !== 'OPENING' && state !== 'OPEN' && withVoice) {
    speakElevator('open');
  }
  state = 'OPENING';
  openTimer = Math.max(openTimer, duration);
}

function startClosing() {
  if (state !== 'CLOSING') {
    speakElevator('close');
  }
  isHoldExtended = false;
  if (btnHold3D) btnHold3D.userData.setLit(false);
  if (adaHoldBtn) adaHoldBtn.userData.setLit(false);
  document.getElementById('modal-btn-hold').classList.remove('active');
  state = 'CLOSING';
}

function triggerHoldExtend() {
  isHoldExtended = true;
  openTimer = 40.0;
  if (btnHold3D) btnHold3D.userData.setLit(true);
  if (adaHoldBtn) adaHoldBtn.userData.setLit(true);
  document.getElementById('modal-btn-hold').classList.add('active');
  if (state !== 'MOVING') {
    state = 'OPENING';
    speakElevator('hold');
  }
}

function cancelFloor(idx) {
  const qIdx = targetQueue.indexOf(idx);
  if (qIdx !== -1) {
    targetQueue.splice(qIdx, 1);
    clearFloorLights(idx);
    playButtonBeep(660);
  }
}

function requestFloor(idx, allowDoubleClickCancel = false) {
  if (idx < 0 || idx >= FLOORS.length) return;
  const now = performance.now();

  if (allowDoubleClickCancel && targetQueue.includes(idx)) {
    if (lastFloorClickTime[idx] && now - lastFloorClickTime[idx] < 450) {
      lastFloorClickTime[idx] = 0;
      cancelFloor(idx);
      return;
    }
    lastFloorClickTime[idx] = now;
    return;
  }
  lastFloorClickTime[idx] = now;

  if (idx === currentFloorIdx && (state === 'IDLE' || state === 'OPEN' || state === 'OPENING')) {
    startOpening(true);
    clearFloorLights(idx);
    return;
  }

  if (!targetQueue.includes(idx)) {
    targetQueue.push(idx);
    cabFloorButtons[idx].userData.setLit(true);
    adaFloorButtons[idx].userData.setLit(true);
    syncModalLights();
  }
  if (state === 'IDLE') {
    processNextTarget();
  }
}

function clearFloorLights(idx) {
  if (cabFloorButtons[idx]) cabFloorButtons[idx].userData.setLit(false);
  if (adaFloorButtons[idx]) adaFloorButtons[idx].userData.setLit(false);
  if (hallButtons[idx] && hallButtons[idx].upBtn) hallButtons[idx].upBtn.userData.setLit(false);
  if (hallButtons[idx] && hallButtons[idx].downBtn) hallButtons[idx].downBtn.userData.setLit(false);
  syncModalLights();
}

function processNextTarget() {
  const nextIdx = getNextTargetFloor();
  if (nextIdx === null) {
    direction = 0;
    updateAllDisplays(FLOORS[currentFloorIdx]);
    return;
  }
  if (nextIdx === currentFloorIdx && Math.abs(elevatorCab.position.y - getFloorY(currentFloorIdx)) < 0.05) {
    const qIdx = targetQueue.indexOf(currentFloorIdx);
    if (qIdx !== -1) targetQueue.splice(qIdx, 1);
    clearFloorLights(currentFloorIdx);
    playDingDong();
    speakElevator(`floor_${FLOORS[currentFloorIdx]}`);
    startOpening(false);
    return;
  }
  direction = getFloorY(nextIdx) > elevatorCab.position.y ? 1 : -1;
  if (cabDoorOpenAmount > 0.05) {
    startClosing();
  } else {
    state = 'MOVING';
    speakElevator(direction > 0 ? 'up' : 'down');
  }
}

// --- 5. 放大版互動面板 UI 邏輯 ---
const hallModal = document.getElementById('hall-modal');
const copModal = document.getElementById('cop-modal');
const modalFloorGrid = document.getElementById('modal-floor-grid');
const modalBtnUp = document.getElementById('modal-btn-up');
const modalBtnDown = document.getElementById('modal-btn-down');
const emergStatus = document.getElementById('emerg-status');
let modalFloorBtns = [];
let activeModal = null;

function rebuildModalFloorGrid() {
  modalFloorGrid.innerHTML = '';
  modalFloorBtns = [];
  modalFloorGrid.classList.toggle('compact-grid', FLOORS.length > 10);

  for (let i = FLOORS.length - 1; i >= 0; i--) {
    const btn = document.createElement('button');
    btn.className = 'elev-btn';
    btn.textContent = FLOORS[i];
    btn.onclick = () => {
      playButtonBeep();
      requestFloor(i, true);
    };
    modalFloorGrid.appendChild(btn);
    modalFloorBtns[i] = btn;
  }
}

function syncModalLights() {
  modalFloorBtns.forEach((btn, idx) => {
    if (cabFloorButtons[idx]) btn.classList.toggle('active', cabFloorButtons[idx].userData.lit);
  });
  const hb = hallButtons[playerFloorIdx];
  if (!hb) return;
  modalBtnUp.style.display = hb.upBtn ? 'inline-block' : 'none';
  modalBtnDown.style.display = hb.downBtn ? 'inline-block' : 'none';
  modalBtnUp.classList.toggle('active', !!(hb.upBtn && hb.upBtn.userData.lit));
  modalBtnDown.classList.toggle('active', !!(hb.downBtn && hb.downBtn.userData.lit));
  document.getElementById('modal-btn-hold').classList.toggle('active', isHoldExtended);
}

// --- 6. 自訂電梯模式 UI 邏輯 ---
const customModal = document.getElementById('custom-modal');
let draftConfig = { ...elevConfig };

const SHAPE_OPTS = [
  { id: 'square', label: '正方形' },
  { id: 'deep', label: '直列長式 (深)' },
  { id: 'wide', label: '橫列長式 (寬)' }
];
const DOOR_MODE_OPTS = [
  { id: 'center', label: '雙邊開門' },
  { id: 'side', label: '側邊開門' },
  { id: 'vertical', label: '上往下開門' }
];
const DOOR_PANEL_OPTS = [1, 2, 4, 6];
const DOOR_MAT_OPTS = [
  { id: 'steel', label: '不鏽鋼' },
  { id: 'mirror', label: '鏡面金屬' },
  { id: 'matte', label: '霧面烤漆' },
  { id: 'glass', label: '透明玻璃' }
];
const CAB_MAT_OPTS = [
  { id: 'steel', label: '不鏽鋼' },
  { id: 'wood', label: '木紋質感' },
  { id: 'scenic', label: '景觀玻璃' },
  { id: 'scifi', label: '科幻霓虹' }
];
const DOOR_COLORS = ['#9ca3af', '#3b82f6', '#d4af37', '#1f2937', '#f1f5f9', '#991b1b', '#059669', '#ca8a04'];
const CAB_COLORS = ['#cbd5e1', '#f1f5f9', '#78350f', '#1e293b', '#fef3c7', '#475569', '#1d4ed8'];

function renderCustomUI() {
  const presetGrid = document.getElementById('preset-grid');
  presetGrid.innerHTML = '';
  ELEVATOR_PRESETS.forEach((p) => {
    const btn = document.createElement('button');
    btn.className = 'preset-btn' + (activePresetId === p.id ? ' active' : '');
    btn.innerHTML = `<b>${p.name}</b><br><span style="color:#94a3b8;font-size:11px;">${p.desc}</span>`;
    btn.onclick = () => {
      playButtonBeep(1200);
      activePresetId = p.id;
      draftConfig = { ...p.config };
      renderCustomUI();
    };
    presetGrid.appendChild(btn);
  });

  const pSlider = document.getElementById('custom-persons');
  pSlider.value = draftConfig.persons;
  document.getElementById('custom-persons-label').textContent = draftConfig.persons;
  document.getElementById('custom-kg-label').textContent = calcKg(draftConfig.persons);

  renderChipGroup('shape-chips', SHAPE_OPTS, draftConfig.shape, (val) => {
    draftConfig.shape = val; activePresetId = null; renderCustomUI();
  });

  renderChipGroup('door-mode-chips', DOOR_MODE_OPTS, draftConfig.doorMode, (val) => {
    draftConfig.doorMode = val;
    if (val === 'center' && draftConfig.doorPanels === 1) draftConfig.doorPanels = 2;
    activePresetId = null; renderCustomUI();
  });

  const panelEl = document.getElementById('door-panel-chips');
  panelEl.innerHTML = '<span style="font-size:12px;color:#94a3b8;">門片：</span>';
  DOOR_PANEL_OPTS.forEach((cnt) => {
    const btn = document.createElement('button');
    btn.className = 'opt-chip' + (draftConfig.doorPanels === cnt ? ' active' : '');
    btn.textContent = `${cnt} 片`;
    btn.onclick = () => {
      draftConfig.doorPanels = cnt;
      if (cnt === 1 && draftConfig.doorMode === 'center') draftConfig.doorMode = 'side';
      activePresetId = null; renderCustomUI();
    };
    panelEl.appendChild(btn);
  });

  renderChipGroup('door-mat-chips', DOOR_MAT_OPTS, draftConfig.doorMatType, (val) => {
    draftConfig.doorMatType = val; activePresetId = null; renderCustomUI();
  });
  renderColorDots('door-color-chips', 'door-color-picker', DOOR_COLORS, draftConfig.doorColor, (hex) => {
    draftConfig.doorColor = hex; activePresetId = null; renderCustomUI();
  });

  renderChipGroup('cab-mat-chips', CAB_MAT_OPTS, draftConfig.cabMatType, (val) => {
    draftConfig.cabMatType = val; activePresetId = null; renderCustomUI();
  });
  renderColorDots('cab-color-chips', 'cab-color-picker', CAB_COLORS, draftConfig.cabColor, (hex) => {
    draftConfig.cabColor = hex; activePresetId = null; renderCustomUI();
  });

  const minSel = document.getElementById('min-floor-select');
  const maxSel = document.getElementById('max-floor-select');
  if (minSel.options.length === 0) {
    for (let b = -8; b <= 1; b++) {
      if (b === 0) continue;
      const opt = new Option(b < 0 ? `B${Math.abs(b)}` : '1F', b);
      minSel.add(opt);
    }
    for (let f = 1; f <= 16; f++) {
      maxSel.add(new Option(`${f}F`, f));
    }
  }
  minSel.value = draftConfig.minFloor;
  maxSel.value = draftConfig.maxFloor;
  document.getElementById('opt-skip4').checked = draftConfig.skip4;
  document.getElementById('opt-lobby').checked = draftConfig.useLobby;
  document.getElementById('opt-roof').checked = draftConfig.useRoof;
}

function renderChipGroup(containerId, opts, currentVal, onSelect) {
  const el = document.getElementById(containerId);
  el.innerHTML = '';
  opts.forEach((o) => {
    const btn = document.createElement('button');
    btn.className = 'opt-chip' + (currentVal === o.id ? ' active' : '');
    btn.textContent = o.label;
    btn.onclick = () => onSelect(o.id);
    el.appendChild(btn);
  });
}

function renderColorDots(containerId, pickerId, colors, currentHex, onSelect) {
  const el = document.getElementById(containerId);
  const picker = document.getElementById(pickerId);
  picker.value = currentHex;
  el.querySelectorAll('.color-dot').forEach((n) => n.remove());
  colors.forEach((hex) => {
    const dot = document.createElement('button');
    dot.className = 'color-dot' + (currentHex.toLowerCase() === hex.toLowerCase() ? ' active' : '');
    dot.style.background = hex;
    dot.onclick = () => onSelect(hex);
    el.insertBefore(dot, picker);
  });
}

document.getElementById('custom-persons').addEventListener('input', (e) => {
  draftConfig.persons = Number(e.target.value);
  activePresetId = null;
  document.getElementById('custom-persons-label').textContent = draftConfig.persons;
  document.getElementById('custom-kg-label').textContent = calcKg(draftConfig.persons);
});
document.getElementById('door-color-picker').addEventListener('input', (e) => {
  draftConfig.doorColor = e.target.value; activePresetId = null;
});
document.getElementById('cab-color-picker').addEventListener('input', (e) => {
  draftConfig.cabColor = e.target.value; activePresetId = null;
});
document.getElementById('min-floor-select').addEventListener('change', (e) => {
  draftConfig.minFloor = Number(e.target.value); activePresetId = null;
});
document.getElementById('max-floor-select').addEventListener('change', (e) => {
  draftConfig.maxFloor = Number(e.target.value); activePresetId = null;
});
document.getElementById('opt-skip4').addEventListener('change', (e) => {
  draftConfig.skip4 = e.target.checked; activePresetId = null;
});
document.getElementById('opt-lobby').addEventListener('change', (e) => {
  draftConfig.useLobby = e.target.checked; activePresetId = null;
});
document.getElementById('opt-roof').addEventListener('change', (e) => {
  draftConfig.useRoof = e.target.checked; activePresetId = null;
});

document.getElementById('open-custom-btn').onclick = () => {
  draftConfig = { ...elevConfig };
  renderCustomUI();
  openZoomModal('custom');
};
document.getElementById('close-custom-modal').onclick = closeZoomModal;
document.getElementById('apply-custom-btn').onclick = () => {
  playButtonBeep(1350);
  elevConfig = { ...draftConfig };
  rebuildElevatorWorld();
  closeZoomModal();
};

// --- 7. 手機/平板觸控與全螢幕邏輯 ---
let isTouchMode = false;
const touchUI = document.getElementById('touch-ui');
const hintEl = document.getElementById('interact-hint');
const voiceBar = document.getElementById('voice-bar');

document.getElementById('toggle-voice-btn').addEventListener('click', () => {
  voiceBar.classList.toggle('collapsed');
});

document.getElementById('fullscreen-btn').addEventListener('click', () => {
  if (!document.fullscreenElement) {
    const el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  } else {
    if (document.exitFullscreen) document.exitFullscreen();
  }
});

function activateTouchMode() {
  if (isTouchMode) return;
  isTouchMode = true;
  touchUI.classList.add('active');
  hintEl.classList.add('touchable');
  voiceBar.classList.add('collapsed');
  document.getElementById('hud').classList.add('compact');
  document.getElementById('hud-full-info').style.display = 'none';
}

if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.matchMedia('(pointer: coarse)').matches) {
  activateTouchMode();
}
renderer.domElement.addEventListener('touchstart', activateTouchMode, { once: true, passive: true });

function openZoomModal(type) {
  activeModal = type;
  if (document.pointerLockElement) document.exitPointerLock();
  for (const k in keys) keys[k] = false;
  joyX = 0; joyY = 0;
  emergStatus.textContent = '';

  if (type === 'char') {
    renderCharCards();
    charModal.classList.add('show');
  } else if (type === 'custom') {
    customModal.classList.add('show');
  } else if (type === 'hall') {
    syncModalLights();
    document.getElementById('hall-modal-title').textContent = `${FLOORS[playerFloorIdx]} 電梯呼叫面板`;
    hallModal.classList.add('show');
  } else {
    syncModalLights();
    document.getElementById('cop-modal-title').textContent =
      type === 'ada' ? '♿ 無障礙專用低位面板' : '電梯樓層控制面板';
    copModal.classList.add('show');
  }
}

function closeZoomModal() {
  activeModal = null;
  charModal.classList.remove('show');
  customModal.classList.remove('show');
  hallModal.classList.remove('show');
  copModal.classList.remove('show');
  if (!isTouchMode && renderer.domElement.requestPointerLock) {
    renderer.domElement.requestPointerLock();
  }
}

modalBtnUp.onclick = () => {
  playButtonBeep();
  if (hallButtons[playerFloorIdx].upBtn) hallButtons[playerFloorIdx].upBtn.userData.setLit(true);
  requestFloor(playerFloorIdx);
  syncModalLights();
  setTimeout(closeZoomModal, 220);
};

modalBtnDown.onclick = () => {
  playButtonBeep();
  if (hallButtons[playerFloorIdx].downBtn) hallButtons[playerFloorIdx].downBtn.userData.setLit(true);
  requestFloor(playerFloorIdx);
  syncModalLights();
  setTimeout(closeZoomModal, 220);
};

document.getElementById('modal-btn-open').onclick = () => {
  playButtonBeep();
  if (state !== 'MOVING') startOpening(true);
  setTimeout(closeZoomModal, 220);
};

document.getElementById('modal-btn-hold').onclick = () => {
  playButtonBeep(1350);
  triggerHoldExtend();
  setTimeout(closeZoomModal, 220);
};

document.getElementById('modal-btn-close').onclick = () => {
  playButtonBeep();
  if (state === 'OPEN' || state === 'OPENING') startClosing();
  setTimeout(closeZoomModal, 220);
};

document.getElementById('modal-btn-alarm').onclick = () => {
  playAlarmBell();
  emergStatus.textContent = '🔔 警鈴響起！已通知管理室';
};

document.getElementById('modal-btn-phone').onclick = () => {
  playPhoneRing();
  emergStatus.textContent = '📞 正在接通緊急對講機...';
};

document.getElementById('close-hall-modal').onclick = closeZoomModal;
document.getElementById('close-cop-modal').onclick = closeZoomModal;

// --- 8. 滑鼠、鍵盤與多指觸控邏輯 ---
let isThirdPerson = true;
let yaw = 0, pitch = -0.1;
const keys = {};
let nearPanelType = null;
let joyX = 0, joyY = 0;

hintEl.addEventListener('click', () => {
  if (!activeModal && nearPanelType) openZoomModal(nearPanelType);
});

document.getElementById('touch-view-btn').addEventListener('click', () => {
  isThirdPerson = !isThirdPerson;
  player.visible = isThirdPerson;
});

const joyZone = document.getElementById('joystick-zone');
const joyKnob = document.getElementById('joystick-knob');
let joyTouchId = null;

function updateJoystick(clientX, clientY) {
  const rect = joyZone.getBoundingClientRect();
  const maxR = rect.width * 0.36;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxR) {
    dx = (dx / dist) * maxR;
    dy = (dy / dist) * maxR;
  }
  joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  joyX = dx / maxR;
  joyY = dy / maxR;
}

joyZone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const t = e.changedTouches[0];
  joyTouchId = t.identifier;
  updateJoystick(t.clientX, t.clientY);
}, { passive: false });

joyZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) updateJoystick(t.clientX, t.clientY);
  }
}, { passive: false });

const resetJoystick = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) {
      joyTouchId = null;
      joyX = 0; joyY = 0;
      joyKnob.style.transform = 'translate(-50%, -50%)';
    }
  }
};
joyZone.addEventListener('touchend', resetJoystick);
joyZone.addEventListener('touchcancel', resetJoystick);

let lookTouchId = null;
let lastLookX = 0, lastLookY = 0;

renderer.domElement.addEventListener('touchstart', (e) => {
  if (activeModal) return;
  for (const t of e.changedTouches) {
    if (lookTouchId === null && t.identifier !== joyTouchId) {
      lookTouchId = t.identifier;
      lastLookX = t.clientX;
      lastLookY = t.clientY;
    }
  }
}, { passive: true });

renderer.domElement.addEventListener('touchmove', (e) => {
  if (activeModal) return;
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) {
      const dx = t.clientX - lastLookX;
      const dy = t.clientY - lastLookY;
      lastLookX = t.clientX;
      lastLookY = t.clientY;
      yaw -= dx * 0.0045;
      pitch -= dy * 0.0045;
      pitch = Math.max(-1.2, Math.min(1.0, pitch));
    }
  }
}, { passive: true });

const clearLookTouch = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === lookTouchId) lookTouchId = null;
  }
};
renderer.domElement.addEventListener('touchend', clearLookTouch);
renderer.domElement.addEventListener('touchcancel', clearLookTouch);

renderer.domElement.addEventListener('click', () => {
  if (!isTouchMode && !activeModal && document.pointerLockElement !== renderer.domElement) {
    renderer.domElement.requestPointerLock();
  }
});

window.addEventListener('mousedown', (e) => {
  if (!isTouchMode && e.button === 0 && !activeModal && document.pointerLockElement === renderer.domElement) {
    if (nearPanelType) openZoomModal(nearPanelType);
  }
});

document.addEventListener('mousemove', (e) => {
  if (!isTouchMode && !activeModal && document.pointerLockElement === renderer.domElement) {
    yaw -= e.movementX * 0.0025;
    pitch -= e.movementY * 0.0025;
    pitch = Math.max(-1.2, Math.min(1.0, pitch));
  }
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (activeModal) {
    if (e.key === 'Escape') closeZoomModal();
    return;
  }
  keys[k] = true;
  if (k === 'v') {
    isThirdPerson = !isThirdPerson;
    player.visible = isThirdPerson;
  }
  if (k === 'c') openZoomModal('char');
});

window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 初始化場景
rebuildElevatorWorld();

// --- 9. 主迴圈 ---
const clock = new THREE.Clock();
const statusText = document.getElementById('status-text');
const PLAYER_RADIUS = 0.35;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (curtainLedMat) {
    if (curtainAlertTimer > 0) {
      curtainAlertTimer -= dt;
      curtainLedMat.color.setHex(0xef4444);
      curtainLedMat.emissive.setHex(0xef4444);
    } else {
      curtainLedMat.color.setHex(0x10b981);
      curtainLedMat.emissive.setHex(0x10b981);
    }
  }

  if (state === 'OPENING') {
    cabDoorOpenAmount = Math.min(1, cabDoorOpenAmount + dt * 0.95);
    if (cabDoorOpenAmount >= 1) state = 'OPEN';
  } else if (state === 'OPEN') {
    openTimer -= dt;
    if (openTimer <= 0) startClosing();
  } else if (state === 'CLOSING') {
    const isSameLevel = Math.abs(player.position.y - elevatorCab.position.y) < 0.6;
    const inLightCurtainZone =
      isSameLevel &&
      Math.abs(player.position.x) < doorW / 2 - 0.1 &&
      player.position.z > -4.75 &&
      player.position.z < -3.45;

    if (inLightCurtainZone) {
      curtainAlertTimer = 1.5;
      playButtonBeep(880);
      state = 'OPENING';
      openTimer = 8.0;
    } else {
      cabDoorOpenAmount = Math.max(0, cabDoorOpenAmount - dt * 0.45);
      if (cabDoorOpenAmount <= 0) {
        const nextIdx = getNextTargetFloor();
        if (nextIdx !== null) {
          direction = getFloorY(nextIdx) >= elevatorCab.position.y ? 1 : -1;
          state = 'MOVING';
          speakElevator(direction > 0 ? 'up' : 'down');
        } else {
          state = 'IDLE';
          direction = 0;
        }
      }
    }
  } else if (state === 'MOVING') {
    let targetIdx = getNextTargetFloor();
    const exactFloor = elevatorCab.position.y / FLOOR_HEIGHT;
    let wasCanceledMidRide = false;

    if (targetIdx === null) {
      wasCanceledMidRide = true;
      targetIdx = direction >= 0
        ? Math.min(FLOORS.length - 1, Math.ceil(exactFloor - 0.01))
        : Math.max(0, Math.floor(exactFloor + 0.01));
    }

    const targetY = getFloorY(targetIdx);
    const speed = 1.5 * dt;
    const diff = targetY - elevatorCab.position.y;
    direction = diff >= 0 ? 1 : -1;

    if (Math.abs(diff) <= speed) {
      elevatorCab.position.y = targetY;
      currentFloorIdx = targetIdx;
      const qIdx = targetQueue.indexOf(targetIdx);
      if (qIdx !== -1) targetQueue.splice(qIdx, 1);
      clearFloorLights(currentFloorIdx);
      updateAllDisplays(FLOORS[currentFloorIdx]);
      if (!wasCanceledMidRide) {
        playDingDong();
        speakElevator(`floor_${FLOORS[currentFloorIdx]}`);
        startOpening(false);
      } else {
        state = 'IDLE';
        direction = 0;
      }
    } else {
      elevatorCab.position.y += Math.sign(diff) * speed;
      const approxIdx = Math.round(elevatorCab.position.y / FLOOR_HEIGHT);
      const clampedIdx = Math.max(0, Math.min(FLOORS.length - 1, approxIdx));
      if (clampedIdx !== currentFloorIdx) currentFloorIdx = clampedIdx;
      const arrow = direction > 0 ? '▲' : '▼';
      updateAllDisplays(`${arrow}${FLOORS[currentFloorIdx]}`);
    }
  }

  updateCabDoors(cabDoorOpenAmount);

  landingDoors.forEach((ld, idx) => {
    const isMatchedFloor = (idx === currentFloorIdx) && (Math.abs(elevatorCab.position.y - getFloorY(idx)) < 0.15);
    const targetOpen = isMatchedFloor ? cabDoorOpenAmount : 0;
    ld.openAmount += (targetOpen - ld.openAmount) * 0.25;
    ld.update(ld.openAmount);
  });

  if (!activeModal) {
    const moveSpeed = 5.2 * dt;
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));

    const nextPos = player.position.clone();
    if (keys['w']) nextPos.addScaledVector(forward, moveSpeed);
    if (keys['s']) nextPos.addScaledVector(forward, -moveSpeed);
    if (keys['a']) nextPos.addScaledVector(right, -moveSpeed);
    if (keys['d']) nextPos.addScaledVector(right, moveSpeed);

    if (Math.abs(joyX) > 0.08 || Math.abs(joyY) > 0.08) {
      nextPos.addScaledVector(forward, -joyY * moveSpeed);
      nextPos.addScaledVector(right, joyX * moveSpeed);
    }

    const cabBackZ = -4.05 - cabD;
    const cabInnerHalfW = cabW / 2 - 0.16 - PLAYER_RADIUS;
    const doorHalfW = doorW / 2 - PLAYER_RADIUS;

    nextPos.x = Math.max(-7.2, Math.min(7.2, nextPos.x));
    nextPos.z = Math.max(cabBackZ + 0.16 + PLAYER_RADIUS, Math.min(9.1, nextPos.z));

    const currentlyInCab = player.position.z < -4.15;
    const isAtCabLevel = Math.abs(player.position.y - elevatorCab.position.y) < 0.5;
    const isDoorOpenEnough = cabDoorOpenAmount > 0.75;

    if (!currentlyInCab) {
      if (nextPos.z < -3.85 + PLAYER_RADIUS) {
        const canPassDoor = Math.abs(nextPos.x) <= doorHalfW && isAtCabLevel && isDoorOpenEnough;
        if (!canPassDoor) nextPos.z = Math.max(nextPos.z, -3.85 + PLAYER_RADIUS);
      }
    } else {
      nextPos.x = Math.max(-cabInnerHalfW, Math.min(cabInnerHalfW, nextPos.x));
      if (nextPos.z > -4.22 - PLAYER_RADIUS) {
        const canExitDoor = Math.abs(nextPos.x) <= doorHalfW && isDoorOpenEnough && state !== 'MOVING';
        if (!canExitDoor) nextPos.z = Math.min(nextPos.z, -4.22 - PLAYER_RADIUS);
      }
    }

    player.position.x = nextPos.x;
    player.position.z = nextPos.z;
  }

  const inCabNow = player.position.z < -4.15;
  if (inCabNow) {
    player.position.y = elevatorCab.position.y;
    playerFloorIdx = currentFloorIdx;
    statusText.textContent = `電梯車廂內 (${FLOORS[currentFloorIdx]})`;
  } else {
    statusText.textContent = `${FLOORS[playerFloorIdx]} 大廳`;
  }
  player.rotation.y = yaw;

  const isMoving = !activeModal && (
    keys['w'] || keys['s'] || keys['a'] || keys['d'] ||
    Math.abs(joyX) > 0.08 || Math.abs(joyY) > 0.08
  );
  animateCharacter(playerCharMesh, isMoving, clock.elapsedTime);

  nearPanelType = null;
  if (!activeModal) {
    if (!inCabNow) {
      const distToHallPanel = Math.hypot(player.position.x - hallPanelX, player.position.z - (-3.79));
      if (distToHallPanel < 2.6) nearPanelType = 'hall';
    } else {
      const distToCop = Math.hypot(player.position.x - (cabW / 2 - 0.15), player.position.z - copWorldZ);
      const distToAda = Math.hypot(player.position.x - (-cabW / 2 + 0.15), player.position.z - adaWorldZ);
      if (distToAda < 2.1 && player.position.x < 0) nearPanelType = 'ada';
      else if (distToCop < 2.3) nearPanelType = 'cop';
    }
  }

  if (nearPanelType) {
    const actionPrefix = isTouchMode ? '👆 點擊開啟：' : '點擊 [滑鼠左鍵] ';
    if (nearPanelType === 'hall') hintEl.textContent = `${actionPrefix}外呼面板`;
    else if (nearPanelType === 'ada') hintEl.textContent = `${actionPrefix}♿ 無障礙面板`;
    else hintEl.textContent = `${actionPrefix}樓層控制面板`;
    hintEl.style.display = 'block';
  } else {
    hintEl.style.display = 'none';
  }

  if (isThirdPerson) {
    const targetPos = new THREE.Vector3(player.position.x, player.position.y + 1.5, player.position.z);
    const idealDist = 3.8;
    const idealCamPos = new THREE.Vector3(
      player.position.x + Math.sin(yaw) * Math.cos(pitch) * idealDist,
      player.position.y + 1.8 - Math.sin(pitch) * idealDist,
      player.position.z + Math.cos(yaw) * Math.cos(pitch) * idealDist
    );

    const rayDir = idealCamPos.clone().sub(targetPos).normalize();
    const raycaster = new THREE.Raycaster(targetPos, rayDir, 0.1, idealDist);
    const occluders = scene.children.filter(obj => obj !== player && obj.type !== 'GridHelper');
    const hits = raycaster.intersectObjects(occluders, true);

    if (hits.length > 0) {
      const safeDist = Math.max(0.6, hits[0].distance - 0.25);
      camera.position.copy(targetPos).addScaledVector(rayDir, safeDist);
    } else {
      camera.position.copy(idealCamPos);
    }
    camera.lookAt(targetPos);
  } else {
    camera.position.set(player.position.x, player.position.y + 1.6, player.position.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  }

  renderer.render(scene, camera);
}
animate();