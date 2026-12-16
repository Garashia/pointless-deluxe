(() => {
'use strict';

const TAU = 2 * Math.PI;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const ease = x => 1 - (1 - clamp(x)) ** 4;
const smooth = x => x * x * (3 - 2 * x);
const pick = (list, u) => list[Math.floor(u * list.length)];
const durations = {dice: 1.32, coin: 1.56, color: 1.35, maze: 3.6, stamp: 1.1};

// Every random sample is in [0, 1), including the top 32-bit value.
function hash(x, y, seed) {
  let v = Math.imul(x,374761393) + Math.imul(y,668265263) + Math.imul(seed,1274126177);
  v = Math.imul(v ^ (v >>> 13), 1274126177);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, seed) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const u = smooth(x - ix), v = smooth(y - iy);
  const a = lerp(hash(ix,iy,seed), hash(ix + 1,iy,seed), u);
  const b = lerp(hash(ix,iy + 1,seed), hash(ix + 1,iy + 1,seed), u);
  return lerp(a,b,v);
}
function rgb(hex, alpha) {
  return hex + Math.round(clamp(alpha) * 255).toString(16).padStart(2,'0');
}
function circle(c,x,y,r,fill) {
  c.beginPath();
  c.arc(x,y,Math.max(.01,r),0,TAU);
  c.fillStyle = fill;
  c.fill();
}
function line(c,x,y,X,Y,stroke,width = 1) {
  c.beginPath();
  c.moveTo(x,y);
  c.lineTo(X,Y);
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.stroke();
}
function centered(c,txt,x,y,size,color,maxWidth,face = 'monospace') {
  c.fillStyle = color;
  c.font = 'bold ' + size + 'px ' + face;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(txt,x,y,maxWidth);
}
function grid(c,w,h,step,color) {
  c.strokeStyle = color;
  c.lineWidth = 1;
  c.beginPath();
  for (let x = w / 2 % step; x < w; x += step) { c.moveTo(x,0); c.lineTo(x,h); }
  for (let y = h / 2 % step; y < h; y += step) { c.moveTo(0,y); c.lineTo(w,y); }
  c.stroke();
}
function glow(c,x,y,r,color,strength) {
  const g = c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,rgb(color,strength));
  g.addColorStop(1,rgb(color,0));
  c.fillStyle = g;
  c.fillRect(x - r,y - r,r * 2,r * 2);
}
const dieFace = seed => Math.floor(hash(1,1,seed) * 6) + 1;
const coinFace = seed => hash(1,1,seed) >= .5 ? '表' : '裏';

const modes = {
  bauhaus(c,w,h,t,s,p,a,b) {
    const ink = '#1c1c18', colors = ['#d73724','#1746a0','#f2bb0c',ink];
    const rows = w < h * 1.28 ? 4 : 3;
    const cols = clamp(Math.round(w / h * rows * 1.18),4,10);
    const unit = Math.min(w * .86 / cols,h * .65 / rows);
    const span = unit * cols;
    const weight = p.active ? p.x - .5 : 0;
    c.save();
    c.translate(w / 2,h * .406);
    c.rotate((Math.sin(.7 * t) * .02 + weight * .14) * Math.min(1,h / span));
    c.translate(-span / 2,-unit * rows / 2);
    for (let i = 0; i < cols * rows; i++) {
      const u = hash(i,0,s);
      const k = Math.floor(hash(i,1,s) * 7);
      const shift = ease((t - u * .32) * 1.65);
      const phase = t * .68 + i * 1.7;
      const r = unit * .5;
      c.save();
      c.translate(unit * (i % cols + .5),unit * (Math.floor(i / cols) + .5));
      c.rotate((Math.floor(u * 4) + 1 - shift) * TAU / 4);
      const z = .44 + .56 * shift;
      c.scale(z,z);
      const fill = pick(colors,hash(i,3,s));
      c.fillStyle = fill;
      if (k === 0) {
        circle(c,0,0,r,fill);
        circle(c,Math.cos(phase) * r * .33,0,r * .38,b);
      } else if (k === 1) {
        c.fillRect(-r,-r,unit,unit);
        circle(c,0,0,r * (.51 + .16 * Math.sin(phase)),b);
      } else if (k === 2) {
        for (let n = 0; n < 6; n++) c.fillRect(-r + n * unit / 6,-r,unit / 13,unit);
      } else if (k === 3) {
        c.beginPath(); c.moveTo(-r,r); c.arc(-r,r,unit,-Math.PI / 2,0); c.fill();
      } else if (k === 4) {
        c.beginPath(); c.moveTo(-r,r); c.lineTo(r,r); c.lineTo(r,-r); c.fill();
        circle(c,-r * .47,-r * .47,r * .36,ink);
      } else if (k === 5) {
        c.beginPath(); c.arc(0,0,r,phase,phase + Math.PI); c.fill();
      } else {
        const theta = .23 * Math.sin(phase);
        c.rotate(theta);
        c.beginPath(); c.moveTo(-r * .85,r * .76); c.lineTo(0,-r); c.lineTo(r * .85,r * .76); c.fill();
      }
      c.restore();
    }
    c.restore();
    const pad = (w - span) / 2;
    line(c,pad,h * .804,w - pad,h * .804,ink,Math.max(1,h / 300));
    centered(c,'FORM / FUNCTION?',w / 2,h * .896,Math.min(span / 10,h * .097),ink,span);
  },

  noise(c,w,h,t,s,p,a) {
    const step = Math.max(8,Math.min(w,h) / 40,Math.sqrt(w * h / 3600));
    const radius = Math.min(w,h) * .32;
    c.lineCap = 'round';
    const buckets = Array.from({length: 10},() => []);
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        const v = noise(x / step / 8 + t * .18,y / step / 8 - t * .1,s);
        let angle = v * TAU * 2;
        if (p.active) {
          const distance = Math.hypot(x - w * p.x,y - h * p.y);
          angle += 4 * clamp(1 - distance / radius);
        }
        const length = step * (.2 + v * .64);
        buckets[Math.min(9,Math.floor(v * 10))].push(x,y,x + Math.cos(angle) * length,y + Math.sin(angle) * length);
      }
    }
    buckets.forEach((data,i) => {
      c.beginPath();
      for (let j = 0; j < data.length; j += 4) {
        c.moveTo(data[j],data[j+1]);
        c.lineTo(data[j+2],data[j+3]);
      }
      c.strokeStyle = rgb(a,.15 + .09 * i);
      c.lineWidth = step * (.08 + i * .018);
      c.stroke();
    });
  },

  orbit(c,w,h,t,s,p,a) {
    const cx = w / 2, cy = h / 2, d = Math.min(w,h), outer = d * .45;
    grid(c,w,h,Math.max(20,d / 12),'#ffffff0e');
    glow(c,cx,cy,d * .24,a,.22);
    circle(c,cx,cy,outer * .049,a);
    const dots = [];
    for (let i = 1; i <= 8; i++) {
      const rx = outer * i / 8, ry = rx * (.57 + hash(i,1,s) * .32);
      const roll = -.26 + (hash(i,3,s) - .5) * .24;
      const point = angle => {
        const dx = Math.cos(angle) * rx, dy = Math.sin(angle) * ry;
        let x = cx + dx * Math.cos(roll) - dy * Math.sin(roll);
        let y = cy + dx * Math.sin(roll) + dy * Math.cos(roll);
        if (p.active) {
          const vx = p.x * w - x, vy = p.y * h - y;
          const factor = .65 * Math.exp(-(vx * vx + vy * vy) / (.036 * d * d));
          x += vx * factor; y += vy * factor;
        }
        return [x,y];
      };
      c.beginPath();
      for (let j = 0; j <= 150; j++) c.lineTo(...point(j / 150 * TAU));
      c.lineWidth = Math.max(.8,d / 510);
      c.strokeStyle = rgb(a,.18 + i * .037);
      c.stroke();
      dots.push(point(hash(i,2,s) * TAU + t * (.05 + 1 / i) * .65));
    }
    dots.forEach(([x,y],i) => {
      const r = Math.max(1.7,d * (.004 + i * .0013));
      if (i % 2) line(c,cx,cy,x,y,rgb(a,.15));
      glow(c,x,y,4 * r,a,.43);
      circle(c,x,y,r,i % 3 === 1 ? '#fff7ee' : a);
    });
  },

  glitch(c,w,h,t,s,p,a,b) {
    const frame = Math.floor(t * 5), textSize = Math.min(w * .27,h * .5);
    const colors = [a,'#5effd1','#c9c2ff'];
    for (let i = 0; i < 29; i++) {
      const y = hash(i,frame,s) * h, len = hash(i,frame + 5,s) * w * .58;
      c.fillStyle = rgb(pick(colors,hash(i,2,s)),.14 + hash(i,3,s) * .38);
      c.fillRect(hash(i,8,s) * w - len / 2,y,len,1 + hash(i,7,s) * h * .022);
    }
    const jitter = (hash(3,frame,s) - .5) * textSize * .09;
    for (const [dx,color] of [[jitter + 3,a],[-jitter - 3,'#73f9dc'],[0,'#fffcee']]) {
      centered(c,'404',w / 2 + dx,h * .46,textSize,color,w * .8);
    }
    c.fillStyle = rgb(b,.51);
    for (let y = 0; y < h; y += 4) c.fillRect(0,y,w,1);
    c.fillStyle = rgb(b,.94);
    c.fillRect(0,h * .738,w,h * .117);
    centered(c,'NO SIGNAL / NO PROBLEM',w / 2,h * .8,Math.max(10,Math.min(h * .049,w / 30)),a,w * .86);
  },

  tunnel(c,w,h,t,s,p,a) {
    const cx = w * (.5 + (p.x - .5) * .36), cy = h * (.5 + (p.y - .5) * .36);
    const radius = Math.hypot(w,h) * .93;
    const n = 5 + Math.floor(hash(2,2,s) * 5);
    const twist = .55 + hash(0,1,s) * 1.67;
    const turn = t * .22 + s * .03;
    glow(c,cx,cy,Math.min(w,h) * .3,a,.16);
    for (let k = 0; k < n; k++) {
      c.beginPath();
      for (let j = 0; j <= 70; j++) {
        const z = j / 70, angle = k * TAU / n + turn + z * twist;
        const r = radius * z ** 2.7;
        c.lineTo(cx + Math.cos(angle) * r,cy + Math.sin(angle) * r * .76);
      }
      c.strokeStyle = rgb(a,.25); c.stroke();
    }
    for (let i = 0; i < 25; i++) {
      const z = (i / 25 + t * .16) % 1, r = radius * z ** 2.7;
      c.beginPath();
      for (let k = 0; k < n; k++) {
        const theta = k / n * TAU + turn + z * twist;
        c.lineTo(cx + Math.cos(theta) * r,cy + Math.sin(theta) * r * .76);
      }
      c.closePath();
      c.strokeStyle = rgb(a,.08 + z * .75);
      c.lineWidth = 1 + z * 1.6;
      c.stroke();
    }
    circle(c,cx,cy,3,a);
  },

  waves(c,w,h,t,s,p,a) {
    const frequency = 1.3 + hash(2,7,s) * 1.1;
    for (let j = 0; j < 26; j++) {
      const k = (j - 12.5) / 13;
      c.beginPath();
      for (let i = 0; i <= 225; i++) {
        const x = i / 225;
        let y = .5 + k * .277 + Math.sin(x * TAU * frequency + t * .8 + j * .26 + s * .1) * .135
          + Math.sin(x * TAU * 3.3 - t * .55 + j * .12) * .049;
        if (p.active) y += Math.sin(Math.abs(x - p.x) * 13 - t) * .105 * Math.exp(-((x - p.x) ** 2) * 25);
        c.lineTo(x * w,y * h);
      }
      c.strokeStyle = rgb(pick([a,'#c5b2ff','#ffdfb5'],hash(j,1,s)),.28 + j * .024);
      c.lineWidth = Math.max(1,h / 365);
      c.stroke();
    }
  },

  gravity(c,w,h,t,s,p,a) {
    const d = Math.min(w,h), cx = w / 2, cy = h / 2;
    const pull = p.force ?? Number(p.active);
    const blast = Math.sin(Math.PI * clamp(t / 1.68) ** .58);
    const x0 = lerp(cx,p.x * w,pull), y0 = lerp(cy,p.y * h,pull);
    glow(c,x0,y0,d * .3,a,.15);
    const count = clamp(Math.round(w * h / 495),350,1220);
    for (let i = 0; i < count; i++) {
      const u = hash(i,1,s), angle = hash(i,2,s) * TAU + t * (.25 + 1 / (u + .17)) * .54;
      const range = (.04 + u * .43) * (1 + .065 * Math.sin(t + i * .1));
      const r = d * (range * (1 - pull * .54) + blast * (.08 + hash(i,5,s) * .6));
      const x = x0 + Math.cos(angle) * r * Math.min(1.5,w / d);
      const y = y0 + Math.sin(angle) * r * .87;
      const color = pick([a,'#f6eee1','#f05f74'],hash(i,3,s));
      const size = Math.max(.72,d / 344) * (.64 + hash(i,4,s) * 1.45);
      circle(c,x,y,size,rgb(color,.26 + (1 - u) * .71));
      if (i % 9 === 0) line(c,x,y,x - Math.sin(angle) * 10,y + Math.cos(angle) * 10,rgb(color,.33));
    }
    circle(c,x0,y0,Math.max(3,d * .011),a);
  },

  moire(c,w,h,t,s,p,a) {
    const d = Math.min(w,h), unit = Math.max(6,d / 49);
    const phase = hash(1,2,s) * TAU;
    const sep = d * (.15 + .11 * Math.sin(t * .55 + phase));
    const theta = (.25 + hash(2,3,s)) * Math.sin(t * .24 + phase);
    for (let i = 0; i < 2; i++) {
      const k = i * 2 - 1;
      const cx = w * (.5 + k * (p.x - .5) * .36) + Math.cos(theta) * sep * k;
      const cy = h * (.5 + k * (p.y - .5) * .36) + Math.sin(theta) * sep * k;
      const spacing = unit * (.81 + hash(i,8,s) * .38);
      c.strokeStyle = i ? rgb(a,.78) : '#fff9';
      c.lineWidth = spacing * .18;
      c.beginPath();
      for (let r = spacing; r < Math.hypot(w,h); r += spacing) {
        c.moveTo(cx + r,cy);
        c.arc(cx,cy,r,0,TAU);
      }
      c.stroke();
    }
  },

  bloom(c,w,h,t,s,p,a) {
    const d = Math.min(w,h), petals = 4 + Math.floor(hash(4,3,s) * 6);
    const cx = w * (.5 + (p.x - .5) * .39), cy = h * (.5 + (p.y - .5) * .39);
    const colors = [a,'#fce3be','#c67cff'];
    const rotation = t * .085 + hash(3,8,s) * TAU;
    const segments = petals * 30;
    for (let j = 0; j < 30; j++) {
      const scale = (.06 + j / 31) * (.09 + .91 * ease((t - j * .013) / 1.08));
      c.beginPath();
      for (let i = 0; i <= segments; i++) {
        const theta = i / segments * TAU;
        const rad = d * .43 * scale * (.635 + .365 * Math.sin(petals * theta + t * .26 + j * .09));
        c.lineTo(cx + Math.cos(theta + rotation) * rad,cy + Math.sin(theta + rotation) * rad);
      }
      c.strokeStyle = rgb(pick(colors,hash(j,2,s)),.24 + j * .017);
      c.lineWidth = Math.max(1,d / 450);
      c.stroke();
    }
    glow(c,cx,cy,d * .12,a,.49);
    circle(c,cx,cy,Math.max(2,d * .011),a);
  },

  dice(c,w,h,t,s,p,a) {
    const f = clamp(t / durations.dice), roll = ease(f), n = dieFace(s);
    const shown = f < .78 ? 1 + Math.floor(hash(Math.floor(roll * 21),7,s) * 6) : n;
    const d = Math.min(w,h), r = d * .219;
    const angle = (hash(2,2,s) - .5) * .44 + (1 - roll) * TAU * 1.5;
    const lift = Math.sin(f * Math.PI) * d * .09;
    c.save();
    c.translate(w * .5,h * .455 - lift);
    c.rotate(angle);
    const scale = .55 + .45 * roll;
    c.scale(scale,scale);
    c.shadowBlur = 20; c.shadowColor = '#0009'; c.shadowOffsetY = 8;
    c.fillStyle = '#f8e5c5'; c.beginPath();
    if (c.roundRect) c.roundRect(-r,-r,2 * r,2 * r,r * .22);
    else c.rect(-r,-r,2 * r,2 * r);
    c.fill(); c.shadowBlur = 0; c.shadowOffsetY = 0;
    const pip = (x,y) => circle(c,x * r * .55,y * r * .55,r * .13,'#23221d');
    if (shown % 2) pip(0,0);
    if (shown > 1) { pip(-1,-1); pip(1,1); }
    if (shown > 3) { pip(-1,1); pip(1,-1); }
    if (shown === 6) { pip(-1,0); pip(1,0); }
    c.restore();
    centered(c,f < 1 ? 'ROLLING…' : 'RESULT  /  ' + n,w * .5,h * .843,Math.max(12,d * .054),a,w * .82);
  },

  color(c,w,h,t,s) {
    const base = hash(0,0,s) * 360;
    for (let i = 0; i < 5; i++) {
      const hue = Math.round(base + i * 57 + hash(i,4,s) * 30) % 360;
      const sat = 48 + Math.round(hash(i,1,s) * 37);
      const light = 30 + Math.round(hash(i,2,s) * 35);
      const x = i * w / 5, size = Math.min(w / 5,h);
      const progress = ease((t - i * .1) / (durations.color - .4));
      if (!progress) continue;
      c.save();
      c.translate(x,(1 - progress) * h);
      c.fillStyle = 'hsl(' + hue + ',' + sat + '%,' + light + '%)';
      c.fillRect(0,0,w / 5 + 1,h);
      c.shadowColor = '#0006'; c.shadowBlur = 8;
      centered(c,'0' + (i + 1),w / 10,h * .45,size * .53,'#ffffffe6',w * .17);
      c.shadowBlur = 0;
      const pw = Math.min(w * .165,h * .32), ph = pw * .49;
      c.fillStyle = '#090a0bc2';
      c.fillRect(w / 10 - pw / 2,h * .79 - ph / 2,pw,ph);
      centered(c,hue + '°',w / 10,h * .79,pw * .29,'#ffffff',pw * .93);
      c.restore();
    }
  },

  rain(c,w,h,t,s,p,a) {
    const size = Math.max(12,w / 47), cols = Math.ceil(w / size);
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ・無';
    const length = clamp(Math.floor(h / size * .8),7,19);
    c.font = 'bold ' + size * .86 + 'px monospace';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let j = 0; j < cols; j++) {
      const speed = .12 + hash(j,1,s) * .45, span = h + size * length;
      const start = (hash(j,2,s) * span + t * h * speed) % span;
      for (let k = 0; k < length; k++) {
        const y = start - k * size;
        if (y < 0 || y > h) continue;
        c.fillStyle = k ? rgb(a,(1 - k / length) ** 1.6 * .84) : '#eefff7';
        c.fillText(pick(chars,hash(j,Math.floor(t * 4) + k,s)),j * size + size / 2,y);
      }
    }
  },

  spectrum(c,w,h,t,s,p,a) {
    const count = 46, bw = w * .85 / count, base = h * .735;
    grid(c,w,h,Math.max(20,h / 12),'#ffffff0e');
    const gradient = c.createLinearGradient(0,h * .17,0,base);
    gradient.addColorStop(0,a); gradient.addColorStop(.57,'#e590a8'); gradient.addColorStop(1,'#a668f437');
    for (let i = 0; i < count; i++) {
      const x = w * .075 + i * bw;
      const v = noise(i * .17,t * .8,s) * .75 + .12 + Math.sin(t * 1.6 + i * .3) * .1;
      const height = h * .6 * v;
      c.fillStyle = gradient;
      c.fillRect(x,base - height,bw * .7,height);
      c.fillStyle = '#ffeece';
      c.fillRect(x,base - height - Math.max(4,h * .02),bw * .7,Math.max(1,h * .005));
    }
    line(c,w * .07,base,w * .93,base,'#fff5');
    centered(c,'NO AUDIO INPUT',w * .5,h * .87,Math.max(11,Math.min(w * .036,h * .049)),a,w * .86);
  },

  constellation(c,w,h,t,s,p,a) {
    const radius = Math.min(w,h) * .175;
    const count = clamp(Math.floor(102 * w / h),75,215);
    const points = [];
    c.lineWidth = 1;
    for (let i = 0; i < count; i++) {
      const x = hash(i,1,s) * w + Math.sin(t * .3 + i) * 9;
      const y = hash(i,2,s) * h + Math.cos(t * .4 + i) * 8;
      for (const [X,Y] of points) {
        const dx = x - X, dy = y - Y;
        const ratio = (dx * dx + dy * dy) / (radius * radius);
        if (ratio < 1) line(c,x,y,X,Y,rgb(a,(1 - ratio) * .35));
      }
      points.push([x,y]);
      const size = .55 + hash(i,3,s) * Math.max(1.4,h * .0045);
      if (p.active && Math.hypot(x - p.x * w,y - p.y * h) < radius * 1.25) {
        line(c,x,y,p.x * w,p.y * h,rgb(a,.84),1.2);
        glow(c,x,y,8 * size,a,.7);
      }
      circle(c,x,y,size,rgb(a,.38 + hash(i,4,s) * .62));
    }
  },

  maze(c,w,h,t,s,p,a) {
    const cell = Math.max(14,Math.min(w,h) / 15,w / 44);
    const cols = Math.max(2,Math.floor(w * .92 / cell)), rows = Math.max(2,Math.floor(h * .9 / cell));
    const ox = (w - cols * cell) / 2, oy = (h - rows * cell) / 2;
    const {walls,order} = buildMaze(cols,rows,s);
    const progress = smooth(clamp(t / durations.maze));
    const limit = Math.floor(progress * (order.length - 1));
    c.lineJoin = 'round';
    c.beginPath();
    // Trace cells once in the order they were visited by the generator.
    for (let n = 0; n <= limit; n++) {
      const i = order[n], x = ox + (i % cols) * cell, y = oy + Math.floor(i / cols) * cell;
      if (walls[i] & 1) { c.moveTo(x,y); c.lineTo(x + cell,y); }
      if (walls[i] & 2) { c.moveTo(x + cell,y); c.lineTo(x + cell,y + cell); }
      if (walls[i] & 4) { c.moveTo(x,y + cell); c.lineTo(x + cell,y + cell); }
      if (walls[i] & 8) { c.moveTo(x,y); c.lineTo(x,y + cell); }
    }
    c.strokeStyle = rgb(a,.84); c.lineWidth = Math.max(1.3,cell * .084); c.stroke();
    const end = progress === 1 ? walls.length - 1 : order[limit];
    circle(c,ox + cell / 2,oy + cell / 2,cell * .2,'#ff926b');
    circle(c,ox + (end % cols + .5) * cell,oy + (Math.floor(end / cols) + .5) * cell,cell * .18,a);
  },

  ink(c,w,h,t,s,p,a) {
    c.globalCompositeOperation = 'screen';
    const colors = [a,'#9258ed','#47dcc1','#f86e98'];
    for (let i = 0; i < 13; i++) {
      let x = w * (.5 + Math.sin(t * .33 + i * 1.7 + s * .01) * .34);
      let y = h * (.5 + Math.cos(t * .27 + i * 2.1) * .28);
      const r = Math.min(w,h) * (.16 + hash(i,2,s) * .27);
      if (i < 3 && p.active) {
        x = p.x * w + r * i * .17 * Math.cos(t + i * 2);
        y = p.y * h + r * i * .17 * Math.sin(t + i * 2);
      }
      const color = pick(colors,hash(i,4,s));
      const g = c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,rgb(color,.57)); g.addColorStop(.42,rgb(color,.27)); g.addColorStop(1,rgb(color,0));
      circle(c,x,y,r,g);
    }
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 150; i++) circle(c,hash(i,3,s) * w,hash(i,4,s) * h,.6,'#ffffff25');
  },

  echo(c,w,h,t,s,p,a) {
    const x = p.active ? p.x * w : w * .5, y = p.active ? p.y * h : h * .5;
    const d = Math.hypot(w,h), history = p.trail || [];
    const colors = [a,'#ffebd2','#aa9eff'];
    const ripple = (cx,cy,f,color,strength) => {
      c.beginPath();
      c.arc(cx,cy,Math.max(2,d * .65 * f ** 1.55),0,TAU);
      c.lineWidth = (1 + f * 3) * Math.max(1,h / 490);
      c.strokeStyle = rgb(color,(1 - f) ** 1.35 * strength);
      c.stroke();
    };
    for (let i = 0; i < 13; i++) {
      const f = (t * .23 + i / 13) % 1;
      ripple(w / 2,h / 2,f,pick(colors,hash(i,1,s)),history.length ? .24 : .96);
    }
    for (const dot of history) {
      const life = (t - dot.time) / 2.4;
      if (life >= 0 && life < 1) ripple(w * dot.x,h * dot.y,life,a,.92);
    }
    circle(c,x,y,4,a);
    line(c,x-12,y,x+12,y,'#fff8');
    line(c,x,y-12,x,y+12,'#fff8');
  },

  type(c,w,h,t,s,p,a) {
    const words = ['NOTHING','FORM','無意味','EMPTY','VOID','NO PURPOSE','A B C','ZERO'];
    const rows = 7, size = Math.min(w / 6,h / rows * .91);
    c.font = '900 ' + size + 'px Arial, "Noto Sans CJK JP", sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    for (let i = 0; i < rows; i++) {
      const word = pick(words,hash(i,Math.floor(t * .6),s)) + '  /  ';
      const unit = Math.max(1,c.measureText(word).width);
      const offset = (t * size * (i % 2 ? .69 : .94) + hash(i,2,s) * unit) % unit;
      const x = i % 2 ? offset - unit : -offset;
      c.fillStyle = i % 2 ? rgb(a,.86) : '#f6f0dd';
      c.fillText(word.repeat(Math.ceil(w / unit) + 2),x,h * (i + .54) / rows);
    }
  },

  dunes(c,w,h,t,s,p,a) {
    for (let i = 0; i < 74; i++) circle(c,hash(i,4,s) * w,hash(i,3,s) * h * .245,.82,'#fff8');
    const sunX = w * (.19 + .62 * hash(3,2,s)), sunY = h * .214, r = .083 * Math.min(w,h);
    glow(c,sunX,sunY,r * 2.5,a,.26);
    circle(c,sunX,sunY,r,rgb(a,.93));
    for (let j = 0; j <= 44; j++) {
      const z = j / 44;
      c.beginPath();
      for (let k = 0; k <= 128; k++) {
        const v = noise(k * .063 + t * .11,j * .123,s);
        const y = .236 + z * z * .82 - (v - .5) * (.14 + z * .16);
        c.lineTo(k * w / 128,y * h);
      }
      c.strokeStyle = rgb(a,.26 + z * .59);
      c.lineWidth = Math.max(1,h / 500);
      c.stroke();
    }
  },

  coin(c,w,h,t,s,p,a) {
    const face = coinFace(s), f = clamp(t / durations.coin), d = Math.min(w,h);
    const r = d * .221;
    const turn = Math.cos((1 - f) * TAU * 3);
    const shown = turn > 0 ? face : (face === '表' ? '裏' : '表');
    const y = h * .46 - Math.sin(Math.PI * f) * d * .139;
    c.save();
    c.translate(w * .5,y);
    c.rotate((1 - f) * Math.sin(t * 7) * .3);
    c.scale(Math.max(.055,Math.abs(turn)),1);
    const g = c.createLinearGradient(-r,-r,r,r);
    g.addColorStop(0,'#f6e6ff'); g.addColorStop(.45,a); g.addColorStop(1,'#725b9f');
    circle(c,0,0,r,g);
    c.beginPath(); c.arc(0,0,r * .85,0,TAU);
    c.strokeStyle = '#614f89'; c.lineWidth = Math.max(1,r * .018); c.stroke();
    centered(c,shown,0,0,r * .84,'#3a3153',r * 1.35,'"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", serif');
    for (let i = 0; i < 30; i++) {
      const theta = i / 30 * TAU;
      circle(c,Math.cos(theta) * r * .93,Math.sin(theta) * r * .93,Math.max(.8,r * .013),'#614f89');
    }
    c.restore();
    centered(c,f < 1 ? 'DECIDING NOTHING…' : 'RESULT  /  ' + face,w * .5,h * .84,Math.max(12,d * .054),a,w * .82,'"Noto Sans CJK JP",sans-serif');
  },

  stamp(c,w,h,t,s,p,a) {
    const x = w / 2, y = h / 2, bw = Math.min(w * .89,h * 1.36), bh = Math.min(bw * .85,h * .8);
    const ink = '#29251c', red = '#bb3529';
    c.save(); c.translate(x,y);
    for (let i = 0; i < 180; i++) circle(c,(hash(i,2,s) - .5) * w,(hash(i,3,s) - .5) * h,.87,'#25231d20');
    c.strokeStyle = ink; c.lineWidth = Math.max(1.5,bh * .0055);
    c.strokeRect(-bw / 2,-bh / 2,bw,bh);
    c.lineWidth = 1;
    c.strokeRect(-bw * .48,-bh * .474,bw * .96,bh * .948);
    centered(c,'CERTIFICATE OF',0,-bh * .32,bh * .066,ink,bw * .8);
    centered(c,'NOTHING',0,-bh * .144,Math.min(bw * .165,bh * .207),ink,bw * .82,'Georgia,serif');
    const k = ease(t / .56);
    line(c,-bw * .28,bh * .349,bw * .28,bh * .349,ink);
    c.translate(0,bh * .157);
    c.rotate(-.165 + hash(2,4,s) * .09);
    const scale = 1 + (1 - k) * .6 + Math.sin(Math.PI * 4 * t) * .065 * (1 - clamp(t / durations.stamp));
    c.scale(scale,scale);
    c.globalAlpha = k; c.strokeStyle = red; c.lineWidth = bh * .012;
    c.strokeRect(-bw * .264,-bh * .104,bw * .528,bh * .208);
    centered(c,'APPROVED',0,0,bh * .109,red,bw * .472);
    c.restore();
  },

  fireworks(c,w,h,t,s,p,a) {
    const d = Math.min(w,h);
    const drawBurst = (x,y,f,r,col,j) => {
      if (f < 0 || f >= 1) return;
      const radius = r * ease(f), strength = (1 - f) ** 1.15;
      glow(c,x,y,.48 * radius + 1,col,.23 * strength);
      for (let i = 0; i < 50; i++) {
        const theta = i * TAU / 50 + hash(i,j,s) * .085;
        const rr = radius * (.36 + hash(i,j + 1,s) * .64);
        const X = x + Math.cos(theta) * rr, Y = y + Math.sin(theta) * rr + f * f * d * .13;
        const length = Math.max(2,d * .055 * strength);
        line(c,X,Y,X - Math.cos(theta) * length,Y - Math.sin(theta) * length - f * 4,rgb(col,strength * .94),Math.max(1,d * .003));
        circle(c,X,Y,Math.max(.95,d * .0033),rgb('#fffaf0',strength));
      }
    };
    for (let j = 0; j < 7; j++) {
      const phase = (t * .36 + j / 7) % 1;
      const x = w * (.12 + hash(j,1,s) * .76), y = h * (.18 + hash(j,2,s) * .57);
      const color = pick([a,'#ffdb78','#8ce7fd','#d4aaff'],hash(j,4,s));
      drawBurst(x,y,phase,d * (.145 + hash(j,3,s) * .158),color,j);
    }
    for (const dot of p.trail || []) drawBurst(dot.x * w,dot.y * h,(t - dot.time) / 1.6,d * .31,a,13);
  }
};

let mazeCache;
function buildMaze(cols,rows,seed) {
  const key = [cols,rows,seed].join('-');
  if (mazeCache?.key === key) return mazeCache;
  const total = cols * rows, visited = new Uint8Array(total);
  const walls = new Uint8Array(total).fill(15);
  const stack = [0], order = [0];
  visited[0] = 1;
  while (stack.length) {
    const i = stack[stack.length - 1], x = i % cols, y = Math.floor(i / cols);
    const options = [];
    if (y > 0 && !visited[i - cols]) options.push([i - cols,1,4]);
    if (x < cols - 1 && !visited[i + 1]) options.push([i + 1,2,8]);
    if (y < rows - 1 && !visited[i + cols]) options.push([i + cols,4,1]);
    if (x > 0 && !visited[i - 1]) options.push([i - 1,8,2]);
    if (!options.length) { stack.pop(); continue; }
    const [next,out,back] = pick(options,hash(order.length,2,seed));
    walls[i] &= ~out;
    walls[next] &= ~back;
    visited[next] = 1;
    stack.push(next); order.push(next);
  }
  mazeCache = {key,walls,order};
  return mazeCache;
}

function render(ctx,w,h,mode,t,seed,p,accent,bg,preview = false) {
  ctx.save();
  ctx.setTransform(ctx.canvas.width / w,0,0,ctx.canvas.height / h,0,0);
  ctx.fillStyle = bg;
  ctx.fillRect(0,0,w,h);
  modes[mode](ctx,w,h,preview ? (durations[mode] || 2.1) : t,seed,p,accent,bg);
  ctx.restore();
}
// Preview canvases are drawn on demand. On resize, redraw only nearby cards.
const still = () => ({x:.5, y:.5, active:false, force:0, trail:[]});

function surface(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return null;
  const ratio = Math.min(window.devicePixelRatio || 1,2,Math.sqrt(2200000 / (w * h)));
  const width = Math.max(1,Math.round(w * ratio)), height = Math.max(1,Math.round(h * ratio));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  return {w,h};
}

function watchPreviews() {
  const list = document.querySelectorAll('[data-preview]');
  if (!list.length) return;
  const near = new Set(), drawn = new WeakMap();
  function paint(canvas) {
    if (!near.has(canvas)) return;
    const box = surface(canvas);
    if (!box) return;
    const key = [box.w,box.h,canvas.width,canvas.height].join('/');
    if (key === drawn.get(canvas)) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const data = canvas.dataset;
    render(ctx,box.w,box.h,data.preview,2.1,17,still(),data.accent,data.bg,true);
    drawn.set(canvas,key);
  }
  const visible = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) { near.add(entry.target); paint(entry.target); }
      else near.delete(entry.target);
    }
  },{rootMargin:'320px'}) : null;
  const resize = 'ResizeObserver' in window ? new ResizeObserver(entries => {
    for (const entry of entries) paint(entry.target);
  }) : null;
  for (const node of list) {
    if (visible) visible.observe(node);
    else { near.add(node); paint(node); }
    resize?.observe(node);
  }
  addEventListener('resize',() => near.forEach(paint));
}

function mount(canvas) {
  const mode = canvas.dataset.art;
  const style = getComputedStyle(document.body);
  const accent = style.getPropertyValue('--accent').trim();
  const bg = style.getPropertyValue('--art-bg').trim();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const seedLabel = document.querySelector('[data-seed]');
  const status = document.querySelector('[data-art-status]');
  const freeze = document.querySelector('[data-freeze]');
  const run = document.querySelector('[data-regenerate]');
  const slider = document.querySelector('[data-speed-range]');
  const readout = document.querySelector('[data-speed-value]');
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof modes[mode] !== 'function') {
    status.textContent = 'このブラウザでは作品を描画できません。';
    document.querySelector('.art-controls').hidden = true;
    return;
  }

  const duration = durations[mode] || Infinity;
  const oneShot = Number.isFinite(duration);
  const point = still(), target = still();
  let seed = Math.floor(Math.random() * 100000);
  let time = oneShot ? (motion.matches ? duration : 0) : 2.1;
  let speed = 1, paused = motion.matches, inView = true;
  let frameId = null, previous = 0, nextTrail = 0, finishTimer;
  let box = null, reveal = null;

  function draw() {
    if (box) render(ctx,box.w,box.h,mode,time,seed,point,accent,bg);
  }
  function fit() {
    box = surface(canvas);
    draw();
  }
  function updateStatus() {
    const done = time >= duration;
    seedLabel.textContent = 'SEED ' + String(seed).padStart(5,'0');
    status.dataset.state = done ? 'done' : paused ? 'paused' : 'running';
    let label = paused ? '一時停止中' : '再生中';
    if (done) {
      label = {
        dice: '出た目は ' + dieFace(seed),
        coin: '結果は' + coinFace(seed),
        color: '配色が決まりました。',
        maze: '地図が完成しました。',
        stamp: '承認しました。'
      }[mode];
    }
    status.textContent = label;
    freeze.textContent = done ? '再生し直す' : paused ? '再生' : '一時停止';
    if (done) freeze.title = '同じ結果の演出をもう一度再生';
    else freeze.removeAttribute('title');
  }
  function updateRate() {
    speed = Number(slider.value);
    readout.textContent = speed + '×';
    slider.setAttribute('aria-valuetext',speed + '倍');
  }
  function canRun() {
    return !paused && !document.hidden && inView && time < duration;
  }
  function finish() {
    if (!canRun()) return;
    time = duration;
    draw();
    updateStatus();
    syncPlayback();
  }
  function syncPlayback() {
    clearTimeout(finishTimer);
    if (canRun()) {
      // If the browser delays painting the final frame, still show the result on time.
      if (oneShot) finishTimer = setTimeout(finish, Math.ceil((duration - time) * 1000 / speed));
      if (frameId === null) {
        previous = performance.now();
        frameId = requestAnimationFrame(frame);
      }
    } else if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  }
  function trail(x,y) {
    point.trail.push({x,y,time});
    if (point.trail.length > 20) point.trail.shift();
    nextTrail = time + .105;
  }
  function frame(now) {
    frameId = null;
    if (!canRun()) return;
    // One-shot effects follow elapsed visible time, including dropped frames.
    // Clamp only continuous simulations so they do not jump after a long frame.
    const elapsed = Math.max(0,(now - previous) / 1000);
    const dt = oneShot ? elapsed : Math.min(.1,elapsed);
    if (dt < 1 / 65) {
      frameId = requestAnimationFrame(frame);
      return;
    }
    previous = now;
    time = Math.min(duration,time + dt * speed);
    const k = 1 - Math.exp(-11 * dt);
    point.x = lerp(point.x,target.x,k);
    point.y = lerp(point.y,target.y,k);
    point.force = lerp(point.force,Number(target.active),k);
    point.active = target.active || point.force > .005;
    if (mode === 'echo' && target.active && time >= nextTrail) trail(point.x,point.y);
    while (point.trail.length && time - point.trail[0].time > 2.4) point.trail.shift();
    draw();
    if (time >= duration) {
      clearTimeout(finishTimer);
      updateStatus();
    } else frameId = requestAnimationFrame(frame);
  }

  const responds = ['bauhaus','noise','orbit','tunnel','waves','gravity','moire','bloom','constellation','ink','echo','fireworks'];
  if (responds.includes(mode)) {
    const tapOnly = mode === 'fireworks';
    const aim = (x,y,press) => {
      if (paused) return;
      target.x = clamp(x); target.y = clamp(y);
      target.active = true;
      if (press && (tapOnly || mode === 'echo')) trail(target.x,target.y);
    };
    const pointer = event => {
      if (event.isPrimary === false || (tapOnly && event.type !== 'pointerdown')) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      aim((event.clientX - rect.left) / rect.width,(event.clientY - rect.top) / rect.height,event.type === 'pointerdown');
    };
    let releaseTimer;
    const release = () => {
      clearTimeout(releaseTimer);
      target.x = target.y = .5;
      target.active = false;
    };
    const onTouchEnd = event => {
      if (event.pointerType !== 'mouse') {
        clearTimeout(releaseTimer);
        releaseTimer = setTimeout(release,660);
      }
    };
    canvas.addEventListener('pointerdown',event => {clearTimeout(releaseTimer); pointer(event);});
    canvas.addEventListener('pointermove',pointer);
    canvas.addEventListener('pointerleave',event => {
      if (event.pointerType === 'mouse') release();
      else onTouchEnd(event);
    });
    canvas.addEventListener('pointerup',onTouchEnd);
    canvas.addEventListener('pointercancel',release);
    canvas.addEventListener('blur',release);
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label',canvas.getAttribute('aria-label') +
      (tapOnly ? ' Enterキーでも花火が開きます。' : ' 矢印キーでも操作できます。'));
    canvas.addEventListener('keydown',event => {
      if (event.altKey || event.metaKey || event.ctrlKey || paused) return;
      if (event.key === 'Escape') {release(); return;}
      const dirs = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]};
      const delta = dirs[event.key];
      if (delta && !tapOnly) {
        event.preventDefault();
        aim(target.x + delta[0] * .08,target.y + delta[1] * .08,true);
      } else if (tapOnly && ['Enter',' '].includes(event.key)) {
        event.preventDefault();
        aim(.15 + Math.random() * .7,.2 + Math.random() * .6,true);
      }
    });
  }

  run.addEventListener('click',() => {
    seed = (seed + 1 + Math.floor(Math.random() * 99999)) % 100000;
    time = paused ? (oneShot ? duration : 2.1) : 0;
    previous = performance.now();
    Object.assign(point,still());
    Object.assign(target,still());
    nextTrail = 0;
    if (!paused && mode === 'echo') trail(.5,.5);
    reveal?.cancel();
    if (!paused && !oneShot && !motion.matches && canvas.animate) {
      reveal = canvas.animate([
        {opacity: .4, transform: 'scale(1.04)'},
        {opacity: 1, transform: 'scale(1)'}
      ], {duration: 520 / speed, easing: 'cubic-bezier(.16,1,.3,1)'});
    }
    draw();
    updateStatus();
    syncPlayback();
  });
  freeze.addEventListener('click',() => {
    if (time >= duration) {
      time = 0;
      paused = false;
      draw();
    } else paused = !paused;
    if (paused) reveal?.cancel();
    updateStatus();
    syncPlayback();
  });
  slider.addEventListener('input',() => {updateRate(); syncPlayback();});
  motion.addEventListener?.('change',event => {
    if (!event.matches) return;
    paused = true;
    reveal?.cancel();
    if (oneShot) time = duration;
    draw(); updateStatus(); syncPlayback();
  });
  document.addEventListener('visibilitychange',syncPlayback);
  addEventListener('pageshow',() => {updateRate(); fit(); syncPlayback();});
  addEventListener('resize',fit);
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(canvas);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      inView = entries[entries.length - 1].isIntersecting;
      syncPlayback();
    });
    observer.observe(canvas);
  }
  updateRate(); fit(); updateStatus(); syncPlayback();
}

watchPreviews();
const canvas = document.querySelector('[data-art]');
if (canvas) mount(canvas);
})();
