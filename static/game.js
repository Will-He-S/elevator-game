import * as THREE from 'three';
import { CHARACTER_LIST, createCharacterMesh, animateCharacter } from './characters.js?v=2';

// --- 樓層設定 ---
const FLOORS = ['B1', '1F', '2F', '3F', '4F', '5F'];
const FLOOR_HEIGHT = 4.5;
const getFloorY = (index) => (index - 1) * FLOOR_HEIGHT;

// --- 8 種語言與方言設定 ---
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

const VOICE_SCRIPTS = {
  'zh-TW': {
    open: '開門中', close: '關門中', up: '現在上樓', down: '現在下樓', hold: '開門延長中',
    floor_B1: '地下一樓到了', floor_1F: '一樓到了', floor_2F: '二樓到了',
    floor_3F: '三樓到了', floor_4F: '四樓到了', floor_5F: '五樓到了'
  },
  'zh-CN': {
    open: '门开了', close: '关门中，请注意安全', up: '上行', down: '下行', hold: '开门延长中',
    floor_B1: '地下一层到了', floor_1F: '一层到了', floor_2F: '二层到了',
    floor_3F: '三层到了', floor_4F: '四层到了', floor_5F: '五层到了'
  },
  'en-US': {
    open: 'Doors opening', close: 'Doors closing', up: 'Going up', down: 'Going down', hold: 'Door hold extended',
    floor_B1: 'Basement one', floor_1F: 'First floor', floor_2F: 'Second floor',
    floor_3F: 'Third floor', floor_4F: 'Fourth floor', floor_5F: 'Fifth floor'
  },
  'ja-JP': {
    open: 'ドアが開きます', close: 'ドアが閉まります', up: '上にまいります', down: '下にまいります', hold: '開延長します',
    floor_B1: '地下一階です', floor_1F: '一階です', floor_2F: '二階です',
    floor_3F: '三階です', floor_4F: '四階です', floor_5F: '五階です'
  },
  'ko-KR': {
    open: '문이 열립니다', close: '문이 닫힙니다', up: '올라갑니다', down: '내려갑니다', hold: '문 열림 연장',
    floor_B1: '지하 일층입니다', floor_1F: '일층입니다', floor_2F: '이층입니다',
    floor_3F: '삼층입니다', floor_4F: '사층입니다', floor_5F: '오층입니다'
  },
  'zh-HK': {
    open: '開門', close: '關門，請小心', up: '上樓', down: '落樓', hold: '延長開門',
    floor_B1: '地下一樓到咗', floor_1F: '一樓到咗', floor_2F: '二樓到咗',
    floor_3F: '三樓到咗', floor_4F: '四樓到咗', floor_5F: '五樓到咗'
  },
  'nan-TW': {
    open: '電梯門欲開矣', close: '電梯門欲關矣', up: '起去頂樓', down: '落去樓跤', hold: '開門延長中',
    floor_B1: '地下一樓到矣', floor_1F: '一樓到矣', floor_2F: '二樓到矣',
    floor_3F: '三樓到矣', floor_4F: '四樓到矣', floor_5F: '五樓到矣'
  },
  'hak-TW': {
    open: '電梯門愛開哩', close: '電梯門愛關哩', up: '上樓', down: '落樓', hold: '開門延長中',
    floor_B1: '地下一樓到哩', floor_1F: '一樓到哩', floor_2F: '二樓到哩',
    floor_3F: '三樓到哩', floor_4F: '四樓到哩', floor_5F: '五樓到哩'
  }
};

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
let currentUtter = null; // 防止 Safari / Chrome 提前回收語音物件造成跳句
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
  if (voiceFileCache.has(cacheKey)) {
    return voiceFileCache.get(cacheKey);
  }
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

    // 台語與客語優先使用本地錄製音檔，其餘語言直接使用系統 TTS（零網路延遲）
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
      utter.rate = 1.0; // 保持原本自然語速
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
    // 給瀏覽器 60ms 清空舊語音佇列，避免把剛要唸的新句子一起取消掉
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
        await new Promise((r) => setTimeout(r, 150)); // 加上引擎啟動時間約 0.3 秒精準銜接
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

// --- 建立文字與圖示貼圖工具 ---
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

function createSpecPlateTexture() {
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
  ctx.fillText('載重 1600 kg   乘載 24 人', 256, 52);
  ctx.font = 'bold 24px monospace';
  ctx.fillStyle = '#475569';
  ctx.fillText('CAPACITY 1600KG  24 PERSONS', 256, 96);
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

// --- 1. 場景、相機與渲染器 ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcfe2f3);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 120);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.75));
const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
dirLight.position.set(8, 25, 10);
dirLight.castShadow = true;
scene.add(dirLight);

// --- 2. 建立各樓層大廳與外門 ---
const floorColors = [0x94a3b8, 0xe2e8f0, 0xfef3c7, 0xdcfce7, 0xe0e7ff, 0xfce7f3];
const landingDoors = [];
const hallIndicators = [];
const hallButtons = [];

const metalMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, metalness: 0.65, roughness: 0.25 });
const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 });
const panelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.2 });
const rubberEdgeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
const sillMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.3 });
const outerAdaTex = createAdaIconTexture();

FLOORS.forEach((label, idx) => {
  const y = getFloorY(idx);
  const group = new THREE.Group();
  group.position.y = y;
  scene.add(group);

  const hallFloor = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.2, 14),
    new THREE.MeshStandardMaterial({ color: floorColors[idx % floorColors.length] })
  );
  hallFloor.position.set(0, -0.1, 3);
  hallFloor.receiveShadow = true;
  group.add(hallFloor);

  const hallSill = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.04, 0.22), sillMat);
  hallSill.position.set(0, 0.01, -4.05);
  group.add(hallSill);

  const leftHallWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, FLOOR_HEIGHT, 0.3), frameMat);
  leftHallWall.position.set(-4.9, FLOOR_HEIGHT / 2, -4);
  group.add(leftHallWall);

  const rightHallWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, FLOOR_HEIGHT, 0.3), frameMat);
  rightHallWall.position.set(4.9, FLOOR_HEIGHT / 2, -4);
  group.add(rightHallWall);

  const topHeader = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.3, 0.3), frameMat);
  topHeader.position.set(0, FLOOR_HEIGHT - 0.65, -4);
  group.add(topHeader);

  const { tex: signTex } = createTextTexture(label, '#1e293b', '#ffffff', 80);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(-2.8, 2.3, -3.84);
  group.add(sign);

  const outerAdaSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.65, 0.65),
    new THREE.MeshBasicMaterial({ map: outerAdaTex })
  );
  outerAdaSign.position.set(2.3, 2.15, -3.84);
  group.add(outerAdaSign);

  const hallLed = createTextTexture('1F', '#090d16', '#f59e0b', 72);
  const hallLedMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.5),
    new THREE.MeshBasicMaterial({ map: hallLed.tex })
  );
  hallLedMesh.position.set(0, 3.65, -3.84);
  group.add(hallLedMesh);
  hallIndicators.push(hallLed);

  const hallPanelBack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, 0.04), panelMat);
  hallPanelBack.position.set(2.3, 1.3, -3.83);
  group.add(hallPanelBack);

  let upBtn = null;
  let downBtn = null;
  if (idx < FLOORS.length - 1) {
    upBtn = create3DButton('▲', 0.14);
    upBtn.position.set(2.3, idx === 0 ? 1.3 : 1.4, -3.79);
    group.add(upBtn);
  }
  if (idx > 0) {
    downBtn = create3DButton('▼', 0.14);
    downBtn.position.set(2.3, idx === FLOORS.length - 1 ? 1.3 : 1.2, -3.79);
    group.add(downBtn);
  }
  hallButtons.push({ upBtn, downBtn });

  const lDoor = new THREE.Mesh(new THREE.BoxGeometry(1.73, 3.2, 0.07), metalMat);
  lDoor.position.set(-0.88, 1.6, -4.05);
  const lEdge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 3.2, 0.08), rubberEdgeMat);
  lEdge.position.set(0.86, 0, 0);
  lDoor.add(lEdge);
  group.add(lDoor);

  const rDoor = new THREE.Mesh(new THREE.BoxGeometry(1.73, 3.2, 0.07), metalMat);
  rDoor.position.set(0.88, 1.6, -4.05);
  const rEdge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 3.2, 0.08), rubberEdgeMat);
  rEdge.position.set(-0.86, 0, 0);
  rDoor.add(rEdge);
  group.add(rDoor);

  landingDoors.push({ left: lDoor, right: rDoor, openAmount: 0 });
});

// --- 3. 建立可移動電梯車廂 ---
const elevatorCab = new THREE.Group();
elevatorCab.position.set(0, getFloorY(1), -6);
scene.add(elevatorCab);

const cabDarkMat = new THREE.MeshStandardMaterial({ color: 0x1f2937 });
const cabWallMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.2 });

const cabFloor = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, 3.6), cabDarkMat);
cabFloor.position.y = -0.1;
elevatorCab.add(cabFloor);

const cabSill = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.04, 0.2), sillMat);
cabSill.position.set(0, 0.01, 1.76);
elevatorCab.add(cabSill);

const cabCeiling = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.15, 3.6), cabDarkMat);
cabCeiling.position.y = 3.25;
elevatorCab.add(cabCeiling);

const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.2, 0.15), cabWallMat);
backWall.position.set(0, 1.6, -1.75);
elevatorCab.add(backWall);

const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3.2, 3.6), cabWallMat);
leftWall.position.set(-1.75, 1.6, 0);
elevatorCab.add(leftWall);

const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.15, 3.2, 3.6), cabWallMat);
rightWall.position.set(1.75, 1.6, 0);
elevatorCab.add(rightWall);

const cabLight = new THREE.PointLight(0xfffbeb, 2.5, 9);
cabLight.position.set(0, 2.9, 0);
elevatorCab.add(cabLight);

const cabDoorMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.5, roughness: 0.25 });
const cabDoorLeft = new THREE.Mesh(new THREE.BoxGeometry(1.73, 3.2, 0.07), cabDoorMat);
cabDoorLeft.position.set(-0.88, 1.6, 1.78);
const cabLEdge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 3.2, 0.08), rubberEdgeMat);
cabLEdge.position.set(0.86, 0, 0);
cabDoorLeft.add(cabLEdge);
elevatorCab.add(cabDoorLeft);

const cabDoorRight = new THREE.Mesh(new THREE.BoxGeometry(1.73, 3.2, 0.07), cabDoorMat);
cabDoorRight.position.set(0.88, 1.6, 1.78);
const cabREdge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 3.2, 0.08), rubberEdgeMat);
cabREdge.position.set(-0.86, 0, 0);
cabDoorRight.add(cabREdge);
elevatorCab.add(cabDoorRight);

const curtainLedMat = new THREE.MeshStandardMaterial({
  color: 0x10b981, emissive: new THREE.Color(0x10b981), emissiveIntensity: 0.8
});
const leftCurtain = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.8, 0.06), rubberEdgeMat);
leftCurtain.position.set(-1.65, 1.45, 1.72);
const leftCurtainStrip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.6, 0.02), curtainLedMat);
leftCurtainStrip.position.set(0.03, 0, 0);
leftCurtain.add(leftCurtainStrip);
elevatorCab.add(leftCurtain);

const rightCurtain = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.8, 0.06), rubberEdgeMat);
rightCurtain.position.set(1.65, 1.45, 1.72);
const rightCurtainStrip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.6, 0.02), curtainLedMat);
rightCurtainStrip.position.set(-0.03, 0, 0);
rightCurtain.add(rightCurtainStrip);
elevatorCab.add(rightCurtain);

const copGroup = new THREE.Group();
copGroup.position.set(1.66, 1.38, 0.65);
copGroup.rotation.y = -Math.PI / 2;
elevatorCab.add(copGroup);

const copBackplate = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.76, 0.04), panelMat);
copGroup.add(copBackplate);

const cabLed = createTextTexture('1F', '#090d16', '#f59e0b', 72);
const cabLedMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.42, 0.19),
  new THREE.MeshBasicMaterial({ map: cabLed.tex })
);
cabLedMesh.position.set(0, 0.72, 0.025);
copGroup.add(cabLedMesh);

const specPlateMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.5, 0.13),
  new THREE.MeshBasicMaterial({ map: createSpecPlateTexture() })
);
specPlateMesh.position.set(0, 0.53, 0.025);
copGroup.add(specPlateMesh);

const btnAlarm3D = create3DButton('🔔', 0.13, '#991b1b');
btnAlarm3D.position.set(-0.11, 0.36, 0.02);
copGroup.add(btnAlarm3D);

const btnPhone3D = create3DButton('📞', 0.13, '#92400e');
btnPhone3D.position.set(0.11, 0.36, 0.02);
copGroup.add(btnPhone3D);

const cabFloorButtons = [];
for (let i = 0; i < FLOORS.length; i++) {
  const row = Math.floor((FLOORS.length - 1 - i) / 2);
  const col = (FLOORS.length - 1 - i) % 2;
  const btn = create3DButton(FLOORS[i], 0.13);
  btn.position.set(col === 0 ? -0.11 : 0.11, 0.16 - row * 0.18, 0.02);
  copGroup.add(btn);
  cabFloorButtons[i] = btn;
}

const btnOpen3D = create3DButton('◀▶', 0.12);
btnOpen3D.position.set(-0.16, -0.44, 0.02);
copGroup.add(btnOpen3D);

const btnHold3D = create3DButton('HOLD', 0.12, '#065f46', 34);
btnHold3D.position.set(0, -0.44, 0.02);
copGroup.add(btnHold3D);

const btnClose3D = create3DButton('▶◀', 0.12);
btnClose3D.position.set(0.16, -0.44, 0.02);
copGroup.add(btnClose3D);

const adaGroup = new THREE.Group();
adaGroup.position.set(-1.66, 0.92, 0.65);
adaGroup.rotation.y = Math.PI / 2;
elevatorCab.add(adaGroup);

const adaBackplate = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.56, 0.04), panelMat);
adaGroup.add(adaBackplate);

const adaSignMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.26, 0.26),
  new THREE.MeshBasicMaterial({ map: outerAdaTex })
);
adaSignMesh.position.set(-0.44, 0.09, 0.025);
adaGroup.add(adaSignMesh);

const adaLed = createTextTexture('1F', '#090d16', '#f59e0b', 72);
const adaLedMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.26, 0.13),
  new THREE.MeshBasicMaterial({ map: adaLed.tex })
);
adaLedMesh.position.set(-0.44, -0.14, 0.025);
adaGroup.add(adaLedMesh);

const adaAlarmBtn = create3DButton('🔔', 0.10, '#991b1b');
adaAlarmBtn.position.set(-0.16, 0.12, 0.02);
adaGroup.add(adaAlarmBtn);

const adaPhoneBtn = create3DButton('📞', 0.10, '#92400e');
adaPhoneBtn.position.set(-0.02, 0.12, 0.02);
adaGroup.add(adaPhoneBtn);

const adaOpenBtn = create3DButton('◀▶', 0.10);
adaOpenBtn.position.set(0.14, 0.12, 0.02);
adaGroup.add(adaOpenBtn);

const adaHoldBtn = create3DButton('HOLD', 0.10, '#065f46', 32);
adaHoldBtn.position.set(0.28, 0.12, 0.02);
adaGroup.add(adaHoldBtn);

const adaCloseBtn = create3DButton('▶◀', 0.10);
adaCloseBtn.position.set(0.42, 0.12, 0.02);
adaGroup.add(adaCloseBtn);

const adaFloorButtons = [];
for (let i = 0; i < FLOORS.length; i++) {
  const btn = create3DButton(FLOORS[i], 0.105);
  btn.position.set(-0.18 + i * 0.13, -0.11, 0.02);
  adaGroup.add(btn);
  adaFloorButtons[i] = btn;
}

function updateAllDisplays(text) {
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

// --- 4. 玩家角色 (預設 🐷 佩佩豬) ---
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

// --- 5. 電梯狀態機 ---
let currentFloorIdx = 1;
let playerFloorIdx = 1;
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
  const exactFloor = elevatorCab.position.y / FLOOR_HEIGHT + 1;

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
  btnHold3D.userData.setLit(false);
  adaHoldBtn.userData.setLit(false);
  document.getElementById('modal-btn-hold').classList.remove('active');
  state = 'CLOSING';
}

function triggerHoldExtend() {
  isHoldExtended = true;
  openTimer = 40.0; // 開延長持續 40 秒
  btnHold3D.userData.setLit(true);
  adaHoldBtn.userData.setLit(true);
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
  cabFloorButtons[idx].userData.setLit(false);
  adaFloorButtons[idx].userData.setLit(false);
  if (hallButtons[idx].upBtn) hallButtons[idx].upBtn.userData.setLit(false);
  if (hallButtons[idx].downBtn) hallButtons[idx].downBtn.userData.setLit(false);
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

// --- 6. 放大版互動面板 UI 邏輯 ---
const hallModal = document.getElementById('hall-modal');
const copModal = document.getElementById('cop-modal');
const modalFloorGrid = document.getElementById('modal-floor-grid');
const modalBtnUp = document.getElementById('modal-btn-up');
const modalBtnDown = document.getElementById('modal-btn-down');
const emergStatus = document.getElementById('emerg-status');
const modalFloorBtns = [];
let activeModal = null;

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

function syncModalLights() {
  modalFloorBtns.forEach((btn, idx) => {
    btn.classList.toggle('active', cabFloorButtons[idx].userData.lit);
  });
  const hb = hallButtons[playerFloorIdx];
  modalBtnUp.style.display = hb.upBtn ? 'inline-block' : 'none';
  modalBtnDown.style.display = hb.downBtn ? 'inline-block' : 'none';
  modalBtnUp.classList.toggle('active', !!(hb.upBtn && hb.upBtn.userData.lit));
  modalBtnDown.classList.toggle('active', !!(hb.downBtn && hb.downBtn.userData.lit));
  document.getElementById('modal-btn-hold').classList.toggle('active', isHoldExtended);
}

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
  if (k === 'c') {
    openZoomModal('char');
  }
});

window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- 9. 主迴圈 ---
const clock = new THREE.Clock();
const statusText = document.getElementById('status-text');
const PLAYER_RADIUS = 0.35;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (curtainAlertTimer > 0) {
    curtainAlertTimer -= dt;
    curtainLedMat.color.setHex(0xef4444);
    curtainLedMat.emissive.setHex(0xef4444);
  } else {
    curtainLedMat.color.setHex(0x10b981);
    curtainLedMat.emissive.setHex(0x10b981);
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
      Math.abs(player.position.x) < 1.55 &&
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
    const exactFloor = elevatorCab.position.y / FLOOR_HEIGHT + 1;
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
      const approxIdx = Math.round(elevatorCab.position.y / FLOOR_HEIGHT) + 1;
      const clampedIdx = Math.max(0, Math.min(FLOORS.length - 1, approxIdx));
      if (clampedIdx !== currentFloorIdx) currentFloorIdx = clampedIdx;
      const arrow = direction > 0 ? '▲' : '▼';
      updateAllDisplays(`${arrow}${FLOORS[currentFloorIdx]}`);
    }
  }

  const doorSlide = cabDoorOpenAmount * 1.42;
  cabDoorLeft.position.x = -0.88 - doorSlide;
  cabDoorRight.position.x = 0.88 + doorSlide;

  landingDoors.forEach((ld, idx) => {
    const isMatchedFloor = (idx === currentFloorIdx) && (Math.abs(elevatorCab.position.y - getFloorY(idx)) < 0.15);
    const targetOpen = isMatchedFloor ? cabDoorOpenAmount : 0;
    ld.openAmount += (targetOpen - ld.openAmount) * 0.25;
    ld.left.position.x = -0.88 - ld.openAmount * 1.42;
    ld.right.position.x = 0.88 + ld.openAmount * 1.42;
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

    nextPos.x = Math.max(-7.5, Math.min(7.5, nextPos.x));
    nextPos.z = Math.max(-7.75 + 0.08 + PLAYER_RADIUS, Math.min(9.5, nextPos.z));

    const currentlyInCab = player.position.z < -4.15;
    const isAtCabLevel = Math.abs(player.position.y - elevatorCab.position.y) < 0.5;
    const isDoorOpenEnough = cabDoorOpenAmount > 0.75;

    if (!currentlyInCab) {
      if (nextPos.z < -3.85 + PLAYER_RADIUS) {
        const canPassDoor = Math.abs(nextPos.x) <= (1.75 - PLAYER_RADIUS) && isAtCabLevel && isDoorOpenEnough;
        if (!canPassDoor) nextPos.z = Math.max(nextPos.z, -3.85 + PLAYER_RADIUS);
      }
    } else {
      nextPos.x = Math.max(-1.32, Math.min(1.32, nextPos.x));
      if (nextPos.z > -4.22 - PLAYER_RADIUS) {
        const canExitDoor = Math.abs(nextPos.x) <= (1.75 - PLAYER_RADIUS) && isDoorOpenEnough && state !== 'MOVING';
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
      const distToHallPanel = Math.hypot(player.position.x - 2.3, player.position.z - (-3.79));
      if (distToHallPanel < 2.6) nearPanelType = 'hall';
    } else {
      const distToCop = Math.hypot(player.position.x - 1.66, player.position.z - (-5.35));
      const distToAda = Math.hypot(player.position.x - (-1.66), player.position.z - (-5.35));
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