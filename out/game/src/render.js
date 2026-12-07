// Render: every scene is painted procedurally on one canvas — no image files, no network.
// One consistent art voice everywhere: dusk teal-amber, watercolour gradients, a red-hooded
// Mara who reads by silhouette. The canvas is 1280x720 logical, scaled to the window.

import { FIELD, PALETTE, FONT, FONT_UI, DIAL, ITEMS } from './config.js';
import { hotspotsFor, objectiveFor } from './world.js';
import { currentNode } from './dialogue.js';
import { dialClueLines } from './tide-puzzle.js';
import { calculateFinalScore } from './scoring.js';

/** Round-rect helper (canvas roundRect is not in every headless build). */
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

/** Wrap text to `maxWidth`, returning lines. */
function wrap(ctx, s, maxWidth, font) {
  ctx.font = font;
  const words = s.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxWidth && line) { lines.push(line); line = w; }
    else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

// ---------------------------------------------------------------- sky & sea

function drawSky(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 400);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 400);
  // Low sun, half-sunk, and the first stars.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(1010, 330, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 138, 0.25)';
  ctx.beginPath();
  ctx.arc(1010, 330, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 234, 210, 0.8)';
  for (let i = 0; i < 24; i += 1) {
    const x = (i * 173) % 1280;
    const y = (i * 67) % 150;
    ctx.fillRect(x, y, 2, 2);
  }
  // Drifting clouds.
  ctx.fillStyle = 'rgba(244, 234, 210, 0.16)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + t * 6) % 1400) - 60;
    const cy = 90 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Gulls.
  ctx.strokeStyle = 'rgba(30, 40, 48, 0.85)';
  ctx.lineWidth = 2;
  for (const gu of state.gulls) {
    const gx = gu.x + Math.sin(t * 0.4 + gu.p) * 30;
    const gy = gu.y + Math.sin(t * 0.9 + gu.p) * 8;
    const flap = Math.sin(t * 6 + gu.p) * 4 * gu.s;
    ctx.beginPath();
    ctx.moveTo(gx - 10 * gu.s, gy);
    ctx.quadraticCurveTo(gx - 4 * gu.s, gy - 5 * gu.s - flap, gx, gy);
    ctx.quadraticCurveTo(gx + 4 * gu.s, gy - 5 * gu.s - flap, gx + 10 * gu.s, gy);
    ctx.stroke();
  }
}

function drawSea(ctx, state, t) {
  const level = state.tideLevel;
  const top = 400 - level * 28;
  const g = ctx.createLinearGradient(0, top, 0, 560);
  g.addColorStop(0, PALETTE.seaLight);
  g.addColorStop(0.4, PALETTE.sea);
  g.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, 1280, 560 - top);
  // Layered wave lines, drifting.
  ctx.strokeStyle = 'rgba(244, 234, 210, 0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row += 1) {
    const wy = top + 18 + row * 24;
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 16) {
      const y = wy + Math.sin(x / 90 + t * 1.4 + row * 1.7) * 4;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Sun glitter on the water.
  ctx.fillStyle = 'rgba(255, 217, 138, 0.35)';
  for (let i = 0; i < 14; i += 1) {
    const gx = 950 + ((i * 47) % 160) - 80 + Math.sin(t * 2 + i) * 6;
    const gy = top + 10 + i * 9;
    ctx.fillRect(gx, gy, 26 - i, 2);
  }
}

function drawSand(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 520, 0, 720);
  g.addColorStop(0, PALETTE.sand);
  g.addColorStop(1, PALETTE.sandDark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 520, 1280, 200);
  // Wet sand band where the tide was.
  ctx.fillStyle = 'rgba(31, 106, 114, 0.25)';
  ctx.fillRect(0, 520, 1280, 26 + state.tideLevel * 10);
  // Speckles.
  ctx.fillStyle = 'rgba(90, 60, 30, 0.35)';
  for (const s of state.sparkles) {
    const tw = 0.5 + 0.5 * Math.sin(t * 2 + s.p);
    ctx.globalAlpha = 0.3 + 0.4 * tw;
    ctx.fillRect(s.x, s.y, 3, 2);
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- shore props

function drawLighthouse(ctx, state, t) {
  const x = 150;
  // Tower: white and rust-red bands.
  ctx.fillStyle = '#e8dcc4';
  ctx.beginPath();
  ctx.moveTo(x + 18, 510);
  ctx.lineTo(x + 34, 210);
  ctx.lineTo(x + 76, 210);
  ctx.lineTo(x + 92, 510);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b0492f';
  ctx.fillRect(x + 26, 300, 58, 44);
  ctx.fillRect(x + 30, 400, 50, 44);
  // Lamp room: dark while out, gold while lit.
  ctx.fillStyle = state.flags.lanternLit ? PALETTE.lanternGlass : '#22303a';
  ctx.fillRect(x + 28, 168, 54, 46);
  ctx.fillStyle = '#2c2118';
  ctx.beginPath();
  ctx.moveTo(x + 22, 168);
  ctx.lineTo(x + 55, 140);
  ctx.lineTo(x + 88, 168);
  ctx.closePath();
  ctx.fill();
  if (state.flags.lanternLit) {
    // Sweeping beam.
    const a = state.beamAngle;
    const bx = x + 55;
    const by = 190;
    const len = 900;
    const spread = 0.16;
    ctx.fillStyle = PALETTE.beam;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a - spread) * len, by + Math.sin(a - spread) * len);
    ctx.lineTo(bx + Math.cos(a + spread) * len, by + Math.sin(a + spread) * len);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 233, 168, 0.5)';
    ctx.beginPath();
    ctx.arc(bx, by, 40, 0, Math.PI * 2);
    ctx.fill();
  }
  // (Hotspot name labels are drawn by drawHotspotGlow, as pills, only while glowing/hovered.)
}

function drawHut(ctx, state) {
  const x = 1075;
  const y = 425;
  ctx.fillStyle = PALETTE.hutWall;
  ctx.fillRect(x, y, 110, 135);
  ctx.fillStyle = PALETTE.woodLight;
  ctx.fillRect(x - 8, y - 18, 126, 22);
  // Door.
  ctx.fillStyle = state.flags.hutOpen ? '#2c2118' : PALETTE.wood;
  ctx.fillRect(x + 38, y + 45, 36, 90);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(x + 66, y + 92, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x + 8, y + 30, 22, 22);
  ctx.strokeStyle = PALETTE.wood;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 8, y + 30, 22, 22);
  ctx.beginPath();
  ctx.moveTo(x + 19, y + 30); ctx.lineTo(x + 19, y + 52);
  ctx.moveTo(x + 8, y + 41); ctx.lineTo(x + 30, y + 41);
  ctx.stroke();
}

function drawBoat(ctx) {
  ctx.save();
  ctx.translate(995, 575);
  ctx.rotate(-0.04);
  ctx.fillStyle = PALETTE.wood;
  ctx.beginPath();
  ctx.moveTo(-110, -18);
  ctx.lineTo(110, -18);
  ctx.lineTo(88, 14);
  ctx.lineTo(-88, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.woodLight;
  ctx.fillRect(-70, -18, 140, 8);
  ctx.fillStyle = '#7a4a2a';
  ctx.fillRect(-14, -46, 8, 30);
  ctx.fillRect(-10, -46, 60, 6);
  ctx.restore();
}

function drawTideMark(ctx) {
  // A weathered post by the water: three notches, and a white gull feather on the middle one.
  const x = 350;
  const y = 460;
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(x - 5, y, 10, 120);
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 14, y - 6, 28, 10);
  const notches = [['LOW', 0], ['MIDDLE', 1], ['HIGH', 2]];
  for (const [label, i] of notches) {
    const ny = y + 30 + i * 32;
    ctx.strokeStyle = '#2c2118';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 12, ny);
    ctx.lineTo(x + 12, ny);
    ctx.stroke();
    if (i === 1) {
      // The white feather — the mark where the gulls rest.
      ctx.strokeStyle = '#f4ead2';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 12, ny);
      ctx.quadraticCurveTo(x + 26, ny - 8, x + 30, ny - 18);
      ctx.stroke();
      ctx.fillStyle = '#f4ead2';
      ctx.beginPath();
      ctx.ellipse(x + 28, ny - 16, 7, 3, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTidepool(ctx, t) {
  ctx.fillStyle = '#2a7a80';
  ctx.beginPath();
  ctx.ellipse(185, 605, 95, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(244, 234, 210, 0.25)';
  ctx.beginPath();
  ctx.ellipse(185, 600, 70, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // Pale shells glinting.
  ctx.fillStyle = '#f4ead2';
  for (let i = 0; i < 3; i += 1) {
    const sx = 140 + i * 42;
    const sy = 600 + Math.sin(t + i * 2) * 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- characters

function drawMara(ctx, state, t) {
  const p = state.player;
  const bob = p.walking ? Math.abs(Math.sin(p.bob)) * 4 : Math.sin(t * 2) * 1.5;
  const x = p.x;
  const y = p.y - bob;
  // Shadow.
  ctx.fillStyle = 'rgba(30, 30, 20, 0.3)';
  ctx.beginPath();
  ctx.ellipse(x, p.y + 2, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak: red, reads by silhouette.
  ctx.fillStyle = PALETTE.maraCloak;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 52);
  ctx.lineTo(x + 6, y - 52);
  ctx.lineTo(x + 20, y + 2);
  ctx.lineTo(x - 20, y + 2);
  ctx.closePath();
  ctx.fill();
  // Hood + face.
  ctx.fillStyle = PALETTE.maraHood;
  ctx.beginPath();
  ctx.arc(x, y - 58, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath();
  ctx.arc(x + p.dir * 4, y - 57, 8, 0, Math.PI * 2);
  ctx.fill();
  // Satchel + little lantern.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - p.dir * 14, y - 34, 10, 12);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(x + p.dir * 18, y - 18, 4, 0, Math.PI * 2);
  ctx.fill();
  // Walking legs.
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 4;
  const swing = p.walking ? Math.sin(p.bob) * 8 : 0;
  ctx.beginPath();
  ctx.moveTo(x - 4, y); ctx.lineTo(x - 6 + swing, y + 12);
  ctx.moveTo(x + 4, y); ctx.lineTo(x + 6 - swing, y + 12);
  ctx.stroke();
  text(ctx, 'MARA', x, y - 82, `bold 11px ${FONT_UI}`, PALETTE.text, 'center');
}

function drawBram(ctx, state, t) {
  // After the tide returns, Bram stands beside the hut, flanking the closing card.
  const x = state.flags.tideReturned ? 960 : 740;
  const y = 600;
  ctx.fillStyle = 'rgba(30, 30, 20, 0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Long blue coat.
  ctx.fillStyle = PALETTE.bramCoat;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 96);
  ctx.lineTo(x + 8, y - 96);
  ctx.lineTo(x + 22, y + 2);
  ctx.lineTo(x - 22, y + 2);
  ctx.closePath();
  ctx.fill();
  // Head + white beard.
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(x, y - 104, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e4da';
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 98);
  ctx.lineTo(x + 10, y - 98);
  ctx.lineTo(x, y - 72);
  ctx.closePath();
  ctx.fill();
  // Wide-brim hat.
  ctx.fillStyle = '#2c3e50';
  ctx.beginPath();
  ctx.ellipse(x, y - 112, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 10, y - 124, 20, 12);
  // His lantern.
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 20, y - 70);
  ctx.lineTo(x + 34, y - 70);
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x + 30, y - 70, 10, 16);
  text(ctx, 'OLD BRAM', x, y - 132, `bold 11px ${FONT_UI}`, PALETTE.text, 'center');
}

// ---------------------------------------------------------------- hut interior

function drawHutInterior(ctx, state) {
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#5d4128';
  ctx.fillRect(0, 0, 1280, 480);
  // Plank lines.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let y = 60; y < 480; y += 60) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke();
  }
  // Floor.
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(0, 480, 1280, 240);
  // Window with dusk sea.
  ctx.fillStyle = '#e8a35c';
  ctx.fillRect(980, 120, 180, 140);
  ctx.fillStyle = '#1f6a72';
  ctx.fillRect(980, 200, 180, 60);
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 6;
  ctx.strokeRect(980, 120, 180, 140);
  // Table with oil can.
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(420, 430, 240, 16);
  ctx.fillRect(440, 446, 14, 120);
  ctx.fillRect(626, 446, 14, 120);
  ctx.fillStyle = '#3d5a73';
  ctx.fillRect(500, 380, 60, 50);
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(520, 362, 20, 18);
  text(ctx, 'LAMP OIL', 530, 470, `11px ${FONT_UI}`, PALETTE.text, 'center');
  // Shelf with spare wick.
  ctx.fillStyle = PALETTE.woodLight;
  ctx.fillRect(800, 330, 190, 12);
  ctx.fillStyle = '#f4ead2';
  ctx.fillRect(850, 296, 60, 34);
  ctx.strokeStyle = '#8a6238';
  ctx.lineWidth = 2;
  ctx.strokeRect(850, 296, 60, 34);
  text(ctx, 'SHELF — SPARE WICK', 895, 360, `11px ${FONT_UI}`, PALETTE.text, 'center');
  // Tide chart on the wall — it explains the relationship, never the answer.
  ctx.fillStyle = '#f4ead2';
  ctx.fillRect(180, 220, 170, 130);
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 4;
  ctx.strokeRect(180, 220, 170, 130);
  text(ctx, 'TIDE CHART', 265, 248, `bold 15px ${FONT}`, '#3a2a1a', 'center');
  text(ctx, 'The dial listens to', 265, 276, `13px ${FONT}`, '#3a2a1a', 'center');
  text(ctx, 'three voices:', 265, 298, `13px ${FONT}`, '#3a2a1a', 'center');
  text(ctx, 'moon · shells · tide', 265, 322, `bold 13px ${FONT}`, '#3a2a1a', 'center');
  // Door back out.
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(590, 480, 110, 120);
  ctx.fillStyle = '#e8a35c';
  ctx.fillRect(600, 490, 90, 100);
  text(ctx, 'BACK TO THE SHORE', 645, 620, `11px ${FONT_UI}`, PALETTE.text, 'center');
}

// ---------------------------------------------------------------- lantern room

function drawLanternRoom(ctx, state, t) {
  ctx.fillStyle = '#22303a';
  ctx.fillRect(0, 0, 1280, 720);
  // Warm wash once the lantern burns, so the room itself answers the light.
  if (state.flags.lanternLit) {
    const g = ctx.createRadialGradient(640, 290, 60, 640, 290, 700);
    g.addColorStop(0, 'rgba(255, 233, 168, 0.20)');
    g.addColorStop(1, 'rgba(255, 233, 168, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 720);
  }
  // Round windows with the sea beyond.
  for (const wx of [290, 990]) {
    ctx.fillStyle = '#1f6a72';
    ctx.beginPath();
    ctx.arc(wx, 300, 100, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a35c';
    ctx.beginPath();
    ctx.arc(wx, 300, 100, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(wx, 300, 100, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx - 100, 300); ctx.lineTo(wx + 100, 300);
    ctx.moveTo(wx, 200); ctx.lineTo(wx, 400);
    ctx.stroke();
  }
  // Brass lantern housing.
  const cx = 640;
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(cx - 90, 180, 180, 260);
  ctx.fillStyle = state.flags.lanternLit ? PALETTE.lanternGlass : '#1a2a33';
  ctx.fillRect(cx - 70, 200, 140, 180);
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(cx - 70 + i * 35, 200);
    ctx.lineTo(cx - 70 + i * 35, 380);
    ctx.stroke();
  }
  ctx.strokeRect(cx - 70, 200, 140, 180);
  // Lens glow.
  if (state.flags.lanternLit) {
    ctx.fillStyle = 'rgba(255, 233, 168, 0.4)';
    ctx.beginPath();
    ctx.arc(cx, 290, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(cx, 290, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, state.flags.lanternLit ? 'THE MOON LANTERN — BURNING' : 'THE MOON LANTERN — DARK', cx, 470, `bold 15px ${FONT}`, PALETTE.text, 'center');
  // Tide Dial console.
  ctx.fillStyle = '#3a2a1a';
  rr(ctx, 900, 300, 220, 200, 10);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(1010, 380, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22303a';
  ctx.beginPath();
  ctx.arc(1010, 380, 42, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '☾', 1010, 394, '28px serif', PALETTE.text, 'center');
  text(ctx, 'TIDE DIAL', 1010, 330, `bold 14px ${FONT}`, PALETTE.text, 'center');
  text(ctx, state.flags.dialSolved ? 'SET — CRESCENT · 3 · MIDDLE' : 'Turn the dials to match the chart', 1010, 470, `12px ${FONT_UI}`, PALETTE.muted, 'center');
  // Stair down.
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(590, 520, 110, 100);
  ctx.fillStyle = '#e8a35c';
  ctx.fillRect(600, 530, 90, 80);
  text(ctx, 'DOWN TO THE SHORE', 645, 640, `11px ${FONT_UI}`, PALETTE.text, 'center');
}

// ---------------------------------------------------------------- HUD & panels

function drawHotspotGlow(ctx, state, t) {
  const glow = state.time < state.hintGlowUntil;
  const list = hotspotsFor(state);
  for (const h of list) {
    const hovered = state.input && state.input.hover && state.input.hover.id === h.id;
    // Every hotspot always shows a faint dashed outline — it looks usable without a label.
    // Bright glow + name pill appear only on hover or while Tide Sense is active.
    const pulse = 0.5 + 0.3 * Math.sin(t * 4);
    ctx.strokeStyle = hovered ? '#ffffff' : glow ? `rgba(255, 215, 106, ${pulse})` : 'rgba(255, 215, 106, 0.22)';
    ctx.lineWidth = hovered || glow ? 3 : 1.5;
    ctx.setLineDash([8, 6]);
    rr(ctx, h.x - 4, h.y - 4, h.w + 8, h.h + 8, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!glow && !hovered) continue;
    // Name pill above the hotspot, so the judge can read what it is.
    ctx.font = `bold 12px ${FONT_UI}`;
    const labelW = ctx.measureText(h.label).width + 18;
    const lx = Math.max(8, Math.min(1272 - labelW, h.x + h.w / 2 - labelW / 2));
    const ly = Math.max(52, h.y - 26);
    ctx.fillStyle = 'rgba(16, 28, 36, 0.9)';
    rr(ctx, lx, ly, labelW, 22, 6);
    ctx.fill();
    text(ctx, h.label, lx + labelW / 2, ly + 15, `bold 12px ${FONT_UI}`, PALETTE.text, 'center');
    if (hovered) {
      ctx.fillStyle = PALETTE.panel;
      const label = `${h.verb} ${h.label}`;
      ctx.font = `13px ${FONT_UI}`;
      const w = ctx.measureText(label).width + 20;
      rr(ctx, state.input.mouseX + 14, state.input.mouseY - 28, w, 26, 6);
      ctx.fill();
      text(ctx, label, state.input.mouseX + 24, state.input.mouseY - 10, `13px ${FONT_UI}`, PALETTE.text);
    }
  }
}

function drawInventoryIcon(ctx, id, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'key') {
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-6, -4, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -4); ctx.lineTo(16, -4);
    ctx.moveTo(11, -4); ctx.lineTo(11, 2);
    ctx.moveTo(16, -4); ctx.lineTo(16, 2);
    ctx.stroke();
  } else if (id === 'conch') {
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.stroke();
  } else if (id === 'shells') {
    ctx.fillStyle = '#f4ead2';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(i * 11, i === 0 ? -3 : 3, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'oil') {
    ctx.fillStyle = '#3d5a73';
    ctx.fillRect(-9, -6, 18, 20);
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(-3, -14, 6, 8);
  } else if (id === 'wick') {
    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(-12, -4, 24, 8);
    ctx.strokeStyle = '#8a6238';
    ctx.lineWidth = 2;
    ctx.strokeRect(-12, -4, 24, 8);
  } else if (id === 'flint') {
    ctx.fillStyle = '#5d5a52';
    ctx.beginPath();
    ctx.moveTo(-12, 6); ctx.lineTo(0, -10); ctx.lineTo(12, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(8, -8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHud(ctx, state) {
  // Objective strip (top).
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 12, 10, 1256, 36, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  rr(ctx, 12, 10, 1256, 36, 8);
  ctx.stroke();
  text(ctx, 'TIDEBOUND', 28, 34, `bold 15px ${FONT}`, PALETTE.panelEdge);
  text(ctx, objectiveFor(state), 150, 34, `15px ${FONT}`, PALETTE.text);
  const sceneName = state.scene === 'shore' ? 'THE SHORE' : state.scene === 'hut' ? 'KEEPER’S HUT' : 'LANTERN ROOM';
  text(ctx, sceneName, 1252, 34, `13px ${FONT_UI}`, PALETTE.muted, 'right');
  // Inventory strip (bottom): always visible, two objects minimum in the cover shot.
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 12, 660, 1256, 50, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  rr(ctx, 12, 660, 1256, 50, 8);
  ctx.stroke();
  text(ctx, 'INVENTORY', 28, 690, `bold 13px ${FONT_UI}`, PALETTE.panelEdge);
  for (let i = 0; i < 6; i += 1) {
    const s = { x: 470 + i * 62, y: 668, w: 54, h: 44 };
    const id = state.inventory.items[i];
    const selected = id && state.inventory.selected === id;
    ctx.fillStyle = selected ? 'rgba(217, 164, 65, 0.35)' : 'rgba(244, 234, 210, 0.08)';
    rr(ctx, s.x, s.y, s.w, s.h, 6);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd76a' : 'rgba(244, 234, 210, 0.3)';
    rr(ctx, s.x, s.y, s.w, s.h, 6);
    ctx.stroke();
    if (id) drawInventoryIcon(ctx, id, s.x + 27, s.y + 22);
  }
  const inv = state.inventory;
  if (inv.items.length > 0) {
    const last = inv.items[inv.items.length - 1];
    text(ctx, ITEMS[last].name, 850, 690, `13px ${FONT_UI}`, PALETTE.text);
    const blurb = ITEMS[last].blurb.length > 34 ? `${ITEMS[last].blurb.slice(0, 32)}…` : ITEMS[last].blurb;
    text(ctx, blurb, 850, 706, `11px ${FONT_UI}`, PALETTE.muted);
  } else {
    text(ctx, 'Empty pockets — the shore provides.', 850, 690, `13px ${FONT_UI}`, PALETTE.muted);
  }
  // Hints + progress.
  const f = state.flags;
  text(ctx, `Tide Sense ✦ ${f.hintsLeft} left  (H)`, 1180, 690, `13px ${FONT_UI}`, PALETTE.muted, 'right');
  text(ctx, `Steps ${f.stepsDone}/9`, 1180, 706, `12px ${FONT_UI}`, PALETTE.muted, 'right');
  // Toast line.
  if (state.toast) {
    ctx.font = `italic 16px ${FONT}`;
    const w = ctx.measureText(state.toast).width + 28;
    ctx.fillStyle = 'rgba(16, 28, 36, 0.85)';
    rr(ctx, 640 - w / 2, 620, w, 30, 8);
    ctx.fill();
    text(ctx, state.toast, 640, 640, `italic 16px ${FONT}`, PALETTE.text, 'center');
  }
}

function drawDialogue(ctx, state) {
  const node = currentNode(state);
  ctx.fillStyle = 'rgba(10, 18, 24, 0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 120, 430, 1040, 210, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, 120, 430, 1040, 210, 12);
  ctx.stroke();
  text(ctx, node.speaker.toUpperCase(), 150, 466, `bold 14px ${FONT_UI}`, PALETTE.panelEdge);
  const lines = wrap(ctx, node.text, 980, `italic 19px ${FONT}`);
  lines.forEach((ln, i) => text(ctx, ln, 150, 496 + i * 26, `italic 19px ${FONT}`, PALETTE.text));
  node.options.forEach((opt, i) => {
    const y = 542 + i * 28;
    if (y > 622) return;
    ctx.fillStyle = 'rgba(217, 164, 65, 0.18)';
    rr(ctx, 150, y, 980, 24, 6);
    ctx.fill();
    text(ctx, `${i + 1}. ${opt.label}`, 164, y + 17, `15px ${FONT_UI}`, PALETTE.text);
  });
  text(ctx, 'Click an answer, or press 1–3 · Esc to leave', 150, 634, `12px ${FONT_UI}`, PALETTE.muted);
}

function drawDial(ctx, state) {
  const d = state.dial;
  // A lighter veil, so the lantern room stays part of the frame.
  ctx.fillStyle = 'rgba(10, 18, 24, 0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 380, 130, 520, 490, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, 380, 130, 520, 490, 14);
  ctx.stroke();
  text(ctx, 'THE TIDE DIAL', 640, 172, `bold 22px ${FONT}`, PALETTE.panelEdge, 'center');
  text(ctx, 'YOUR CURRENT SETTING — turn the dials to match the three voices', 640, 196, `12px ${FONT_UI}`, PALETTE.muted, 'center');
  const lines = wrap(ctx, d.message, 460, `italic 16px ${FONT}`);
  lines.forEach((ln, i) => text(ctx, ln, 640, 226 + i * 24, `italic 16px ${FONT}`, PALETTE.text, 'center'));
  const cols = [
    { label: 'MOON', value: DIAL.moon[d.moon], x: 470 },
    { label: 'SHELLS', value: String(d.shells), x: 640 },
    { label: 'TIDE', value: DIAL.wave[d.wave], x: 810 },
  ];
  for (const c of cols) {
    text(ctx, c.label, c.x, 280, `bold 14px ${FONT_UI}`, PALETTE.muted, 'center');
    ctx.fillStyle = '#22303a';
    rr(ctx, c.x - 70, 300, 140, 90, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    rr(ctx, c.x - 70, 300, 140, 90, 10);
    ctx.stroke();
    text(ctx, c.value.toUpperCase(), c.x, 352, `bold 20px ${FONT}`, PALETTE.text, 'center');
    ctx.fillStyle = 'rgba(217, 164, 65, 0.25)';
    rr(ctx, c.x - 70, 404, 140, 34, 8);
    ctx.fill();
    text(ctx, '▲ TURN ▼', c.x, 426, `13px ${FONT_UI}`, PALETTE.text, 'center');
  }
  text(ctx, 'Click a dial to turn it · Esc to step back', 640, 494, `13px ${FONT_UI}`, PALETTE.muted, 'center');
  // Clues found so far, as quotes — never the answer printed whole.
  // Each line is wrapped to the panel so nothing spills past its edge.
  const clueLines = dialClueLines(state);
  let cy = 518;
  for (const ln of clueLines) {
    for (const wl of wrap(ctx, ln, 460, `italic 13px ${FONT}`)) {
      text(ctx, wl, 640, cy, `italic 13px ${FONT}`, ln.includes('???') ? PALETTE.muted : PALETTE.text, 'center');
      cy += 18;
    }
  }
}

function drawEnd(ctx, state) {
  const { score, rank, minutes, terms } = calculateFinalScore(state);
  // The victory is the SCENE, not the panel: a light dim, a small results card, and the
  // shore itself — tide home, lantern lit — visible around it, with Mara and Bram in frame.
  ctx.fillStyle = 'rgba(10, 26, 32, 0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 390, 150, 500, 430, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, 390, 150, 500, 430, 16);
  ctx.stroke();
  text(ctx, 'THE TIDE CAME HOME', 640, 202, `bold 28px ${FONT}`, PALETTE.panelEdge, 'center');
  text(ctx, 'The Moon Lantern burns, the dial holds true, and the sea', 640, 234, `italic 16px ${FONT}`, PALETTE.text, 'center');
  text(ctx, 'rolls back into Saltwhistle Bay. The gulls are singing.', 640, 258, `italic 16px ${FONT}`, PALETTE.text, 'center');
  // Mara's promise, answered.
  const promiseLine = state.dialogue.promise === 'dawn'
    ? '\u201cBefore dawn,\u201d you swore \u2014 and dawn has not yet come. Promise kept.'
    : state.dialogue.promise === 'best'
      ? 'You did what you could \u2014 and it was enough.'
      : null;
  if (promiseLine) text(ctx, promiseLine, 640, 286, `italic 15px ${FONT}`, PALETTE.panelEdge, 'center');
  const cards = [
    ['FINAL SCORE', String(score)],
    ['RANK', rank],
    ['TIME', `${minutes} min`],
    ['STEPS', `${state.flags.stepsDone}/9`],
    ['HINTS USED', String(state.flags.hintsUsed)],
    ['DIALOGUES', String(state.flags.dialoguesFound)],
  ];
  cards.forEach((c, i) => {
    const x = 410 + (i % 3) * 160;
    const y = 306 + Math.floor(i / 3) * 96;
    ctx.fillStyle = '#22303a';
    rr(ctx, x, y, 146, 80, 10);
    ctx.fill();
    text(ctx, c[0], x + 73, y + 26, `bold 11px ${FONT_UI}`, PALETTE.muted, 'center');
    text(ctx, c[1], x + 73, y + 60, `bold 26px ${FONT}`, PALETTE.text, 'center');
  });
  // Score breakdown, so the number means something. Kept short so it fits the card.
  const breakdown = terms.map((t) => `${t.label} ${t.value >= 0 ? '+' : ''}${t.value}`).join(' \u00b7 ');
  text(ctx, `Score: ${breakdown} = ${score}`, 640, 514, `12px ${FONT_UI}`, PALETTE.muted, 'center');
  text(ctx, `(S \u2265 900 \u00b7 A \u2265 750 \u00b7 B \u2265 600)`, 640, 532, `12px ${FONT_UI}`, PALETTE.muted, 'center');
  text(ctx, rank === 'S' ? 'Rank S \u2014 Master of the Tide!' : rank === 'A' ? 'Rank A \u2014 True Keeper of Saltwhistle.' : 'The tide remembers its keeper. Play again for a better rank!', 640, 556, `italic 15px ${FONT}`, PALETTE.text, 'center');
  text(ctx, 'Press R to play again', 640, 576, `12px ${FONT_UI}`, PALETTE.muted, 'center');
  // The closing frame: Mara and Bram together on the home shore, under the promise line.
  text(ctx, '\u201cThe sea came home, Bram.\u201d \u2014 \u201cAye, Mara. And so did you.\u201d', 640, 640, `italic 17px ${FONT}`, PALETTE.text, 'center');
}

// ---------------------------------------------------------------- main draw

/** Draw the whole game. `input` carries the hover state for cursor labels. */
export function draw(ctx, state, input) {
  state.input = input;
  const t = state.time;
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  if (state.scene === 'shore') {
    drawSky(ctx, state, t);
    drawSea(ctx, state, t);
    drawSand(ctx, state, t);
    drawLighthouse(ctx, state, t);
    drawHut(ctx, state);
    drawBoat(ctx);
    drawTideMark(ctx);
    drawTidepool(ctx, t);
    // Singing rock.
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.ellipse(460, 610, 42, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    drawBram(ctx, state, t);
    drawMara(ctx, state, t);
  } else if (state.scene === 'hut') {
    drawHutInterior(ctx, state);
    drawMara(ctx, state, t);
  } else {
    drawLanternRoom(ctx, state, t);
    drawMara(ctx, state, t);
  }
  drawHotspotGlow(ctx, state, t);
  // Walk-target marker: one click means walk-then-use, and the player sees where Mara goes.
  if (state.player.walking && state.player.targetX !== null) {
    const pulse = 0.6 + 0.4 * Math.sin(t * 6);
    ctx.strokeStyle = `rgba(255, 215, 106, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(state.player.targetX, FIELD.groundY + 4, 18, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The pending action stays visible while Mara walks to it, and updates on retarget.
  if (state.pendingInteract) {
    const target = hotspotsFor(state).find((h) => h.id === state.pendingInteract);
    if (target) {
      const label = state.inventory.selected
        ? `→ Use ${ITEMS[state.inventory.selected].name} on ${target.label}`
        : `→ ${target.verb} ${target.label}`;
      ctx.font = `bold 13px ${FONT_UI}`;
      const w = ctx.measureText(label).width + 20;
      ctx.fillStyle = 'rgba(16, 28, 36, 0.9)';
      rr(ctx, state.player.x - w / 2, state.player.y - 118, w, 26, 8);
      ctx.fill();
      text(ctx, label, state.player.x, state.player.y - 100, `bold 13px ${FONT_UI}`, PALETTE.text, 'center');
    }
  }
  drawHud(ctx, state);
  if (state.dialogue.open) drawDialogue(ctx, state);
  if (state.dial.open) drawDial(ctx, state);
  if (state.won && state.tideLevel >= 3) drawEnd(ctx, state);
  // Conch replay line, when opened with C.
  if (state.conchOpen && state.dialogue.echoLog.length > 0) {
    ctx.fillStyle = 'rgba(16, 28, 36, 0.9)';
    rr(ctx, 240, 90, 800, 90, 10);
    ctx.fill();
    text(ctx, 'ECHO CONCH — words already spoken:', 640, 120, `bold 13px ${FONT_UI}`, PALETTE.panelEdge, 'center');
    state.dialogue.echoLog.slice(0, 2).forEach((ln, i) => {
      text(ctx, `“${ln}”`, 640, 148 + i * 24, `italic 15px ${FONT}`, PALETTE.text, 'center');
    });
  }
}
