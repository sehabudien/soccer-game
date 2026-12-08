// render.js — drawing the Caldera Cup: floodlit stands with a living crowd,
// a striped marked pitch, two netted goals, readable kits with numbers,
// the ball with height and shadow, and a broadcast scoreboard with clock.

import { W, H, PITCH, GOAL, MATCH_SECONDS, goalCenter } from './match.js';

const KITS = [
  { shirt: '#0fb5a8', trim: '#ffd166', shorts: '#073b4c', socks: '#ffd166', skin: ['#8d5524', '#c68642', '#e0ac69', '#f1c27d', '#6b4423'] },
  { shirt: '#e63946', trim: '#1d1d2b', shorts: '#1d1d2b', socks: '#e63946', skin: ['#f1c27d', '#e0ac69', '#8d5524', '#c68642', '#ffdbac'] },
];
const TEAM_NAMES = ['CALDERA', 'EMBER'];
const TEAM_SHORT = ['CAL', 'EMB'];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStands(ctx, m) {
  // Night sky, floodlight glow, tiered stands and a bouncing crowd.
  const sky = ctx.createLinearGradient(0, 0, 0, PITCH.y);
  sky.addColorStop(0, '#0a1a38');
  sky.addColorStop(1, '#173a63');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, PITCH.y + 6);
  for (const fx of [130, W - 130]) {
    const glow = ctx.createRadialGradient(fx, 26, 4, fx, 26, 190);
    glow.addColorStop(0, 'rgba(255,246,200,0.85)');
    glow.addColorStop(1, 'rgba(255,246,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 200, 0, 400, 210);
    ctx.fillStyle = '#fff8d6';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      ctx.beginPath();
      ctx.arc(fx - 24 + c * 16, 18 + r * 14, 4.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Crowd rows: deterministic pseudo-random fans, bouncing with excitement.
  const bounce = 1 + m.crowdExcitement * 4;
  for (let row = 0; row < 4; row++) {
    const y = 52 + row * 17;
    ctx.fillStyle = row % 2 ? '#12294d' : '#0f2242';
    ctx.fillRect(0, y - 8, W, 17);
    for (let i = 0; i < 118; i++) {
      const seed = Math.sin(i * 127.1 + row * 311.7) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const x = 8 + i * 10.8 + frac * 4;
      const hop = Math.abs(Math.sin(m.time * (2.2 + frac * 2) + i * 0.7)) * bounce;
      const palette = ['#ffd166', '#2ec4b6', '#f4f1de', '#e63946', '#4cc9f0', '#f28482'];
      ctx.fillStyle = palette[Math.floor(frac * palette.length) % palette.length];
      ctx.beginPath();
      ctx.arc(x, y - hop, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 3, y + 2 - hop, 6, 6);
    }
  }
  // Advertising hoardings along the touchline.
  const boards = ['CALDERA CUP', 'GOLDEN BOOT', 'EMBER AWAY', '90 SECONDS OF GLORY'];
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < 4; i++) {
    const x = PITCH.x + i * (PITCH.w / 4);
    ctx.fillStyle = ['#073b4c', '#7f1d2d', '#0b5563', '#5b2a86'][i];
    ctx.fillRect(x, PITCH.y - 24, PITCH.w / 4 - 4, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(boards[i], x + PITCH.w / 8, PITCH.y - 8);
  }
  // Bottom apron.
  ctx.fillStyle = '#0d3b26';
  ctx.fillRect(0, PITCH.y + PITCH.h, W, H - PITCH.y - PITCH.h);
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Mowing stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#1d8a4e' : '#22a35c';
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  const sheen = ctx.createLinearGradient(0, y, 0, y + h);
  sheen.addColorStop(0, 'rgba(255,255,255,0.10)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  // Boxes, penalty spots, arcs, corners.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? gx : gx - 150, y + h / 2 - 148, 150, 296);
    ctx.strokeRect(side === 0 ? gx : gx - 62, y + h / 2 - 82, 62, 164);
    ctx.beginPath();
    ctx.arc(gx + dir * 104, y + h / 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 104, y + h / 2, 58, side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
  }
  for (const [cx, cy, a0] of [[x, y, 0], [x + w, y, Math.PI / 2], [x + w, y + h, Math.PI], [x, y + h, -Math.PI / 2]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 16, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoal(ctx, side) {
  const cy = PITCH.y + PITCH.h / 2;
  const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
  const dir = side === 0 ? -1 : 1;
  const nx = gx + dir * GOAL.depth;
  // Net.
  ctx.fillStyle = 'rgba(240,248,255,0.20)';
  ctx.fillRect(Math.min(gx, nx), cy - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const lx = gx + dir * (GOAL.depth / 4) * i;
    ctx.beginPath(); ctx.moveTo(lx, cy - GOAL.mouth / 2); ctx.lineTo(lx, cy + GOAL.mouth / 2); ctx.stroke();
  }
  for (let i = 0; i <= 8; i++) {
    const ly = cy - GOAL.mouth / 2 + (GOAL.mouth / 8) * i;
    ctx.beginPath(); ctx.moveTo(gx, ly); ctx.lineTo(nx, ly); ctx.stroke();
  }
  // Posts and bar.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(gx, cy - GOAL.mouth / 2);
  ctx.lineTo(gx, cy + GOAL.mouth / 2);
  ctx.stroke();
  ctx.fillStyle = side === 0 ? '#e63946' : '#0fb5a8';
  for (const py of [cy - GOAL.mouth / 2, cy + GOAL.mouth / 2]) {
    ctx.beginPath(); ctx.arc(gx, py, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  }
}

function drawPlayer(ctx, m, p) {
  const kit = KITS[p.team];
  const speed = Math.hypot(p.vx, p.vy);
  const bob = Math.abs(Math.sin(p.runPhase)) * (speed > 24 ? 3.2 : 0.8);
  const lean = clampNum(p.vx * 0.016, -5, 5);
  const diveShift = p.dive > 0 ? p.diveDir * 20 * Math.sin((0.55 - p.dive) / 0.55 * Math.PI) : 0;
  const x = p.x + lean;
  const y = p.y - bob + diveShift * 0.4;

  // Shadow and controlled ring.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 19, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (p === m.controlled && m.phase === 'play') {
    const pulse = 21 + Math.sin(m.time * 6) * 2.5;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 17, pulse, pulse * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(p.x - 7, p.y - 44 - Math.sin(m.time * 6) * 2);
    ctx.lineTo(p.x + 7, p.y - 44 - Math.sin(m.time * 6) * 2);
    ctx.lineTo(p.x, p.y - 34 - Math.sin(m.time * 6) * 2);
    ctx.closePath();
    ctx.fill();
  }
  if (m.ball.owner === p) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 17, 17, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const stride = Math.sin(p.runPhase) * (speed > 24 ? 9 : 2);
  ctx.lineCap = 'round';
  // Legs with socks and boots.
  for (const s of [-1, 1]) {
    ctx.strokeStyle = kit.socks;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + s * 5, y + 6);
    ctx.lineTo(x + s * 5 + stride * s * p.facing, y + 17);
    ctx.stroke();
    ctx.fillStyle = '#14141c';
    ctx.beginPath();
    ctx.ellipse(x + s * 5 + stride * s * p.facing + p.facing * 3, y + 18, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shorts and shirt.
  ctx.fillStyle = kit.shorts;
  roundRect(ctx, x - 11, y - 2, 22, 11, 4);
  ctx.fill();
  const shirtGrad = ctx.createLinearGradient(x, y - 26, x, y);
  shirtGrad.addColorStop(0, kit.shirt);
  shirtGrad.addColorStop(1, shade(kit.shirt, -28));
  ctx.fillStyle = shirtGrad;
  roundRect(ctx, x - 13, y - 27, 26, 27, 8);
  ctx.fill();
  ctx.fillStyle = kit.trim;
  ctx.fillRect(x - 13, y - 9, 26, 4);
  if (p.role === 'GK') {
    ctx.fillStyle = p.team === 0 ? '#ffd166' : '#f4f1de';
    roundRect(ctx, x - 13, y - 27, 26, 27, 8);
    ctx.fill();
    ctx.fillStyle = '#14141c';
    ctx.fillRect(x - 13, y - 12, 26, 4);
  }
  // Arms.
  ctx.strokeStyle = kit.skin[p.number % kit.skin.length];
  ctx.lineWidth = 5.5;
  for (const s of [-1, 1]) {
    const reach = p.dive > 0 ? 20 : 11;
    ctx.beginPath();
    ctx.moveTo(x + s * 12, y - 22);
    ctx.lineTo(x + s * (12 + reach * 0.4), y - 22 + (p.dive > 0 ? p.diveDir * 14 : 12 - stride * s * 0.5));
    ctx.stroke();
  }
  // Head and hair.
  ctx.fillStyle = kit.skin[p.number % kit.skin.length];
  ctx.beginPath();
  ctx.arc(x, y - 36, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ['#1d1d2b', '#3a2415', '#0f0f14', '#5b3a1e', '#22222e'][p.number % 5];
  ctx.beginPath();
  ctx.arc(x, y - 39, 9.5, Math.PI, Math.PI * 2);
  ctx.fill();
  // Number on the shirt.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(p.number), x, y - 13);
  // Name tag for the controlled player and the carrier.
  if (p === m.controlled || m.ball.owner === p) {
    ctx.font = 'bold 11px Trebuchet MS, sans-serif';
    ctx.fillStyle = 'rgba(4,20,32,0.72)';
    const label = p.name.toUpperCase();
    const w = ctx.measureText(label).width + 12;
    roundRect(ctx, x - w / 2, y - 62, w, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, x, y - 50);
  }
}

function clampNum(v, a, b) { return Math.max(a, Math.min(b, v)); }

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clampNum((n >> 16) + amt, 0, 255);
  const g = clampNum(((n >> 8) & 0xff) + amt, 0, 255);
  const b = clampNum((n & 0xff) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}

function drawBall(ctx, m) {
  const b = m.ball;
  // Trail on a fast shot.
  const speed = Math.hypot(b.vx, b.vy);
  if (!b.owner && speed > 420) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.07, b.y - b.vy * 0.07 - b.z * 0.55);
    ctx.lineTo(b.x, b.y - b.z * 0.55);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 6, 10 - Math.min(b.z * 0.05, 4), 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = b.y - b.z * 0.55;
  const r = 10 + Math.min(b.z * 0.03, 3);
  const grad = ctx.createRadialGradient(b.x - 3, by - 4, 2, b.x, by, r + 2);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#c9d4e0');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(b.x, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8fa3b8';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Pentagon patches, rotating with travel.
  const rot = m.time * (speed * 0.02 + 1);
  ctx.fillStyle = '#1d1d2b';
  for (let i = 0; i < 5; i++) {
    const a = rot + (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * r * 0.55, by + Math.sin(a) * r * 0.55, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(b.x, by, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function matchClockText(m) {
  const elapsed = MATCH_SECONDS - m.clock;
  const minute = Math.floor(elapsed);
  const second = Math.floor((elapsed - minute) * 60);
  return `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
}

function drawScoreboard(ctx, m) {
  const x = W / 2 - 252;
  const y = 8;
  ctx.fillStyle = 'rgba(5,18,34,0.88)';
  roundRect(ctx, x, y, 504, 46, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 21px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#2ec4b6';
  ctx.fillText(TEAM_NAMES[0], x + 82, y + 31);
  ctx.fillStyle = '#ff8fa3';
  ctx.fillText(TEAM_NAMES[1], x + 422, y + 31);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Trebuchet MS, sans-serif';
  ctx.fillText(`${m.score[0]} — ${m.score[1]}`, W / 2, y + 34);
  // Clock chip.
  const urgent = m.clock <= 15 && m.phase === 'play';
  ctx.fillStyle = urgent && Math.sin(m.time * 8) > 0 ? '#e63946' : '#ffd166';
  roundRect(ctx, W / 2 - 44, y + 48, 88, 26, 9);
  ctx.fill();
  ctx.fillStyle = '#14141c';
  ctx.font = 'bold 18px Trebuchet MS, sans-serif';
  ctx.fillText(matchClockText(m), W / 2, y + 67);
  // Combo and golden points, top-left; difficulty, top-right.
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px Trebuchet MS, sans-serif';
  ctx.fillStyle = 'rgba(5,18,34,0.78)';
  roundRect(ctx, 14, 8, 236, 46, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`★ ${m.goldenPoints} golden pts`, 28, y + 22);
  ctx.fillStyle = m.combo > 1 ? '#ff9f1c' : '#bcd6f2';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.fillText(m.combo > 1 ? `COMBO x${m.combo} — next goal ${100 * (m.combo + 1)} pts` : 'Score twice in a row for a combo', 28, y + 42);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(5,18,34,0.78)';
  roundRect(ctx, W - 250, 8, 236, 46, 12);
  ctx.fill();
  ctx.fillStyle = '#ffb3c1';
  ctx.font = 'bold 17px Trebuchet MS, sans-serif';
  ctx.fillText(`Ember level ${m.difficulty}`, W - 28, y + 22);
  ctx.fillStyle = '#bcd6f2';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.fillText('They press harder every goal', W - 28, y + 42);
}

function drawMeters(ctx, m) {
  if (m.phase !== 'play') return;
  const p = m.controlled;
  if (!p) return;
  // Stamina bar under the controlled player.
  const w = 58;
  ctx.fillStyle = 'rgba(4,20,32,0.7)';
  roundRect(ctx, p.x - w / 2, p.y + 26, w, 8, 4);
  ctx.fill();
  ctx.fillStyle = m.stamina > 0.3 ? '#2ec4b6' : '#e63946';
  roundRect(ctx, p.x - w / 2 + 1, p.y + 27, (w - 2) * m.stamina, 6, 3);
  ctx.fill();
  // Shot power while charging, with an aim arrow toward the goal side.
  if (m.charging) {
    const goal = goalCenter(0);
    ctx.strokeStyle = 'rgba(255,209,102,0.85)';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(m.ball.x, m.ball.y);
    ctx.lineTo(m.ball.x + (goal.x - m.ball.x) * 0.42, m.ball.y + (goal.y - m.ball.y) * 0.42);
    ctx.stroke();
    ctx.setLineDash([]);
    const bw = 120;
    ctx.fillStyle = 'rgba(4,20,32,0.82)';
    roundRect(ctx, p.x - bw / 2, p.y - 92, bw, 16, 8);
    ctx.fill();
    const grad = ctx.createLinearGradient(p.x - bw / 2, 0, p.x + bw / 2, 0);
    grad.addColorStop(0, '#2ec4b6');
    grad.addColorStop(0.65, '#ffd166');
    grad.addColorStop(1, '#e63946');
    ctx.fillStyle = grad;
    roundRect(ctx, p.x - bw / 2 + 2, p.y - 90, (bw - 4) * m.charge, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('POWER — Q/E TO BEND', p.x, p.y - 97);
  }
}

function drawBanner(ctx, m) {
  if (m.bannerTimer <= 0 || !m.banner) return;
  const alpha = clampNum(m.bannerTimer / 0.35, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = '900 64px Trebuchet MS, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(5,18,34,0.9)';
  const y = 268;
  ctx.strokeText(m.banner, W / 2, y);
  const grad = ctx.createLinearGradient(0, y - 56, 0, y);
  grad.addColorStop(0, '#fff3c4');
  grad.addColorStop(1, '#ffb703');
  ctx.fillStyle = grad;
  ctx.fillText(m.banner, W / 2, y);
  if (m.bannerSub) {
    ctx.font = 'bold 21px Trebuchet MS, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(m.bannerSub, W / 2, y + 36);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(m.bannerSub, W / 2, y + 36);
  }
  ctx.restore();
}

function drawTitle(ctx, m) {
  ctx.fillStyle = 'rgba(4,14,28,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 92px Trebuchet MS, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(5,18,34,0.95)';
  ctx.strokeText('CALDERA CUP', W / 2, 238);
  const grad = ctx.createLinearGradient(0, 160, 0, 245);
  grad.addColorStop(0, '#a7f3ea');
  grad.addColorStop(0.55, '#2ec4b6');
  grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = grad;
  ctx.fillText('CALDERA CUP', W / 2, 238);
  ctx.font = '900 34px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('★ GOLDEN BOOT RUSH ★', W / 2, 288);
  ctx.font = 'bold 21px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('90 seconds · Caldera vs Ember · every goal makes Ember angrier', W / 2, 332);
  ctx.font = '18px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#cfe6ff';
  const lines = [
    'WASD / arrows — move        Shift — sprint (watch stamina)',
    'Hold Space — charge a shot, aim with the mouse, Q/E bend it round the keeper',
    'X — pass (sprint after it for a one-two)        K — tackle        C — switch player',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 386 + i * 30));
  const pulse = 1 + Math.sin(m.time * 4) * 0.03;
  ctx.save();
  ctx.translate(W / 2, 528);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, -190, -30, 380, 58, 16);
  ctx.fill();
  ctx.fillStyle = '#14141c';
  ctx.font = '900 27px Trebuchet MS, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK', 0, 9);
  ctx.restore();
}

function drawEnd(ctx, m) {
  ctx.fillStyle = 'rgba(4,14,28,0.66)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  const won = m.score[0] > m.score[1];
  const drew = m.score[0] === m.score[1];
  ctx.font = '900 74px Trebuchet MS, sans-serif';
  ctx.lineWidth = 11;
  ctx.strokeStyle = 'rgba(5,18,34,0.95)';
  const title = won ? '🏆 CALDERA WIN!' : drew ? 'FULL TIME — DRAW' : 'EMBER TAKE IT';
  ctx.strokeText(title, W / 2, 232);
  ctx.fillStyle = won ? '#ffd166' : '#ffffff';
  ctx.fillText(title, W / 2, 232);
  ctx.font = '900 54px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${TEAM_SHORT[0]} ${m.score[0]} — ${m.score[1]} ${TEAM_SHORT[1]}`, W / 2, 302);
  ctx.font = 'bold 22px Trebuchet MS, sans-serif';
  ctx.fillStyle = '#cfe6ff';
  const rows = [
    `Golden points: ${m.goldenPoints}`,
    `Shots ${m.stats.shots[0]}–${m.stats.shots[1]} · Passes ${m.stats.passes[0]}–${m.stats.passes[1]} · Tackles ${m.stats.tackles} · Saves ${m.stats.saves}`,
    won ? 'The Golden Boot is yours. Ember demand a rematch…' : 'Shape the move, bend the shot, run it back.',
  ];
  rows.forEach((row, i) => ctx.fillText(row, W / 2, 356 + i * 36));
  const pulse = 1 + Math.sin(m.time * 4) * 0.03;
  ctx.save();
  ctx.translate(W / 2, 540);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#2ec4b6';
  roundRect(ctx, -180, -30, 360, 58, 16);
  ctx.fill();
  ctx.fillStyle = '#062a33';
  ctx.font = '900 27px Trebuchet MS, sans-serif';
  ctx.fillText('ENTER — PLAY AGAIN', 0, 9);
  ctx.restore();
}

export function drawMatch(ctx, m) {
  ctx.save();
  if (m.shake > 0) {
    ctx.translate((Math.random() - 0.5) * m.shake, (Math.random() - 0.5) * m.shake);
  }
  drawStands(ctx, m);
  drawPitch(ctx);
  drawGoal(ctx, 0);
  drawGoal(ctx, 1);
  const sorted = [...m.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, m, p);
  drawBall(ctx, m);
  for (const pt of m.particles) {
    ctx.globalAlpha = clampNum(pt.life / pt.maxLife, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawMeters(ctx, m);
  ctx.restore();

  drawScoreboard(ctx, m);
  if (m.phase === 'title') drawTitle(ctx, m);
  else if (m.phase === 'end') drawEnd(ctx, m);
  else drawBanner(ctx, m);

  for (const c of m.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.restore();
  }
}
