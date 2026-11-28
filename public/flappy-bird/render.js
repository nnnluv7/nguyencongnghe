/* Locally painted, lit 3D-style sprites. All gradients and scenery geometry
   are baked once; a running frame only composites small cached surfaces. */
const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const mod = (n, size) => ((n % size) + size) % size;
const position = (o, alpha) => ({x: mix(o.px ?? o.x, o.x, alpha), y: mix(o.py ?? o.y, o.y, alpha)});

function surface(width, height, scale = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * scale); canvas.height = Math.ceil(height * scale);
  const c = canvas.getContext('2d'); c.scale(scale, scale);
  return {canvas, c, width, height};
}
function oval(c, x, y, rx, ry, fill, angle = 0) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, angle, 0, TAU); c.fill();
}
function shape(c, points, fill) {
  c.fillStyle = fill; c.beginPath();
  for (let i = 0; i < points.length; i++) c[i ? 'lineTo' : 'moveTo'](...points[i]);
  c.closePath(); c.fill();
}
function line(c, points, color, width = 1) {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  for (let i = 0; i < points.length; i++) c[i ? 'lineTo' : 'moveTo'](...points[i]);
  c.stroke();
}
function radial(c, x, y, radius, stops) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}
function linear(c, x, y, x2, y2, stops) {
  const g = c.createLinearGradient(x, y, x2, y2);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}
function sprite(w, h, paint, scale = 3) {
  const s = surface(w, h, scale); s.c.translate(w / 2, h / 2); paint(s.c);
  return s;
}
function image(c, s, x = 0, y = 0, scale = 1) {
  c.drawImage(s.canvas, x - s.width * scale / 2, y - s.height * scale / 2, s.width * scale, s.height * scale);
}
function starPath(c, x, y, radius) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? radius * .46 : radius; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
  c.closePath();
}

function makeBird() {
  const body = sprite(106, 88, c => {
    // Rounded tail feathers, tiny feet, and the far cheek sit behind the body.
    for (let i = 0; i < 3; i++) oval(c, -27 - i * 2, -2 + i * 6, 18 - i * 2, 4.7, linear(c, -44, -10, -13, 14, [[0, '#56e6d5'], [.5, '#169d9e'], [1, '#115c73']]), .35 - i * .3);
    for (let i = 0; i < 2; i++) {
      line(c, [[-7 + i * 15, 15], [-10 + i * 14, 24], [-20 + i * 14, 26]], '#b55430', 4);
      line(c, [[-8 + i * 14, 23], [-20 + i * 14, 24]], '#ffbc68', 2.5);
    }
    oval(c, -1, 2, 27, 22, radial(c, -12, -11, 50, [[0, '#bdffe7'], [.3, '#5eefd1'], [.65, '#1dbbaf'], [.89, '#127f8c'], [1, '#185d77']]));
    oval(c, 9, 10, 18, 12.5, radial(c, 4, 3, 27, [[0, '#edffd8'], [.55, '#b6f2cf'], [1, '#42bfac']]), -.15);
    oval(c, 8, -9, 20, 20, radial(c, -1, -22, 42, [[0, '#c3ffe8'], [.35, '#67edcf'], [.76, '#24b9ac'], [1, '#137e8b']]));
    // Spherical ivory eye socket; the dark eye has a reflected sky and light.
    oval(c, 18, -10, 11.2, 13.5, radial(c, 13, -16, 25, [[0, '#fffef0'], [.5, '#fff0ce'], [1, '#beae8a']]), -.16);
    oval(c, 22, -10, 6.1, 9, radial(c, 20, -14, 15, [[0, '#354c66'], [.5, '#142c45'], [1, '#080f21']]), -.1);
    oval(c, 23.6, -14, 2.3, 3.1, '#ffffff', -.3); oval(c, 20.6, -5.2, .9, 1.3, '#81d0e8');
    // Upper/lower bill have separate lit planes and a dark contact edge.
    shape(c, [[27, -6], [44, -.5], [30, 4], [25, 2]], linear(c, 29, -8, 35, 5, [[0, '#fff4b8'], [.45, '#ffc960'], [1, '#dd7b29']]));
    shape(c, [[28, 3], [42, .7], [31, 8], [26, 7]], linear(c, 29, 1, 34, 9, [[0, '#ffa340'], [1, '#b94f27']]));
    line(c, [[29, 3], [40, 1]], '#9e5429', .9); line(c, [[30, -5], [39, -1.5]], '#fff0a8', 1.3);
    oval(c, 22, 7, 5.2, 3.2, '#f2ae9380', -.25);
    // Three soft crest feathers catch the same upper-left light.
    for (let i = 0; i < 3; i++) oval(c, 0 + i * 5, -26 - i % 2 * 2, 7, 2.4, i === 0 ? '#9affde' : '#37cbb6', -.3 + i * .2);
    line(c, [[-17, -12], [-10, -17], [-3, -18]], '#dcfff08c', 1.4);
  });
  const wing = sprite(46, 38, c => {
    oval(c, 0, 0, 18, 12, radial(c, -6, -7, 34, [[0, '#8af7d6'], [.28, '#34c9b7'], [.66, '#129399'], [1, '#125a77']]), -.3);
    for (let i = 0; i < 4; i++) line(c, [[-7 + i * 5, 1], [-12 + i * 5, 7]], '#0a7a8a66', 1.3);
    line(c, [[-14, -4], [-8, -9], [0, -10]], '#b7ffe07d', 1.3);
  });
  return {body, wing};
}
function makeEagle() {
  const body = sprite(120, 76, c => {
    for (let i = 0; i < 4; i++) oval(c, 30, 3 + i * 2.7, 19, 3.8, i % 2 ? '#704844' : '#ac7754', -.2 + i * .09);
    oval(c, 5, 4, 28, 15, radial(c, -3, -7, 47, [[0, '#e4b27d'], [.4, '#b48259'], [.76, '#74504a'], [1, '#392e3c']]));
    oval(c, -16, 2, 15, 14, radial(c, -22, -6, 29, [[0, '#fffbe4'], [.45, '#e8dec1'], [1, '#8e8475']]));
    shape(c, [[-28, -1], [-45, 5], [-30, 7], [-29, 13], [-24, 9]], linear(c, -35, -5, -29, 12, [[0, '#ffe0a0'], [.5, '#f3aa48'], [1, '#9d5832']]));
    oval(c, -22.5, -2, 3.3, 4.2, '#e6b04f'); oval(c, -23, -2.4, 2, 3.2, '#142039'); oval(c, -23.7, -4, .85, 1.1, '#ffffff');
    line(c, [[-29, -9], [-19, -6]], '#5f564e', 2.6);
    for (let i = 0; i < 2; i++) { line(c, [[1 + i * 9, 16], [-3 + i * 9, 20], [-8 + i * 9, 19]], '#dda05d', 2); }
  });
  const wing = sprite(88, 76, c => {
    c.fillStyle = linear(c, -20, -29, 31, 24, [[0, '#e1b37d'], [.33, '#b78356'], [.7, '#754c43'], [1, '#3c303b']]);
    c.beginPath(); c.moveTo(-26, 17); c.bezierCurveTo(-21, -8, -11, -23, 25, -28); c.bezierCurveTo(37, -30, 31, -19, 23, -13); c.lineTo(30, -15); c.quadraticCurveTo(36, -12, 15, 1); c.quadraticCurveTo(31, -1, 23, 6); c.lineTo(-10, 25); c.closePath(); c.fill();
    for (let i = 0; i < 5; i++) line(c, [[-13 + i * 5, 9], [13 + i * 3, -17 + i * 5]], '#f0c58f55', 1.3);
    line(c, [[-23, 10], [-13, -7], [8, -20]], '#f5d3a16e', 1.4);
  });
  return {body, wing};
}
function makeRock(variant) {
  return sprite(108, 108, c => {
    const pts = [];
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9, r = 42 * (.89 + .1 * Math.sin(i * 6 + variant)); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    shape(c, pts, radial(c, -17, -23, 83, [[0, '#d4bcb9'], [.42, '#93899f'], [.74, '#55536f'], [1, '#2c344f']]));
    const center = [-5, -6];
    const colors = ['#4a486566', '#323c5f99', '#34425a88', '#66617d44', '#a69aaf44', '#e2ccbe77', '#ecd2be77', '#d5b5ac55', '#aaa0b122'];
    for (let i = 0; i < pts.length; i++) shape(c, [center, pts[i], pts[(i + 1) % pts.length]], colors[i]);
    shape(c, [pts[5], pts[6], [-11, -14]], '#e7cbbb66');
    line(c, [[-23, -10], [-7, -5], [-4, 13], [10, 23]], '#343b554f', 1.6);
    line(c, [pts[5], pts[6], pts[7]], '#ffdfc266', 1.2);
    oval(c, 18, 4, 5, 3, '#2e355a33', .5); oval(c, -11, 21, 3, 2, '#2e355a33');
  }, 2);
}
function makeBomb() {
  return sprite(84, 98, c => {
    oval(c, 0, 6, 24, 24, radial(c, -9, -5, 50, [[0, '#a4a7b5'], [.18, '#6b728b'], [.47, '#353d59'], [.8, '#18273e'], [1, '#0b182b']]));
    oval(c, -8, -5, 8, 3, '#e7dae352', -.55);
    c.strokeStyle = '#e3a28199'; c.lineWidth = 1; c.beginPath(); c.arc(0, 6, 23, -1.8, .9); c.stroke();
    shape(c, [[-12, -15], [8, -17], [11, -11], [-10, -8]], linear(c, 0, -17, 0, -8, [[0, '#ffc5a3'], [1, '#b7544f']]));
    c.fillStyle = linear(c, -5, 0, 6, 0, [[0, '#48495f'], [.4, '#aaa0a5'], [1, '#535366']]); c.fillRect(-6, -24, 12, 10);
    line(c, [[0, -24], [5, -31], [12, -32], [15, -40]], '#473749', 4);
    line(c, [[0, -24], [5, -31], [12, -32], [15, -40]], '#e8bb8c', 2);
    line(c, [[-5, 0], [5, 10]], '#ffb591', 2.7); line(c, [[5, 0], [-5, 10]], '#ffb591', 2.7);
  });
}
function makeStar() {
  return sprite(52, 52, c => {
    oval(c, 0, 0, 25, 25, radial(c, 0, 0, 25, [[0, '#ffdc7e44'], [.5, '#ffcf5b19'], [1, '#ffcf5b00']]));
    c.fillStyle = '#b46b2c'; starPath(c, 1, 2.2, 14); c.fill();
    c.fillStyle = linear(c, -8, -15, 9, 12, [[0, '#fffad0'], [.38, '#ffe58a'], [.6, '#ffc14e'], [1, '#e39129']]); starPath(c, 0, 0, 14); c.fill();
    c.strokeStyle = '#fff2b5'; c.lineWidth = .7; c.stroke();
    shape(c, [[0, -12], [2, -3], [-5, -1]], '#fffce4ae');
  });
}
function makeShield() {
  return sprite(64, 64, c => {
    oval(c, 0, 0, 30, 30, radial(c, 0, 0, 30, [[0, '#77ffe333'], [1, '#77ffe300']]));
    const p = [[0, -22], [19, -11], [19, 11], [0, 22], [-19, 11], [-19, -11]];
    shape(c, p.map(([x, y]) => [x + 1, y + 2]), '#17556b');
    shape(c, p, radial(c, -9, -12, 44, [[0, '#b7ffe6'], [.2, '#6de6d5'], [.5, '#248e9d'], [1, '#123b60']]));
    c.strokeStyle = '#b4ffea'; c.lineWidth = 1.2; c.stroke();
    shape(c, [[-9, -10], [9, -10], [7, 5], [0, 12], [-7, 5]], '#d0ffdf');
    line(c, [[-5, -2], [-1, 3], [6, -5]], '#21818e', 2);
  });
}
function makeMountains(base, height, tint, face, highlight, seed) {
  const s = surface(1024, 640), c = s.c, step = 256;
  for (let i = 0; i < 4; i++) {
    const x = i * step, peakX = x + 95 + Math.sin(i * 2.1 + seed) * 27;
    const peakY = base - height * (.78 + Math.sin(i * 1.7 + seed) * .16);
    shape(c, [[x, base], [peakX, peakY], [x + step, base], [x + step, 640], [x, 640]], tint);
    shape(c, [[peakX, peakY], [peakX + 35, base - 37], [x + step, base]], face);
    shape(c, [[peakX, peakY], [peakX - 28, peakY + 61], [peakX + 7, peakY + 48]], highlight);
    line(c, [[peakX + 1, peakY + 2], [peakX + 14, peakY + 52]], '#f9d2ba13', 1.2);
  }
  return s;
}
function makeClouds() {
  const s = surface(1536, 640), c = s.c;
  for (let i = 0; i < 6; i++) {
    const x = 125 + i * 250, y = 145 + i % 3 * 67;
    oval(c, x, y + 10, 108, 9, '#9c82951c');
    oval(c, x - 8, y, 100, 12, linear(c, 0, y - 24, 0, y + 13, [[0, '#ffdac926'], [1, '#baa0b010']]));
    oval(c, x - 32, y - 8, 39, 15, '#efc4b818');
  }
  return s;
}
function makeGround() {
  const s = surface(512, 48), c = s.c;
  c.fillStyle = '#182c42'; c.fillRect(0, 18, 512, 30);
  for (let i = 0; i < 8; i++) {
    const x = i * 64;
    shape(c, [[x, 30], [x + 14, 7], [x + 31, 15], [x + 49, 4], [x + 64, 30]], '#2a3c51');
    shape(c, [[x + 14, 7], [x + 23, 25], [x + 31, 15]], '#405168');
  }
  return s;
}

export class FlightPainter {
  constructor(canvas) {
    this.canvas = canvas; this.c = canvas.getContext('2d'); this.width = 1080;
    this.bird = makeBird(); this.eagle = makeEagle(); this.rocks = [0, 1, 2].map(makeRock);
    this.bomb = makeBomb(); this.star = makeStar(); this.shield = makeShield();
    this.clouds = makeClouds(); this.ground = makeGround();
    this.mountains = [makeMountains(448, 188, '#766c86', '#8a768e', '#b7a0aa42', 1), makeMountains(526, 197, '#4f556f', '#64617c', '#9a8da14d', 3), makeMountains(638, 179, '#303f57', '#48536a', '#88839855', 5)];
    this.wallCache = new Map();
  }
  resize(width, pixelWidth, pixelHeight) {
    const changed = Math.abs(width - this.width) > .01;
    this.width = width;
    if (!this.sky || changed) { this.sky = this.makeSky(); this.wallCache.clear(); }
    // A 4K/high-DPR display should not make a small arcade repaint 8M pixels.
    const ratio = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2400000 / (pixelWidth * pixelHeight)));
    const w = Math.round(pixelWidth * ratio), h = Math.round(pixelHeight * ratio);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
  }
  makeSky() {
    const s = surface(this.width, 640), c = s.c;
    c.fillStyle = linear(c, 0, 0, 0, 640, [[0, '#1f2948'], [.36, '#5c506f'], [.72, '#ba8191'], [1, '#f2b59a']]); c.fillRect(0, 0, this.width, 640);
    const x = this.width * .78, y = 182, r = this.width < 600 ? 65 : 83;
    oval(c, x, y, r * 2.8, r * 2.8, radial(c, x, y, r * 2.8, [[0, '#ffddb259'], [.45, '#ffd3b01a'], [1, '#ffd3b000']]));
    oval(c, x, y, r, r, linear(c, 0, y - r, 0, y + r, [[0, '#ffe5b6'], [1, '#f7b993']]));
    for (let i = 0; i < 35; i++) {
      const sx = (i * 193.7 + 34) % this.width, sy = 38 + i * 71.3 % 205;
      oval(c, sx, sy, i % 9 ? .9 : 1.4, i % 9 ? .9 : 1.4, '#ffeace60');
    }
    c.fillStyle = '#19233a7a'; c.fillRect(0, 0, this.width, 22);
    line(c, [[0, 24], [this.width, 24]], '#b1a0c335');
    return s;
  }
  tile(s, offset, y = 0) {
    const x = -mod(offset, s.width);
    // The tile endpoints share the exact valley/ground geometry. A fractional
    // overlap covers subpixel sampling cracks without changing the silhouette.
    for (let at = x; at < this.width; at += s.width) this.c.drawImage(s.canvas, at, y, s.width + .35, s.height);
  }
  skyPaint(camera) {
    const c = this.c;
    c.drawImage(this.sky.canvas, 0, 0, this.width, 640);
    this.tile(this.clouds, camera * .055);
    for (let i = 0; i < 3; i++) this.tile(this.mountains[i], camera * [.09, .19, .34][i]);
    this.tile(this.ground, camera * .55, 592);
    c.fillStyle = '#ffd1a13b'; c.fillRect(0, 607, this.width, 1.3);
  }
  birdPaint(x, y, size, angle, wing, time, shield) {
    const c = this.c, flap = Math.sin(time * 15) * .27 + wing * .7;
    c.save(); c.translate(x, y); c.rotate(angle); c.scale(size, size);
    c.save(); c.translate(-6, -10); c.rotate(-.7 - flap); c.globalAlpha *= .75; image(c, this.bird.wing, -5, -5, .8); c.restore();
    image(c, this.bird.body);
    c.save(); c.translate(-10, 4); c.rotate(-.25 - flap); image(c, this.bird.wing); c.restore();
    if (shield) {
      c.strokeStyle = '#91f8e3aa'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, 0, 36, 0, TAU); c.stroke();
      c.strokeStyle = '#d4fff3'; c.beginPath(); c.arc(0, 0, 34, 3.7, 4.5); c.stroke();
    }
    c.restore();
  }
  eaglePaint(o, alpha, time) {
    const c = this.c, p = position(o, alpha), flap = Math.sin(time * 8 + o.phase) * .52;
    c.save(); c.translate(p.x, p.y); c.rotate(Math.cos(time * 2.3 + o.phase) * .06);
    c.save(); c.translate(9, -2); c.rotate(-.25 - flap); c.scale(1, .85); image(c, this.eagle.wing, 7, -9); c.restore();
    image(c, this.eagle.body);
    c.save(); c.translate(6, 7); c.rotate(.28 + flap); c.scale(.85, -.72); image(c, this.eagle.wing, 12, -6); c.restore();
    c.restore();
  }
  rockPaint(o, alpha, time) {
    const c = this.c, p = position(o, alpha);
    c.save(); c.translate(p.x, p.y); c.rotate(time * .4 + o.phase); image(c, this.rocks[(o.group || 0) % 3], 0, 0, (o.r + 3) / 42); c.restore();
  }
  wallPaint(o, alpha) {
    const c = this.c, p = position(o, alpha), h = Math.round(o.h), key = (o.top ? 't' : 'b') + h;
    let s = this.wallCache.get(key);
    if (!s) {
      s = surface(90, Math.max(1, h), 1.5); const a = s.c, tip = o.top ? h : 0, end = o.top ? 0 : h;
      const pts = o.top ? [[6, 0], [71, 0], [78, h - 25], [64, h - 3], [40, h - 9], [16, h], [0, h - 23]] : [[0, h], [0, 27], [18, 0], [40, 8], [61, 2], [78, 22], [72, h]];
      shape(a, pts, linear(a, 0, 0, 78, 0, [[0, '#b6a1a3'], [.18, '#8e8397'], [.46, '#726b87'], [.68, '#5c5876'], [1, '#363f5a']]));
      shape(a, [[9, end], [20, tip + (o.top ? -6 : 6)], [37, tip + (o.top ? -12 : 12)], [29, end]], '#dec4b855');
      shape(a, [[56, end], [59, tip + (o.top ? -9 : 9)], [71, tip + (o.top ? -17 : 17)], [70, end]], '#242e4e55');
      for (let i = 0; i < h / 65; i++) { const y = o.top ? h - 29 - i * 65 : 30 + i * 65; line(a, [[8, y - 8], [37, y], [28, y + 17]], '#30385066', 1.6); line(a, [[9, y - 9], [36, y - 1]], '#e5cab82e', 1); }
      line(a, [[18, tip + (o.top ? -2 : 3)], [40, tip + (o.top ? -8 : 8)], [60, tip + (o.top ? -3 : 3)]], '#ffe0bb9c', 1.7);
      if (this.wallCache.size >= 32) this.wallCache.delete(this.wallCache.keys().next().value);
      this.wallCache.set(key, s);
    }
    c.drawImage(s.canvas, p.x, p.y, s.width, s.height);
  }
  bombPaint(o, alpha, time) {
    const c = this.c, p = position(o, alpha);
    if (o.warning > 0) {
      c.save(); c.setLineDash([8, 10]); line(c, [[p.x, 60], [p.x, 602]], '#ffb09666', 2); c.setLineDash([]);
      oval(c, p.x, 70, 22, 22, '#713e50bc'); c.strokeStyle = '#ffcc9a'; c.lineWidth = 2.5; c.beginPath(); c.arc(p.x, 70, 23, -Math.PI / 2, -Math.PI / 2 + TAU * o.warning / 1.25); c.stroke();
      c.font = 'bold 23px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff1d0'; c.fillText('!', p.x, 78); c.restore(); return;
    }
    c.save(); c.translate(p.x, p.y); c.rotate(Math.sin(time * 3) * .15); image(c, this.bomb, 0, -6);
    c.fillStyle = '#ffe1a0'; starPath(c, 15, -46, 4 + Math.sin(time * 18) * 1.2); c.fill(); c.restore();
  }
  paint(engine, {time, camera, alpha = 1, reduced = false}) {
    const c = this.c;
    this.skyPaint(camera);
    if (engine.status === 'ready') {
      const mobile = this.width < 700, x = this.width * (mobile ? .29 : .73), y = mobile ? 506 : 290;
      this.birdPaint(x, y + (reduced ? 0 : Math.sin(time * 1.8) * 10), mobile ? 1.65 : 2.35, -.1, .2, time, false);
      for (let i = 0; i < 3; i++) image(c, this.star, x + 88 + i * 33, y - 55 - Math.sin(i) * 18, .55);
      if (!mobile) { this.eaglePaint({x: this.width * .92, y: 135 + Math.sin(time) * 7, phase: 0}, 1, time * .4); this.rockPaint({x: this.width * .91, y: 445, r: 30, phase: 2}, 1, time * .1); }
      return;
    }
    for (const o of engine.pickups) {
      const p = position(o, alpha); if (p.x < -40 || p.x > this.width + 40) continue;
      c.save(); c.translate(p.x, p.y + Math.sin(time * 3 + o.phase) * 2.5);
      c.scale(1 + Math.sin(time * 2 + o.phase) * .06, 1); image(c, o.kind === 'star' ? this.star : this.shield); c.restore();
    }
    for (const o of engine.obstacles) {
      if (o.x > this.width + 85 || o.x < -100) continue;
      if (o.kind === 'wall') this.wallPaint(o, alpha);
      else if (o.kind === 'eagle') this.eaglePaint(o, alpha, time);
      else if (o.kind === 'rock') this.rockPaint(o, alpha, time);
      else this.bombPaint(o, alpha, time);
    }
    if (engine.status !== 'over') {
      const p = engine.player, y = mix(p.py ?? p.y, p.y, alpha), angle = Math.max(-.4, Math.min(.55, p.vy / 750));
      if (engine.dash > 0) for (let i = reduced ? 2 : 4; i > 0; i--) { c.globalAlpha = (5 - i) * .06; this.birdPaint(p.x - i * 21, y + i, 1, -.1, p.wing, time, false); }
      c.globalAlpha = engine.invulnerable > 0 ? .65 : 1;
      this.birdPaint(p.x, y, 1, angle, p.wing, time, engine.shield > 0 || engine.dash > 0); c.globalAlpha = 1;
    }
    // Retain only sprites for visible wall heights in arbitrarily long runs.
    // wallCache's FIFO bound is deliberately independent of world length.
  }
}
