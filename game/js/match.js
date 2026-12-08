// match.js — the Caldera Cup simulation: two 5-a-side teams, a ball with
// height and bend, pressing AI, a diving keeper, stamina, wall passes,
// charged curling shots, combo goals and a 90-second match that can end.

import { sfx, crowdSwell } from './audio.js';

export const W = 1280;
export const H = 720;
export const PITCH = { x: 96, y: 128, w: 1088, h: 512 };
export const GOAL = { mouth: 158, depth: 30, barHeight: 74 };
export const MATCH_SECONDS = 90;

const CALDERA = 0;
const EMBER = 1;
const FORMATION = [
  { role: 'GK', hx: 0.045, hy: 0.50, speed: 300 },
  { role: 'DF', hx: 0.24, hy: 0.26, speed: 252 },
  { role: 'DF', hx: 0.24, hy: 0.74, speed: 252 },
  { role: 'MF', hx: 0.44, hy: 0.50, speed: 268 },
  { role: 'FW', hx: 0.60, hy: 0.50, speed: 284 },
];
const NAMES = [
  ['Raka', 'Bimo', 'Sari', 'Dimas', 'Yoga'],
  ['Voss', 'Kade', 'Rhea', 'Milo', 'Zara'],
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => a + (b - a) * t;

export function goalCenter(team) {
  // The goal a team attacks: Caldera shoots right, Ember shoots left.
  return {
    x: team === CALDERA ? PITCH.x + PITCH.w : PITCH.x,
    y: PITCH.y + PITCH.h / 2,
  };
}

function makePlayer(team, i) {
  const f = FORMATION[i];
  const dir = team === CALDERA ? 1 : -1;
  const hx = PITCH.x + (team === CALDERA ? f.hx : 1 - f.hx) * PITCH.w;
  const hy = PITCH.y + f.hy * PITCH.h;
  return {
    team, role: f.role, name: NAMES[team][i], number: [1, 4, 5, 8, 9][i],
    x: hx, y: hy, vx: 0, vy: 0, homeX: hx, homeY: hy,
    baseSpeed: f.speed, facing: dir, runPhase: Math.random() * 6,
    kickCooldown: 0, stun: 0, dive: 0, diveDir: 0,
  };
}

export function createMatch() {
  const m = {
    phase: 'title', // title | play | goal | end
    time: 0,
    clock: MATCH_SECONDS,
    score: [0, 0],
    combo: 0,
    goldenPoints: 0,
    difficulty: 1,
    players: [],
    ball: { x: W / 2, y: PITCH.y + PITCH.h / 2, vx: 0, vy: 0, z: 0, vz: 0, owner: null, spin: 0, lastTouch: null, shotBy: null },
    controlled: null,
    stamina: 1,
    charge: 0,
    charging: false,
    banner: '',
    bannerSub: '',
    bannerTimer: 0,
    goalTimer: 0,
    slowmo: 0,
    shake: 0,
    particles: [],
    confetti: [],
    wallPass: null,
    passTarget: null,
    lastScorer: null,
    autopilot: false,
    crowdExcitement: 0,
    stats: { shots: [0, 0], passes: [0, 0], tackles: 0, saves: 0 },
  };
  for (let t = 0; t < 2; t++) for (let i = 0; i < 5; i++) m.players.push(makePlayer(t, i));
  resetKickoff(m, CALDERA);
  return m;
}

export function resetKickoff(m, possessionTeam) {
  for (const p of m.players) {
    p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0; p.stun = 0; p.dive = 0;
  }
  const fw = m.players.find((p) => p.team === possessionTeam && p.role === 'FW');
  const mf = m.players.find((p) => p.team === possessionTeam && p.role === 'MF');
  fw.x = W / 2 + (possessionTeam === CALDERA ? -14 : 14);
  fw.y = PITCH.y + PITCH.h / 2;
  mf.x = fw.x + (possessionTeam === CALDERA ? -70 : 70);
  mf.y = fw.y + 46;
  m.ball.x = W / 2; m.ball.y = fw.y;
  m.ball.vx = 0; m.ball.vy = 0; m.ball.z = 0; m.ball.vz = 0;
  m.ball.owner = fw; m.ball.spin = 0; m.ball.shotBy = null;
  m.wallPass = null; m.passTarget = null; m.charge = 0; m.charging = false;
  m.controlled = m.players.find((p) => p.team === CALDERA && p.role === 'FW');
  m.stamina = clamp(m.stamina + 0.35, 0, 1);
}

export function startMatch(m) {
  m.score = [0, 0];
  m.clock = MATCH_SECONDS;
  m.combo = 0;
  m.goldenPoints = 0;
  m.difficulty = 1;
  m.stats = { shots: [0, 0], passes: [0, 0], tackles: 0, saves: 0 };
  m.phase = 'play';
  resetKickoff(m, CALDERA);
  showBanner(m, 'KICK OFF!', 'Caldera vs Ember — score before the clock dies');
  sfx.whistle(1);
}

function showBanner(m, text, sub = '', seconds = 1.6) {
  m.banner = text;
  m.bannerSub = sub;
  m.bannerTimer = seconds;
}

function burst(m, x, y, colors, n, speed, life, size) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    m.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
      life: life * (0.5 + Math.random() * 0.5), maxLife: life,
      color: colors[i % colors.length], size: size * (0.6 + Math.random() * 0.8),
    });
  }
}

function confettiRain(m) {
  const colors = ['#ffd166', '#2ec4b6', '#ffffff', '#ff6b6b', '#4cc9f0'];
  for (let i = 0; i < 130; i++) {
    m.confetti.push({
      x: Math.random() * W, y: -20 - Math.random() * 160,
      vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 130,
      rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 9,
      color: colors[i % colors.length], w: 5 + Math.random() * 6, h: 3 + Math.random() * 5,
      life: 3.4,
    });
  }
}

function nearestOpponent(m, p) {
  let best = null; let bd = 1e9;
  for (const q of m.players) {
    if (q.team === p.team) continue;
    const d = dist(p, q);
    if (d < bd) { bd = d; best = q; }
  }
  return { player: best, distance: bd };
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x; const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.7; p.vy *= 0.7; return d; }
  const s = Math.min(speed, d / Math.max(dt, 0.001));
  p.vx = lerp(p.vx, (dx / d) * s, 0.22);
  p.vy = lerp(p.vy, (dy / d) * s, 0.22);
  if (Math.abs(dx) > 6) p.facing = dx > 0 ? 1 : -1;
  return d;
}

function kickBall(m, p, angle, power, lift, spin) {
  m.ball.owner = null;
  m.ball.lastTouch = p;
  m.ball.vx = Math.cos(angle) * power;
  m.ball.vy = Math.sin(angle) * power;
  m.ball.vz = lift;
  m.ball.z = Math.max(m.ball.z, 2);
  m.ball.spin = spin;
  p.kickCooldown = 0.35;
}

export function passBall(m, p, receiver, lead = 0.35) {
  const tx = receiver.x + receiver.vx * lead;
  const ty = receiver.y + receiver.vy * lead;
  const angle = Math.atan2(ty - m.ball.y, tx - m.ball.x);
  const d = Math.hypot(tx - m.ball.x, ty - m.ball.y);
  kickBall(m, p, angle, clamp(d * 2.6, 300, 640), 0, 0);
  m.ball.shotBy = null;
  m.passTarget = receiver;
  m.stats.passes[p.team]++;
  sfx.pass();
}

export function shootBall(m, p, aimX, aimY, charge, curve) {
  const angle = Math.atan2(aimY - m.ball.y, aimX - m.ball.x);
  const power = 540 + charge * 640;
  kickBall(m, p, angle, power, charge * charge * 300, curve * (140 + charge * 220));
  m.ball.shotBy = p;
  m.stats.shots[p.team]++;
  sfx.kick(charge);
  burst(m, m.ball.x, m.ball.y, ['#ffffff', '#ffd166'], 10, 130, 0.35, 3);
}

function aiCarrier(m, p, dt) {
  const goal = goalCenter(p.team);
  const { distance: pressure } = nearestOpponent(m, p);
  const goalDist = Math.hypot(goal.x - p.x, goal.y - p.y);
  const mates = m.players.filter((q) => q.team === p.team && q !== p && q.role !== 'GK');
  const openMate = mates
    .map((q) => ({ q, open: nearestOpponent(m, q).distance, fwd: (q.x - p.x) * (p.team === CALDERA ? 1 : -1) }))
    .sort((a, b) => (b.open + b.fwd * 0.6) - (a.open + a.fwd * 0.6))[0];

  if (goalDist < 330 && Math.random() < dt * 2.6) {
    const corner = goal.y + (Math.random() < 0.5 ? -1 : 1) * (GOAL.mouth / 2 - 16);
    shootBall(m, p, goal.x, corner, clamp(1 - goalDist / 520, 0.35, 0.95), (Math.random() - 0.5) * 0.7);
    return;
  }
  if (pressure < 92 && openMate && openMate.open > 70 && Math.random() < dt * 3.2) {
    if (p === m.controlled) m.wallPass = { from: p, to: openMate.q, timer: 2.4 };
    passBall(m, p, openMate.q);
    return;
  }
  // Dribble: toward goal, veering away from the nearest presser.
  const foe = nearestOpponent(m, p).player;
  let tx = goal.x; let ty = lerp(p.y, goal.y, 0.55);
  if (foe && pressure < 130) {
    tx += (p.x - foe.x) * 0.7;
    ty += (p.y - foe.y) * 1.1;
  }
  const speed = p.baseSpeed * (p.team === EMBER ? 0.92 + m.difficulty * 0.05 : 1) * 0.94;
  moveToward(p, tx, ty, speed, dt);
}

function aiOffBall(m, p, dt) {
  const ball = m.ball;
  const ownGoal = goalCenter(1 - p.team);
  const attackGoal = goalCenter(p.team);
  const shift = (ball.x - W / 2) * 0.34;
  let tx = clamp(p.homeX + shift, PITCH.x + 26, PITCH.x + PITCH.w - 26);
  let ty = p.homeY + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.22;
  let speed = p.baseSpeed * (p.team === EMBER ? 0.9 + m.difficulty * 0.055 : 0.96);

  if (p.role === 'GK') {
    const lineX = ownGoal.x + (p.team === CALDERA ? 34 : -34);
    const trackY = clamp(ball.y, ownGoal.y - GOAL.mouth / 2 + 12, ownGoal.y + GOAL.mouth / 2 - 12);
    const ballNear = Math.abs(ball.x - ownGoal.x) < 190 && !ball.owner;
    tx = ballNear ? lerp(lineX, ball.x, 0.35) : lineX;
    ty = lerp(p.y, trackY, 0.5);
    speed = 330;
    moveToward(p, tx, ty, speed, dt);
    return;
  }

  const owner = ball.owner;
  if (owner && owner.team !== p.team) {
    // Pressing: the two closest defenders hunt the carrier, the rest drop goal-side.
    const mates = m.players
      .filter((q) => q.team === p.team && q.role !== 'GK')
      .sort((a, b) => dist(a, owner) - dist(b, owner));
    const rank = mates.indexOf(p);
    if (rank === 0 || (rank === 1 && dist(p, owner) < 260)) {
      tx = owner.x + owner.vx * 0.18;
      ty = owner.y + owner.vy * 0.18;
      speed *= 1.04;
      if (dist(p, owner) < 34 && p.kickCooldown <= 0 && Math.random() < dt * (p.team === EMBER ? 2.2 + m.difficulty * 0.5 : 2.4)) {
        stealBall(m, p, owner);
      }
    } else {
      tx = lerp(tx, ownGoal.x, 0.3);
      ty = lerp(ty, owner.y, 0.35);
    }
  } else if (owner && owner.team === p.team) {
    // Support run: stretch toward the attacking goal, stay an option wide.
    tx = clamp(tx + (attackGoal.x - tx) * 0.22, PITCH.x + 30, PITCH.x + PITCH.w - 30);
    ty = clamp(ty + (p.homeY < PITCH.y + PITCH.h / 2 ? -36 : 36), PITCH.y + 34, PITCH.y + PITCH.h - 34);
  } else if (m.passTarget === p) {
    tx = ball.x + ball.vx * 0.22;
    ty = ball.y + ball.vy * 0.22;
    speed *= 1.05;
  } else {
    const mates = m.players
      .filter((q) => q.team === p.team && q.role !== 'GK')
      .sort((a, b) => dist(a, ball) - dist(b, ball));
    if (mates[0] === p) { tx = ball.x; ty = ball.y; speed *= 1.03; }
  }
  moveToward(p, tx, ty, speed, dt);
}

function stealBall(m, tackler, carrier) {
  carrier.stun = 0.55;
  m.ball.owner = tackler;
  m.ball.lastTouch = tackler;
  m.ball.shotBy = null;
  tackler.kickCooldown = 0.4;
  m.wallPass = null;
  if (tackler.team === CALDERA) m.stats.tackles++;
  sfx.tackle();
  burst(m, carrier.x, carrier.y, ['#cfe8ff', '#ffffff'], 8, 110, 0.3, 2.6);
  if (carrier.team === CALDERA) m.combo = 0;
}

function onGoal(m, team) {
  m.score[team]++;
  m.phase = 'goal';
  m.goalTimer = 2.3;
  m.slowmo = 0.9;
  m.shake = team === CALDERA ? 9 : 5;
  m.crowdExcitement = 1;
  const scorer = m.ball.shotBy || m.ball.lastTouch;
  m.lastScorer = scorer;
  if (team === CALDERA) {
    m.combo++;
    const pts = 100 * m.combo;
    m.goldenPoints += pts;
    m.difficulty = Math.min(6, m.difficulty + 1);
    showBanner(m, 'GOAL! CALDERA', `${scorer ? scorer.name : 'Caldera'} scores · combo x${m.combo} · +${pts} golden points`, 2.2);
    sfx.goal();
    confettiRain(m);
  } else {
    m.combo = 0;
    showBanner(m, 'EMBER SCORE', `${scorer ? scorer.name : 'Ember'} finds the corner — win it back!`, 2.2);
    sfx.concede();
  }
  burst(m, m.ball.x, m.ball.y, ['#ffd166', '#ffffff', '#2ec4b6'], 42, 260, 0.9, 4);
}

function ballPhysics(m, dt) {
  const b = m.ball;
  if (b.owner) {
    const o = b.owner;
    const speed = Math.hypot(o.vx, o.vy);
    const ahead = 20 + speed * 0.045;
    const dirx = speed > 12 ? o.vx / speed : o.facing;
    const diry = speed > 12 ? o.vy / speed : 0;
    b.x = lerp(b.x, o.x + dirx * ahead, 0.55);
    b.y = lerp(b.y, o.y + diry * ahead, 0.55);
    b.z = 0; b.vz = 0; b.spin = 0;
    return;
  }

  // Bend: spin curves the flight sideways, fading as the ball slows.
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 40 && b.spin !== 0) {
    const px = -b.vy / speed; const py = b.vx / speed;
    b.vx += px * b.spin * dt;
    b.vy += py * b.spin * dt;
    b.spin *= Math.pow(0.35, dt);
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.z > 0 || b.vz > 0) {
    b.z += b.vz * dt;
    b.vz -= 620 * dt;
    if (b.z <= 0) { b.z = 0; b.vz = Math.abs(b.vz) > 90 ? -b.vz * 0.42 : 0; }
  }
  const friction = b.z > 4 ? 0.32 : 1.15;
  const damp = Math.pow(0.5, friction * dt);
  b.vx *= damp; b.vy *= damp;

  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(b.y - cy) < GOAL.mouth / 2;

  // Posts: clang and bounce out.
  for (const gx of [PITCH.x, PITCH.x + PITCH.w]) {
    for (const py of [cy - GOAL.mouth / 2, cy + GOAL.mouth / 2]) {
      if (Math.hypot(b.x - gx, b.y - py) < 13 && b.z < GOAL.barHeight) {
        b.vx = -b.vx * 0.62;
        b.vy += (b.y - py) * 6;
        b.x += Math.sign(b.vx || 1) * 6;
        sfx.post();
        crowdSwell(false);
        showBanner(m, 'OFF THE POST!', 'So close — the crowd gasps', 1.1);
      }
    }
  }

  // Crossing a goal line (only in open play — the ball resting in the net
  // during the celebration must not score again).
  if (m.phase === 'play' && (b.x < PITCH.x - 4 || b.x > PITCH.x + PITCH.w + 4)) {
    const scoringTeam = b.x > PITCH.x + PITCH.w ? CALDERA : EMBER;
    if (inMouth && b.z < GOAL.barHeight) { onGoal(m, scoringTeam); return; }
    if (inMouth && b.z >= GOAL.barHeight) showBanner(m, 'OVER THE BAR!', 'Too much lift on that one', 1.1);
    // Goal kick: keeper of the defending team restarts with the ball.
    const defending = 1 - scoringTeam;
    const gk = m.players.find((p) => p.team === defending && p.role === 'GK');
    b.owner = gk; b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0; b.shotBy = null;
    m.passTarget = null;
    setTimeout(() => {
      if (m.ball.owner === gk && m.phase === 'play') {
        const mate = m.players.filter((p) => p.team === defending && p.role === 'MF')[0];
        passBall(m, gk, mate, 0.1);
      }
    }, 650);
    return;
  }
  // Touchlines: bounce back in, arcade style, play never stops.
  if (b.y < PITCH.y + 8) { b.y = PITCH.y + 8; b.vy = Math.abs(b.vy) * 0.72; }
  if (b.y > PITCH.y + PITCH.h - 8) { b.y = PITCH.y + PITCH.h - 8; b.vy = -Math.abs(b.vy) * 0.72; }

  // Keeper save: a shot flying at goal gets parried if the keeper reads it.
  if (b.shotBy && speed > 380) {
    const defending = 1 - b.shotBy.team;
    const gk = m.players.find((p) => p.team === defending && p.role === 'GK');
    const reach = defending === EMBER ? 46 + m.difficulty * 3 : 52;
    if (dist(gk, b) < reach && b.z < GOAL.barHeight + 18) {
      gk.dive = 0.55;
      gk.diveDir = Math.sign(b.y - gk.y) || 1;
      b.vx = -b.vx * 0.38;
      b.vy = (b.y - gk.y) * 7 + (Math.random() - 0.5) * 160;
      b.vz = 130;
      b.shotBy = null;
      b.lastTouch = gk;
      if (defending === CALDERA) m.stats.saves++;
      sfx.tackle();
      crowdSwell(false);
      showBanner(m, defending === CALDERA ? 'SAVED BY RAKA!' : 'THE KEEPER DENIES IT!', 'What a stop at full stretch', 1.2);
      return;
    }
  }

  // Pickups and interceptions.
  for (const p of m.players) {
    if (p.kickCooldown > 0 || p.stun > 0) continue;
    const d = dist(p, b);
    const controlRadius = m.passTarget === p ? 30 : 24;
    if (d < controlRadius && b.z < 34) {
      if (speed > 620 && m.passTarget !== p && Math.random() < 0.55) continue; // too hot to control
      b.owner = p;
      b.lastTouch = p;
      b.shotBy = null;
      const wasPassTarget = m.passTarget === p;
      m.passTarget = null;
      // One-two: the receiver returns it into the passer's stride.
      if (wasPassTarget && m.wallPass && m.wallPass.to === p && m.wallPass.timer > 0) {
        const from = m.wallPass.from;
        m.wallPass = null;
        setTimeout(() => {
          if (m.ball.owner === p && m.phase === 'play') {
            const goal = goalCenter(p.team);
            passBall(m, p, { x: from.x + (goal.x - from.x) * 0.16, y: from.y + from.vy * 0.3, vx: 0, vy: 0 }, 0);
            m.passTarget = from;
            showBanner(m, 'ONE-TWO!', 'Wall pass — defence split open', 1.0);
          }
        }, 260);
      }
      break;
    }
  }
}

function controlledUpdate(m, input, dt) {
  const p = m.controlled;
  if (!p) return;
  if (input.switchPressed) {
    const outfield = m.players.filter((q) => q.team === CALDERA && q.role !== 'GK');
    outfield.sort((a, b) => dist(a, m.ball) - dist(b, m.ball));
    m.controlled = outfield[0] === p ? outfield[1] : outfield[0];
    sfx.ui();
    return;
  }
  const sprinting = input.sprint && m.stamina > 0.02 && (input.mx !== 0 || input.my !== 0);
  if (sprinting) m.stamina = clamp(m.stamina - dt * 0.34, 0, 1);
  else m.stamina = clamp(m.stamina + dt * 0.16, 0, 1);
  const speed = p.baseSpeed * (sprinting ? 1.42 : 1) * (m.charging ? 0.45 : 1);
  const mag = Math.hypot(input.mx, input.my) || 1;
  p.vx = lerp(p.vx, (input.mx / mag) * speed * (input.mx || input.my ? 1 : 0), 0.3);
  p.vy = lerp(p.vy, (input.my / mag) * speed * (input.mx || input.my ? 1 : 0), 0.3);
  if (input.mx !== 0) p.facing = input.mx > 0 ? 1 : -1;

  const hasBall = m.ball.owner === p;
  if (hasBall && input.shootHeld) {
    m.charging = true;
    m.charge = clamp(m.charge + dt * 1.15, 0, 1);
  }
  if (hasBall && input.shootReleased && m.charging) {
    shootBall(m, p, input.aimX, input.aimY, Math.max(m.charge, 0.18), input.curve);
    m.charging = false;
    m.charge = 0;
  }
  if (!input.shootHeld && !input.shootReleased) { m.charging = false; m.charge = 0; }
  if (hasBall && input.passPressed) {
    const mates = m.players.filter((q) => q.team === CALDERA && q !== p && q.role !== 'GK');
    mates.sort((a, b) => {
      const score = (q) => nearestOpponent(m, q).distance + (q.x - p.x) * 0.7 - dist(p, q) * 0.25;
      return score(b) - score(a);
    });
    m.wallPass = { from: p, to: mates[0], timer: 2.4 };
    passBall(m, p, mates[0]);
  }
  if (!hasBall && input.tacklePressed && m.ball.owner && m.ball.owner.team === EMBER) {
    if (dist(p, m.ball.owner) < 52) stealBall(m, p, m.ball.owner);
    else { p.vx *= 1.7; p.vy *= 1.7; sfx.tackle(); } // lunge
  }
}

export function updateMatch(m, input, rawDt) {
  const dt = rawDt * (m.slowmo > 0 ? 0.32 : 1);
  m.time += rawDt;
  if (m.slowmo > 0) m.slowmo -= rawDt;
  if (m.shake > 0) m.shake = Math.max(0, m.shake - rawDt * 26);
  if (m.bannerTimer > 0) m.bannerTimer -= rawDt;
  m.crowdExcitement = Math.max(0, m.crowdExcitement - rawDt * 0.4);
  if (m.wallPass) { m.wallPass.timer -= dt; if (m.wallPass.timer <= 0) m.wallPass = null; }

  for (const pt of m.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt; pt.life -= dt;
  }
  m.particles = m.particles.filter((pt) => pt.life > 0);
  for (const c of m.confetti) {
    c.x += c.vx * rawDt + Math.sin(m.time * 3 + c.rot) * 24 * rawDt;
    c.y += c.vy * rawDt;
    c.rot += c.vr * rawDt;
    c.life -= rawDt;
  }
  m.confetti = m.confetti.filter((c) => c.life > 0 && c.y < H + 30);

  if (m.phase === 'title' || m.phase === 'end') {
    // Idle sway so the title/end scenes feel alive behind the text.
    for (const p of m.players) p.runPhase += rawDt * 2;
    return;
  }

  if (m.phase === 'goal') {
    m.goalTimer -= rawDt;
    ballPhysics(m, dt);
    for (const p of m.players) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.94; p.vy *= 0.94;
      p.runPhase += rawDt * 7;
    }
    if (m.goalTimer <= 0) {
      if (m.clock <= 0) { finishMatch(m); return; }
      m.phase = 'play';
      resetKickoff(m, m.lastScorer && m.lastScorer.team === CALDERA ? EMBER : CALDERA);
      sfx.whistle(1);
    }
    return;
  }

  // phase === 'play'
  m.clock -= dt;
  if (m.clock <= 0) { m.clock = 0; finishMatch(m); return; }

  for (const p of m.players) {
    if (p.kickCooldown > 0) p.kickCooldown -= dt;
    if (p.stun > 0) p.stun -= dt;
    if (p.dive > 0) p.dive -= dt;
  }

  const owner = m.ball.owner;
  for (const p of m.players) {
    if (p.stun > 0) { p.vx *= 0.85; p.vy *= 0.85; continue; }
    if (p === m.controlled && !m.autopilot) controlledUpdate(m, input, dt);
    else if (owner === p) aiCarrier(m, p, dt);
    else aiOffBall(m, p, dt);
  }
  if (m.autopilot) {
    // The demo driver also picks who to control: whoever is closest to the ball.
    const outfield = m.players.filter((q) => q.team === CALDERA && q.role !== 'GK');
    outfield.sort((a, b) => dist(a, m.ball) - dist(b, m.ball));
    m.controlled = m.ball.owner && m.ball.owner.team === CALDERA ? m.ball.owner : outfield[0];
    m.stamina = 1;
  }

  for (const p of m.players) {
    p.x = clamp(p.x + p.vx * dt, PITCH.x - 6, PITCH.x + PITCH.w + 6);
    p.y = clamp(p.y + p.vy * dt, PITCH.y + 14, PITCH.y + PITCH.h - 14);
    const sp = Math.hypot(p.vx, p.vy);
    p.runPhase += dt * (2 + sp * 0.045);
    if (sp > 30 && Math.random() < dt * 6) {
      m.particles.push({
        x: p.x, y: p.y + 16, vx: -p.vx * 0.12, vy: -14,
        life: 0.4, maxLife: 0.4, color: 'rgba(220,255,225,0.5)', size: 2.4,
      });
    }
  }
  ballPhysics(m, dt);
}

function finishMatch(m) {
  m.phase = 'end';
  sfx.whistle(3);
  if (m.score[CALDERA] > m.score[EMBER]) {
    confettiRain(m);
    sfx.goal();
  }
}

// Deterministic staged scenes for screenshots: real game state, posed at
// its most readable moment (cover attack, title, goal celebration, full time).
export function stageScene(m, name) {
  m.autopilot = false;
  if (name === 'title') {
    m.phase = 'title';
    resetKickoff(m, CALDERA);
    return;
  }
  startMatch(m);
  if (name === 'cover' || name === 'play') {
    m.score = [2, 1];
    m.clock = 17.6;
    m.combo = 2;
    m.goldenPoints = 300;
    m.difficulty = 3;
    const place = (team, role, x, y) => {
      const p = m.players.find((q) => q.team === team && q.role === role && !q.placed);
      p.placed = true; p.x = x; p.y = y; p.vx = 60; p.vy = 0; p.facing = team === CALDERA ? 1 : -1;
      return p;
    };
    m.players.forEach((p) => { p.placed = false; });
    place(CALDERA, 'GK', 150, 384);
    place(CALDERA, 'DF', 420, 250);
    place(CALDERA, 'DF', 460, 520);
    place(CALDERA, 'MF', 700, 470);
    const fw = place(CALDERA, 'FW', 880, 360);
    place(EMBER, 'GK', 1216, 392);
    place(EMBER, 'DF', 1010, 300);
    place(EMBER, 'DF', 1046, 452);
    place(EMBER, 'MF', 790, 262);
    place(EMBER, 'FW', 560, 392);
    m.controlled = fw;
    m.ball.owner = fw;
    m.ball.x = fw.x + 24; m.ball.y = fw.y + 4; m.ball.z = 0;
    m.charging = true;
    m.charge = 0.74;
    m.stamina = 0.68;
    showBanner(m, '', '', 0);
  } else if (name === 'goal') {
    m.score = [3, 1];
    m.clock = 9.4;
    m.combo = 3;
    m.goldenPoints = 600;
    const fw = m.players.find((p) => p.team === CALDERA && p.role === 'FW');
    fw.x = 940; fw.y = 340; fw.facing = 1;
    m.controlled = fw;
    m.ball.owner = null;
    m.ball.x = 1246; m.ball.y = 330; m.ball.z = 26; m.ball.vx = 60; m.ball.vy = 0;
    m.ball.shotBy = fw;
    m.phase = 'goal';
    m.goalTimer = 99;
    m.crowdExcitement = 1;
    showBanner(m, 'GOAL! CALDERA', 'Yoga scores · combo x3 · +300 golden points', 99);
    confettiRain(m);
    for (let i = 0; i < 60; i++) {
      const c = m.confetti[i];
      if (c) c.y = Math.random() * 420;
    }
  } else if (name === 'end') {
    m.score = [4, 2];
    m.clock = 0;
    m.combo = 2;
    m.goldenPoints = 1000;
    m.stats = { shots: [11, 7], passes: [26, 19], tackles: 6, saves: 3 };
    m.phase = 'end';
    resetKickoff(m, CALDERA);
    m.phase = 'end';
    confettiRain(m);
    for (const c of m.confetti) c.y = Math.random() * 460;
  }
}
