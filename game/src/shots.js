// The screenshot scenes behind ?shot=title|play|caught|escaped. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (jump or slide before the next hazard, hide when the farmer is close, grab
// corn on the way), so the frame is what a real run looks like and the same seed always
// gives the same frame. The escaped scene starts near the end of the route, so it shows
// the kitchen dash and the finish without simulating the whole thousand metres.
import { FIELD, GOAL_DISTANCE, STEP, TURKEY } from './config.js';
import { EVENT_OVER } from './world.js';
import {
  SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE,
} from './render.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 10;
const CAUGHT_LIMIT_SECONDS = 120;
const ESCAPED_START = 940;
const ESCAPED_LIMIT_SECONDS = 60;

/** The autopilot's move: jump, slide, hide, sprint or dawdle, from the next hazard ahead. */
function autopilot(state, careless) {
  const box = { x: TURKEY.x, width: TURKEY.width };
  let nearest = null;
  let nearestGap = Infinity;
  for (const item of state.obstacles) {
    if (!item.active) continue;
    const gap = item.x - (box.x + box.width);
    if (gap >= -20 && gap < nearestGap) {
      nearestGap = gap;
      nearest = item;
    }
  }
  const move = { jump: false, down: false, left: false, right: false };
  const turkey = state.turkey;
  if (nearest !== null) {
    const speed = state.speed;
    const timeToReach = Math.max(0, nearestGap / speed);
    if (nearest.kind === 'haystack' && state.farmerGap < 170 && turkey.onGround && nearestGap < 40) {
      move.down = true;
      return move;
    }
    if (nearest.kind === 'beam') {
      // The careful pilot slides under; the careless one jumps straight into it.
      if (careless) {
        if (timeToReach < 0.05 && turkey.onGround) move.jump = true;
      } else if (timeToReach < 0.45) move.down = true;
      return move;
    }
    if (nearest.kind === 'knife') {
      // The careful pilot passes under only while the blade is swung high, else waits;
      // the careless one charges straight through.
      if (careless) {
        move.right = true;
        return move;
      }
      const angle = Math.abs(Math.sin(state.elapsed * 2.4 + nearest.phase) * 0.9);
      if (angle > 0.55 || nearestGap > 260) move.right = true;
      else if (nearestGap < 130) move.left = true;
      return move;
    }
    if (nearest.kind === 'puddle' || nearest.kind === 'gravy') {
      // The careless pilot never bothers jumping the puddles.
      if (!careless && timeToReach < 0.3 && turkey.onGround) move.jump = true;
      return move;
    }
    // Solid things: jump over them, far too late when careless (so it mistimes the landing).
    const jumpAt = careless ? 0.05 : 0.28;
    if (timeToReach < jumpAt && turkey.onGround) move.jump = true;
    else if (timeToReach > 0.6) move.right = true;
    return move;
  }
  // Nothing ahead: sprint to open the gap, and grab a low feather on the way.
  move.right = true;
  for (const item of state.pickups) {
    if (!item.active || item.kind !== 'feather') continue;
    const gap = item.x - (box.x + box.width);
    if (gap > 0 && gap < state.speed * 0.42 && turkey.onGround) move.jump = true;
  }
  return move;
}

/**
 * Set `world` to the named scene (title, play, caught or escaped; any other name is
 * title) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'caught' && name !== 'escaped') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      world.step(STEP, { jump: false, down: false, left: false, right: false }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'escaped') {
    world.state.distance = ESCAPED_START;
    world.state.score = ESCAPED_START;
    for (let i = 0; i < ESCAPED_LIMIT_SECONDS / STEP; i += 1) {
      if (world.step(STEP, autopilot(world.state, false), false) & EVENT_OVER) break;
    }
    return { screen: world.state.escaped ? SCREEN_ESCAPED : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  const limit = name === 'caught' ? CAUGHT_LIMIT_SECONDS : PLAY_SECONDS;
  const careless = name === 'caught';
  for (let i = 0; i < limit / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state, careless), false) & EVENT_OVER) break;
  }
  if (name === 'caught') {
    return { screen: world.state.over ? SCREEN_CAUGHT : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
}
