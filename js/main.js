import * as THREE from './vendor/three.module.js';
import { sound } from './audio.js';
import { buildWorld } from './world.js';
import {
  closePuzzleUI,
  setPuzzleCloseHandler,
  showTrangDoorPuzzle,
  showCircuitBreakerPuzzle,
  showMusicBoxPuzzle,
  showDangDoorPuzzle,
  showRadioPuzzle,
  showAltarPuzzle,
} from './puzzles.js';

// =========================================================
// GAME STATE
// =========================================================
const state = {
  started: false,
  gameEnded: false,
  activeModal: null, // null | 'puzzle' | 'journal' | 'ending'
  flashlightOn: true,
  uvMode: false,
  powerOn: false,
  trangDoorUnlocked: false,
  musicBoxSolved: false,
  dangDoorUnlocked: false,
  masterDoorUnlocked: false,
  radioTuned: false,
  altarSolved: false,
  rescued: { trang: false, dang: false, toan: false },
  truthIds: new Set(),
  inventory: [], // { id, name, desc }
  clues: [
    {
      id: 'intro',
      title: '00:00 — Cơn bão mất điện',
      text: 'Cả nhà bị chia cắt sau tiếng nổ cầu dao. Con gái Trang ở phòng Đông-Nam, con trai Đăng ở phòng Đông-Bắc, Mẹ Toàn ở khu Phòng Thờ phía Bắc. Hãy dùng Đèn pin [F] và Đèn UV [Q] để tìm manh mối.',
    },
  ],
  events: {
    shadowTriggered: false,
    shadowDissolved: false,
    phoneRinging: false,
    phoneAnswered: false,
  },
  darkSeconds: 0,
  dreadBoost: 0,
};

// =========================================================
// THREE.JS SCENE & CAMERA
// =========================================================
const container = document.getElementById('game-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030407);
scene.fog = new THREE.FogExp2(0x04050a, 0.085);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 60);
const player = {
  pos: new THREE.Vector3(0, 1.65, 8.2),
  yaw: 0,
  pitch: 0,
  radius: 0.4,
  walkSpeed: 3.9,
  sprintSpeed: 5.8,
  bobPhase: 0,
};
camera.position.copy(player.pos);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

// Player Flashlight attached to camera
const flashlight = new THREE.SpotLight(0xfff0d1, 4.4, 20, Math.PI / 5.2, 0.55, 1.4);
flashlight.castShadow = true;
flashlight.shadow.mapSize.set(1024, 1024);
const flashlightTarget = new THREE.Object3D();
scene.add(flashlight);
scene.add(flashlightTarget);
flashlight.target = flashlightTarget;

// Build 3D World
const world = buildWorld(scene);

// =========================================================
// HUD & UI HELPERS
// =========================================================
const hudEl = document.getElementById('hud');
const titleScreen = document.getElementById('title-screen');
const pauseOverlay = document.getElementById('pause-overlay');
const journalModal = document.getElementById('journal-modal');
const endingScreen = document.getElementById('ending-screen');
const crosshairEl = document.getElementById('crosshair');
const interactPromptEl = document.getElementById('interact-prompt');
const dialogueBox = document.getElementById('dialogue-box');
const dialoguePortrait = document.getElementById('dialogue-portrait');
const dialogueSpeaker = document.getElementById('dialogue-speaker');
const dialogueText = document.getElementById('dialogue-text');
const dreadVignette = document.getElementById('dread-vignette');
const uvTint = document.getElementById('uv-screen-tint');
const lightningFlash = document.getElementById('lightning-flash');
const roomIndicator = document.getElementById('room-indicator');

function getPortraitForSpeaker(speaker) {
  const s = speaker.toLowerCase();
  if (s.includes('trang')) return 'assets/characters/be_trang.jpg';
  if (s.includes('đăng')) return 'assets/characters/anh_dang.jpg';
  if (s.includes('toàn')) return 'assets/characters/me_toan.jpg';
  return 'assets/characters/bo_son.jpg';
}

let dialogueTimer = null;
function showDialogue(speaker, text, duration = 6200, voiceId = null, filterMode = 'normal') {
  dialoguePortrait.src = getPortraitForSpeaker(speaker);
  dialogueSpeaker.textContent = speaker;
  dialogueText.textContent = text;
  dialogueBox.classList.remove('hidden');
  sound.playVoiceClip(voiceId, filterMode, speaker, text);
  clearTimeout(dialogueTimer);
  dialogueTimer = setTimeout(() => {
    dialogueBox.classList.add('hidden');
  }, duration);
}

function addClue(id, title, text) {
  if (state.clues.some((c) => c.id === id)) return;
  state.clues.push({ id, title, text });
}

function addItem(id, name, desc) {
  if (state.inventory.some((i) => i.id === id)) return;
  state.inventory.push({ id, name, desc });
  document.getElementById('inv-count').textContent = state.inventory.length;
}

function hasItem(id) {
  return state.inventory.some((i) => i.id === id);
}

function updateHUD() {
  const lightPill = document.getElementById('pill-light');
  lightPill.innerHTML = `Đèn Pin [F]: <strong class="${state.flashlightOn ? 'ok' : 'warn'}">${state.flashlightOn ? 'BẬT' : 'TẮT'}</strong>`;

  const modePill = document.getElementById('pill-mode');
  modePill.innerHTML = `Chế độ [Q]: <strong class="${state.uvMode ? 'uv' : ''}">${state.uvMode ? 'TIA UV CỰC TÍM' : 'ÁNH SÁNG THƯỜNG'}</strong>`;

  const powerPill = document.getElementById('pill-power');
  powerPill.innerHTML = `Điện nhà: <strong class="${state.powerOn ? 'ok' : 'warn'}">${state.powerOn ? 'ĐÃ CÓ ĐIỆN' : 'MẤT ĐIỆN'}</strong>`;

  const voicePill = document.getElementById('pill-voice');
  if (voicePill) {
    voicePill.innerHTML = `Giọng nói [V]: <strong class="${sound.voiceEnabled ? 'ok' : 'warn'}">${sound.voiceEnabled ? 'BẬT' : 'TẮT'}</strong>`;
  }

  document.getElementById('truth-count').textContent = state.truthIds.size;

  ['trang', 'dang', 'toan'].forEach((k) => {
    const badge = document.getElementById(`badge-${k}`);
    const st = document.getElementById(`status-${k}`);
    if (state.rescued[k]) {
      badge.classList.remove('trapped');
      badge.classList.add('rescued');
      st.textContent = 'Đã cứu';
    } else {
      badge.classList.add('trapped');
      badge.classList.remove('rescued');
      st.textContent = 'Đang mắc kẹt';
    }
  });

  const objEl = document.getElementById('objective-text');
  const savedCount = Object.values(state.rescued).filter(Boolean).length;
  if (savedCount === 3) {
    objEl.textContent = 'Cả gia đình đã đoàn tụ! Tiến ra Cửa Chính ở Sảnh Chính để thoát khỏi ngôi nhà.';
  } else if (!state.rescued.trang) {
    objEl.textContent = 'Giải cứu Trang: Soi Đèn UV [Q] lên Tranh Gia Đình (hoặc nhập sinh nhật Trang) & tìm Dây Cót ở Khu Bếp.';
  } else if (!state.rescued.dang) {
    objEl.textContent = state.powerOn
      ? 'Giải cứu Đăng: Nhập ngày sinh Đăng & chỉnh Đồng Hồ (00:15) tại cửa phòng Đông-Bắc.'
      : 'Giải cứu Đăng: Xuống Khu Bếp bật 5 công tắc trên Bảng Cầu Dao Tổng.';
  } else {
    objEl.textContent = 'Giải cứu Mẹ Toàn: Mở cửa Phòng Thờ phía Bắc bằng Chìa Khóa Cổ & xếp 4 Kỷ Vật.';
  }

  // Update flashlight appearance
  flashlight.visible = state.flashlightOn;
  if (state.uvMode) {
    flashlight.color.setHex(0x9b66ff);
    flashlight.intensity = 3.6;
    flashlight.distance = 13.5;
    uvTint.classList.toggle('active', state.flashlightOn);
  } else {
    flashlight.color.setHex(0xfff0d1);
    flashlight.intensity = 4.4;
    flashlight.distance = 20;
    uvTint.classList.remove('active');
  }
  sound.setUVHum(state.started && !state.activeModal && state.flashlightOn && state.uvMode);
  if (touchUvBtn) touchUvBtn.classList.toggle('active', state.uvMode);
  if (touchLightBtn) touchLightBtn.classList.toggle('active', state.flashlightOn);
  if (touchVoiceBtn) touchVoiceBtn.classList.toggle('active', sound.voiceEnabled);
  syncTouchControlsVisibility();
}

// =========================================================
// POINTER LOCK & INPUT
// =========================================================
const keys = {};

const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
document.body.classList.toggle('is-touch', isTouchDevice);
const touchControlsEl = document.getElementById('touch-controls');
const touchLightBtn = document.getElementById('touch-light');
const touchUvBtn = document.getElementById('touch-uv');
const touchVoiceBtn = document.getElementById('touch-voice');
const touchMapBtn = document.getElementById('touch-map');
const joyInput = { x: 0, y: 0 };
const tapRaycaster = new THREE.Raycaster();
const visitedRooms = new Set(['Sảnh Chính']);

function requestLock() {
  if (state.activeModal || state.gameEnded) return;
  if (isTouchDevice) return;
  renderer.domElement.requestPointerLock?.();
}

function syncTouchControlsVisibility() {
  if (!touchControlsEl) return;
  const show = isTouchDevice && state.started && !state.activeModal && !state.gameEnded;
  touchControlsEl.classList.toggle('hidden', !show);
}

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  if (!locked && state.started && !state.activeModal && !state.gameEnded) {
    pauseOverlay.classList.remove('hidden');
  } else {
    pauseOverlay.classList.add('hidden');
  }
});

document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== renderer.domElement) return;
  if (state.activeModal || state.gameEnded) return;
  const sens = 0.0021;
  player.yaw -= e.movementX * sens;
  player.pitch -= e.movementY * sens;
  player.pitch = Math.max(-Math.PI * 0.44, Math.min(Math.PI * 0.44, player.pitch));
});

window.addEventListener('keydown', (e) => {
  const code = e.code;
  keys[code] = true;

  if (!state.started || state.gameEnded) return;

  if (code === 'Tab' || code === 'KeyI') {
    e.preventDefault();
    if (state.activeModal === 'journal') {
      closeJournal();
    } else if (!state.activeModal) {
      openJournal();
    }
    return;
  }

  if (code === 'Escape') {
    if (state.activeModal === 'journal') closeJournal();
    if (state.activeModal === 'puzzle') {
      closePuzzleUI(false);
    }
    return;
  }

  if (state.activeModal) return;

  if (code === 'KeyF') {
    state.flashlightOn = !state.flashlightOn;
    sound.playClick(state.flashlightOn ? 780 : 480);
    updateHUD();
  } else if (code === 'KeyQ') {
    state.uvMode = !state.uvMode;
    sound.playClick(state.uvMode ? 940 : 620);
    updateHUD();
  } else if (code === 'KeyV') {
    sound.voiceEnabled = !sound.voiceEnabled;
    if (!sound.voiceEnabled) sound.stopSpeak();
    sound.playClick(sound.voiceEnabled ? 760 : 440);
    updateHUD();
  } else if (code === 'KeyE') {
    triggerInteract();
  } else if (code === 'Space') {
    dialogueBox.classList.add('hidden');
    sound.stopSpeak();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

renderer.domElement.addEventListener('mousedown', (e) => {
  if (isTouchDevice) return;
  if (!state.started || state.activeModal || state.gameEnded) return;
  if (document.pointerLockElement !== renderer.domElement) {
    requestLock();
  } else if (e.button === 0) {
    triggerInteract();
  }
});

// Touch Controls: Invisible Floating Left-Thumb Move + Right-Drag Look + Tap-Anywhere-On-3D-Object
(function setupTouchControls() {
  const moveZone = document.getElementById('touch-move-zone');
  const lookZone = document.getElementById('touch-look-zone');
  const joyFloat = document.getElementById('joystick-float');
  const joyStick = document.getElementById('joystick-stick');

  let joyTouchId = null;
  let joyOriginX = 0;
  let joyOriginY = 0;
  let joyStartTime = 0;
  let joyMoved = false;

  let lookTouchId = null;
  let lookStartX = 0;
  let lookStartY = 0;
  let lookLastX = 0;
  let lookLastY = 0;
  let lookStartTime = 0;
  let lookMoved = false;
  const maxR = 42;

  if (moveZone) {
    moveZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (joyTouchId === null && e.changedTouches.length > 0) {
        const t = e.changedTouches[0];
        joyTouchId = t.identifier;
        joyOriginX = t.clientX;
        joyOriginY = t.clientY;
        joyStartTime = performance.now();
        joyMoved = false;
        if (joyFloat) {
          joyFloat.style.left = `${t.clientX}px`;
          joyFloat.style.top = `${t.clientY}px`;
          joyFloat.classList.remove('hidden');
        }
        if (joyStick) joyStick.style.transform = 'translate(0px, 0px)';
      }
    }, { passive: false });

    moveZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier !== joyTouchId) continue;
        let dx = t.clientX - joyOriginX;
        let dy = t.clientY - joyOriginY;
        const dist = Math.hypot(dx, dy);
        if (dist > 10) joyMoved = true;
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        if (joyStick) joyStick.style.transform = `translate(${dx}px, ${dy}px)`;
        joyInput.x = dx / maxR;
        joyInput.y = dy / maxR;
      }
    }, { passive: false });

    const endMove = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== joyTouchId) continue;
        const tapDur = performance.now() - joyStartTime;
        if (!joyMoved && tapDur < 280) {
          interactAtScreenPoint(t.clientX, t.clientY);
        }
        joyTouchId = null;
        joyInput.x = 0;
        joyInput.y = 0;
        if (joyFloat) joyFloat.classList.add('hidden');
        if (joyStick) joyStick.style.transform = 'translate(0px, 0px)';
      }
    };
    moveZone.addEventListener('touchend', endMove);
    moveZone.addEventListener('touchcancel', endMove);
  }

  if (lookZone) {
    lookZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (lookTouchId === null && e.changedTouches.length > 0) {
        const t = e.changedTouches[0];
        lookTouchId = t.identifier;
        lookStartX = lookLastX = t.clientX;
        lookStartY = lookLastY = t.clientY;
        lookStartTime = performance.now();
        lookMoved = false;
      }
    }, { passive: false });

    lookZone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier !== lookTouchId) continue;
        const dx = t.clientX - lookLastX;
        const dy = t.clientY - lookLastY;
        if (Math.hypot(t.clientX - lookStartX, t.clientY - lookStartY) > 12) {
          lookMoved = true;
        }
        lookLastX = t.clientX;
        lookLastY = t.clientY;
        player.yaw -= dx * 0.0052;
        player.pitch -= dy * 0.0045;
        player.pitch = Math.max(-Math.PI * 0.44, Math.min(Math.PI * 0.44, player.pitch));
      }
    }, { passive: false });

    const endLook = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== lookTouchId) continue;
        const tapDur = performance.now() - lookStartTime;
        if (!lookMoved && tapDur < 280) {
          interactAtScreenPoint(t.clientX, t.clientY);
        }
        lookTouchId = null;
      }
    };
    lookZone.addEventListener('touchend', endLook);
    lookZone.addEventListener('touchcancel', endLook);
  }

  if (touchLightBtn) {
    touchLightBtn.onclick = () => {
      state.flashlightOn = !state.flashlightOn;
      sound.playClick(state.flashlightOn ? 780 : 480);
      updateHUD();
    };
  }
  if (touchUvBtn) {
    touchUvBtn.onclick = () => {
      state.uvMode = !state.uvMode;
      sound.playClick(state.uvMode ? 940 : 620);
      updateHUD();
    };
  }
  if (touchVoiceBtn) {
    touchVoiceBtn.onclick = () => {
      sound.voiceEnabled = !sound.voiceEnabled;
      if (!sound.voiceEnabled) sound.stopSpeak();
      sound.playClick(sound.voiceEnabled ? 760 : 440);
      updateHUD();
    };
  }
  if (touchMapBtn) {
    touchMapBtn.onclick = () => {
      if (!state.activeModal) openJournal();
    };
  }
  interactPromptEl.onclick = () => triggerInteract();
  dialogueBox.onclick = () => {
    dialogueBox.classList.add('hidden');
    sound.stopSpeak();
  };
})();

// =========================================================
// JOURNAL & MINIMAP
// =========================================================
function openJournal() {
  sound.playPaperRustle();
  state.activeModal = 'journal';
  document.exitPointerLock?.();
  renderJournalData();
  journalModal.classList.remove('hidden');
  updateHUD();
}

function closeJournal() {
  journalModal.classList.add('hidden');
  state.activeModal = null;
  updateHUD();
  requestLock();
}

document.getElementById('btn-close-journal').onclick = closeJournal;
document.getElementById('btn-open-journal-pause').onclick = () => {
  pauseOverlay.classList.add('hidden');
  openJournal();
};

document.querySelectorAll('.j-tab').forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll('.j-tab').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.j-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    if (btn.dataset.tab === 'map') drawMinimap();
  };
});

function renderJournalData() {
  const cluesEl = document.getElementById('clues-list');
  cluesEl.innerHTML = '';
  state.clues.forEach((c) => {
    const div = document.createElement('div');
    div.className = 'clue-card';
    div.innerHTML = `<h4>${c.title}</h4><p>${c.text}</p>`;
    cluesEl.appendChild(div);
  });

  const itemsEl = document.getElementById('items-list');
  itemsEl.innerHTML = '';
  if (state.inventory.length === 0) {
    itemsEl.innerHTML = '<p style="color:#9da3b0;">Túi đồ hiện đang trống.</p>';
  } else {
    state.inventory.forEach((it) => {
      const div = document.createElement('div');
      div.className = 'item-card';
      div.innerHTML = `<h4>${it.name}</h4><p>${it.desc}</p>`;
      itemsEl.appendChild(div);
    });
  }

  const charsEl = document.getElementById('characters-list');
  if (charsEl) {
    const profiles = [
      {
        img: 'assets/characters/bo_son.jpg',
        name: 'Bố Sơn',
        status: 'Đang đi tìm gia đình',
        desc: 'Người cha mặc áo sơ mi xanh, luôn che chở cho cả nhà giữa đêm bão 00:15.',
      },
      {
        img: 'assets/characters/me_toan.jpg',
        name: 'Mẹ Toàn',
        status: state.rescued.toan ? 'Đã giải cứu' : 'Mắc kẹt tại Phòng Thờ',
        desc: 'Người mẹ dịu dàng giữ ký ức gia đình qua Đài Radio 89.4 MHz và 4 Kỷ Vật trên Bàn Thờ.',
      },
      {
        img: 'assets/characters/anh_dang.jpg',
        name: 'Anh Đăng',
        status: state.rescued.dang ? 'Đã giải cứu' : 'Mắc kẹt tại Phòng Thiên Văn',
        desc: 'Con trai thông minh thích thiên văn & cơ khí, giữ Chìa Khóa Đồng Cổ của Phòng Thờ.',
      },
      {
        img: 'assets/characters/be_trang.jpg',
        name: 'Bé Trang',
        status: state.rescued.trang ? 'Đã giải cứu' : 'Mắc kẹt trong tủ Phòng Tranh',
        desc: 'Con gái út thích vẽ tranh và hộp nhạc ru ngủ. Bức tranh của bé giấu mật mã cửa.',
      },
    ];
    charsEl.innerHTML = '';
    profiles.forEach((p) => {
      const card = document.createElement('div');
      card.className = 'char-bio-card';
      card.innerHTML = `
        <img src="${p.img}" alt="${p.name}" />
        <div>
          <h4>${p.name}</h4>
          <p style="color:#f2b866;font-weight:600;margin-bottom:4px;">${p.status}</p>
          <p>${p.desc}</p>
        </div>
      `;
      charsEl.appendChild(card);
    });
  }
  drawMinimap();
}

function drawMinimap() {
  const canvas = document.getElementById('minimap-canvas');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Map world X: [-14, 14] -> canvas, Z: [-19, 11] -> canvas
  const toCX = (x) => ((x + 14.5) / 29) * canvas.width;
  const toCY = (z) => ((z + 19) / 30) * canvas.height;

  const rooms = [
    { name: 'Sảnh Chính', x1: -4, z1: 2, x2: 4, z2: 10, fill: '#1b2232' },
    { name: 'Khu Bếp & Cầu Dao', x1: -13, z1: -2, x2: -4, z2: 9, fill: '#172324' },
    { name: 'Phòng Bé Trang', x1: 4, z1: 1, x2: 13, z2: 10, fill: '#2a1d26' },
    { name: 'Hành Lang', x1: -2, z1: -10, x2: 2, z2: 2, fill: '#161b26' },
    { name: 'Phòng Anh Đăng', x1: 2, z1: -10, x2: 13, z2: -1, fill: '#182430' },
    { name: 'Phòng Thờ', x1: -9, z1: -18, x2: -2, z2: -10, fill: '#291a16' },
    { name: 'Phòng Mẹ Toàn', x1: -2, z1: -18, x2: 7, z2: -10, fill: '#261822' },
  ];

  rooms.forEach((r) => {
    const x = toCX(r.x1);
    const y = toCY(r.z1);
    const w = toCX(r.x2) - x;
    const h = toCY(r.z2) - y;
    ctx.fillStyle = r.fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#6f7991';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = '#d8dee9';
    ctx.font = 'bold 11px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(r.name, x + w / 2, y + h / 2);
  });

  // Markers
  const mark = (wx, wz, color, label) => {
    const mx = toCX(wx);
    const my = toCY(wz);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mx, my, 6, 0, Math.PI * 2);
    ctx.fill();
    if (label) {
      ctx.fillStyle = '#fff';
      ctx.font = '10px Segoe UI';
      ctx.fillText(label, mx, my - 10);
    }
  };

  mark(-12.5, 1.5, state.powerOn ? '#58d68d' : '#f2b866', 'Cầu Dao');
  mark(4, 5, state.trangDoorUnlocked ? '#58d68d' : '#e74c3c', 'Cửa Trang');
  mark(2, -6, state.dangDoorUnlocked ? '#58d68d' : '#e74c3c', 'Cửa Đăng');
  mark(0, -10, state.masterDoorUnlocked ? '#58d68d' : '#e74c3c', 'Cửa Thờ');
  mark(10.6, 6.2, state.rescued.trang ? '#58d68d' : '#e74c3c', 'Trang');
  mark(9.8, -5.5, state.rescued.dang ? '#58d68d' : '#e74c3c', 'Đăng');
  mark(5.6, -15.8, state.rescued.toan ? '#58d68d' : '#e74c3c', 'Toàn');

  // Player dot + facing
  const px = toCX(player.pos.x);
  const py = toCY(player.pos.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(-player.yaw);
  ctx.fillStyle = '#5dade2';
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 7);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// =========================================================
// INTERACTION SYSTEM
// =========================================================
let currentTarget = null;

function findBestTarget() {
  const camDir = new THREE.Vector3();
  camera.getWorldDirection(camDir);
  let best = null;
  let bestScore = Infinity;

  for (const item of world.interactables) {
    if (item.enabled === false) continue;
    const dist = player.pos.distanceTo(item.worldPos);
    if (dist > item.range) continue;

    const toObj = item.worldPos.clone().sub(player.pos).normalize();
    const dot = camDir.dot(toObj);
    if (dot < 0.72) continue;

    const score = dist * (1.5 - dot);
    if (score < bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return best;
}

function openModalForPuzzle(fn) {
  state.activeModal = 'puzzle';
  document.exitPointerLock?.();
  updateHUD();
  fn();
  setPuzzleCloseHandler(() => {
    state.activeModal = null;
    updateHUD();
    requestLock();
  });
}

document.getElementById('btn-close-puzzle').onclick = () => {
  closePuzzleUI(false);
};

function moveNpcToFoyer(npcKey, fx, fz) {
  const npc = world.npcs[npcKey];
  if (!npc) return;
  npc.group.visible = true;
  npc.group.position.set(fx, 0, fz);
  npc.group.lookAt(0, 0, 10);
}

function interactAtScreenPoint(clientX, clientY) {
  if (!state.started || state.activeModal || state.gameEnded) return;
  const ndc = new THREE.Vector2(
    (clientX / window.innerWidth) * 2 - 1,
    -(clientY / window.innerHeight) * 2 + 1
  );
  tapRaycaster.setFromCamera(ndc, camera);
  const ray = tapRaycaster.ray;

  // 1. Direct mesh intersection against active interactables
  const activeItems = world.interactables.filter((i) => i.enabled !== false && i.mesh);
  const hits = tapRaycaster.intersectObjects(activeItems.map((i) => i.mesh), true);
  let tappedItem = null;
  if (hits.length > 0) {
    const hitObj = hits[0].object;
    tappedItem = activeItems.find((item) => {
      let cur = hitObj;
      while (cur) {
        if (cur === item.mesh) return true;
        cur = cur.parent;
      }
      return false;
    }) || null;
  }

  // 2. Generous finger-radius fallback along the tap ray
  if (!tappedItem) {
    let bestRayDist = Infinity;
    for (const item of activeItems) {
      const distPlayer = player.pos.distanceTo(item.worldPos);
      if (distPlayer > item.range + 2.5) continue;
      const toItem = item.worldPos.clone().sub(camera.position);
      if (toItem.dot(ray.direction) <= 0) continue;
      const rayDistSq = ray.distanceSqToPoint(item.worldPos);
      const hitRadius = item.type === 'door' || item.type === 'inspect' || item.type === 'npc_wardrobe' ? 1.05 : 0.68;
      if (rayDistSq <= hitRadius * hitRadius && distPlayer < bestRayDist) {
        bestRayDist = distPlayer;
        tappedItem = item;
      }
    }
  }

  if (tappedItem) {
    const dist = player.pos.distanceTo(tappedItem.worldPos);
    if (dist <= tappedItem.range + 0.9) {
      triggerInteract(tappedItem);
    } else {
      sound.playClick(360);
      interactPromptEl.textContent = 'Tiến lại gần hơn để chạm vào...';
      interactPromptEl.classList.remove('hidden');
    }
  } else if (currentTarget) {
    // Tapping near center crosshair triggers active target
    const distCenter = Math.hypot(clientX - window.innerWidth / 2, clientY - window.innerHeight / 2);
    if (distCenter < 95) triggerInteract(currentTarget);
  }
}

function triggerInteract(targetItem = currentTarget) {
  if (!targetItem) return;
  const id = targetItem.id;

  if (id === 'door_kitchen') {
    sound.playDoorCreak();
    world.doors.door_kitchen.open();
    showDialogue('Bố Sơn', 'Cửa Khu Bếp kẽo kẹt mở ra. Cần tìm bảng cầu dao và bất cứ thứ gì giúp ích được cho bọn trẻ.', 6200, 'son_door_kitchen');
    return;
  }

  if (id === 'door_trang') {
    if (state.trangDoorUnlocked) {
      sound.playDoorCreak();
      world.doors.door_trang.open();
      return;
    }
    openModalForPuzzle(() => {
      showTrangDoorPuzzle(() => {
        state.trangDoorUnlocked = true;
        sound.playDoorCreak();
        world.doors.door_trang.open();
        currentTarget && (currentTarget.label = '[E] Cửa Phòng Bé Trang (Đã mở)');
        targetItem.label = '[E] Cửa Phòng Bé Trang (Đã mở)';
        showDialogue('Bé Trang (từ bên trong)', 'Bố ơi!! Bố giải được mã rồi! Con đang trốn trong tủ gỗ nhưng nó bị kẹt hộp nhạc rồi...', 6500, 'trang_door_open');
        updateHUD();
      });
    });
    return;
  }

  if (id === 'door_dang') {
    if (state.dangDoorUnlocked) {
      sound.playDoorCreak();
      world.doors.door_dang.open();
      return;
    }
    openModalForPuzzle(() => {
      showDangDoorPuzzle(state.powerOn, () => {
        state.dangDoorUnlocked = true;
        sound.playDoorCreak();
        world.doors.door_dang.open();
        targetItem.label = '[E] Cửa Phòng Anh Đăng (Đã mở)';
        showDialogue('Anh Đăng', 'Bố! Bố vào đây đi! Con tưởng cả nhà kẹt trong này mãi mãi rồi...', 6200, 'dang_door_open');
        updateHUD();
      });
    });
    return;
  }

  if (id === 'door_master') {
    if (state.masterDoorUnlocked) {
      sound.playDoorCreak();
      world.doors.door_master.open();
      return;
    }
    if (hasItem('brass_key')) {
      sound.playUnlock();
      setTimeout(() => sound.playDoorCreak(), 250);
      state.masterDoorUnlocked = true;
      world.doors.door_master.open();
      targetItem.label = '[E] Cửa Phòng Thờ & Mẹ Toàn (Đã mở)';
      showDialogue('Bố Sơn', 'Chìa khóa đồng cổ vừa khít! Mẹ Toàn đang ở bên trong... Mùi hương trầm nồng quá.', 6200, 'son_door_master_open');
      updateHUD();
    } else {
      sound.playDoorLockedRattle();
      showDialogue('Bố Sơn', 'Cửa Phòng Thờ khóa chặt bằng ổ đồng cổ. Có lẽ Anh Đăng hoặc các phòng kia giữ chìa khóa.', 6200, 'son_door_master_locked');
    }
    return;
  }

  if (id === 'door_exit') {
    const allSaved = state.rescued.trang && state.rescued.dang && state.rescued.toan;
    if (!allSaved) {
      sound.playDoorLockedRattle();
      showDialogue('Bố Sơn', 'Mình không thể bỏ mặc Toàn, Đăng và Trang lại đây được! Phải cứu đủ cả 3 người trước.', 6200, 'son_exit_locked');
      return;
    }
    sound.playDoorCreak();
    openEndingChoice();
    return;
  }

  // PUZZLES
  if (id === 'puzzle_breaker') {
    openModalForPuzzle(() => {
      showCircuitBreakerPuzzle(state.powerOn, () => {
        state.powerOn = true;
        sound.playPowerRestore();
        world.breakerLed.material.color.setHex(0x58d68d);
        world.dangBulb.baseIntensity = 0.85;
        world.corridorBulb.baseIntensity = 0.6;
        addClue('power', 'Đã khôi phục nguồn điện', 'Cầu dao đã bật sáng. Hành lang phía Bắc và bảng khóa phòng Anh Đăng đã có điện.');
        showDialogue('Bố Sơn', 'Điện đã lên! Bây giờ mình có thể kiểm tra khóa điện tử phòng Anh Đăng ngoài hành lang.', 6200, 'son_power_on');
        updateHUD();
      });
    });
    return;
  }

  if (id === 'puzzle_musicbox') {
    if (state.musicBoxSolved) {
      showDialogue('Bố Sơn', 'Hộp nhạc vẫn vang lên giai điệu bài hát ru dịu dàng của Toàn.', 5200, 'son_musicbox_playing');
      return;
    }
    openModalForPuzzle(() => {
      showMusicBoxPuzzle(hasItem('wind_key'), () => {
        state.musicBoxSolved = true;
        sound.playDoorCreak();
        world.npcs.trang.group.visible = true;
        const talkTrang = world.interactables.find((i) => i.id === 'talk_trang');
        if (talkTrang) talkTrang.enabled = true;
        const wardrobe = world.interactables.find((i) => i.id === 'wardrobe_trang');
        if (wardrobe) wardrobe.enabled = false;
        showDialogue('Bé Trang', 'Huhu bố Sơn ơi!! Tủ mở rồi! Con ở đây nè bố!', 5800, 'trang_musicbox_open');
      });
    });
    return;
  }

  if (id === 'puzzle_radio') {
    openModalForPuzzle(() => {
      showRadioPuzzle(() => {
        state.radioTuned = true;
        addClue('radio', 'Tần số 89.4 MHz — Lời nhắn Mẹ Toàn', 'Mẹ Toàn nhắn hãy xếp 4 kỷ vật trên Bàn Thờ theo trình tự: 01/10/1980 (Mẹ Toàn) → 09/08/2005 (Trang) → 20/09/2005 (Đăng) → 2026 (Đêm Bão) và nhập mật mã 011080.');
      });
    });
    return;
  }

  if (id === 'puzzle_altar') {
    openModalForPuzzle(() => {
      showAltarPuzzle(state.altarSolved, () => {
        state.altarSolved = true;
        sound.playGlassShatter();
        world.glassBarrier.visible = false;
        world.glassCol.active = false;
        const barrierInt = world.interactables.find((i) => i.id === 'sanctuary_toan');
        if (barrierInt) barrierInt.enabled = false;
        const talkToan = world.interactables.find((i) => i.id === 'talk_toan');
        if (talkToan) talkToan.enabled = true;
        showDialogue('Mẹ Toàn', 'Anh Sơn... Vách kính tan rồi! Em ở ngay phòng bên cạnh!', 5800, 'toan_glass_shatter');
      });
    });
    return;
  }

  // NPCs & CONTAINERS
  if (id === 'wardrobe_trang') {
    sound.playWoodKnock(3);
    showDialogue('Bé Trang (trong tủ)', 'Bố ơi, chốt tủ nối với chiếc Hộp Nhạc trên bàn kia... Con nghe tiếng bố mà không đẩy ra được!', 6200, 'trang_wardrobe_locked');
    return;
  }

  if (id === 'sanctuary_toan') {
    sound.playClick(320);
    showDialogue('Mẹ Toàn', 'Vách kính này gắn liền với 4 Kỷ Vật trên Bàn Thờ phía Tây... Anh hãy nghe Đài Radio và xếp lại ký ức của nhà mình.', 6500, 'toan_barrier');
    return;
  }

  if (id === 'talk_trang') {
    if (!state.rescued.trang) {
      sound.playUnlock();
      state.rescued.trang = true;
      targetItem.enabled = false;
      moveNpcToFoyer('trang', -1.1, 8.8);
      addClue('trang_saved', 'Đã cứu Bé Trang', 'Trang đã ra Sảnh Chính đợi bố. Con bé nhắc anh Đăng bị kẹt sau cánh cửa cần nguồn điện từ Bếp và đồng hồ 00:15.');
      showDialogue('Bé Trang', 'Con nhớ bố quá! Con sẽ chạy ra Sảnh Chính đứng đợi cạnh cửa trước. Bố nhớ cứu anh Đăng và mẹ Toàn nhé!', 7200, 'trang_rescued');
      updateHUD();
    }
    return;
  }

  if (id === 'talk_dang') {
    if (!state.rescued.dang) {
      sound.playUnlock();
      state.rescued.dang = true;
      targetItem.enabled = false;
      addItem('brass_key', 'Chìa Khóa Đồng Cổ', 'Chìa khóa mở cửa Phòng Thờ & Phòng Ngủ của Mẹ Toàn ở cuối hành lang Bắc.');
      moveNpcToFoyer('dang', 1.1, 8.8);
      addClue('dang_saved', 'Đã cứu Anh Đăng', 'Đăng trao cho bố Chìa Khóa Đồng Cổ mở Phòng Thờ và nhắc dùng đèn UV [Q] đọc tần số Radio trên tường phòng cậu ấy.');
      showDialogue('Anh Đăng', 'Bố giỏi quá! Con cầm được Chìa Khóa Đồng Cổ của Phòng Thờ đây. Bố dùng đèn UV soi tường phòng con để lấy tần số Radio cứu mẹ Toàn, con ra Sảnh với em Trang trước!', 8200, 'dang_rescued');
      updateHUD();
    }
    return;
  }

  if (id === 'talk_toan') {
    if (!state.rescued.toan) {
      sound.playUnlock();
      state.rescued.toan = true;
      targetItem.enabled = false;
      moveNpcToFoyer('toan', 0, 8.4);
      addClue('toan_saved', 'Đã cứu Mẹ Toàn', 'Cả gia đình đã đoàn tụ ở Sảnh Chính! Hãy quay lại Cửa Chính Thoát Hiểm.');
      showDialogue('Mẹ Toàn', 'Anh Sơn... cuối cùng anh cũng tìm thấy em. Trang và Đăng đang đợi ngoài Sảnh. Hãy đưa cả nhà ra khỏi cơn ác mộng này đi anh!', 7800, 'toan_rescued');
      updateHUD();
    }
    return;
  }

  // PICKUPS
  if (id === 'item_windkey') {
    sound.playUnlock();
    targetItem.mesh.visible = false;
    targetItem.enabled = false;
    addItem('wind_key', 'Dây Cót Hộp Nhạc Bằng Đồng', 'Dùng để lên dây cót cho Hộp Nhạc trong phòng Bé Trang.');
    showDialogue('Bố Sơn', 'Nhặt được Dây Cót Hộp Nhạc! Thứ này chắc chắn thuộc về phòng Bé Trang.', 5600, 'son_windkey');
    updateHUD();
    return;
  }

  if (id === 'truth_1') {
    sound.playPaperRustle();
    targetItem.mesh.visible = false;
    targetItem.enabled = false;
    state.truthIds.add('truth_1');
    addClue('t1', 'Mảnh Sự Thật #1: Hóa đơn & Lịch', 'Ngày 29/12/2026 — Hóa đơn sửa phanh xe bị bỏ dở. Sơn đã cố lái xe chở cả nhà về quê giữa đêm mưa bão dù kiệt sức.');
    showDialogue('Bố Sơn', 'Tờ lịch ngày 29/12... "Xe chưa kịp thay má phanh, nhưng trời bão quá rồi..." Sao tay mình lại run thế này?', 7200, 'son_truth_1');
    updateHUD();
    return;
  }

  if (id === 'truth_2') {
    sound.playPaperRustle();
    targetItem.mesh.visible = false;
    targetItem.enabled = false;
    state.truthIds.add('truth_2');
    addClue('t2', 'Mảnh Sự Thật #2: Bức vẽ của Trang', 'Bức tranh vẽ chiếc xe lao khỏi dải phân cách lúc 00:15, xung quanh có ánh đèn cấp cứu đỏ xanh.');
    showDialogue('Bố Sơn', 'Bức vẽ này... Không phải quái vật. Đó là ánh đèn xe cấp cứu lúc 00:15 đêm bão...', 6400, 'son_truth_2');
    updateHUD();
    return;
  }

  if (id === 'truth_3') {
    sound.playPaperRustle();
    targetItem.mesh.visible = false;
    targetItem.enabled = false;
    state.truthIds.add('truth_3');
    addClue('t3', 'Mảnh Sự Thật #3: Bản tin tai nạn', 'Vụ tai nạn lúc 00:15: Người cha tên Sơn hôn mê sâu, còn vợ Toàn và hai con Đăng, Trang đã bình an ở phòng hồi sức, đang gọi anh tỉnh lại.');
    showDialogue('Bố Sơn', 'Trời ơi... Toàn, Đăng và Trang đang gọi mình ở ngoài thế giới thực... Ngôi nhà tối này là nỗi ân hận giam cầm chính mình!', 7800, 'son_truth_3');
    updateHUD();
    return;
  }

  // INSPECT PROPS
  if (id === 'painting_family') {
    sound.playClick(550);
    const isUV = state.uvMode && state.flashlightOn;
    showDialogue(
      'Bố Sơn',
      isUV
        ? 'Dưới tia UV, ngày sinh cả nhà hiện rõ: Mẹ Toàn 01/10/1980 • Trang 09/08/2005 • Đăng 20/09/2005! Mã cửa phòng Trang là 090805!'
        : 'Bức tranh gia đình vẽ 4 người. Trên góc có chữ mờ: "Bật Đèn UV [Q] để thấy ngày sinh bí mật".',
      7500,
      isUV ? 'son_painting_uv' : 'son_painting_normal'
    );
    return;
  }

  if (id === 'mirror_truth') {
    sound.playStinger();
    state.dreadBoost = 2.5;
    showDialogue('Gương Ký Ức', 'Trong gương không phản chiếu ngôi nhà... mà là ánh đèn bệnh viện mờ ảo và tiếng máy đo nhịp tim.', 6500, 'doctor_mirror', 'phone');
    return;
  }

  if (id === 'real_family_photo') {
    sound.playUnlock();
    showDialogue('Bố Sơn', 'Bức ảnh cả nhà mình cười rạng rỡ bên nhau... Toàn, Đăng, Trang — bằng mọi giá anh sẽ đưa cả nhà trở về khoảnh khắc này!', 7200, 'son_real_photo');
    return;
  }

  if (id === 'clock_hall') {
    sound.playClick(410);
    addClue('clock', 'Đồng hồ quả lắc dừng ở 00:15', 'Kim đồng hồ hành lang chết đứng ở 00:15 — đúng khoảnh khắc mất điện.');
    showDialogue('Bố Sơn', 'Đồng hồ quả lắc chết đứng ở đúng 00:15. Con số này chắc chắn dùng cho ổ khóa phòng Đăng.', 6200, 'son_clock');
    return;
  }

  if (id === 'phone_hall') {
    sound.playPhonePickup();
    state.events.phoneRinging = false;
    state.events.phoneAnswered = true;
    showDialogue('Đầu dây bên kia (Tiếng máy đo nhịp tim & bác sĩ)', '...Tít... tít... Anh Sơn... vợ và hai cháu đang nắm tay anh... hãy mở cửa bước ra khỏi bóng tối đi...', 7500, 'doctor_phone', 'phone');
    return;
  }
}

// =========================================================
// ENDINGS
// =========================================================
function openEndingChoice() {
  state.activeModal = 'ending';
  document.exitPointerLock?.();
  updateHUD();

  const tag = document.getElementById('ending-tag');
  const title = document.getElementById('ending-title');
  const story = document.getElementById('ending-story');
  const choicesDiv = document.getElementById('ending-choices');
  const actionsDiv = document.getElementById('ending-actions');

  tag.textContent = 'NGƯỠNG CỬA SỰ THẬT';
  title.textContent = 'BƯỚC RA KHỎI NGÔI NHÀ';
  const hasAllTruth = state.truthIds.size >= 3;

  story.innerHTML = `
    <p><strong>Mẹ Toàn</strong>, <strong>Anh Đăng</strong> và <strong>Bé Trang</strong> đứng sát bên cạnh bạn trước cánh cửa lớn. Bên ngoài, tiếng mưa bão dần ngớt, nhưng khe cửa tỏa ra ánh sáng trắng xóa lạ lùng.</p>
    <p>Bạn đã thu thập được <strong>${state.truthIds.size}/3 Mảnh Sự Thật</strong> về đêm 00:15.</p>
  `;

  choicesDiv.innerHTML = '';
  choicesDiv.classList.remove('hidden');
  actionsDiv.classList.add('hidden');

  const btnTrue = document.createElement('button');
  btnTrue.className = `choice-btn ${hasAllTruth ? '' : 'disabled'}`;
  btnTrue.innerHTML = hasAllTruth
    ? '<strong>[TRUE ENDING] Đối diện sự thật đêm 00:15 — Tha thứ cho bản thân & mở cửa bình minh</strong><br/><small>Mở khóa nhờ thu thập đủ 3/3 Mảnh Sự Thật</small>'
    : '<strong>[BỊ KHÓA — CẦN 3/3 MẢNH SỰ THẬT] Đối diện sự thật đêm 00:15</strong><br/><small>Bạn mới tìm được ' + state.truthIds.size + '/3 Mảnh Sự Thật (kiểm tra Bếp, Phòng Trang, Phòng Đăng)</small>';
  btnTrue.onclick = () => {
    if (!hasAllTruth) {
      sound.playError();
      return;
    }
    showFinalResult(true);
  };

  const btnLoop = document.createElement('button');
  btnLoop.className = 'choice-btn';
  btnLoop.innerHTML = '<strong>Đẩy cửa chạy trốn ngay — Quên đi tất cả ký ức đêm nay</strong><br/><small>Thoát khỏi ngôi nhà mà không nhìn lại quá khứ</small>';
  btnLoop.onclick = () => showFinalResult(false);

  const btnBack = document.createElement('button');
  btnBack.className = 'btn-secondary';
  btnBack.textContent = 'Quay lại tìm thêm Mảnh Sự Thật trong nhà';
  btnBack.onclick = () => {
    endingScreen.classList.add('hidden');
    state.activeModal = null;
    updateHUD();
    requestLock();
  };

  choicesDiv.append(btnTrue, btnLoop, btnBack);
  endingScreen.classList.remove('hidden');
}

function showFinalResult(isTrueEnding) {
  state.gameEnded = true;
  document.getElementById('ending-choices').classList.add('hidden');
  document.getElementById('ending-actions').classList.remove('hidden');

  const tag = document.getElementById('ending-tag');
  const title = document.getElementById('ending-title');
  const story = document.getElementById('ending-story');

  if (isTrueEnding) {
    sound.playUnlock();
    tag.textContent = 'TRUE ENDING (1/2)';
    title.textContent = 'ÁNH BÌNH MINH SAU CƠN BÃO';
    story.innerHTML = `
      <img class="ending-family-photo" src="assets/family_real.jpg" alt="Gia đình Sơn - Toàn - Đăng - Trang" />
      <p>Bố Sơn hít một hơi thật sâu, nắm chặt tay <strong>Mẹ Toàn</strong>, <strong>Đăng</strong> và <strong>Trang</strong>. Anh không còn trốn tránh mặc cảm về tai nạn đêm mưa 00:15 nữa.</p>
      <p>Cánh cửa bật mở trong ánh nắng sớm rực rỡ. Mùi hương trầm và bóng tối ngôi nhà tan biến, nhường chỗ cho tiếng thở phào và nụ cười hạnh phúc khi cả 4 thành viên gia đình đoàn tụ bên nhau.</p>
      <p style="color:#58d68d;"><strong>Chúc mừng! Bố Sơn đã giải cứu trọn vẹn Mẹ Toàn, Đăng và Trang!</strong></p>
    `;
    sound.playVoiceClip('ending_true', 'normal', 'Mẹ Toàn', 'Chúc mừng cả nhà đã vượt qua cơn ác mộng. Bố Sơn, Đăng và Trang đã bình an bên nhau rồi.');
  } else {
    sound.playStinger();
    tag.textContent = 'PSYCHOLOGICAL ENDING (2/2)';
    title.textContent = 'VÒNG LẶP LÚC 00:00';
    story.innerHTML = `
      <p>Bạn đẩy tung cánh cửa chính để chạy trốn khỏi sự thật. Nhưng bên ngoài không hề có con đường nào cả — chỉ là một hành lang tối đen dẫn thẳng trở lại <strong>Sảnh Chính</strong>.</p>
      <p>Tiếng sấm rền vang, ánh đèn vụt tắt, và chiếc đồng hồ quả lắc lại tích tắc quay ngược về đúng <strong>00:00</strong>. Ký ức chưa được tha thứ sẽ mãi giữ bạn ở lại...</p>
      <p style="color:#f2b866;"><em>Gợi ý: Hãy thử tìm đủ 3 Mảnh Sự Thật (ở Khu Bếp, Phòng Bé Trang, Phòng Anh Đăng) để mở khóa True Ending!</em></p>
    `;
    sound.playVoiceClip('ending_loop', 'normal', 'Bố Sơn', 'Không... Cánh cửa lại dẫn về đúng sảnh chính lúc không giờ.');
  }
}

document.getElementById('btn-restart').onclick = () => {
  window.location.reload();
};

// =========================================================
// COLLISION & MOVEMENT
// =========================================================
function resolveCollisions(pos) {
  const r = player.radius;
  for (const c of world.colliders) {
    if (!c.active) continue;
    const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < r * r) {
      const dist = Math.sqrt(distSq) || 0.0001;
      const push = r - dist;
      pos.x += (dx / dist) * push;
      pos.z += (dz / dist) * push;
    }
  }
}

// =========================================================
// MAIN LOOP
// =========================================================
let prevTime = performance.now();
let nextLightning = 14;
let nextAmbientCreak = 11;
let stepAccum = 0;
let heartAccum = 0;
let phoneRingAccum = 0;
let knockAccum = 0;
let clockTickAccum = 0;
let lastRoom = '';

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;
  const elapsed = now / 1000;

  // Flickering lights & dust
  for (const fl of world.flickeringLights) {
    if (fl.flicker) {
      const wave = Math.sin(elapsed * 7.5 + fl.phase) * Math.sin(elapsed * 19.3 + fl.phase);
      fl.light.intensity = fl.baseIntensity * (wave > 0.72 ? 0.15 : 0.85 + Math.random() * 0.25);
    } else {
      fl.light.intensity = fl.baseIntensity;
    }
  }
  world.dustPoints.rotation.y = elapsed * 0.012;

  // Animate wardrobe double doors opening when Trang's music box is solved
  if (world.wardrobeDoorL && world.wardrobeDoorR) {
    const targetL = state.musicBoxSolved ? Math.PI * 0.52 : 0;
    const targetR = state.musicBoxSolved ? -Math.PI * 0.52 : 0;
    world.wardrobeDoorL.rotation.y += (targetL - world.wardrobeDoorL.rotation.y) * Math.min(1, dt * 5);
    world.wardrobeDoorR.rotation.y += (targetR - world.wardrobeDoorR.rotation.y) * Math.min(1, dt * 5);
  }

  // Animate doors opening smoothly
  for (const d of Object.values(world.doors)) {
    d.pivot.rotation.y += (d.targetAngle - d.pivot.rotation.y) * Math.min(1, dt * 6);
  }
  for (const obj of world.animatedObjects) {
    obj.update(elapsed);
  }

  // Lightning & random distant floorboard creaks
  if (state.started && !state.gameEnded) {
    nextLightning -= dt;
    if (nextLightning <= 0) {
      nextLightning = 20 + Math.random() * 18;
      lightningFlash.style.opacity = '0.7';
      setTimeout(() => (lightningFlash.style.opacity = '0'), 140);
      sound.playThunder();
    }

    nextAmbientCreak -= dt;
    if (nextAmbientCreak <= 0) {
      nextAmbientCreak = 14 + Math.random() * 12;
      sound.playFloorCreak(0.65, 0.045);
    }
  }

  // Player Movement
  if (state.started && !state.activeModal && !state.gameEnded) {
    const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const move = new THREE.Vector3();

    if (keys['KeyW'] || keys['ArrowUp']) move.add(forward);
    if (keys['KeyS'] || keys['ArrowDown']) move.sub(forward);
    if (keys['KeyD'] || keys['ArrowRight']) move.add(right);
    if (keys['KeyA'] || keys['ArrowLeft']) move.sub(right);

    if (Math.hypot(joyInput.x, joyInput.y) > 0.12) {
      move.add(forward.clone().multiplyScalar(-joyInput.y));
      move.add(right.clone().multiplyScalar(joyInput.x));
    }

    const joyFast = Math.hypot(joyInput.x, joyInput.y) > 0.78;
    const sprinting = keys['ShiftLeft'] || keys['ShiftRight'] || joyFast;
    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar((sprinting ? player.sprintSpeed : player.walkSpeed) * dt);
      player.pos.x += move.x;
      resolveCollisions(player.pos);
      player.pos.z += move.z;
      resolveCollisions(player.pos);

      player.bobPhase += dt * (sprinting ? 13 : 9);
      stepAccum += dt * (sprinting ? 2.4 : 1.7);
      if (stepAccum >= 1) {
        stepAccum = 0;
        const onWood = player.pos.x >= -4;
        sound.playFootstep(sprinting, onWood);
      }
    }

    // Room indicator + first-visit spoken cue
    const room = world.getRoomName(player.pos.x, player.pos.z);
    if (room !== lastRoom) {
      lastRoom = room;
      roomIndicator.textContent = room;
      if (!visitedRooms.has(room)) {
        visitedRooms.add(room);
        const roomVoiceIds = {
          'Khu Bếp & Cầu Dao': ['son_room_kitchen', 'Đây là khu bếp. Phía tây có bảng cầu dao điện, trên kệ còn có thể có đồ của Trang.'],
          'Phòng Bé Trang': ['son_room_trang', 'Phòng của Trang đây rồi... Nghe như có tiếng gõ từ trong tủ gỗ.'],
          'Hành Lang Chính': ['son_room_corridor', 'Hành lang dài và lạnh quá... Chiếc đồng hồ quả lắc đứng ở không giờ mười lăm.'],
          'Phòng Học Anh Đăng': ['son_room_dang', 'Phòng của Đăng! Bật tia UV xem thằng bé có để lại lời nhắn nào trên tường không.'],
          'Phòng Thờ Gia Tiên': ['son_room_altar', 'Mùi hương trầm từ bàn thờ... Cần sắp xếp bốn kỷ vật theo đúng dòng thời gian.'],
          'Phòng Ngủ Mẹ Toàn': ['son_room_master', 'Mẹ Toàn đang ở phía sau vách kính kia! Trên tủ đầu giường có chiếc đài radio cũ.'],
        };
        if (roomVoiceIds[room]) {
          showDialogue('Bố Sơn', roomVoiceIds[room][1], 5200, roomVoiceIds[room][0]);
        }
      }
    }

    // Scripted Psychological Events
    if (!state.events.shadowTriggered && player.pos.z < -0.5) {
      state.events.shadowTriggered = true;
      world.shadowGroup.visible = true;
      sound.playStinger();
      state.dreadBoost = 2.6;
      showDialogue('Bố Sơn', 'Khoan đã... Có ai đang đứng ở cuối hành lang kia?!', 5200, 'son_shadow_appear');
    }

    if (world.shadowGroup.visible && !state.events.shadowDissolved) {
      const distShadow = player.pos.distanceTo(world.shadowGroup.position);
      if (distShadow < 4.5 || (state.flashlightOn && player.pos.z < -3.5)) {
        state.events.shadowDissolved = true;
        setTimeout(() => {
          world.shadowGroup.visible = false;
        }, 420);
        sound.playClick(200);
        showDialogue('Bố Sơn', 'Nó biến mất ngay khi ánh đèn chạm tới... Nhưng dáng hình ấy giống hệt mình.', 5600, 'son_shadow_vanish');
      }
    }

    if (!state.events.phoneAnswered && !state.events.phoneRinging && state.powerOn && player.pos.z < -4.2) {
      state.events.phoneRinging = true;
      sound.playPhoneRing();
      showDialogue('Bố Sơn', 'Điện thoại bàn đang reo giữa đêm mất điện... Hãy lại gần nhấc máy nghe thử.', 5800, 'son_phone_ring');
    }
    if (state.events.phoneRinging) {
      phoneRingAccum += dt;
      if (phoneRingAccum >= 2.8) {
        phoneRingAccum = 0;
        sound.playPhoneRing();
      }
    }

    // Periodic soft knocks from Trang's wardrobe while in her room
    if (room === 'Phòng Bé Trang' && !state.musicBoxSolved) {
      knockAccum += dt;
      if (knockAccum >= 6.5) {
        knockAccum = 0;
        sound.playWoodKnock(2);
      }
    }

    // Grandfather clock faint tick when walking nearby in corridor
    const distClock = Math.hypot(player.pos.x + 1.3, player.pos.z + 3.5);
    if (distClock < 4.2) {
      clockTickAccum += dt;
      if (clockTickAccum >= 1.0) {
        clockTickAccum = 0;
        sound.playClockTick();
      }
    }

    // Darkness & Dread heartbeat
    if (!state.flashlightOn) {
      state.darkSeconds += dt;
    } else {
      state.darkSeconds = Math.max(0, state.darkSeconds - dt * 2);
    }
    state.dreadBoost = Math.max(0, state.dreadBoost - dt);
    const highDread = state.darkSeconds > 3.5 || state.dreadBoost > 0;
    dreadVignette.classList.toggle('high-dread', highDread);
    if (highDread) {
      heartAccum += dt;
      if (heartAccum >= 1.15) {
        heartAccum = 0;
        sound.playHeartbeat();
      }
    }
  }

  // Camera transform & subtle head bob
  camera.position.set(
    player.pos.x,
    player.pos.y + Math.sin(player.bobPhase) * 0.032,
    player.pos.z
  );
  camera.rotation.order = 'YXZ';
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;

  // Flashlight follows camera smoothly
  const camDir = new THREE.Vector3();
  camera.getWorldDirection(camDir);
  flashlight.position.copy(camera.position).add(new THREE.Vector3(0, -0.08, 0));
  flashlightTarget.position.copy(camera.position).add(camDir.multiplyScalar(6));

  // UV-Reactive Decal Illumination Check!
  const aimDir = new THREE.Vector3();
  camera.getWorldDirection(aimDir);
  for (const uv of world.uvLayers) {
    let targetOp = 0;
    if (state.flashlightOn && state.uvMode) {
      const toDecal = uv.worldPos.clone().sub(camera.position);
      const dist = toDecal.length();
      const fromFront = camera.position.clone().sub(uv.worldPos).dot(uv.normalDir) > 0;
      if (fromFront && dist < uv.maxDist) {
        const dot = aimDir.dot(toDecal.normalize());
        if (dot > 0.84) {
          targetOp = Math.min(1, ((dot - 0.84) / 0.12) * (1 - dist / (uv.maxDist + 1)));
        }
      }
    }
    uv.mesh.material.opacity += (targetOp - uv.mesh.material.opacity) * Math.min(1, dt * 10);
  }

  // Interactable Raycast Prompt
  if (state.started && !state.activeModal && !state.gameEnded) {
    currentTarget = findBestTarget();
    if (currentTarget) {
      crosshairEl.classList.add('active');
      const cleanLabel = currentTarget.label.replace(/^\[E\]\s*/, '');
      interactPromptEl.textContent = isTouchDevice ? `Chạm vào: ${cleanLabel}` : currentTarget.label;
      interactPromptEl.classList.remove('hidden');
    } else {
      crosshairEl.classList.remove('active');
      interactPromptEl.classList.add('hidden');
    }
  }

  renderer.render(scene, camera);
}

// =========================================================
// START & RESUME HANDLERS
// =========================================================
document.getElementById('btn-start').onclick = () => {
  sound.init();
  sound.unlockVoice();
  state.started = true;
  titleScreen.classList.add('hidden');
  hudEl.classList.remove('hidden');
  updateHUD();
  requestLock();
  if (isTouchDevice) {
    try {
      document.documentElement.requestFullscreen?.().catch(() => {});
      screen.orientation?.lock?.('landscape').catch(() => {});
    } catch {
      // Ignore if browser restricts orientation lock
    }
  }
  showDialogue(
    'Bố Sơn',
    '00:00 rồi... Toàn, Đăng, Trang đâu cả rồi?! Phía Đông có tiếng khóc của Trang, trên tường Sảnh còn có bức tranh gia đình...',
    7500,
    'son_intro'
  );
  checkOrientationOverlay();
};

let skipRotatePrompt = false;
const rotateOverlay = document.getElementById('rotate-overlay');
const btnSkipRotate = document.getElementById('btn-skip-rotate');
function checkOrientationOverlay() {
  if (!rotateOverlay || !isTouchDevice || !state.started || state.gameEnded || skipRotatePrompt) {
    rotateOverlay?.classList.add('hidden');
    return;
  }
  const isPortrait = window.innerHeight > window.innerWidth;
  rotateOverlay.classList.toggle('hidden', !isPortrait);
}
if (btnSkipRotate) {
  btnSkipRotate.onclick = () => {
    skipRotatePrompt = true;
    rotateOverlay?.classList.add('hidden');
  };
}
window.addEventListener('orientationchange', () => setTimeout(checkOrientationOverlay, 120));

document.getElementById('btn-resume').onclick = () => {
  sound.resumeIfNeeded();
  pauseOverlay.classList.add('hidden');
  requestLock();
};

window.addEventListener('touchstart', () => sound.resumeIfNeeded(), { passive: true });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  checkOrientationOverlay();
});

updateHUD();
requestAnimationFrame(animate);

// =========================================================
// PWA INSTALL & AUTO-UPDATE FOR PARENTS' PHONES
// =========================================================
(function setupPWA() {
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  const installBox = document.getElementById('pwa-install-box');
  const installBtn = document.getElementById('btn-install-pwa');
  const iosSteps = document.getElementById('pwa-ios-steps');
  const zaloWarn = document.getElementById('pwa-zalo-warn');
  const updateToast = document.getElementById('update-toast');

  const ua = navigator.userAgent || '';
  const isInAppBrowser = /Zalo|FBAN|FBAV|Messenger/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  let deferredPrompt = null;

  if (!isStandalone && installBox) {
    if (isTouchDevice || isInAppBrowser) {
      installBox.classList.remove('hidden');
    }
    if (isInAppBrowser && zaloWarn) {
      zaloWarn.classList.remove('hidden');
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (!isStandalone && installBox) {
      installBox.classList.remove('hidden');
    }
  });

  if (installBtn) {
    installBtn.onclick = async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          installBox.classList.add('hidden');
        }
        deferredPrompt = null;
      } else if (isIOS && iosSteps) {
        iosSteps.classList.toggle('hidden');
      } else if (iosSteps) {
        iosSteps.innerHTML =
          'Trên Chrome điện thoại: Bấm dấu <strong>⋮ (góc trên phải)</strong> → chọn <strong>"Cài đặt ứng dụng" / "Thêm vào màn hình chính"</strong>.';
        iosSteps.classList.toggle('hidden');
      }
    };
  }

  // Register Service Worker & check version.json for instant auto-updates
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
      reg.update().catch(() => {});
    }).catch(() => {});

    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      if (updateToast) updateToast.classList.remove('hidden');
      setTimeout(() => window.location.reload(), 900);
    });
  }

  // Secondary version check (especially reliable for iOS Safari Home Screen PWAs)
  if (window.location.protocol.startsWith('http')) {
    const LOCAL_VER_KEY = 'cuu_gia_dinh_version';
    fetch('./version.json?t=' + Date.now(), { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (!data || !data.version) return;
        const prevVer = localStorage.getItem(LOCAL_VER_KEY);
        if (prevVer && prevVer !== data.version) {
          localStorage.setItem(LOCAL_VER_KEY, data.version);
          if (updateToast) updateToast.classList.remove('hidden');
          if ('caches' in window) {
            caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).finally(() => {
              setTimeout(() => window.location.reload(), 900);
            });
          } else {
            setTimeout(() => window.location.reload(), 900);
          }
        } else {
          localStorage.setItem(LOCAL_VER_KEY, data.version);
        }
      })
      .catch(() => {});
  }
})();
