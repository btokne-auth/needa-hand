// Draws agents as living ASCII characters, with no image files.
//   shape()  paints a simple grey picture of the character, from -1 to 1
//   paint()  turns that picture into characters: brighter means a denser one.
//            Eyes follow the cursor, and characters move away from it.
// Each character has four colours: brightest, main, faint, background.
export const PALETTES = {
  owl: ["#CFE0FF", "#2A5AFF", "#12266E", "#060A1C"],
  hare: ["#D8F2FF", "#3F8FC2", "#12324A", "#050E15"],
  hound: ["#FFE2A8", "#D98A0B", "#4A2A00", "#120A02"],
  rooster: ["#FFD2C2", "#E8431F", "#5A1408", "#160503"],
  octopus: ["#E9DEFF", "#8A5AFF", "#2C1660", "#0A0518"],
  finch: ["#D2FFDF", "#2FBF5A", "#0F4420", "#031007"],
  chameleon: ["#E9FFC2", "#8FCB1F", "#33500A", "#0B1203"],
  raccoon: ["#F2F2F5", "#9A9AA6", "#3A3A42", "#0C0C0F"],
  egg: ["#FFFBE8", "#FFC21F", "#6B4A00", "#151003"],
};
// Where the eyes are: [x, y, size].
const EYES = {
  owl: [[-0.27, -0.12, 0.2], [0.27, -0.12, 0.2]], hare: [[-0.2, 0.2, 0.11], [0.2, 0.2, 0.11]],
  hound: [[-0.2, -0.16, 0.11], [0.2, -0.16, 0.11]], rooster: [[-0.17, -0.08, 0.1], [0.17, -0.08, 0.1]],
  octopus: [[-0.2, -0.16, 0.13], [0.2, -0.16, 0.13]], finch: [[0.2, -0.28, 0.085]],
  chameleon: [[0.2, -0.17, 0.17]], raccoon: [[-0.25, 0.02, 0.1], [0.25, 0.02, 0.1]], egg: [[-0.13, -0.02, 0.06], [0.15, -0.02, 0.06]],
};
function shape(c, kind, look) {
  const g = (v) => `rgb(${v},${v},${v})`;
  const oval = (x, y, rx, ry, v, turn = 0) => { c.fillStyle = g(v); c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.fill(); };
  const ball = (x, y, rx, ry, hi, lo, turn = 0) => { const f = c.createRadialGradient(x - rx * 0.3, y - ry * 0.4, 0, x, y, Math.max(rx, ry) * 1.15); f.addColorStop(0, g(hi)); f.addColorStop(1, g(lo)); c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.fill(); };
  const poly = (v, ...p) => { c.fillStyle = g(v); c.beginPath(); p.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y)); c.closePath(); c.fill(); };
  const line = (v, w, ...p) => { c.strokeStyle = g(v); c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(...p[0]); for (let i = 1; i < p.length; i++) p[i].length === 4 ? c.quadraticCurveTo(...p[i]) : c.lineTo(...p[i]); c.stroke(); };
  if (kind === "owl") {
    ball(0, 0.75, 0.62, 0.55, 120, 60); poly(170, [-0.66, -0.86], [-0.2, -0.5], [-0.6, -0.2]); poly(170, [0.66, -0.86], [0.2, -0.5], [0.6, -0.2]);
    ball(0, 0, 0.7, 0.62, 170, 90); oval(-0.27, -0.12, 0.31, 0.31, 225); oval(0.27, -0.12, 0.31, 0.31, 225); poly(255, [-0.1, 0.06], [0.1, 0.06], [0, 0.34]);
    for (let i = 0; i < 4; i++) line(200, 0.035, [-0.3 + i * 0.2, 0.66], [-0.2 + i * 0.2, 0.76], [-0.1 + i * 0.2, 0.66]);
  } else if (kind === "hare") {
    ball(-0.24, -0.5, 0.15, 0.5, 220, 120, -0.12); ball(0.3, -0.48, 0.15, 0.5, 220, 120, 0.22); oval(-0.24, -0.46, 0.06, 0.36, 70, -0.12); oval(0.3, -0.44, 0.06, 0.36, 70, 0.22);
    ball(0, 0.36, 0.48, 0.46, 235, 130); oval(-0.12, 0.52, 0.16, 0.13, 255); oval(0.12, 0.52, 0.16, 0.13, 255); poly(40, [-0.07, 0.4], [0.07, 0.4], [0, 0.48]); poly(255, [-0.05, 0.63], [0.05, 0.63], [0.05, 0.75], [-0.05, 0.75]);
  } else if (kind === "hound") {
    ball(-0.62, 0.1, 0.22, 0.62, 120, 80, 0.22); ball(0.62, 0.1, 0.22, 0.62, 120, 80, -0.22); oval(0, -0.06, 0.5, 0.6, 0); ball(0, -0.1, 0.45, 0.55, 165, 105); oval(-0.2, -0.36, 0.13, 0.05, 235, -0.25); oval(0.2, -0.36, 0.13, 0.05, 235, 0.25);
    ball(0, 0.36, 0.33, 0.42, 255, 190); oval(0, 0.16, 0.16, 0.11, 25); line(60, 0.04, [0, 0.27], [0, 0.48]); line(60, 0.04, [-0.2, 0.52], [-0.1, 0.62, 0, 0.48], [0.1, 0.62, 0.2, 0.52]); oval(0, 0.72, 0.1, 0.15, 170);
  } else if (kind === "rooster") {
    oval(-0.24, -0.64, 0.17, 0.24, 215, -0.3); oval(0.02, -0.76, 0.17, 0.24, 235); oval(0.28, -0.64, 0.17, 0.24, 215, 0.3);
    ball(0, 0.02, 0.45, 0.56, 190, 110); ball(0, 0.82, 0.68, 0.38, 130, 70); poly(255, [-0.16, 0.04], [0.16, 0.04], [0, 0.36]); oval(-0.1, 0.5, 0.1, 0.2, 235, 0.15); oval(0.1, 0.5, 0.1, 0.2, 235, -0.15);
  } else if (kind === "octopus") {
    [[-0.95, 0.3, -0.92, 0.72, -0.6], [-0.7, 0.9, -0.4, 0.92, -0.38], [-0.2, 1.05, -0.08, 0.8, -0.14], [0.2, 1.05, 0.08, 0.8, 0.14], [0.7, 0.9, 0.4, 0.92, 0.38], [0.95, 0.3, 0.92, 0.72, 0.6]].forEach(([x, y, a, b, s], i) => line(130 + (i % 2) * 45, 0.16, [s * 0.7, 0.15], [a, b, x, y]));
    ball(0, -0.28, 0.6, 0.6, 225, 120); oval(-0.3, -0.62, 0.07, 0.05, 90); oval(0.28, -0.68, 0.09, 0.06, 90); oval(0.05, -0.76, 0.05, 0.035, 90); line(50, 0.04, [-0.1, 0.1], [0, 0.18, 0.1, 0.1]);
  } else if (kind === "finch") {
    poly(110, [-0.98, 0.42], [-0.5, 0.1], [-0.4, 0.42], [-0.92, 0.66]); ball(-0.1, 0.22, 0.56, 0.44, 200, 110, -0.25); ball(0.18, -0.26, 0.35, 0.34, 235, 150); poly(255, [0.48, -0.36], [0.92, -0.2], [0.48, -0.08]);
    ball(-0.24, 0.2, 0.38, 0.22, 110, 50, 0.35); line(180, 0.045, [-0.1, 0.62], [-0.14, 0.92]); line(180, 0.045, [0.1, 0.6], [0.08, 0.92]); line(120, 0.07, [-0.8, 0.94], [0.8, 0.94]);
  } else if (kind === "chameleon") {
    c.strokeStyle = g(150); c.lineWidth = 0.13; c.lineCap = "round"; c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 9.6, r = 0.36 - a * 0.033; c[i ? "lineTo" : "moveTo"](-0.55 + r * Math.cos(a + 0.4), 0.42 + r * Math.sin(a + 0.4)); } c.stroke();
    ball(-0.12, 0.08, 0.55, 0.38, 200, 100, -0.2); poly(190, [-0.12, -0.42], [0.18, -0.92], [0.56, -0.28]); ball(0.34, -0.14, 0.42, 0.34, 220, 130); line(60, 0.04, [0.3, 0.06], [0.56, 0.1, 0.76, -0.04]); oval(0.2, -0.17, 0.23, 0.23, 245);
    line(150, 0.1, [0.12, 0.36], [0.2, 0.68], [0.38, 0.7]); line(150, 0.1, [-0.32, 0.36], [-0.12, 0.68], [0.02, 0.7]); line(110, 0.09, [-0.9, 0.84], [0.95, 0.76]);
  } else if (kind === "raccoon") {
    poly(150, [-0.68, -0.8], [-0.2, -0.5], [-0.6, -0.12]); poly(150, [0.68, -0.8], [0.2, -0.5], [0.6, -0.12]); poly(60, [-0.58, -0.64], [-0.32, -0.48], [-0.54, -0.28]); poly(60, [0.58, -0.64], [0.32, -0.48], [0.54, -0.28]);
    ball(0, 0.06, 0.74, 0.56, 215, 130); oval(-0.32, 0.05, 0.31, 0.19, 28, 0.35); oval(0.32, 0.05, 0.31, 0.19, 28, -0.35); poly(235, [-0.1, -0.44], [0.1, -0.44], [0.07, 0.2], [-0.07, 0.2]); ball(0, 0.4, 0.27, 0.24, 255, 220); oval(0, 0.3, 0.1, 0.075, 15); line(80, 0.03, [-0.12, 0.48], [0, 0.54, 0.12, 0.48]);
  } else {
    c.fillStyle = g(150); c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 2 * Math.PI, r = 0.76 + 0.1 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5); c.lineTo(r * 1.08 * Math.cos(a), 0.08 + r * 0.86 * Math.sin(a)); } c.fill();
    ball(0, 0.04, 0.42, 0.4, 255, 215); line(40, 0.04, [-0.12, 0.18], [0.02, 0.24, 0.14, 0.16]);
  }
  for (const [x, y, r] of EYES[kind]) { oval(x, y, r, r, 255); oval(x + look[0] * r * 0.42, y + look[1] * r * 0.42, r * 0.56, r * 0.56, 8); }
}
const RAMP = " .:-=+*#%@";
// size in CSS px, cell = character width. mouse is in the same px, or null.
export function paint(canvas, kind, { size = 320, height = size, cell = 7, time = 0, mouse = null, field = 0, palette = kind, zoom = 0.82, at = 0.5, dots = false }) {
  const scale = 2, rowH = dots ? cell : cell * 1.4, cols = Math.ceil(size / cell), rows = Math.ceil(height / rowH);
  if (canvas.width !== size * scale) { canvas.width = size * scale; canvas.height = height * scale; }
  const off = (canvas.off ??= document.createElement("canvas")), k = 3;
  off.width = cols * k; off.height = rows * k;
  const o = off.getContext("2d", { willReadFrequently: true });
  const r = Math.min(size, height) / 2 * zoom, cx = size * at, cy = height / 2;
  const look = mouse ? [(mouse[0] - cx) / size * 2.4, (mouse[1] - cy) / height * 2.4] : [Math.sin(time * 0.7) * 0.5, Math.cos(time * 0.5) * 0.25];
  const far = Math.hypot(...look); if (far > 1) { look[0] /= far; look[1] /= far; }
  o.fillStyle = "#000"; o.fillRect(0, 0, off.width, off.height);
  o.setTransform(r * k / cell, 0, 0, r * k / rowH, cx * k / cell, cy * k / rowH + Math.sin(time * 1.3) * 0.5);
  shape(o, kind, look); o.setTransform(1, 0, 0, 1, 0, 0);
  const px = o.getImageData(0, 0, off.width, off.height).data, c = canvas.getContext("2d"), pal = PALETTES[palette];
  c.setTransform(scale, 0, 0, scale, 0, 0); c.fillStyle = pal[3]; c.fillRect(0, 0, size, height);
  c.font = `700 ${cell * 1.6}px ui-monospace, Menlo, Consolas, monospace`; c.textAlign = "center"; c.textBaseline = "middle";
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let v = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) v += px[((y * k + j) * off.width + x * k + i) * 4]; v /= k * k * 255;
    let X = (x + 0.5) * cell, Y = (y + 0.5) * rowH; const inside = v > 0.04;
    if (!inside && field) { const n = Math.sin(X * 0.017 + time * 0.5) + Math.sin(Y * 0.026 - time * 0.4 + X * 0.007) + Math.sin((X + Y) * 0.011 + time * 0.3); v = Math.max(0, n / 3) * field; }
    let push = 0; if (mouse) { const dx = X - mouse[0], dy = Y - mouse[1], d = Math.hypot(dx, dy), reach = Math.min(size, height) * 0.3; if (d < reach) { push = 1 - d / reach; X += dx / (d || 1) * push * cell * 1.5; Y += dy / (d || 1) * push * cell * 1.5; if (!inside) v += push * 0.35; } }
    if (v < 0.05) continue;
    c.fillStyle = v > 0.74 ? pal[0] : v > 0.24 ? pal[1] : pal[2];
    if (dots) { c.beginPath(); c.arc(X, Y, cell * 0.5 * Math.min(1, 0.35 + v * 0.7), 0, 7); c.fill(); }
    else c.fillText(RAMP[Math.min(9, Math.max(1, Math.round(v * 9)))], X, Y);
  }
}

// Draws words the same way: big letters made of small ones. A light passes over
// them, and they move away from the cursor. The height follows from the width.
export function paintWords(canvas, text, { size, height, time = 0, mouse = null }) {
  const scale = 2, cell = Math.max(2.1, size / 190), rowH = cell * 1.25, cols = Math.floor(size / cell), rows = Math.floor(height / rowH);
  if (canvas.width !== size * scale || canvas.height !== height * scale) { canvas.width = size * scale; canvas.height = height * scale; }
  const off = (canvas.off ??= document.createElement("canvas")); off.width = cols; off.height = rows;
  const o = off.getContext("2d", { willReadFrequently: true });
  o.font = "800 100px ui-sans-serif, system-ui, sans-serif"; o.textBaseline = "middle"; o.fillStyle = "#fff";
  const box = o.measureText(text);
  o.setTransform((cols - 2) / box.width, 0, 0, (rows - 2) / (box.actualBoundingBoxAscent + box.actualBoundingBoxDescent), 1, 1);
  o.fillText(text, 0, box.actualBoundingBoxAscent); o.setTransform(1, 0, 0, 1, 0, 0);
  const px = o.getImageData(0, 0, cols, rows).data, c = canvas.getContext("2d");
  c.setTransform(scale, 0, 0, scale, 0, 0); c.clearRect(0, 0, size, height);
  c.font = `700 ${cell * 1.6}px ui-monospace, Menlo, Consolas, monospace`; c.textAlign = "center"; c.textBaseline = "middle";
  const light = ((time * 0.16) % 1.6) * size - size * 0.2;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const v = px[(y * cols + x) * 4 + 3] / 255; if (v < 0.35) continue;
    let X = (x + 0.5) * cell, Y = (y + 0.5) * rowH;
    const near = Math.max(0, 1 - Math.abs(X - Y * 0.6 - light) / (size * 0.12));
    if (mouse) { const dx = X - mouse[0], dy = Y - mouse[1], d = Math.hypot(dx, dy); if (d < 70) { const push = (1 - d / 70) * cell * 3; X += dx / (d || 1) * push; Y += dy / (d || 1) * push; } }
    c.fillStyle = near > 0.5 ? "#f4f4f5" : near > 0 ? "#a1a1aa" : "#74747f";
    if (cell < 4) { c.beginPath(); c.arc(X, Y, cell * 0.46, 0, 7); c.fill(); } // letters this small would blur
    else c.fillText(RAMP[Math.min(9, 3 + Math.round(v * 3 + near * 3))], X, Y);
  }
}
