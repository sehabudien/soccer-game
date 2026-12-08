// main.js — boots Caldera Cup: keyboard + mouse input, the frame loop,
// title/end flow, an autopilot demo (?auto=1) and staged screenshot scenes
// (?shot=cover|title|goal|end) that pose real match state for the camera.

import { createMatch, startMatch, updateMatch, stageScene, W, H } from './match.js';
import { drawMatch } from './render.js';
import { unlockAudio, sfx } from './audio.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const match = createMatch();

const keys = new Set();
const mouse = { x: W * 0.82, y: H / 2 };
const pressed = new Set();
let shootReleased = false;

addEventListener('keydown', (e) => {
  unlockAudio();
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if (!keys.has(k)) pressed.add(k);
  keys.add(k);
  if ((k === 'enter' || k === ' ') && (match.phase === 'title' || match.phase === 'end')) {
    startMatch(match);
  }
  if (k === 'r' && match.phase === 'end') startMatch(match);
});
addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === ' ') shootReleased = true;
});
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * W;
  mouse.y = ((e.clientY - rect.top) / rect.height) * H;
});
canvas.addEventListener('mousedown', () => {
  unlockAudio();
  if (match.phase === 'title' || match.phase === 'end') startMatch(match);
  else pressed.add('mouse-shoot');
});
canvas.addEventListener('mouseup', () => { shootReleased = true; });

function readInput() {
  const left = keys.has('a') || keys.has('arrowleft');
  const right = keys.has('d') || keys.has('arrowright');
  const up = keys.has('w') || keys.has('arrowup');
  const down = keys.has('s') || keys.has('arrowdown');
  const input = {
    mx: (right ? 1 : 0) - (left ? 1 : 0),
    my: (down ? 1 : 0) - (up ? 1 : 0),
    sprint: keys.has('shift'),
    shootHeld: keys.has(' ') || pressed.has('mouse-shoot'),
    shootReleased,
    passPressed: pressed.has('x') || pressed.has('j'),
    tacklePressed: pressed.has('k') || pressed.has('l'),
    switchPressed: pressed.has('c') || pressed.has('tab'),
    curve: (keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0),
    aimX: mouse.x,
    aimY: mouse.y,
  };
  pressed.clear();
  shootReleased = false;
  return input;
}

// Demo / screenshot modes.
const shot = params.get('shot');
if (shot) {
  stageScene(match, shot);
} else if (params.get('auto') === '1') {
  match.autopilot = true;
  startMatch(match);
}

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const input = readInput();
  if (!shot) {
    updateMatch(match, input, dt);
  } else {
    // Staged scenes still breathe: crowd, confetti and banners animate,
    // but the posed match state holds still for the camera.
    match.time += dt;
    match.crowdExcitement = Math.max(0, match.crowdExcitement - dt * 0.1);
    for (const c of match.confetti) {
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      if (c.y > H + 20) c.y = -20;
    }
    for (const p of match.players) p.runPhase += dt * 6;
  }
  drawMatch(ctx, match);
  frames++;
  if (frames === 24) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Small handle for play-testing in the console.
window.calderaCup = { match, startMatch: () => startMatch(match), sfx };
