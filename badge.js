// The badge at the top of the page: the real menu, with Contrail, Roadwatch and Desk Radio rebuilt for the browser.
// They follow the badge's own MicroPython code: same 320x240 layout, colors and controls.
// The planes are a recording of airline flights around Dulles Airport (assets/badge/contrail.json).
// Roadwatch's incidents are made-up samples and its camera views are drawn here.
// Desk Radio plays live stations, from addresses the stations publish for other players.
(function () {
  "use strict";
  var W = 320, H = 240, DIR = "assets/badge/";
  var box = document.querySelector(".case"), still = document.querySelector(".screen");
  var live = document.getElementById("screen-name"), hint = document.getElementById("hint"), homeKey = document.querySelector(".home-key");
  if (!box || !still || !hint || !homeKey) return;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---- screen: drawn at the badge's size, then enlarged 3x so the pixels stay sharp ----
  var low = document.createElement("canvas"); low.width = W; low.height = H;
  var view = document.createElement("canvas"); view.width = W * 3; view.height = H * 3; view.className = "screen";
  view.setAttribute("role", "img");
  var out = view.getContext("2d"), g = low.getContext("2d");
  if (!g || !out) return;
  g.imageSmoothingEnabled = false;

  var FACE = "#c0c0c0", LIGHT = "#fff", GREY = "#808080", DARK = "#000", NAVY = "#000080", YELLOW = "#ff0";
  function box4(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.trunc(x), Math.trunc(y), Math.trunc(w), Math.trunc(h)); }
  function line(x0, y0, x1, y1, c) {
    x0 = Math.trunc(x0); y0 = Math.trunc(y0); x1 = Math.trunc(x1); y1 = Math.trunc(y1);
    var dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy;
    g.fillStyle = c;
    for (;;) {
      g.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) return;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  // ---- text: a 1980s screen font, kept as pixel rows in font.json ----
  var FONT = null, words = new Map();
  function textW(s) { var w = 0; for (var i = 0; i < s.length; i++) w += (FONT[s[i]] || FONT["?"])[0]; return Math.max(0, w - 1); }
  function word(s, c) {
    var key = c + s, im = words.get(key);
    if (im) return im;
    if (words.size > 400) words.clear();
    im = document.createElement("canvas"); im.width = textW(s) + 3; im.height = 15;
    var t = im.getContext("2d"), x = 0; t.fillStyle = c;
    for (var i = 0; i < s.length; i++) {
      var f = FONT[s[i]] || FONT["?"];
      for (var r = 0; r < f[3].length; r++) for (var b = 0; b < f[4]; b++) if (f[3][r] >> (f[4] - 1 - b) & 1) t.fillRect(x + f[1] + b, f[2] + r, 1, 1);
      x += f[0];
    }
    words.set(key, im);
    return im;
  }
  function text(s, x, y, c) { if (s) g.drawImage(word(s, c || DARK), Math.trunc(x), Math.trunc(y)); }
  function right(s, x, y, c) { text(s, x - textW(s), y, c); }
  function big(s, x, y, k, c) { var im = word(s, c); g.drawImage(im, x, y, im.width * k, im.height * k); }
  function fit(s, w) {
    if (textW(s) <= w) return s;
    while (s && textW(s + ".") > w) s = s.slice(0, -1);
    return s + ".";
  }

  // ---- windows, panels and bars ----
  function bevel(x, y, w, h, sunk, fill) {
    box4(x, y, w, h, fill || FACE);
    var a = sunk ? GREY : LIGHT, b = sunk ? LIGHT : DARK, c = sunk ? DARK : FACE, d = sunk ? FACE : GREY;
    box4(x, y, w - 1, 1, a); box4(x, y, 1, h - 1, a);
    box4(x, y + h - 1, w, 1, b); box4(x + w - 1, y, 1, h, b);
    box4(x + 1, y + 1, w - 3, 1, c); box4(x + 1, y + 1, 1, h - 3, c);
    box4(x + 1, y + h - 2, w - 2, 1, d); box4(x + w - 2, y + 1, 1, h - 2, d);
  }
  function windowFrame(title, x, y, w, h) {
    bevel(x, y, w, h);
    box4(x + 3, y + 3, w - 6, 15, NAVY);
    text(title, x + 8, y + 3, LIGHT);
    var bx = x + w - 19, by = y + 5;
    bevel(bx, by, 14, 11);
    for (var i = 0; i < 6; i++) { box4(bx + 4 + i, by + 2 + i, 2, 1, DARK); box4(bx + 9 - i, by + 2 + i, 2, 1, DARK); }
  }
  function status(parts) {
    var fixed = parts.reduce(function (n, p) { return n + p[1]; }, 0), x = 4;
    parts.forEach(function (p) {
      var w = p[1] || W - 8 - fixed - 2 * (parts.length - 1);
      bevel(x, H - 19, w, 14, true); text(fit(p[0], w - 8), x + 4, H - 19); x += w + 2;
    });
  }
  function group(title, x, y, w, h) {
    box4(x, y + 5, w - 1, 1, GREY); box4(x, y + 5, 1, h - 6, GREY); box4(x, y + h - 2, w - 1, 1, GREY); box4(x + w - 2, y + 5, 1, h - 6, GREY);
    box4(x + 1, y + 6, w - 3, 1, LIGHT); box4(x + 1, y + 6, 1, h - 8, LIGHT); box4(x, y + h - 1, w, 1, LIGHT); box4(x + w - 1, y + 5, 1, h - 5, LIGHT);
    box4(x + 6, y, textW(title) + 6, 12, FACE); text(title, x + 9, y - 2);
  }

  // ---- menu ----
  var APPS = ["Contrail", "Roadwatch", "Desk Radio", "Badge", "Box Score", "Clock", "Connect", "Dash Bot", "Go", "ISS Tracker", "Farecard",
    "Telegraph", "Name Tag", "Pit Wall", "Pocket Player", "Zenith", "Stackfall", "Sunwatch", "System Info", "Study Timer", "Weather", "XU4 Status"];
  var ANIMATED = [2, 3, 5, 6, 7, 8, 9, 12, 14, 16, 19, 21];
  var sheet = null, sel = 0, selAt = 0, dialog = false;
  function drawMenu(now) {
    var page = sel >> 3, i = sel & 7, x = 10 + (i & 3) * 75, y = 49 + (i >> 2) * 83;
    g.drawImage(sheet, 0, page * 240, W, H, 0, 0, W, H);
    g.drawImage(sheet, (sel & 3) * 75, 720 + (sel >> 2) * 83, 75, 81, x, y, 75, 81);
    var t = now - selAt;
    // the picked icon moves for four seconds, then rests
    if (!calm.matches && t < 4000 && ANIMATED.indexOf(sel) >= 0) g.drawImage(sheet, (Math.floor(t / 125) % 8) * 48, 1218 + sel * 48, 48, 48, x + 13, y + 4, 48, 48);
    if (dialog && FONT) {
      windowFrame(APPS[sel], 40, 82, 240, 82);
      text("This app only runs on the real badge.", 54, 106);
      text("The first three apps work here.", 54, 119);
      box4(133, 137, 54, 21, DARK); bevel(134, 138, 52, 19); text("OK", 160 - textW("OK") / 2, 140);
    }
  }

  // ---- Contrail ----
  var TABS = ["Radar", "3D", "Plane", "Route"], RANGES = [25, 10, 5], RING_STEP = { 25: 5, 10: 2, 5: 1 };
  var RX = 6, RY = 23, RS = 194, CX = 103, CY = 120, R = 90, RAD = Math.PI / 180, FIRST = 8;
  var SWEEP = "#78ff8c", SEL = "#ffe600", PHOSPHOR = "#001a08";
  var TRAIL = ["#46c85a", "#2da041", "#1e7830", "#145a24", "#0c3e1a", "#082c12"], BLIP = ["#c8ffc8", "#96faa0", "#6eeb7d"];
  var DATA = null, maps = null, tab = 0, rng = 0, picked = null, started = 0, frameNo = -1, planes = [], trails = {}, dial = null, dialKey = "";

  function compass(d) { return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.floor(d / 45 + 0.5) % 8]; }
  function local(lat, lon) { return [(lon - DATA.home[1]) * 60 * Math.cos(DATA.home[0] * RAD), (lat - DATA.home[0]) * 60]; }
  function thousands(n) { return n >= 1000 ? Math.floor(n / 1000) + "," + String(n % 1000).padStart(3, "0") : String(n); }
  function altText(p) { return thousands(p.alt) + " ft"; }
  function setFrame(n) {
    frameNo = n; dialKey = "";
    planes = DATA.frames[n].map(function (a) {
      var e = local(a[1], a[2]), d = DATA.planes[a[0]];
      return { id: a[0], d: d, cs: d.cs, lat: a[1], lon: a[2], e: e[0], n: e[1], alt: a[3], gs: a[4], trk: a[5], vr: a[6],
        dst: Math.hypot(e[0], e[1]), dir: (Math.atan2(e[0], e[1]) / RAD + 360) % 360 };
    }).sort(function (a, b) { return a.dst - b.dst; });
    trails = {};
    for (var k = 0; k <= n; k++) DATA.frames[k].forEach(function (a) { (trails[a[0]] = trails[a[0]] || []).push([n - k, a[1], a[2], a[3]]); });
  }
  function current() {
    for (var i = 0; i < planes.length; i++) if (planes[i].id === picked) return i;
    return 0;
  }
  function tick(now) {   // the badge gets new planes every 15 seconds; the recording starts again at the end
    var len = DATA.frames.length - FIRST, step = DATA.step * 1000, n = FIRST + Math.floor((now - started) / step) % len;
    if (n !== frameNo) setFrame(n);
    return (now - started) % step / 1000;
  }

  function ring(c, r, step, pen) {
    var n = Math.floor(2 * Math.PI * r / step); g.fillStyle = pen;
    for (var i = 0; i < n; i++) { var a = 2 * Math.PI * i / n; g.fillRect(Math.floor(c + r * Math.cos(a) + 0.5), Math.floor(c + r * Math.sin(a) + 0.5), 1, 1); }
  }
  function drawDial(selId) {   // rings, labels and every plane's faint trail: redrawn only when they change
    var key = [frameNo, rng, selId].join();
    if (key === dialKey) return;
    dialKey = key;
    if (!dial) { dial = document.createElement("canvas"); dial.width = dial.height = RS - 4; }
    var keep = g, nm = RANGES[rng], step = RING_STEP[nm], c = (RS - 4) / 2, i, k;
    g = dial.getContext("2d");
    box4(0, 0, RS, RS, PHOSPHOR);
    for (i = -R; i <= R; i += 3) { box4(c + i, c, 1, 1, "#003612"); box4(c, c + i, 1, 1, "#003612"); }
    for (k = 1; k < nm / step; k++) ring(c, Math.floor(R * k * step / nm), 2, "#003612");
    ring(c, R, 1, "#005a1e");
    [Math.floor(nm / step / 2) * step, nm].forEach(function (m) { var d = Math.floor(R * m / nm * 0.71); text(String(m), c + d + 1, c - d - 11, "#005a1e"); });
    [["N", -3, -R - 1], ["E", R - 8, -7], ["S", -3, R - 12], ["W", -R + 2, -7]].forEach(function (s) { text(s[0], c + s[1], c + s[2], SWEEP); });
    for (var id in trails) if (+id !== selId) trails[id].forEach(function (q) {
      if (!q[0] || q[0] > 8) return;
      var e = local(q[1], q[2]), x = e[0] * R / nm, y = e[1] * R / nm;
      if (x * x + y * y <= 88 * 88) box4(Math.floor(c + x + 0.5), Math.floor(c - y + 0.5), 1, 1, q[0] <= 4 ? "#3c964b" : "#246932");
    });
    g = keep;
  }
  function blip(x, y, p, pen, r) {
    box4(x - r - 1, y - r - 1, 2 * r + 3, 2 * r + 3, PHOSPHOR); box4(x - r, y - r, 2 * r + 1, 2 * r + 1, pen);
    var s = Math.sin(p.trk * RAD), c = Math.cos(p.trk * RAD);
    line(x + s * (r + 1), y - c * (r + 1), x + s * (r + 6), y - c * (r + 6), pen);
  }
  function rimArrow(p, pen) {
    var sx = Math.sin(p.dir * RAD), sy = -Math.cos(p.dir * RAD), tx = CX + sx * (R - 1), ty = CY + sy * (R - 1);
    for (var k = 0; k < 5; k++) { var bx = tx - sx * k, by = ty - sy * k; line(bx - sy * k * 0.6, by + sx * k * 0.6, bx + sy * k * 0.6, by - sx * k * 0.6, pen); }
  }
  function spot(p) {
    if (p.dst > RANGES[rng]) return null;
    var k = p.dst / RANGES[rng] * R;
    return [Math.floor(CX + Math.sin(p.dir * RAD) * k + 0.5), Math.floor(CY - Math.cos(p.dir * RAD) * k + 0.5)];
  }
  function trend(x, y, vr) {
    if (Math.abs(vr) < 300) return;
    for (var i = 0; i < 4; i++) box4(x + i, y + (vr > 0 ? 3 - i : i), 7 - 2 * i, 1, vr > 0 ? "#008000" : "#c80000");
  }
  function drawRadar(now) {
    var sp = planes[current()], sweep = calm.matches ? 40 : now % 3000 / 3000 * 360, i, a;
    bevel(RX, RY, RS, RS, true, PHOSPHOR);
    drawDial(sp ? sp.id : -1);
    g.drawImage(dial, RX + 2, RY + 2);
    for (i = TRAIL.length; i >= 0; i--) { a = (sweep - 1.6 * i) * RAD; line(CX, CY, CX + Math.sin(a) * R, CY - Math.cos(a) * R, i ? TRAIL[i - 1] : SWEEP); }
    box4(CX - 1, CY - 1, 3, 3, SWEEP);
    if (sp) trails[sp.id].forEach(function (q) {
      var e = local(q[1], q[2]), x = e[0] * R / RANGES[rng], y = e[1] * R / RANGES[rng];
      if (q[0] && x * x + y * y <= 88 * 88) box4(Math.floor(CX + x + 0.5), Math.floor(CY - y + 0.5), 2, 2, ["#ebd200", "#aa9600", "#6e6200"][Math.min(2, Math.floor(q[0] * 3 / 41))]);
    });
    planes.forEach(function (p) {
      if (p === sp) return;
      var at = spot(p);
      if (at) blip(at[0], at[1], p, BLIP[Math.min(2, Math.floor((sweep - p.dir + 360) % 360 / 60))], 1); else rimArrow(p, "#46aa5a");
    });
    var x = RX + RS + 3, y = 21, w = W - 4 - x;
    if (sp) {
      var s = spot(sp);
      if (!s) rimArrow(sp, SEL); else {
        [[-7, -7], [5, -7], [-7, 5], [5, 5]].forEach(function (d) {
          box4(s[0] + d[0], s[1] + d[1] + (d[1] < 0 ? 0 : 2), 3, 1, SEL); box4(s[0] + d[0] + (d[0] < 0 ? 0 : 2), s[1] + d[1], 1, 3, SEL);
        });
        blip(s[0], s[1], sp, SEL, 2);
        var lw = textW(sp.cs);
        text(sp.cs, s[0] + 10 + lw < RX + RS - 3 ? s[0] + 10 : s[0] - 10 - lw, Math.max(RY + 3, Math.min(s[1] - 6, RY + RS - 15)), SEL);
      }
      group(picked === null ? "Nearest" : "Selected", x, y, w, 132);
      if (textW(sp.cs) * 2 <= w - 10) big(sp.cs, x + 6, y + 8, 2, NAVY); else text(sp.cs, x + 6, y + 16, NAVY);
      [[sp.d.d, DARK], [sp.d.from.c + " > " + sp.d.to.c, NAVY], [altText(sp), DARK], [sp.gs + " kt", DARK], [sp.dst.toFixed(1) + " nm " + compass(sp.dir), DARK]].forEach(function (r, k) {
        text(fit(r[0], w - 10), x + 6, y + 36 + k * 13, r[1]);
        if (k === 2) trend(x + 10 + textW(r[0]), y + 40 + k * 13, sp.vr);
      });
    }
    var off = planes.filter(function (p) { return p.dst > RANGES[rng]; }).length;
    text(planes.length + " planes", x + 4, y + 136);
    text(fit("range " + RANGES[rng] + " nm" + (off ? ", " + off + " on rim" : ""), w - 6), x + 4, y + 151, GREY);
    text("UP/DN pick  B zoom", x + 4, y + 180, GREY);
  }

  var AIRPORTS = [["DCA", 38.8521, -77.0377], ["IAD", 38.9445, -77.4558], ["BWI", 39.1754, -76.6683]];
  function draw3D(now, age) {
    var x = 4, y = 21, w = 312, h = 198, rn = RANGES[rng], sp = planes[current()];
    bevel(x + 2, y + 2, w - 4, h - 4, true, "#040a18");
    var yaw = calm.matches ? 0.5 : now % 72000 / 72000 * 2 * Math.PI, s = Math.min((w - 20) / 2, (h - 22) / 1.5), cx = x + w / 2, cy = y + 10 + Math.floor(0.75 * s);
    var ca = Math.cos(yaw), sa = Math.sin(yaw), cp = Math.cos(32 * RAD), sn = Math.sin(32 * RAD);
    function P(e, n, z) {
      e /= rn; n /= rn; z /= rn;
      var px = e * ca - n * sa, py = e * sa + n * ca, up = py * sn + z * cp, depth = py * cp - z * sn, k = 3.2 / (3.2 + depth);
      return [cx + px * k * s, cy - up * k * s, depth];
    }
    function join(a, b, c) { line(a[0], a[1], b[0], b[1], c); }
    function height(alt) { return Math.max(0, alt / 6076.1 * 2); }
    [[1, "#28466e"], [0.5, "#1c3250"]].forEach(function (f) {
      var prev = null;
      for (var i = 0; i < 37; i++) { var a = i * Math.PI / 18, pt = P(Math.sin(a) * rn * f[0], Math.cos(a) * rn * f[0], 0); if (prev) join(prev, pt, f[1]); prev = pt; }
    });
    ["N", "E", "S", "W"].forEach(function (name, i) {
      var a = i * 90 * RAD, o = P(Math.sin(a) * rn * 1.08, Math.cos(a) * rn * 1.08, 0);
      join(P(0, 0, 0), P(Math.sin(a) * rn, Math.cos(a) * rn, 0), "#1c3250"); text(name, o[0] - 3, o[1] - 6, "#5a82b4");
    });
    AIRPORTS.forEach(function (a) {
      var e = local(a[1], a[2]); if (Math.hypot(e[0], e[1]) > rn) return;
      var p = P(e[0], e[1], 0); box4(p[0] - 2, p[1] - 1, 5, 3, "#c878ff"); text(a[0], p[0] + 5, p[1] - 6, "#aa6edc");
    });
    var label = null;
    planes.filter(function (p) { return p.dst <= rn; }).map(function (p) {
      var d = p.gs * age / 3600, e = p.e + Math.sin(p.trk * RAD) * d, n = p.n + Math.cos(p.trk * RAD) * d, z = height(p.alt);   // glide on between updates
      return { p: p, e: e, n: n, z: z, at: P(e, n, z) };
    }).sort(function (a, b) { return b.at[2] - a.at[2]; }).forEach(function (o) {
      var mine = o.p === sp, a = o.p.alt, pen = mine ? SEL : a < 5000 ? "#ffaa3c" : a < 15000 ? "#e6e678" : a < 28000 ? "#8ce6a0" : "#96c8ff";
      var pts = trails[o.p.id].filter(function (q) { return q[0] < 8; }).map(function (q) { var l = local(q[1], q[2]); return P(l[0], l[1], height(q[3])); });
      pts.push(o.at);
      for (var i = 0; i < pts.length - 1; i++) { var f = (i + 1) / pts.length; join(pts[i], pts[i + 1], "rgb(" + [40 + 90 * f, 60 + 90 * f, 90 + 110 * f].map(Math.floor) + ")"); }
      join(P(o.e, o.n, 0), o.at, "#324664");
      var t = o.p.trk * RAD, q = P(o.e + Math.sin(t) * rn * 0.05, o.n + Math.cos(t) * rn * 0.05, o.z), dx = q[0] - o.at[0], dy = q[1] - o.at[1], m = Math.hypot(dx, dy) || 1, L = mine ? 6 : 4;
      dx = dx / m * L; dy = dy / m * L;
      var tip = [o.at[0] + dx, o.at[1] + dy], l = [o.at[0] - (dx + dy) * 0.6, o.at[1] - (dy - dx) * 0.6], r = [o.at[0] - (dx - dy) * 0.6, o.at[1] - (dy + dx) * 0.6];
      join(tip, l, pen); join(tip, r, pen); join(l, r, pen);
      box4(o.at[0] - 1, o.at[1] - 1, mine ? 3 : 2, mine ? 3 : 2, pen);
      if (mine) label = o;
    });
    if (label) {
      var s2 = label.p.cs + " " + altText(label.p), lw = textW(s2);
      text(s2, label.at[0] + 8 + lw < x + w - 4 ? label.at[0] + 8 : label.at[0] - 8 - lw, Math.max(y + 4, label.at[1] - 14), SEL);
    }
    text(rn + " nm  x2 height", x + 6, y + h - 18, "#5a82b4");
  }

  function vec(p) { var a = p[0] * RAD, o = p[1] * RAD; return [Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o), Math.sin(a)]; }
  function angle(a, b) { a = vec(a); b = vec(b); return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))); }
  function nmBetween(a, b) { return 3440.065 * angle(a, b); }
  function path(a, b, n) {   // points along the shortest way round the globe
    var va = vec(a), vb = vec(b), om = angle(a, b), prev = a[1], res = [];
    for (var i = 0; i <= n; i++) {
      var f = i / n, s1 = om < 1e-6 ? 1 : Math.sin((1 - f) * om) / Math.sin(om), s2 = om < 1e-6 ? 0 : Math.sin(f * om) / Math.sin(om);
      var v = [0, 1, 2].map(function (k) { return s1 * va[k] + s2 * vb[k]; }), lon = Math.atan2(v[1], v[0]) / RAD;
      lon += 360 * Math.round((prev - lon) / 360); prev = lon;
      res.push([Math.atan2(v[2], Math.hypot(v[0], v[1])) / RAD, lon]);
    }
    return res;
  }
  function ends(p) { var f = p.d.from, t = p.d.to; return { a: [f.lat, f.lon], b: [t.lat, t.lon], me: [p.lat, p.lon] }; }

  function drawPlane() {
    var x = 4, y = 21, w = 312, i = current(), p = planes[i];
    if (!p) return;
    bevel(x + 2, y + 2, w - 4, 44, true, NAVY);
    big(p.cs, x + 10, y + 1, 3, LIGHT);
    right((i + 1) + " of " + planes.length, x + w - 10, y + 7, LIGHT);
    text(p.d.al, x + 6, y + 49, NAVY);
    text(fit(p.d.d + (p.d.r ? " (" + p.d.r + ")" : ""), w - 10), x + 6, y + 62);
    var gx = x + 10, gy = y + 94, gw = w - 20, r = ends(p), done = nmBetween(r.a, r.me), left = nmBetween(r.me, r.b);
    group("Route", x + 2, y + 80, w - 4, 52);
    text(p.d.from.c, gx, gy - 2, NAVY); right(p.d.to.c, gx + gw, gy - 2, NAVY);
    text(p.d.from.n, gx, gy + 19, GREY); right(p.d.to.n, gx + gw, gy + 19, GREY);
    var b0 = gx + 30, bw = gw - 60, px = b0 + Math.floor(bw * done / Math.max(1, done + left));
    box4(b0, gy + 6, bw, 1, GREY); box4(b0, gy + 5, px - b0, 3, NAVY);
    box4(px - 5, gy + 5, 10, 3, NAVY); box4(px - 1, gy + 2, 3, 9, NAVY); box4(px - 5, gy + 3, 2, 5, NAVY); box4(px + 5, gy + 6, 1, 1, NAVY);
    [["Altitude", altText(p)], ["Speed", p.gs + " kt"], ["Distance", p.dst.toFixed(1) + " nm " + compass(p.dir)], ["Heading", p.trk + " deg"]].forEach(function (s, k) {
      var sx = x + 6 + k * 75 + (k === 3 ? 12 : 0);
      text(s[0], sx, y + 136, GREY); text(s[1], sx, y + 148);
      if (!k) trend(sx + textW(s[1]) + 4, y + 152, p.vr);
    });
    text("UP/DN: next plane   squawk " + (p.d.sq || "-"), x + 6, y + 172, GREY);
  }

  function drawRoute() {
    var x = 4, y = 21, w = 312, MW = 304, MH = 112, p = planes[current()];
    if (!p) return;
    var r = ends(p), v = DATA.views[p.d.map], cx = x + 4, cy = y + 4;
    function xy(q) { return [cx + (q[1] - v[0]) * MW / (v[2] - v[0]), cy + (v[3] - q[0]) * MH / (v[3] - v[1])]; }
    bevel(x + 2, y + 2, w - 4, MH + 4, true, "#121c38");
    g.drawImage(maps, 0, p.d.map * MH, MW, MH, cx, cy, MW, MH);
    var pts = path(r.a, r.b, 40).map(xy), gone = path(r.a, r.me, 16).map(xy), i;
    for (i = 0; i < pts.length - 1; i += 2) line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], "#aab4d2");
    for (i = 0; i < gone.length - 1; i++) { line(gone[i][0], gone[i][1], gone[i + 1][0], gone[i + 1][1], YELLOW); line(gone[i][0], gone[i][1] + 1, gone[i + 1][0], gone[i + 1][1] + 1, YELLOW); }
    var me = gone[16]; box4(me[0] - 4, me[1] - 4, 9, 9, DARK); box4(me[0] - 3, me[1] - 3, 7, 7, YELLOW);
    [[pts[0], p.d.from.c], [pts[40], p.d.to.c]].forEach(function (q) {
      var tw = textW(q[1]), px = q[0][0], py = q[0][1];
      box4(px - 2, py - 2, 5, 5, LIGHT);
      text(q[1], Math.max(cx + 1, Math.min(cx + MW - tw - 1, px - tw / 2)), py - cy < MH - 16 ? py + 4 : py - 15, LIGHT);
    });
    var done = nmBetween(r.a, r.me), left = nmBetween(r.me, r.b), gy = y + MH + 8, gx = x + 10, gw = w - 20;
    group(fit(p.d.from.n + " > " + p.d.to.n, w - 24), x + 2, gy, w - 4, 76);
    bevel(gx, gy + 14, gw, 10, true, LIGHT);
    for (var bx = gx + 3, end = gx + 3 + Math.floor((gw - 6) * done / Math.max(1, done + left)); bx < end; bx += 9) box4(bx, gy + 17, Math.min(7, end - bx), 4, NAVY);
    text(thousands(Math.floor(done)) + " of " + thousands(Math.floor(done + left)) + " nm flown", gx, gy + 28); right("at " + p.gs + " kt", gx + gw, gy + 28);
    var slow = p.gs < 450 && left > 150, mins = Math.floor(left / (slow ? 450 : p.gs) * 60);
    text(left < 15 ? "landing about now" : p.gs < 120 ? Math.floor(left) + " nm to go"
      : (slow && done < 80 ? "climbing: ~" : slow ? "~" : "about ") + Math.floor(mins / 60) + "h " + String(mins % 60).padStart(2, "0") + "m to go", gx, gy + 42, NAVY);
  }
  function drawContrail(now) {
    var age = tick(now);
    windowFrame("Contrail - " + TABS[tab], 0, 0, W, H);
    status([["updated " + Math.floor(age) + "s ago", 0], ["Dulles", 112], [(tab + 1) + "/4", 30]]);
    [drawRadar, draw3D, drawPlane, drawRoute][tab](now, age);
  }

  var CONTRAIL = {
    files: function () { return Promise.all([json("contrail.json"), picture("maps.webp")]).then(function (r) { DATA = r[0]; maps = r[1]; }); },
    start: function () { tab = rng = 0; picked = null; started = performance.now(); setFrame(FIRST); },
    draw: drawContrail,
    press: function (k) {
      if (k === "a" || k === "c") tab = (tab + (k === "c" ? 1 : 3)) % 4;
      else if (k === "b") { if (tab < 2) rng = (rng + 1) % 3; }
      else if (planes.length) picked = planes[(current() + (k === "down" ? 1 : planes.length - 1)) % planes.length].id;
    },
    hint: function () { return "A and C change the view, ▲ and ▼ pick a plane, B zooms."; },
    labels: function () { return ["Previous view", "Zoom", "Next view", "Previous plane", "Next plane"]; },
    describe: function () {
      var p = planes[current()], who = p.d.al + " " + p.cs + ", " + p.d.d;
      if (tab === 2) return "Plane: " + who + ", " + p.d.from.n + " to " + p.d.to.n + ", " + altText(p) + ", " + p.gs + " knots";
      if (tab === 3) return "Route: " + who + ", " + p.d.from.n + " to " + p.d.to.n;
      return (tab ? "3D view, " : "Radar, ") + RANGES[rng] + " nautical miles, " + planes.length + " planes. " + who + ", " + altText(p) + ", " + p.dst.toFixed(1) + " miles " + compass(p.dir);
    }
  };

  // ---- Roadwatch ----
  var ROAD = null, rTab = 0, cam = 0, pick = 0, video = false, opened = 0, movedAt = 0, toast = "", toastAt = -9999, scene = null, sceneKey = "";
  var SEV = { major: "#dc0000", intermediate: "#ff7800", minor: "#f0be00" }, CAR = ["#d8dadc", "#2c2f36", "#8c9299", "#a02828", "#28508c", "#e8e8e4", "#5a5f58"];

  function milesToX(mm, x0, w) { return x0 + Math.floor((Math.min(ROAD.hi, Math.max(ROAD.lo, mm)) - ROAD.lo) * (w - 1) / (ROAD.hi - ROAD.lo)); }
  function exitName(n) { return ROAD.exits.filter(function (e) { return e[0] === n; })[0][1]; }
  function agoText(mins) { return mins < 90 ? mins + "m ago" : Math.floor(mins / 60) + "h ago"; }
  function wrap(s, w, max) {
    var res = [], ln = "";
    s.split(" ").forEach(function (word) { var t = ln ? ln + " " + word : word; if (textW(t) <= w) ln = t; else { res.push(ln); ln = word; } });
    res.push(ln);
    return res.slice(0, max);
  }
  function drawRoad(now) {
    var x = 6, y = 23, w = 308, x0 = x + 8, ww = w - 16, c = ROAD.cams[cam], mins = Math.floor((now - opened) / 60000);
    windowFrame("Roadwatch - Road", 0, 0, W, H);
    status([["sample incidents", 0], [ROAD.incidents.length + " incidents", 90], ["1/2", 30]]);
    // I-66 from above: westbound on top, eastbound below, west at the left
    bevel(x, y, w, 62, true, "#282a30");
    text("<- Gainesville  (WB on top)", x + 5, y + 2, LIGHT); right("(EB below)  DC ->", x + w - 5, y + 2, LIGHT);
    box4(x0, y + 18, ww, 10, "#464a52"); box4(x0, y + 34, ww, 10, "#464a52");
    for (var k = x0; k < x0 + ww; k += 6) box4(k, y + 30, 3, 1, "#e6c83c");
    var last = -99;
    ROAD.exits.forEach(function (e) {
      var ex = milesToX(e[0], x0, ww), s = String(e[0]);
      box4(ex, y + 29, 1, 3, LIGHT);
      if (ex - last > textW(s) + 2) { text(s, ex - textW(s) / 2, y + 47, "#aaaaaa"); last = ex; }
    });
    ROAD.cams.forEach(function (q) { box4(milesToX(q[0], x0, ww), q[1] === "WB" ? y + 21 : y + 37, 2, 2, "#78beff"); });
    box4(milesToX(c[0], x0, ww) - 1, (c[1] === "WB" ? y + 18 : y + 34) - 2, 4, 14, LIGHT);
    ROAD.incidents.forEach(function (n, j) {
      var ix = milesToX(n.mm, x0, ww), iy = n.dir === "W" ? y + 18 : y + 34, off = j === pick && !calm.matches && now % 700 > 350;
      box4(ix - 4, iy - 1, 9, 12, DARK); box4(ix - 3, iy, 7, 10, off ? LIGHT : SEV[n.sev]);
    });
    var i = ROAD.incidents[pick], gx = x + 8, gy = y + 80, gw = w - 16, facts = ["started " + agoText(i.ago + mins)];
    group("Incident " + (pick + 1) + " of " + ROAD.incidents.length, x, y + 66, w, 128);
    box4(gx, gy + 1, 8, 11, SEV[i.sev]);
    text(fit(i.dir + "B  mile " + i.mm + "  " + i.type, gw - 12), gx + 12, gy, NAVY);
    if (i.clear > mins) facts.push("clear in ~" + (i.clear - mins) + " min");
    if (i.lanes) facts.push(i.lanes + " closed");
    text(fit(facts.join(", "), gw), gx, gy + 14, i.lanes ? "#a00000" : DARK);
    wrap(i.text, gw, 5).forEach(function (s, j) { text(s, gx, gy + 30 + j * 13); });
    text("UP/DN: incident   B: nearest camera", gx, gy + 96, GREY);
  }

  // A made-up view of the highway for camera n at second t. The road is worked out in meters and
  // projected, so cars shrink with distance; each camera gets its own angle, trees, bridge and sign.
  function drawScene(n, t) {
    var c = ROAD.cams[n], roll = 0, keep = g;
    function rnd() { roll++; var v = Math.sin(n * 127.1 + roll * 311.7) * 43758.5453; return v - Math.floor(v); }
    if (!scene) { scene = document.createElement("canvas"); scene.width = W; scene.height = H; }
    g = scene.getContext("2d");
    var hy = 74 + Math.floor(rnd() * 20), vx = 120 + rnd() * 80, eye = 9, camX = rnd() * 16 - 8, F = 200, x, y, z, k;
    function sx(mx, d) { return vx + (mx - camX) * F / d; }
    function sy(up, d) { return hy + (eye - up) * F / d; }
    ["#7fa6c4", "#93b4cc", "#a9c2d2", "#c0cfd6"].forEach(function (col, j) { box4(0, j * hy / 4, W, hy / 4 + 1, col); });
    for (k = 0; k < 5; k++) { x = rnd() * 320; y = 18 + rnd() * (hy - 44); box4(x, y, 30 + rnd() * 50, 3, "#d4dde1"); box4(x + 9, y - 3, 22, 3, "#d4dde1"); }
    if (c[2] >= 57) for (k = 0; k < 5; k++) { x = rnd() * 300; z = 12 + rnd() * 16; box4(x, hy - z, 16 + rnd() * 18, z, ["#8f979c", "#a59c90", "#7d878e"][k % 3]); }
    for (x = 0; x < W; x += 3) { z = 5 + rnd() * 8; box4(x, hy - z, 3, z + 2, rnd() < 0.3 ? "#3e5038" : "#5a5244"); }
    // ground and road, one row at a time: grass, two roads, a wall between them
    for (y = hy + 1; y < 223; y++) {
      z = eye * F / (y - hy);
      var dash = z % 12 < 4, thin = Math.max(1, 0.15 * F / z);
      box4(0, y, W, 1, (Math.floor(z / 6) & 1) ? "#76784c" : "#7d7e51");
      [-1, 1].forEach(function (s) {
        var a = sx(s * 1, z), b = sx(s * 17, z);
        box4(Math.min(a, b), y, Math.abs(b - a) + 1, 1, "#5d6066");
        box4(sx(s * 2, z), y, thin, 1, "#d9bd4a"); box4(sx(s * 13.4, z), y, thin, 1, "#dcdcd8");
        if (dash) { box4(sx(s * 5.8, z), y, thin, 1, "#dcdcd8"); box4(sx(s * 9.6, z), y, thin, 1, "#dcdcd8"); }
      });
      box4(sx(-0.5, z), y, Math.max(1, F / z), 1, "#a9a79e");
    }
    // traffic: away from us on the right, toward us on the left
    var cars = [], sideOf = function (d) { return d + "B" === c[1] ? 1 : -1; };
    var jam = ROAD.incidents.filter(function (i) { return Math.abs(i.mm - c[0]) < 0.35; })[0], js = jam ? sideOf(jam.dir) : 0;
    [-1, 1].forEach(function (s) {
      [3.9, 7.7, 11.5].forEach(function (lane, li) {
        var slow = s === js, count = slow ? 7 : 2 + Math.floor(rnd() * 3), v = slow ? 3 : 17 - li * 2;
        for (var j = 0; j < count; j++) {
          var d = ((j + rnd() * 0.5) * 150 / count + s * v * t) % 150, kind = rnd(), col = CAR[Math.floor(rnd() * CAR.length)];
          if (slow && jam.lanes.indexOf("right lane") === 0 && li === 2) continue;
          cars.push({ x: s * lane, z: 13 + (d + 150) % 150, w: kind < 0.12 ? 2.5 : 1.9, h: kind < 0.12 ? 3.6 : 1.5, c: kind < 0.12 ? "#e4e4de" : col, away: s > 0 });
        }
      });
    });
    if (jam) [[34, "#a02828"], [41, "#e8e8e4"]].forEach(function (q, j) {
      if (j && jam.sev === "minor") return;
      cars.push({ x: js * (jam.lanes.indexOf("left") === 0 ? 2 : jam.sev === "major" ? 12 : 15), z: q[0], w: 2, h: j ? 2.4 : 1.5, c: q[1], away: js > 0, warn: j === 1 || jam.sev === "minor" });
    });
    if (n % 3 === 1) cars.push({ bridge: true, z: 85 });
    if (Math.abs(c[0] - c[2]) < 0.75) cars.push({ sign: "EXIT " + c[2], z: 46 });
    cars.sort(function (a, b) { return b.z - a.z; }).forEach(function (q) {
      if (q.bridge) {
        [-19, 0, 19].forEach(function (m) { box4(sx(m, q.z) - 2, hy, 4, sy(0, q.z) - hy, "#8d8a82"); });
        box4(0, sy(10.5, q.z), W, sy(6.5, q.z) - sy(10.5, q.z), "#a5a299"); box4(0, sy(6.5, q.z) - 1, W, 1, "#6d6a63");
        return;
      }
      if (q.sign) {
        var gx = sx(8, q.z), top = sy(11, q.z), wide = textW(q.sign) + 8;
        box4(sx(17.5, q.z), top, 2, sy(0, q.z) - top, "#8b9094"); box4(gx - 6, top + 2, sx(17.5, q.z) - gx + 6, 2, "#8b9094");
        box4(gx - wide / 2, top - 3, wide, 16, LIGHT); box4(gx - wide / 2 + 1, top - 2, wide - 2, 14, "#0a6b45"); text(q.sign, gx - wide / 2 + 4, top - 2, LIGHT);
        return;
      }
      var cw = Math.max(2, Math.round(q.w * F / q.z)), ch = Math.max(2, Math.round(q.h * F / q.z)), left = Math.round(sx(q.x, q.z) - cw / 2), base = Math.round(sy(0, q.z));
      if (cw > 5) box4(left - 1, base - 1, cw + 2, 2, "#3d3f44");
      box4(left, base - ch, cw, ch, q.c);
      if (cw < 5) return;
      box4(left + 1, base - ch + 1, cw - 2, Math.max(1, ch * 0.32), "#1d232b");
      var lamp = Math.max(1, Math.round(cw * 0.16)), ly = base - Math.max(2, Math.round(ch * 0.42));
      box4(left, ly, lamp, lamp, q.away ? "#e02020" : "#fff6c8"); box4(left + cw - lamp, ly, lamp, lamp, q.away ? "#e02020" : "#fff6c8");
      if (q.warn) box4(left + cw / 2 - 2, base - ch - 3, 5, 3, "#ffa000");
    });
    g = keep;
  }
  function drawCamera(now) {
    var c = ROAD.cams[cam], settled = now - movedAt > 350, second = video ? Math.floor((now - movedAt) / 1000) : 0;
    if (settled) {
      var key = cam + ":" + second;
      if (key !== sceneKey) { drawScene(cam, cam * 7 + second); sceneKey = key; }
      g.drawImage(scene, 0, 0);
    } else {   // scrolling past: just say where this is
      box4(0, 0, W, H, "#282a30");
      var name = "Exit " + c[2]; big(name, 160 - textW(name), 72, 2, LIGHT);
      name = exitName(c[2]) + ", mile " + c[0].toFixed(1) + " " + c[1]; text(name, 160 - textW(name) / 2, 106, LIGHT);
    }
    box4(0, 222, W, 18, NAVY);
    text(fit("Exit " + c[2] + " " + exitName(c[2]) + "  mile " + c[0].toFixed(1) + " " + c[1], 226), 4, 224, LIGHT);
    right("drawing  " + (cam + 1) + "/" + ROAD.cams.length, 316, 224, "#c8c8ff");
    var badge = ROAD.incidents.length + " incidents on I-66";
    box4(0, 0, textW(badge) + 9, 15, SEV.major); text(badge, 4, 1, LIGHT);
    if (video) {
      var lab = settled ? "LIVE  1 frame/s" : "starting live video...", lw = textW(lab) + 18;
      box4(W - lw, 0, lw, 15, settled ? SEV.major : "#282a30");
      if (settled && (calm.matches || now % 1000 > 500)) box4(W - lw + 5, 5, 5, 5, LIGHT);
      text(lab, W - lw + 14, 1, LIGHT);
    }
    if (now - toastAt < 2500) { var tw = textW(toast) + 16; box4(160 - tw / 2, 100, tw, 20, NAVY); text(toast, 160 - tw / 2 + 8, 103, LIGHT); }
  }
  function nearestCam(i) {
    var best = 0, low2 = 1e9;
    ROAD.cams.forEach(function (c, k) { var d = Math.abs(c[0] - i.mm) + (c[1] === i.dir + "B" ? 0 : 0.3); if (d < low2) { low2 = d; best = k; } });
    return best;
  }
  var ROADWATCH = {
    files: function () { return json("roadwatch.json").then(function (r) { ROAD = r; }); },
    start: function () { rTab = cam = pick = 0; video = false; opened = performance.now(); toastAt = movedAt = -9999; },
    draw: function (now) { if (rTab) drawCamera(now); else drawRoad(now); },
    press: function (k) {
      var now = performance.now(), n = ROAD.cams.length, m = ROAD.incidents.length;
      if (k === "a" || k === "c") rTab ^= 1;
      else if (k === "b" && !rTab) { cam = nearestCam(ROAD.incidents[pick]); rTab = 1; movedAt = now; }
      else if (k === "b") { video = !video; movedAt = now; toast = video ? "Live video on" : "Live video off: snapshots"; toastAt = now; }
      else if (rTab) { cam = (cam + (k === "up" ? 1 : n - 1)) % n; movedAt = now; }   // cameras run west to east, and UP goes east
      else pick = (pick + (k === "down" ? 1 : m - 1)) % m;
    },
    hint: function () { return rTab ? "▲ and ▼ move along the road, B turns live video on or off, A or C goes back." : "▲ and ▼ pick an incident, B shows the nearest camera."; },
    labels: function () { return rTab ? ["Road view", "Live video on or off", "Road view", "Next camera east", "Next camera west"] : ["Camera view", "Show the nearest camera", "Camera view", "Previous incident", "Next incident"]; },
    describe: function () {
      var way = { E: "eastbound", W: "westbound" }, i = ROAD.incidents[pick], c = ROAD.cams[cam];
      return rTab ? "Camera " + (cam + 1) + " of " + ROAD.cams.length + ", exit " + c[2] + ", " + exitName(c[2]) + ", mile " + c[0].toFixed(1) + " " + way[c[1][0]] + ". Drawn view, live video " + (video ? "on" : "off")
        : "Road. Sample incident " + (pick + 1) + " of " + ROAD.incidents.length + ": " + i.type + ", " + way[i.dir] + " at mile " + i.mm + (i.lanes ? ", " + i.lanes + " closed" : "");
    }
  };

  // ---- Desk Radio ----
  var STATIONS = [
    ["KEXP", "Seattle, USA", "AAC 160k", "https://kexp.streamguys1.com/kexp160.aac"],
    ["Radio Paradise", "California, USA", "MP3 192k", "https://stream.radioparadise.com/mp3-192"],
    ["WFMU", "New Jersey, USA", "MP3 128k", "https://stream0.wfmu.org/freeform-128k"],
    ["Radio Swiss Jazz", "Switzerland", "MP3 128k", "https://stream.srg-ssr.ch/srgssr/rsj/mp3/128"],
    ["Radio Swiss Classic", "Switzerland", "MP3 128k", "https://stream.srg-ssr.ch/srgssr/rsc_de/mp3/128"],
    ["Radio Swiss Pop", "Switzerland", "MP3 128k", "https://stream.srg-ssr.ch/srgssr/rsp/mp3/128"],
    ["Deutschlandfunk", "Cologne, Germany", "MP3 128k", "https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3"]];
  var AIR = { stopped: "Stopped", tuning: "Tuning...", buffering: "Buffering...", playing: "Playing", failed: "No answer" };
  var audio = null, station = 0, volume = 0.4, air = "stopped", since = 0, tuneTimer = 0, giveUp = 0, ownVolume = true;

  function setAir(s) {
    if (air === s) return;
    air = s;
    if (s === "playing" && !since) since = performance.now();
    if (app === RADIO) refresh(true);
  }
  function wanted() { return air !== "stopped" && air !== "failed"; }
  function silence(s) {   // also ends the download
    clearTimeout(tuneTimer); clearTimeout(giveUp); since = 0;
    if (audio) { audio.pause(); audio.removeAttribute("src"); audio.load(); }
    setAir(s);
  }
  function tune() {
    clearTimeout(tuneTimer); clearTimeout(giveUp); since = 0;
    if (!audio) {
      audio = new Audio();
      audio.addEventListener("playing", function () { clearTimeout(giveUp); if (wanted()) setAir("playing"); });
      audio.addEventListener("waiting", function () { if (air === "playing") setAir("buffering"); });
      audio.addEventListener("error", function () { if (wanted() && audio.getAttribute("src")) silence("failed"); });
      audio.addEventListener("ended", function () { if (wanted()) silence("failed"); });
      audio.addEventListener("pause", function () { if (air === "playing" && audio.getAttribute("src")) silence("stopped"); });   // headphones pulled out, or a media key
      audio.volume = volume;
      ownVolume = Math.abs(audio.volume - volume) < 0.01;   // iPhones only allow their own volume buttons
    }
    audio.src = STATIONS[station][3];
    setAir("tuning");
    giveUp = setTimeout(function () { silence("failed"); }, 15000);
    var p = audio.play();
    if (p) p.catch(function (e) { if (e.name !== "AbortError" && wanted()) silence("failed"); });
  }
  function bar(x, y, w, frac, c, block, gap) {
    bevel(x, y, w, 12, true, LIGHT);
    var end = x + 3 + Math.floor((w - 6) * Math.min(1, Math.max(0, frac)));
    for (var k = x + 3; k < end; k += block + gap) box4(k, y + 3, Math.min(block, end - k), 6, c);
  }
  function key95(s, x, y, w, main) {
    if (main) box4(x - 1, y - 1, w + 2, 23, DARK);
    bevel(x, y, w, 21); text(s, x + (w - textW(s)) / 2, y + 3);
  }
  function drawRadio(now) {
    var st = STATIONS[station], secs = since ? Math.floor((now - since) / 1000) : 0, ahead = 0;
    if (audio && wanted() && audio.buffered.length) ahead = audio.buffered.end(audio.buffered.length - 1) - audio.currentTime;
    windowFrame("Desk Radio", 0, 0, W, H);
    status([["", 104], [since ? Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0") : "", 50], ["live stations", 0]]);
    bevel(8, H - 17, 10, 10, true, { playing: "#00c800", stopped: GREY, failed: "#dc0000" }[air] || "#ffb000");
    text(AIR[air], 22, H - 19);
    group("Station " + (station + 1) + " of " + STATIONS.length, 6, 23, 308, 86);
    big(fit(st[0], 146), 14, 35, 2, NAVY);
    text(st[1], 14, 65);
    text("Buffer", 14, 85);
    bar(60, 86, 200 - textW(st[2]) + 38, ahead / 2.3, "#008080", 5, 1);
    right(st[2], 306, 85, GREY);
    group("Speaker", 6, 111, 308, 52);
    text("Your device", 14, 123);
    text("Volume", 14, 139);
    if (ownVolume) { bar(64, 140, 202, volume, NAVY, 7, 2); right(Math.round(volume * 100) + "%", 306, 139); }
    else text("use the buttons on your phone", 64, 139, GREY);
    if (air === "failed") text("This station didn't answer. Try another.", 10, 172, "#dc0000");
    key95("Prev  (A)", 6, 191, 97); key95((wanted() ? "Stop" : "Play") + "  (B)", 109, 191, 97, true); key95("Next  (C)", 212, 191, 97);
  }
  var RADIO = {
    files: function () { return Promise.resolve(); },
    start: function () {},
    stop: function () { silence("stopped"); },
    draw: drawRadio,
    press: function (k) {
      if (k === "b") { if (wanted()) silence("stopped"); else tune(); }
      else if (k === "a" || k === "c") {
        station = (station + (k === "c" ? 1 : STATIONS.length - 1)) % STATIONS.length;
        if (wanted()) {   // like the badge: tunes once you stop pressing
          silence("tuning");
          tuneTimer = setTimeout(tune, 700);
        } else air = "stopped";
      } else {
        volume = Math.min(1, Math.max(0, Math.round(volume * 10 + (k === "up" ? 1 : -1)) / 10));
        if (audio) audio.volume = volume;
      }
    },
    hint: function () { return (wanted() ? "B stops" : "B plays, with sound") + ". A and C change the station" + (ownVolume ? ", ▲ and ▼ change the volume." : "."); },
    labels: function () { return ["Previous station", wanted() ? "Stop" : "Play", "Next station", "Louder", "Quieter"]; },
    describe: function () {
      var st = STATIONS[station];
      return "Desk Radio. Station " + (station + 1) + " of " + STATIONS.length + ": " + st[0] + ", " + st[1] + ". " +
        (air === "failed" ? "This station didn’t answer. Try another" : AIR[air].replace("...", "")) + (ownVolume ? ", volume " + Math.round(volume * 100) + "%" : "");
    }
  };

  // ---- running it ----
  var PLAYABLE = [CONTRAIL, ROADWATCH, RADIO];   // in menu order
  var app = null, visible = true, timer = 0, frame = 0;   // app: null on the menu
  function paint() {
    var now = performance.now();
    if (app) app.draw(now); else drawMenu(now);
    out.imageSmoothingEnabled = false;
    out.drawImage(low, 0, 0, W * 3, H * 3);
  }
  function loop() {   // 20 pictures a second, and none while the badge is off screen
    if (!visible || document.hidden || !sheet) return;
    paint();
    var moving = app || performance.now() - selAt < 4200;
    if (moving) timer = setTimeout(function () { frame = requestAnimationFrame(loop); }, calm.matches ? 1000 : 50);
  }
  function wake() { clearTimeout(timer); cancelAnimationFrame(frame); loop(); }

  var MENU_LABELS = ["Previous app", "Open", "Next app", "Up a row", "Down a row"];
  function refresh(speak) {
    var said = app ? app.describe() : dialog ? APPS[sel] + ". This app only runs on the real badge. The first three apps work here." : APPS[sel] + ", app " + (sel + 1) + " of 22";
    var labels = app ? app.labels() : MENU_LABELS;
    view.setAttribute("aria-label", "Badge screen. " + said);
    if (speak) live.textContent = said;
    ["a", "b", "c", "up", "down"].forEach(function (k, i) { box.querySelector('[data-key="' + k + '"]').setAttribute("aria-label", (k.length < 2 ? k.toUpperCase() + ": " : "") + labels[i]); });
    hint.textContent = app ? app.hint() : "A and C move, B opens. The first three apps work here.";
    homeKey.hidden = !app;
    wake();
  }

  function picture(name) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = DIR + name; }); }
  function json(name) { return fetch(DIR + name).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); }
  function once(get) {   // fetch a thing one time, but allow another try after a failure
    var p = null;
    return function () { if (!p) { p = get(); p.catch(function () { p = null; }); } return p; };
  }
  var loadFont = once(function () { return json("font.json").then(function (f) { FONT = f; }); });
  PLAYABLE.forEach(function (a) { a.load = once(a.files); });
  function open(n, focus) {
    var a = PLAYABLE[n];
    hint.textContent = "Loading " + APPS[n] + "…";
    Promise.all([loadFont(), a.load()]).then(function () {
      if (app !== a) { if (app && app.stop) app.stop(); app = a; dialog = false; sel = n; a.start(); }
      refresh(true);
      if (focus) box.querySelector('[data-key="b"]').focus({ preventScroll: true });
    }).catch(function () { hint.textContent = APPS[n] + " didn’t load. Check your connection, then try again."; });
  }

  function press(k) {
    if (k === "home") {
      if (!app) return;
      if (app.stop) app.stop();
      app = null; selAt = performance.now(); refresh(true);
      box.querySelector('[data-key="b"]').focus({ preventScroll: true });
      return;
    }
    if (app) { app.press(k); return refresh(true); }
    if (dialog) { dialog = false; return refresh(true); }
    if (k === "b") {
      if (sel < PLAYABLE.length) return open(sel);
      return loadFont().then(function () { dialog = true; refresh(true); }).catch(function () { hint.textContent = "That app only runs on the real badge."; });
    }
    sel = k === "c" ? (sel + 1) % 22 : k === "a" ? (sel + 21) % 22 : k === "down" ? Math.min(21, sel + 4) : Math.max(0, sel - 4);
    selAt = performance.now();
    refresh(true);
  }

  picture("menu.webp").then(function (im) {
    sheet = im; selAt = performance.now();
    drawMenu(selAt);
    still.replaceWith(view);
    refresh(false);
    box.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) press(b.dataset.key); });
    homeKey.addEventListener("click", function () { press("home"); });
    box.addEventListener("keydown", function (e) {
      var k = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "a", ArrowRight: "c", Escape: "home" }[e.key];
      if (k && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); press(k); }
    });
    box.addEventListener("pointerenter", function () { loadFont().catch(function () {}); CONTRAIL.load().catch(function () {}); }, { once: true });
    document.querySelectorAll("[data-open]").forEach(function (a) { a.addEventListener("click", function () { open(+a.dataset.open, true); }); });
    document.addEventListener("visibilitychange", wake);
    calm.addEventListener("change", wake);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; if (visible) wake(); }).observe(view);
  }).catch(function () { hint.textContent = "The badge didn’t load, so the buttons won’t work. Reload the page to try again."; });   // the still menu picture stays
})();
