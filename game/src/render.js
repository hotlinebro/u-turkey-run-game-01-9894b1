// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Everything is flat canvas shapes in one autumn palette: the turkey, the farmer
// with his pitchfork, the farmyard, the barn and the kitchen, the HUD and the panels.

import { FIELD, FONT, GOAL_DISTANCE, LIVES, PALETTE, STAGES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

const PANEL = { width: 640, top: 150, line: 32, bottom: 150 };
const LIFE_SIZE = 22;
const LIFE_GAP = 8;
const BUTTON = { width: 260, height: 56 };

function cachedLabel(prefix) {
  let value = null;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const distanceLabel = cachedLabel('');
  const finalLabel = cachedLabel('SCORE ');
  const bestLabel = cachedLabel('BEST ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  // ---- Backdrops -----------------------------------------------------------

  function drawSky(state) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(0.55, PALETTE.skyMid);
    gradient.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun.
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(1060, 130, 52, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255, 209, 102, 0.35)';
    context.beginPath();
    context.arc(1060, 130, 74, 0, Math.PI * 2);
    context.fill();
    // Drifting clouds, slow parallax.
    context.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 360 - state.scrollX * 0.15) % (FIELD.width + 240) + FIELD.width + 240) % (FIELD.width + 240) - 120;
      const cy = 70 + i * 42;
      context.beginPath();
      context.ellipse(cx, cy, 64, 20, 0, 0, Math.PI * 2);
      context.ellipse(cx + 44, cy + 8, 44, 16, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawFarmyard(state) {
    drawSky(state);
    // Rolling hills and a distant red barn.
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    context.quadraticCurveTo(320, 480, 700, FIELD.groundY);
    context.quadraticCurveTo(1020, 520, FIELD.width, FIELD.groundY);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.barnRed;
    context.fillRect(880, 470, 150, 148);
    context.fillStyle = PALETTE.barnDark;
    context.beginPath();
    context.moveTo(860, 472);
    context.lineTo(955, 420);
    context.lineTo(1050, 472);
    context.closePath();
    context.fill();
    context.fillStyle = '#fff8ec';
    context.fillRect(945, 500, 22, 30);
    // Ground and a fence line scrolling past.
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.groundTop;
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);
    context.fillStyle = PALETTE.obstacleWood;
    const offset = state.scrollX % 140;
    for (let x = -offset; x < FIELD.width; x += 140) {
      context.fillRect(x, FIELD.groundY - 58, 10, 58);
      context.fillRect(x, FIELD.groundY - 52, 140, 8);
      context.fillRect(x, FIELD.groundY - 28, 140, 8);
    }
  }

  function drawBarn(state) {
    // Inside the barn: dark wooden walls, beams, hanging lanterns, plank floor.
    context.fillStyle = '#5d3a1e';
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    context.fillStyle = '#4a2c15';
    for (let x = 0; x < FIELD.width; x += 90) context.fillRect(x, 0, 4, FIELD.groundY);
    context.fillStyle = '#3a2210';
    context.fillRect(0, 120, FIELD.width, 18);
    context.fillRect(0, 300, FIELD.width, 18);
    const offset = state.scrollX % 220;
    for (let x = -offset; x < FIELD.width; x += 220) {
      context.strokeStyle = '#2e1a0c';
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(x + 110, 138);
      context.lineTo(x + 110, 190);
      context.stroke();
      context.fillStyle = PALETTE.sun;
      context.beginPath();
      context.arc(x + 110, 206, 16, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(255, 209, 102, 0.3)';
      context.beginPath();
      context.arc(x + 110, 206, 30, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = '#7a4a22';
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = '#8a5a2b';
    for (let x = 0; x < FIELD.width; x += 120) context.fillRect(x, FIELD.groundY, 3, FIELD.height - FIELD.groundY);
    // Hay piles, sacks and a ladder leaning on the wall, scrolling past slowly.
    const barnOffset = state.scrollX % 420;
    for (let x = 60 - barnOffset; x < FIELD.width; x += 420) {
      context.fillStyle = PALETTE.hay;
      context.beginPath();
      context.moveTo(x, FIELD.groundY);
      context.quadraticCurveTo(x + 55, FIELD.groundY - 86, x + 110, FIELD.groundY);
      context.closePath();
      context.fill();
      context.fillStyle = '#c9a06a';
      context.beginPath();
      context.ellipse(x + 170, FIELD.groundY - 22, 34, 22, 0, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.ellipse(x + 230, FIELD.groundY - 18, 28, 18, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.strokeStyle = '#a9713a';
    context.lineWidth = 8;
    const ladderX = 1080 - ((state.scrollX * 0.5) % 1280);
    context.beginPath();
    context.moveTo(ladderX, FIELD.groundY);
    context.lineTo(ladderX + 40, 340);
    context.moveTo(ladderX + 44, FIELD.groundY);
    context.lineTo(ladderX + 84, 340);
    context.stroke();
    context.lineWidth = 5;
    for (let i = 0; i < 4; i += 1) {
      const ly = FIELD.groundY - 50 - i * 62;
      context.beginPath();
      context.moveTo(ladderX + 8 + i * 8, ly);
      context.lineTo(ladderX + 52 + i * 8, ly);
      context.stroke();
    }
  }

  function drawKitchen(state) {
    // The kitchen: pink tiled walls, a window on the farm, a checked floor.
    context.fillStyle = PALETTE.kitchenWall;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    context.fillStyle = PALETTE.kitchenTile;
    for (let y = 0; y < FIELD.groundY; y += 64) context.fillRect(0, y, FIELD.width, 3);
    for (let x = 0; x < FIELD.width; x += 64) context.fillRect(x, 0, 3, FIELD.groundY);
    // Window with the autumn sky outside.
    context.fillStyle = '#fff8ec';
    context.fillRect(90, 90, 220, 170);
    context.fillStyle = PALETTE.skyMid;
    context.fillRect(102, 102, 196, 146);
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(250, 140, 22, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.hillFar;
    context.fillRect(102, 210, 196, 38);
    context.fillStyle = '#fff8ec';
    context.fillRect(192, 102, 8, 146);
    context.fillRect(102, 168, 196, 8);
    // Hanging pots and a shelf with jars, scrolling slowly.
    context.fillStyle = '#3a2c22';
    const offset = state.scrollX % 260;
    for (let x = 420 - offset; x < FIELD.width; x += 260) {
      context.fillRect(x, 60, 6, 40);
      context.fillStyle = '#5b5f6b';
      context.beginPath();
      context.arc(x + 3, 122, 26, 0, Math.PI);
      context.fill();
      context.fillStyle = '#3a2c22';
    }
    context.fillStyle = '#6b4423';
    context.fillRect(0, 330, FIELD.width, 14);
    // Checked kitchen floor.
    for (let y = FIELD.groundY; y < FIELD.height; y += 34) {
      for (let x = 0; x < FIELD.width; x += 68) {
        context.fillStyle = ((x / 68 + y / 34) % 2 === 0) ? '#e8dcc8' : '#c9a06a';
        context.fillRect(x, y, 68, 34);
      }
    }
  }

  // ---- Characters ----------------------------------------------------------

  /** The turkey, facing right: fan tail, brown body, head with wattle, running legs. */
  function drawTurkey(state) {
    const turkey = state.turkey;
    if (turkey.hiding) {
      // Hidden in the haystack: only a few tail feathers poke out.
      context.fillStyle = PALETTE.turkeyTail[1];
      context.beginPath();
      context.ellipse(330, FIELD.groundY - 96, 10, 22, -0.4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.turkeyTail[2];
      context.beginPath();
      context.ellipse(348, FIELD.groundY - 100, 9, 20, 0.3, 0, Math.PI * 2);
      context.fill();
      return;
    }
    const sliding = turkey.sliding;
    const cx = 300 + 31;
    const base = turkey.y + 54;
    const bob = turkey.onGround ? Math.sin(turkey.runPhase * 10) * 2 : 0;
    const bodyY = base - 26 + bob;
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    if (turkey.invulnerable > 0 && Math.floor(turkey.invulnerable * 10) % 2 === 0) return;
    // Tail fan.
    for (let i = 0; i < 4; i += 1) {
      const angle = -0.9 + i * 0.55;
      context.fillStyle = PALETTE.turkeyTail[i];
      context.save();
      context.translate(cx - 22, bodyY - 6);
      context.rotate(angle);
      context.beginPath();
      context.ellipse(-16, 0, 26, 11, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Body.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, bodyY, sliding ? 34 : 28, sliding ? 14 : 24, sliding ? 0.25 : 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyDark;
    context.beginPath();
    context.ellipse(cx - 6, bodyY + 6, 18, 12, 0, 0, Math.PI * 2);
    context.fill();
    // Head, beak and wattle at the front.
    const headX = cx + (sliding ? 30 : 22);
    const headY = sliding ? bodyY - 8 : bodyY - 30;
    context.fillStyle = PALETTE.turkeyHead;
    context.beginPath();
    context.arc(headX, headY, 12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyBeak;
    context.beginPath();
    context.moveTo(headX + 10, headY - 2);
    context.lineTo(headX + 24, headY + 3);
    context.lineTo(headX + 10, headY + 7);
    context.closePath();
    context.fill();
    context.fillStyle = '#2b2b2b';
    context.beginPath();
    context.arc(headX + 4, headY - 4, 2.5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyWattle;
    context.beginPath();
    context.ellipse(headX + 8, headY + 10, 4, 7, 0.3, 0, Math.PI * 2);
    context.fill();
    // Legs: alternating strides while running, tucked while airborne.
    context.strokeStyle = '#e8a33c';
    context.lineWidth = 4;
    const stride = turkey.onGround ? Math.sin(turkey.runPhase * 10) * 10 : 8;
    context.beginPath();
    context.moveTo(cx - 8, bodyY + 18);
    context.lineTo(cx - 8 + stride, base);
    context.moveTo(cx + 8, bodyY + 18);
    context.lineTo(cx + 8 - stride, base);
    context.stroke();
  }

  /** The farmer, running in from the left with his pitchfork, closer as the gap shrinks. */
  function drawFarmer(state) {
    const gap = state.farmerGap;
    const width = 64;
    const x = 300 - gap - width;
    if (x + width < -20) return;
    const base = FIELD.groundY;
    const bob = Math.sin(state.elapsed * 14) * 2;
    const stride = Math.sin(state.elapsed * 14) * 12;
    const bodyY = base - 52 + bob;
    // Legs in blue overalls.
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(x + 26, bodyY + 22);
    context.lineTo(x + 26 + stride, base);
    context.moveTo(x + 40, bodyY + 22);
    context.lineTo(x + 40 - stride, base);
    context.stroke();
    // Overalls and green shirt.
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(x + 20, bodyY + 2, 26, 26);
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(x + 18, bodyY - 18, 30, 24);
    // Head, beard and straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(x + 33, bodyY - 30, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerBeard;
    context.beginPath();
    context.ellipse(x + 33, bodyY - 20, 11, 8, 0, 0, Math.PI);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(x + 33, bodyY - 40, 22, 6, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(x + 22, bodyY - 54, 22, 15);
    // Angry eyes.
    context.fillStyle = '#2b2b2b';
    context.fillRect(x + 36, bodyY - 34, 3, 3);
    // Pitchfork held high.
    context.strokeStyle = '#6b4423';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(x + 52, bodyY + 10);
    context.lineTo(x + 62, bodyY - 62);
    context.stroke();
    context.strokeStyle = '#dfe3e8';
    context.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath();
      context.moveTo(x + 62 + i * 6, bodyY - 62);
      context.lineTo(x + 62 + i * 6, bodyY - 78);
      context.stroke();
    }
    if (gap < 120) {
      text('HE\'S RIGHT BEHIND YOU!', x + 30, bodyY - 92, 20, PALETTE.danger, 'center', true);
    }
  }

  // ---- Hazards and pickups -------------------------------------------------

  function drawObstacle(state, item) {
    const x = item.x;
    const y = item.y;
    const w = item.width;
    const h = item.height;
    switch (item.kind) {
      case 'fence': {
        context.fillStyle = PALETTE.obstacleWood;
        context.fillRect(x, y + 8, w, h - 8);
        context.fillRect(x - 8, y + 18, w + 16, 8);
        context.fillRect(x - 8, y + 44, w + 16, 8);
        break;
      }
      case 'bale': {
        context.fillStyle = PALETTE.hay;
        context.beginPath();
        context.arc(x + w / 2, y + h / 2, w / 2, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#b8933f';
        context.lineWidth = 3;
        context.beginPath();
        context.arc(x + w / 2, y + h / 2, w / 2 - 8, 0, Math.PI * 2);
        context.stroke();
        context.beginPath();
        context.arc(x + w / 2, y + h / 2, w / 4, 0, Math.PI * 2);
        context.stroke();
        break;
      }
      case 'puddle': {
        context.fillStyle = '#7a5c2e';
        context.beginPath();
        context.ellipse(x + w / 2, y + h / 2, w / 2, 8, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = 'rgba(255, 255, 255, 0.25)';
        context.beginPath();
        context.ellipse(x + w / 2 - 14, y + h / 2 - 2, 18, 3, 0, 0, Math.PI * 2);
        context.fill();
        break;
      }
      case 'haystack': {
        context.fillStyle = PALETTE.hay;
        context.beginPath();
        context.moveTo(x, y + h);
        context.quadraticCurveTo(x + w / 2, y - 26, x + w, y + h);
        context.closePath();
        context.fill();
        context.strokeStyle = '#b8933f';
        context.lineWidth = 3;
        for (let i = 1; i <= 3; i += 1) {
          context.beginPath();
          context.moveTo(x + (w * i) / 4, y + h);
          context.quadraticCurveTo(x + (w * i) / 4, y + 20, x + (w * i) / 4 + 8, y + 6);
          context.stroke();
        }
        if (!state.turkey.hiding) text('HIDE! ↓', x + w / 2, y - 14, 18, PALETTE.text, 'center', true);
        break;
      }
      case 'crate': {
        context.fillStyle = '#a9713a';
        context.fillRect(x, y, w, h);
        context.strokeStyle = '#6b4423';
        context.lineWidth = 4;
        context.strokeRect(x + 2, y + 2, w - 4, h - 4);
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + w, y + h);
        context.moveTo(x + w, y);
        context.lineTo(x, y + h);
        context.stroke();
        break;
      }
      case 'pitchfork': {
        context.strokeStyle = '#6b4423';
        context.lineWidth = 6;
        context.beginPath();
        context.moveTo(x + w / 2, y + h);
        context.lineTo(x + w / 2, y + 18);
        context.stroke();
        context.strokeStyle = '#dfe3e8';
        context.lineWidth = 3;
        for (let i = -1; i <= 1; i += 1) {
          context.beginPath();
          context.moveTo(x + w / 2 + i * 9, y + 18);
          context.lineTo(x + w / 2 + i * 9, y);
          context.stroke();
        }
        break;
      }
      case 'beam': {
        context.fillStyle = PALETTE.obstacleWood;
        context.fillRect(x, y, w, h);
        context.fillStyle = '#4a2c15';
        context.fillRect(x, y + h - 8, w, 8);
        text('SLIDE! ↓', x + w / 2, y - 14, 18, PALETTE.text, 'center', true);
        break;
      }
      case 'oven': {
        const flicker = Math.sin(state.elapsed * 9 + x) * 4;
        context.fillStyle = PALETTE.oven;
        roundRect(x, y + 34, w, h - 34, 8);
        context.fill();
        context.fillStyle = '#2b2f38';
        roundRect(x + 12, y + 52, w - 24, 46, 6);
        context.fill();
        // Flames licking out of the oven door.
        for (let i = 0; i < 3; i += 1) {
          context.fillStyle = PALETTE.ovenFire[i];
          context.beginPath();
          context.ellipse(x + 24 + i * 32, y + 52 - flicker * (i % 2 ? 1 : 0.5), 14, 22 + flicker, 0, 0, Math.PI * 2);
          context.fill();
        }
        context.fillStyle = '#c9ced6';
        context.fillRect(x + 14, y + 112, w - 28, 8);
        context.fillStyle = PALETTE.danger;
        context.beginPath();
        context.arc(x + w - 18, y + 46, 5, 0, Math.PI * 2);
        context.fill();
        break;
      }
      case 'knife': {
        const angle = Math.sin(state.elapsed * 2.4 + item.phase) * 0.9;
        const pivotX = x + 12;
        const pivotY = y;
        const tipX = pivotX + Math.sin(angle) * h;
        const tipY = pivotY + Math.cos(angle) * h;
        // The rack it hangs from.
        context.fillStyle = '#3a2c22';
        context.fillRect(pivotX - 40, pivotY - 14, 80, 10);
        context.strokeStyle = PALETTE.knifeHandle;
        context.lineWidth = 10;
        context.beginPath();
        context.moveTo(pivotX, pivotY);
        context.lineTo(pivotX + Math.sin(angle) * 46, pivotY + Math.cos(angle) * 46);
        context.stroke();
        context.strokeStyle = PALETTE.knifeBlade;
        context.lineWidth = 16;
        context.beginPath();
        context.moveTo(pivotX + Math.sin(angle) * 46, pivotY + Math.cos(angle) * 46);
        context.lineTo(tipX, tipY);
        context.stroke();
        context.fillStyle = PALETTE.knifeBlade;
        context.beginPath();
        context.moveTo(tipX - 8, tipY);
        context.lineTo(tipX + 8, tipY);
        context.lineTo(tipX, tipY + 22);
        context.closePath();
        context.fill();
        break;
      }
      case 'pot': {
        context.fillStyle = '#3f4a5a';
        context.beginPath();
        context.ellipse(x + w / 2, y + 10, w / 2, 12, 0, 0, Math.PI);
        context.fill();
        context.fillRect(x, y + 10, w, h - 22);
        context.beginPath();
        context.ellipse(x + w / 2, y + h - 12, w / 2, 10, 0, 0, Math.PI);
        context.fill();
        context.fillStyle = 'rgba(255,255,255,0.5)';
        context.beginPath();
        context.ellipse(x + w / 2 - 12, y + 6, 16, 6, 0, 0, Math.PI * 2);
        context.fill();
        break;
      }
      case 'gravy': {
        context.fillStyle = '#a4713b';
        context.beginPath();
        context.ellipse(x + w / 2, y + h / 2, w / 2, 7, 0, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#c98a4a';
        context.beginPath();
        context.ellipse(x + w / 2 + 10, y + h / 2 - 1, w / 4, 3, 0, 0, Math.PI * 2);
        context.fill();
        break;
      }
      default:
        break;
    }
  }

  function drawPickup(item) {
    if (item.kind === 'corn') {
      context.fillStyle = PALETTE.corn;
      context.beginPath();
      context.ellipse(item.x + 13, item.y + 13, 9, 13, 0.2, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#7a9e3f';
      context.beginPath();
      context.ellipse(item.x + 13, item.y + 2, 10, 5, 0, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = PALETTE.feather;
      context.beginPath();
      context.ellipse(item.x + 13, item.y + 13, 6, 12, 0.5, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#d9c9a3';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(item.x + 13, item.y + 2);
      context.lineTo(item.x + 13, item.y + 24);
      context.stroke();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      context.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
      context.fillStyle = p.color;
      context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    context.globalAlpha = 1;
  }

  // ---- HUD and panels ------------------------------------------------------

  function drawHud(state, best) {
    context.textBaseline = 'top';
    text(scoreLabel(Math.floor(state.score)), 24, 18, 28, PALETTE.text, 'left', true);
    text(distanceLabel(`${Math.floor(state.distance)}m / ${GOAL_DISTANCE}m`), 24, 52, 20, PALETTE.muted, 'left');
    // Distance bar with the three stages and the goal flag.
    const barX = 340;
    const barW = 600;
    const barY = 26;
    context.fillStyle = 'rgba(58, 36, 21, 0.55)';
    roundRect(barX, barY, barW, 16, 8);
    context.fill();
    const progress = Math.min(1, state.distance / GOAL_DISTANCE);
    context.fillStyle = PALETTE.good;
    roundRect(barX, barY, Math.max(16, barW * progress), 16, 8);
    context.fill();
    for (let i = 1; i < STAGES.length; i += 1) {
      const mx = barX + (barW * STAGES[i].from) / GOAL_DISTANCE;
      context.fillStyle = PALETTE.text;
      context.fillRect(mx - 1, barY - 4, 2, 24);
    }
    text(STAGES[state.stageIndex].name, barX + barW / 2, 50, 20, PALETTE.text, 'center', true);
    // Goal flag.
    context.fillStyle = '#3a2415';
    context.fillRect(barX + barW + 6, barY - 6, 3, 28);
    context.fillStyle = PALETTE.good;
    context.beginPath();
    context.moveTo(barX + barW + 9, barY - 6);
    context.lineTo(barX + barW + 30, barY + 1);
    context.lineTo(barX + barW + 9, barY + 8);
    context.closePath();
    context.fill();
    // Hearts.
    const firstHeart = FIELD.width - 24 - LIVES * (LIFE_SIZE + LIFE_GAP) + LIFE_GAP;
    text('LIVES', firstHeart - 14, 20, 20, PALETTE.text, 'right', true);
    for (let life = 0; life < LIVES; life += 1) {
      const hx = firstHeart + life * (LIFE_SIZE + LIFE_GAP);
      context.fillStyle = life < state.lives ? PALETTE.danger : 'rgba(58, 36, 21, 0.5)';
      context.beginPath();
      context.arc(hx + 7, 28, 7, 0, Math.PI * 2);
      context.arc(hx + 16, 28, 7, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(hx, 30);
      context.lineTo(hx + 23, 30);
      context.lineTo(hx + 11.5, 46);
      context.closePath();
      context.fill();
    }
    // Farmer proximity meter.
    const meterX = FIELD.width - 24 - 200;
    const meterY = 62;
    text('FARMER', meterX - 10, meterY - 2, 16, state.farmerGap < 120 ? PALETTE.danger : PALETTE.muted, 'right', true);
    context.fillStyle = 'rgba(58, 36, 21, 0.55)';
    roundRect(meterX, meterY, 200, 12, 6);
    context.fill();
    const closeness = 1 - Math.min(1, state.farmerGap / 420);
    context.fillStyle = closeness > 0.7 ? PALETTE.danger : PALETTE.sun;
    roundRect(meterX, meterY, Math.max(8, 200 * closeness), 12, 6);
    context.fill();
    text(bestLabel(best), 24, FIELD.height - 34, 18, PALETTE.muted, 'left');
    text('P pause · M sound · → sprint · ↓ slide / hide', FIELD.width - 24, FIELD.height - 34, 18, PALETTE.muted, 'right');
  }

  function drawButton(id, label, y) {
    const x = (FIELD.width - BUTTON.width) / 2;
    context.fillStyle = PALETTE.sun;
    roundRect(x, y, BUTTON.width, BUTTON.height, 12);
    context.fill();
    context.fillStyle = PALETTE.textDark;
    context.textBaseline = 'middle';
    text(label, FIELD.width / 2, y + BUTTON.height / 2 + 1, 24, PALETTE.textDark, 'center', true);
    context.textBaseline = 'alphabetic';
    return { id, x, y, width: BUTTON.width, height: BUTTON.height };
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, PANEL.width, height, 16);
    context.fill();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + PANEL.top + i * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 22, PALETTE.corn, 'center');
    return { x, y, width: PANEL.width, height };
  }

  /** The clickable buttons on a screen, in logical coordinates (for the mouse). */
  function buttonsFor(screen, panel) {
    if (screen === SCREEN_TITLE) return [drawButton('start', 'START THE ESCAPE', panel.y + panel.height - 108)];
    if (screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED) {
      return [drawButton('restart', 'RUN AGAIN', panel.y + panel.height - 108)];
    }
    if (screen === SCREEN_PAUSED) return [drawButton('resume', 'RESUME', panel.y + panel.height - 108)];
    return [];
  }

  function drawField(state) {
    if (state.stageIndex === 0) drawFarmyard(state);
    else if (state.stageIndex === 1) drawBarn(state);
    else drawKitchen(state);
    for (const item of state.obstacles) {
      if (item.active) drawObstacle(state, item);
    }
    for (const item of state.pickups) {
      if (item.active) drawPickup(item);
    }
    drawParticles(state);
    drawFarmer(state);
    drawTurkey(state);
  }

  /** Paint one frame; returns the screen's buttons in logical coordinates. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#3a2415';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    let panel = null;
    let buttons = [];
    if (screen === SCREEN_TITLE) {
      drawField(state);
      panel = drawPanel(
        'GOBBLE GETAWAY',
        [
          'Thanksgiving is coming — and you are the dinner.',
          'Outrun the farmer from the farmyard, through the barn,',
          'past the oven and the carving knife, to the woods.',
          '',
          'SPACE / ↑ jump · ↓ slide, or hide in a haystack',
          '→ sprint · ← dawdle (the farmer catches up!)',
          bestLabel(best),
        ],
        'Press SPACE or click START',
      );
      buttons = buttonsFor(screen, panel);
    } else if (screen === SCREEN_PLAY) {
      drawField(state);
      drawHud(state, best);
    } else if (screen === SCREEN_PAUSED) {
      drawField(state);
      drawHud(state, best);
      panel = drawPanel('PAUSED', ['The farmer waits. The oven stays hot.', ''], 'Press P or click RESUME');
      buttons = buttonsFor(screen, panel);
    } else if (screen === SCREEN_CAUGHT) {
      drawField(state);
      drawHud(state, best);
      const lines = state.cause === 'tumbled'
        ? ['You tumbled one time too many —', 'the farmer caught up and grabbed you.']
        : ['The farmer caught up and grabbed you', 'before you reached the woods.'];
      lines.push('', finalLabel(Math.floor(state.score)), bestLabel(best));
      panel = drawPanel('CAUGHT FOR DINNER!', lines, 'Press SPACE or click RUN AGAIN');
      buttons = buttonsFor(screen, panel);
    } else if (screen === SCREEN_ESCAPED) {
      drawField(state);
      drawHud(state, best);
      panel = drawPanel(
        'ESCAPED!',
        [
          'You burst out of the kitchen, past the woods,',
          'and no Thanksgiving table will ever see you.',
          '',
          finalLabel(Math.floor(state.score)),
          bestLabel(best),
        ],
        'Press SPACE or click RUN AGAIN',
      );
      buttons = buttonsFor(screen, panel);
    }
    return buttons;
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    /** Convert a client (mouse) point to logical playfield coordinates. */
    toLogical(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * FIELD.width,
        y: ((clientY - rect.top) / rect.height) * FIELD.height,
      };
    },
  };
}
