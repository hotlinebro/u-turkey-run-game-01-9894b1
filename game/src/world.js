// The game's rules and state, with no drawing and no browser in it: the turkey, the
// farmer chasing it, the hazards of each stage, spawning, collisions, score, lives and
// the escape. step() advances one fixed step and returns what happened as bit flags, so
// the caller can react (sound, announcements) without the world knowing about screens.
// Nothing here allocates after createWorld returns.

import {
  FARMER, FIELD, GOAL_DISTANCE, LIVES, PX_PER_METRE, RUN, SCORE, STAGES, TURKEY,
} from './config.js';
import { pick, range } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_OVER = 4;
export const EVENT_HIDE = 8;
export const EVENT_STAGE = 16;
export const EVENT_STUMBLE = 32;
export const EVENT_SPOTTED = 64;

const POOL_OBSTACLES = 24;
const POOL_PICKUPS = 16;
const POOL_PARTICLES = 48;

/** Collision box of a hazard kind, in pixels, standing on the ground unless noted. */
const SHAPES = {
  fence: { w: 26, h: 78 },
  bale: { w: 72, h: 66 },
  puddle: { w: 96, h: 12 },
  haystack: { w: 116, h: 98 },
  crate: { w: 66, h: 66 },
  pitchfork: { w: 30, h: 92 },
  beam: { w: 130, h: 40, hang: true },
  oven: { w: 84, h: 120 },
  knife: { w: 24, h: 230, hang: true },
  pot: { w: 82, h: 58 },
  gravy: { w: 116, h: 10 },
};

/** Hazards the turkey stumbles through (slowed, farmer gains) instead of being hurt by. */
const STUMBLE_KINDS = new Set(['puddle', 'gravy']);

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = {
    y: FIELD.groundY - TURKEY.height,
    vy: 0,
    onGround: true,
    sliding: false,
    hiding: false,
    hideTimer: 0,
    invulnerable: 0,
    runPhase: 0,
  };
  const obstacles = [];
  for (let i = 0; i < POOL_OBSTACLES; i += 1) {
    obstacles.push({ active: false, kind: 'fence', x: 0, y: 0, width: 0, height: 0, phase: 0 });
  }
  const pickups = [];
  for (let i = 0; i < POOL_PICKUPS; i += 1) {
    pickups.push({ active: false, kind: 'corn', x: 0, y: 0, width: 0, height: 0 });
  }
  const particles = [];
  for (let i = 0; i < POOL_PARTICLES; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, color: '#ffffff', size: 3 });
  }
  const state = {
    turkey,
    obstacles,
    pickups,
    particles,
    distance: 0,
    score: 0,
    lives: LIVES,
    farmerGap: FARMER.startGap,
    speed: RUN.base,
    stageIndex: 0,
    elapsed: 0,
    spawnTimer: 1.2,
    pickupTimer: 0.8,
    dustTimer: 0,
    over: false,
    escaped: false,
    cause: '',
    spotted: false,
    slowTimer: 0,
    scrollX: 0,
  };

  function reset() {
    turkey.y = FIELD.groundY - TURKEY.height;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.sliding = false;
    turkey.hiding = false;
    turkey.hideTimer = 0;
    turkey.invulnerable = 0;
    turkey.runPhase = 0;
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
    for (const item of particles) item.active = false;
    state.distance = 0;
    state.score = 0;
    state.lives = LIVES;
    state.farmerGap = FARMER.startGap;
    state.speed = RUN.base;
    state.stageIndex = 0;
    state.elapsed = 0;
    state.spawnTimer = 1.2;
    state.pickupTimer = 0.8;
    state.dustTimer = 0;
    state.over = false;
    state.escaped = false;
    state.cause = '';
    state.spotted = false;
    state.slowTimer = 0;
    state.scrollX = 0;
  }

  function free(list) {
    for (let i = 0; i < list.length; i += 1) if (!list[i].active) return list[i];
    return null;
  }

  function burst(x, y, color, count, speed) {
    let made = 0;
    for (let i = 0; i < particles.length && made < count; i += 1) {
      const p = particles[i];
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      const angle = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v - 60;
      p.life = 0.5 + random() * 0.4;
      p.color = color;
      p.size = 3 + random() * 4;
      made += 1;
    }
  }

  function stageFor(distance) {
    for (let i = STAGES.length - 1; i >= 0; i -= 1) {
      if (distance >= STAGES[i].from) return i;
    }
    return 0;
  }

  function spawnObstacle() {
    const item = free(obstacles);
    if (item === null) return;
    const stage = STAGES[state.stageIndex];
    const kind = pick(random, stage.hazards);
    const shape = SHAPES[kind];
    item.active = true;
    item.kind = kind;
    item.width = shape.w;
    item.height = shape.h;
    item.x = FIELD.width + range(random, 0, 120);
    // Hanging hazards (beam, knife) dangle from above; the rest stand on the ground.
    item.y = shape.hang ? FIELD.groundY - shape.h : FIELD.groundY - shape.h;
    if (kind === 'beam') item.y = FIELD.groundY - 40;
    if (kind === 'knife') {
      item.y = 380;
      item.phase = random() * Math.PI * 2;
    } else {
      item.phase = 0;
    }
  }

  function spawnPickup() {
    const item = free(pickups);
    if (item === null) return;
    item.active = true;
    item.kind = random() < 0.72 ? 'corn' : 'feather';
    item.width = 26;
    item.height = 26;
    item.x = FIELD.width + range(random, 0, 80);
    // Corn sits where a running turkey grabs it; a feather floats up where a jump earns it.
    item.y = item.kind === 'corn'
      ? FIELD.groundY - 34
      : FIELD.groundY - range(random, 150, 210);
  }

  /** The turkey's collision box right now (shorter while sliding). */
  function turkeyBox() {
    const height = turkey.sliding ? TURKEY.slideHeight : TURKEY.height;
    return {
      x: TURKEY.x,
      y: turkey.y + (TURKEY.height - height),
      width: TURKEY.width,
      height,
    };
  }

  /** The swinging carving knife's blade box at its current angle. */
  function knifeBox(item) {
    const angle = Math.sin(state.elapsed * 2.4 + item.phase) * 0.9;
    const tipX = item.x + Math.sin(angle) * item.height;
    const tipY = item.y + Math.cos(angle) * item.height;
    return {
      x: Math.min(item.x, tipX) - 12,
      y: Math.min(item.y, tipY),
      width: Math.abs(tipX - item.x) + 24,
      height: Math.abs(tipY - item.y),
      angle,
    };
  }

  /**
   * One fixed step. `input` is { jump, down, left, right } (jump is an edge: true only on
   * the frame the key went down). With `harmless` set (the title screen's backdrop) the
   * world scrolls but nothing touches the turkey and nothing scores.
   */
  function step(dt, input, harmless) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;

    const stageIndex = stageFor(state.distance);
    if (stageIndex !== state.stageIndex) {
      state.stageIndex = stageIndex;
      events |= EVENT_STAGE;
    }
    const stage = STAGES[state.stageIndex];

    // Speed: sprint with right, dawdle with left, stumble slows, hiding stops the run.
    let speed = RUN.base + RUN.perStage * state.stageIndex;
    if (input.right) speed = RUN.sprint + RUN.perStage * state.stageIndex;
    else if (input.left) speed = RUN.slow;
    if (state.slowTimer > 0) {
      state.slowTimer = Math.max(0, state.slowTimer - dt);
      speed *= 0.55;
    }
    if (turkey.hiding) speed = 0;
    state.speed = speed;

    // The turkey's vertical motion: jump, gravity, land.
    if (turkey.hideTimer > 0) {
      turkey.hideTimer = Math.max(0, turkey.hideTimer - dt);
      if (turkey.hideTimer === 0) {
        turkey.hiding = false;
        turkey.invulnerable = Math.max(turkey.invulnerable, 0.6);
      }
    }
    if (input.jump && turkey.onGround && !turkey.hiding) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.onGround = false;
      turkey.sliding = false;
    }
    turkey.sliding = input.down && turkey.onGround && !turkey.hiding;
    if (!turkey.onGround) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      const groundTop = FIELD.groundY - TURKEY.height;
      if (turkey.y >= groundTop) {
        turkey.y = groundTop;
        turkey.vy = 0;
        turkey.onGround = true;
      }
    }
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);
    turkey.runPhase += (speed / 60) * dt;

    // The farmer: clean running opens the gap, dawdling closes it, hiding loses the trail.
    if (!harmless) {
      state.farmerGap += FARMER.recoverPerSecond * dt;
      if (input.left) state.farmerGap -= FARMER.closePerSecond * dt;
      if (state.farmerGap > 420) state.farmerGap = 420;
      if (!state.spotted && state.farmerGap < 120) {
        state.spotted = true;
        events |= EVENT_SPOTTED;
      } else if (state.spotted && state.farmerGap > 200) {
        state.spotted = false;
      }
    }

    // Forward progress: distance, score and the scrolling backdrop.
    if (!harmless) {
      const gained = (speed * dt) / PX_PER_METRE;
      state.distance += gained;
      state.score += gained * SCORE.perMetre;
    }
    state.scrollX += speed * dt;

    // Spawning: hazards on the stage's rhythm, pickups between them.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      state.spawnTimer = stage.spawnEvery * range(random, 0.85, 1.25);
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup();
      state.pickupTimer = range(random, 1.6, 3.2);
    }

    // Dust puffs at the turkey's feet while it runs on the ground.
    state.dustTimer -= dt;
    if (state.dustTimer <= 0 && turkey.onGround && !turkey.hiding && speed > 0) {
      burst(TURKEY.x + 8, FIELD.groundY - 4, '#c9a06a', 1, 40);
      state.dustTimer = 0.12;
    }

    const box = turkeyBox();

    for (let i = 0; i < obstacles.length; i += 1) {
      const item = obstacles[i];
      if (!item.active) continue;
      item.x -= speed * dt;
      if (item.x + item.width < -40) {
        item.active = false;
        continue;
      }
      if (harmless || turkey.hiding) continue;
      const hitBox = item.kind === 'knife' ? knifeBox(item) : item;
      if (!overlaps(box, hitBox)) {
        // Hiding in a haystack: press down while overlapping one on the ground.
        if (item.kind === 'haystack' && input.down && turkey.onGround && overlaps(box, item)) {
          turkey.hiding = true;
          turkey.hideTimer = TURKEY.hideTime;
          state.farmerGap = Math.min(420, state.farmerGap + FARMER.gapOnHide);
          state.score += SCORE.hideBonus;
          events |= EVENT_HIDE;
        }
        continue;
      }
      if (STUMBLE_KINDS.has(item.kind)) {
        item.active = false;
        state.slowTimer = 0.6;
        state.farmerGap -= FARMER.gapOnStumble;
        events |= EVENT_STUMBLE;
        continue;
      }
      if (turkey.invulnerable > 0) continue;
      item.active = false;
      state.lives -= 1;
      state.farmerGap -= FARMER.gapOnHit;
      turkey.invulnerable = TURKEY.invulnerable;
      burst(TURKEY.x + 30, turkey.y + 20, '#fff1d6', 10, 220);
      burst(TURKEY.x + 30, turkey.y + 20, '#d2691e', 6, 160);
      events |= EVENT_HIT;
      if (state.lives <= 0) {
        state.over = true;
        state.escaped = false;
        state.cause = 'tumbled';
        events |= EVENT_OVER;
        break;
      }
    }

    for (let i = 0; i < pickups.length; i += 1) {
      const item = pickups[i];
      if (!item.active) continue;
      item.x -= speed * dt;
      if (item.x + item.width < -40) {
        item.active = false;
        continue;
      }
      if (harmless || turkey.hiding) continue;
      if (overlaps(box, item)) {
        item.active = false;
        state.score += item.kind === 'corn' ? SCORE.corn : SCORE.feather;
        burst(item.x + 13, item.y + 13, item.kind === 'corn' ? '#f2c94c' : '#fff1d6', 5, 120);
        events |= EVENT_PICKUP;
      }
    }

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
    }

    // Caught: the farmer closed the gap. Escaped: the turkey covered the whole route.
    if (!harmless && !state.over) {
      if (state.farmerGap <= FARMER.catchGap) {
        state.over = true;
        state.escaped = false;
        state.cause = 'caught';
        events |= EVENT_OVER;
      } else if (state.distance >= GOAL_DISTANCE) {
        state.over = true;
        state.escaped = true;
        state.cause = 'escaped';
        state.score += SCORE.escapeBonus;
        events |= EVENT_OVER;
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, turkeyBox, knifeBox };
}
