import * as THREE from './vendor/three.module.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}

export function createWoodFloorTexture() {
  const { c, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#2d1e15';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let y = 0; y < 512; y += plankH) {
    const shade = (Math.random() - 0.5) * 16;
    ctx.fillStyle = `rgb(${44 + shade}, ${28 + shade * 0.6}, ${19 + shade * 0.4})`;
    ctx.fillRect(0, y, 512, plankH - 2);

    // Grain lines
    ctx.strokeStyle = 'rgba(15, 8, 4, 0.28)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      const gy = y + 6 + g * 9;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (Math.random() - 0.5) * 6, 340, gy + (Math.random() - 0.5) * 6, 512, gy);
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = '#140c08';
    ctx.fillRect(0, y + plankH - 2, 512, 2);
    const offset = ((y / plankH) % 2) * 128 + 128;
    ctx.fillRect(offset, y, 2, plankH);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

export function createAgedWallTexture() {
  const { c, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#4f4a40';
  ctx.fillRect(0, 0, 512, 512);

  // Damp plaster blotches
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 20 + Math.random() * 70;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0, 'rgba(26, 23, 19, 0.28)');
    grad.addColorStop(1, 'rgba(26, 23, 19, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Lower wainscot molding
  ctx.fillStyle = '#29221b';
  ctx.fillRect(0, 380, 512, 132);
  ctx.fillStyle = '#3c3126';
  ctx.fillRect(0, 374, 512, 8);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

export function createKitchenTileTexture() {
  const { c, ctx } = makeCanvas(512, 512);
  const size = 64;
  for (let y = 0; y < 512; y += size) {
    for (let x = 0; x < 512; x += size) {
      const dark = ((x + y) / size) % 2 === 0;
      ctx.fillStyle = dark ? '#262b2c' : '#4a4f4a';
      ctx.fillRect(x, y, size - 2, size - 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

export function createFamilyPaintingNormalTexture() {
  const { c, ctx } = makeCanvas(512, 360);
  // Child crayon parchment
  ctx.fillStyle = '#e7dcc2';
  ctx.fillRect(0, 0, 512, 360);
  ctx.strokeStyle = '#4e3722';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 344);

  ctx.fillStyle = '#3b2b1d';
  ctx.font = 'bold 28px Segoe UI';
  ctx.textAlign = 'center';
  ctx.fillText('TRANH GIA ĐÌNH "NHÀ MÌNH"', 256, 48);

  const people = [
    { name: 'Bố Sơn', x: 88, h: 120, color: '#2b5876' },
    { name: 'Mẹ Toàn', x: 198, h: 108, color: '#9b4d6a' },
    { name: 'Trang', x: 312, h: 86, color: '#d4822a' },
    { name: 'Đăng', x: 422, h: 90, color: '#2e7d5b' },
  ];

  people.forEach((p) => {
    const baseY = 270;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 18, baseY - p.h, 36, p.h);
    ctx.fillStyle = '#f2c9a5';
    ctx.beginPath();
    ctx.arc(p.x, baseY - p.h - 22, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d231a';
    ctx.font = 'bold 18px Segoe UI';
    ctx.fillText(p.name, p.x, 306);
  });

  ctx.fillStyle = '#6f5b48';
  ctx.font = 'italic 16px Segoe UI';
  ctx.fillText('(Dùng Đèn UV [Q] rọi gần để thấy nét vẽ phản quang)', 256, 336);

  return new THREE.CanvasTexture(c);
}

export function createFamilyPaintingUVTexture() {
  const { c, ctx } = makeCanvas(512, 360);
  ctx.clearRect(0, 0, 512, 360);

  ctx.fillStyle = '#00f6ff';
  ctx.font = 'bold 22px Consolas';
  ctx.textAlign = 'center';
  ctx.fillText('MẬT MÃ CỬA = NGÀY SINH (DD/MM/YY)', 256, 74);

  const dates = [
    { val: 'SƠN', x: 88, label: 'ĐÈN PIN' },
    { val: '01/10', x: 198, label: '1980' },
    { val: '09/08', x: 312, label: '2005' },
    { val: '20/09', x: 422, label: '2005' },
  ];

  dates.forEach((n) => {
    ctx.fillStyle = '#ff54e8';
    ctx.font = 'bold 34px Consolas';
    ctx.fillText(n.val, n.x, 185);
    ctx.fillStyle = '#7dffb3';
    ctx.font = 'bold 22px Consolas';
    ctx.fillText(n.label, n.x, 224);
  });

  return new THREE.CanvasTexture(c);
}

export function createUVWallMessageTexture(lines, color = '#00f5ff') {
  const { c, ctx } = makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;

  lines.forEach((line, idx) => {
    ctx.font = idx === 0 ? 'bold 34px Consolas' : 'bold 24px Consolas';
    ctx.fillText(line, 256, 76 + idx * 46);
  });

  return new THREE.CanvasTexture(c);
}

export function createClockTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#e8dfc9';
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3c2a1a';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.fillStyle = '#221a13';
  ctx.font = 'bold 20px Georgia';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let h = 1; h <= 12; h++) {
    const ang = (h / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(String(h), 128 + Math.cos(ang) * 86, 128 + Math.sin(ang) * 86);
  }

  // Hands frozen at 00:15
  // Hour hand at 12
  ctx.strokeStyle = '#1b140f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128, 66);
  ctx.stroke();

  // Minute hand at 3 (15 mins)
  ctx.strokeStyle = '#8b1e1e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(198, 128);
  ctx.stroke();

  ctx.fillStyle = '#1b140f';
  ctx.beginPath();
  ctx.arc(128, 128, 7, 0, Math.PI * 2);
  ctx.fill();

  return new THREE.CanvasTexture(c);
}

export function createSignTexture(title, sub = '') {
  const { c, ctx } = makeCanvas(320, 128);
  ctx.fillStyle = '#2b1e14';
  ctx.fillRect(0, 0, 320, 128);
  ctx.strokeStyle = '#c89b54';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 308, 116);
  ctx.fillStyle = '#f3dfc0';
  ctx.font = 'bold 26px Segoe UI';
  ctx.textAlign = 'center';
  ctx.fillText(title, 160, 56);
  if (sub) {
    ctx.fillStyle = '#cfa972';
    ctx.font = '18px Segoe UI';
    ctx.fillText(sub, 160, 92);
  }
  return new THREE.CanvasTexture(c);
}

export function createCarpetTexture() {
  const { c, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#4e161d';
  ctx.fillRect(0, 0, 512, 512);

  // Outer gold border
  ctx.strokeStyle = '#b98b44';
  ctx.lineWidth = 18;
  ctx.strokeRect(20, 20, 472, 472);
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, 428, 428);

  // Subtle woven diamond motif
  ctx.strokeStyle = 'rgba(210, 165, 92, 0.24)';
  ctx.lineWidth = 2;
  for (let y = 64; y < 448; y += 64) {
    for (let x = 64; x < 448; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x + 32, y);
      ctx.lineTo(x + 64, y + 32);
      ctx.lineTo(x + 32, y + 64);
      ctx.lineTo(x, y + 32);
      ctx.closePath();
      ctx.stroke();
    }
  }
  return new THREE.CanvasTexture(c);
}

export function createWindowTexture() {
  const { c, ctx } = makeCanvas(256, 384);
  const grad = ctx.createLinearGradient(0, 0, 0, 384);
  grad.addColorStop(0, '#0c1829');
  grad.addColorStop(1, '#182b42');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  // Rain streaks on glass
  ctx.strokeStyle = 'rgba(170, 210, 255, 0.25)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 45; i++) {
    const rx = Math.random() * 256;
    const ry = Math.random() * 360;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 4, ry + 18 + Math.random() * 22);
    ctx.stroke();
  }

  // Wooden window frame & mullions
  ctx.strokeStyle = '#2a1a10';
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, 240, 368);
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 384);
  ctx.moveTo(0, 192);
  ctx.lineTo(256, 192);
  ctx.stroke();
  return new THREE.CanvasTexture(c);
}

export function createStarMapTexture() {
  const { c, ctx } = makeCanvas(512, 320);
  ctx.fillStyle = '#09152b';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = '#4e77b3';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 304);

  // Constellation stars & lines
  const pts = [[90, 90], [160, 140], [230, 110], [310, 175], [390, 105], [430, 210], [180, 230]];
  ctx.strokeStyle = 'rgba(125, 195, 255, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();

  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(Math.random() * 490 + 10, Math.random() * 295 + 10, 2, 2);
  }
  pts.forEach(([x, y]) => {
    ctx.fillStyle = '#ffe599';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#9ec7ff';
  ctx.font = 'bold 20px Consolas';
  ctx.textAlign = 'center';
  ctx.fillText('BẢN ĐỒ CHÒM SAO — ĐĂNG', 256, 286);
  return new THREE.CanvasTexture(c);
}

export function createScrollTexture(lines) {
  const { c, ctx } = makeCanvas(160, 420);
  ctx.fillStyle = '#751b1b';
  ctx.fillRect(0, 0, 160, 420);
  ctx.strokeStyle = '#d4a64a';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 144, 404);

  ctx.fillStyle = '#f7d87c';
  ctx.font = 'bold 28px Georgia';
  ctx.textAlign = 'center';
  lines.forEach((ch, idx) => {
    ctx.fillText(ch, 80, 95 + idx * 78);
  });
  return new THREE.CanvasTexture(c);
}
