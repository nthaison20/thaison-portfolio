// "On the bench" hides itself three months after its date, so it never looks abandoned.
(function () {
  var bench = document.querySelector(".bench");
  if (!bench) return;
  var until = new Date(bench.dataset.updated + "T00:00:00");
  until.setMonth(until.getMonth() + 3);
  if (new Date() > until) bench.hidden = true;
})();

// Icons play for a few seconds when they come into view. styles.css also plays them under the pointer.
(function () {
  if (!window.IntersectionObserver) return;
  var seen = new IntersectionObserver(function (list) {
    list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("play"); seen.unobserve(e.target); } });
  }, { threshold: 0.6 });
  document.querySelectorAll(".ico:not(.walker)").forEach(function (i) { seen.observe(i); });
})();

// Dash Bot walks along the top of the Experience sheet as it comes up the screen.
(function () {
  var bot = document.querySelector(".walker"), sheet = bot.parentNode, title = document.querySelector("#experience h2");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)"), was = -1;
  function walk() {
    var r = sheet.getBoundingClientRect(), size = bot.offsetWidth;
    if (was >= 0 && (r.top > innerHeight + 200 || r.top < -200)) return;
    var words = document.createRange(); words.selectNodeContents(title);
    var from = words.getBoundingClientRect().right - r.left + 24, to = r.width - size - 16;
    var part = calm.matches ? 1 : Math.max(0, Math.min(1, (innerHeight * 0.95 - r.top) / (innerHeight * 0.75)));
    var x = Math.round((from + (to - from) * part) / 3) * 3;
    if (x === was) return;
    bot.style.transform = "translateX(" + x + "px)" + (x < was ? " scaleX(-1)" : "");
    bot.style.backgroundPositionX = -(Math.floor(x / (size / 8)) % 8) * size + "px";
    was = x;
  }
  window.addEventListener("scroll", walk, { passive: true });
  window.addEventListener("resize", walk);
  if (document.fonts) document.fonts.ready.then(walk);
  walk();
})();

// A plane takes off from behind the badge and flies down the page as you scroll, past a scene for each project, to a runway.
// Dots show the route ahead and a solid line shows where it has been. It passes under the paper and never over text.
(function () {
  var wide = window.matchMedia("(min-width: 75em)"), calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var STEP = 4, NS = "http://www.w3.org/2000/svg";
  var layer = null, trail, plane, dots, stops, whole = 0, at = 0, goal = 0, sm = 0, movers = [], back = false, frame = 0, last = 0;

  function box(q) {
    var r = document.querySelector(q).getBoundingClientRect(), x = window.scrollX, y = window.scrollY;
    return { l: r.left + x, r: r.right + x, t: r.top + y, b: r.bottom + y, x: (r.left + r.right) / 2 + x, y: (r.top + r.bottom) / 2 + y };
  }
  function plan(W) {
    var p = [], badge = box(".case"), fine = box(".fine"), icons = box(".icons"), left = icons.l, right = left + 1064 * rem();
    var lane = right + Math.min((W - right) / 2, 60), edge = Math.max(30, left / 2);
    var sheets = ["#contrail", "#roadwatch", "#desk-radio", "#spotify", "#formula"].map(box), S = sheets[0].r, job = box(".people");
    var rail = S + Math.min((W - S) / 2, 170);
    function to(x, y) { p.push([x, y]); }
    function loop(q, bottom) {   // a full turn in the empty space right of a heading
      var i = box(q), top = i.t, r = Math.min((right - i.r - 60) / 2, (bottom - top) / 2 - 20, 130), x = i.r + 60 + (right - i.r - 60) * 0.6, y = (top + bottom) / 2;
      to(x + r, y); to(x, y + r); to(x - r, y); to(x, y - r); to(x + r + 18, y + 12);
    }
    to(badge.x, badge.y + 40); to(lane, badge.b - 30); to(lane, fine.b);
    to(S - 60, job.t + 90); to(S - 80, job.y); to(rail, job.b - 130); to(S - 90, job.b - 60); to(lane, job.b + 40);
    loop("#badge .intro", icons.t);
    to(lane, icons.t + 30); to(lane, icons.b);
    to(S - 60, sheets[0].t + 90); to(S - 80, sheets[0].b - 170); to(rail, sheets[0].b - 80);
    to(S - 260, (sheets[0].b + sheets[1].t) / 2); to(left + 160, (sheets[0].b + sheets[1].t) / 2 + 8); to(edge, sheets[1].t + 150);
    to(left + 200, sheets[1].b - 60); to(S - 150, sheets[1].b - 60); to(lane, sheets[1].b + 40);
    loop("#projects .intro", sheets[2].t);
    to(lane - 10, sheets[2].t - 30); to(S - 60, sheets[2].t + 40); to(S - 90, sheets[2].b - 110); to(rail, sheets[2].b - 50);
    to(S - 200, (sheets[2].b + sheets[3].t) / 2); to(left + 160, (sheets[2].b + sheets[3].t) / 2 + 8); to(edge, sheets[3].t + 130);
    to(left + 220, sheets[3].b - 50); to(S - 120, sheets[4].t - 34); to(rail + 40, sheets[4].t - 10);
    to(W - 34, sheets[4].t + 130); to(W - 60, sheets[4].b - 40);
    if (!document.querySelector(".bench").hidden) { var n = box(".bench"); to(W - 36, n.y); }
    var tag = box(".contact .side"), run = box(".runway");
    to(W - 34, tag.y + 20); to(right - 60, run.y); to(left + 330, run.y);
    return p;
  }
  // ---- the scenes ----
  function wrap(v, n) { return ((v % n) + n) % n; }
  function band(cls, t, h) { var e = document.createElement("div"); e.className = "band " + cls; e.style.top = t + "px"; e.style.height = h + "px"; layer.append(e); return e; }
  function thing(home, n, move) {
    var e = document.createElement("div"); e.className = "thing"; e.style.backgroundPositionX = -96 * n + "px"; home.append(e);
    movers.push(function (s) { e.style.transform = move(s); });
  }
  function drive(home, n, W, from, speed, y) {   // left to right, or right to left for a negative speed
    thing(home, n, function (s) { return "translate(" + Math.round(wrap(from * W + s * speed, W + 200) - 100) + "px," + y + "px)" + (speed < 0 ? " scaleX(-1)" : ""); });
  }
  function scenes(W) {
    movers = [];
    var c = box("#contrail"), r = box("#roadwatch"), d = box("#desk-radio"), n = box("#spotify"), f = box("#formula"), S = c.r;
    // Contrail: radar rings around the icon, with a sweep
    var i = box("#contrail .side"), top = c.t - 40, dial = band("fade", top, c.b - top + 60), svg = el("svg"), rings = el("g", "radar"), X = Math.round(i.x - S + 20), Y = Math.round(i.y - top);
    for (var q = 110; q < 700; q += 90) { var o = el("circle"); o.setAttribute("cx", X); o.setAttribute("cy", Y); o.setAttribute("r", q); rings.append(o); }
    rings.append(el("path", "", "M" + (X - 700) + " " + Y + "h1400M" + X + " " + (Y - 700) + "v1400"));
    var beam = el("path", "", "M0 0L-34 -640L34 -640Z"); beam.style.fill = "#9df0b8"; beam.style.stroke = "none"; rings.append(beam);
    svg.append(rings); dial.style.left = S - 20 + "px"; dial.append(svg);
    movers.push(function (s) { beam.setAttribute("transform", "translate(" + X + " " + Y + ") rotate(" + (s * 0.22 % 360).toFixed(1) + ")"); });
    // Roadwatch: I-66, both ways
    var road = band("road", r.t + 236, 120);
    [[0, 0.02, 0.9], [3, 0.27, 0.9], [4, 0.5, 0.9], [2, 0.78, 0.9]].forEach(function (a) { drive(road, a[0], W, a[1], a[2], 69); });
    [[1, 0.1, -0.7], [2, 0.36, -0.7], [0, 0.62, -0.7], [4, 0.86, -0.7]].forEach(function (a) { drive(road, a[0], W, a[1], a[2], 15); });
    // Desk Radio: a sound meter in the radio's amber
    var meter = document.createElement("canvas"), g = meter.getContext("2d"); meter.width = W; meter.height = 180;
    band("", d.b - 180, 180).append(meter);
    movers.push(function (s) {
      g.clearRect(0, 0, W, 180);
      for (var k = 0; k * 24 < W; k++) {
        if (k * 24 > d.l + 10 && k * 24 < d.r - 40) continue;   // under the paper
        var high = 1 + Math.round(12 * Math.abs(Math.sin(k * 0.9 + s * 0.013) * 0.55 + Math.sin(k * 0.37 - s * 0.021) * 0.45));
        for (var j = 0; j < high; j++) { g.fillStyle = j === high - 1 ? "#ffe08a" : "#f2a900"; g.fillRect(k * 24 + 3, 171 - j * 13, 18, 9); }
      }
    });
    // Spotify Recommender: notes float up
    var air = band("fade", n.t - 30, n.b - n.t + 60), tall = n.b - n.t + 120;
    [[S + 40, 0], [S + 130, 0.36], [S + 80, 0.68], [n.l - 60, 0.2], [n.l - 95, 0.72], [S + 230, 0.86], [S + 300, 0.25]].forEach(function (a, k) {
      thing(air, 8 + k % 2, function (s) { var y = wrap(a[1] * tall - s * 0.35, tall); return "translate(" + Math.round(a[0] + Math.sin(y / 40 + k) * 10) + "px," + Math.round(y - 60) + "px)"; });
    });
    // Formula Retro GP: a race
    var track = band("track", f.t + 236, 132);
    [[5, 0.05, 2.1, 16], [6, 0.3, 1.8, 69], [7, 0.55, 1.95, 16], [5, 0.7, 1.7, 69]].forEach(function (a) { drive(track, a[0], W, a[1], a[2], a[3]); });
    // NFL play vision: a play on a chalkboard, with the pass drawn as you arrive
    if (!document.querySelector(".bench").hidden) {
      var b = box(".bench"), play = el("svg", "play"), pass;
      play.style.left = Math.round((b.r + S) / 2 - 100) + "px"; play.style.top = Math.round(b.y - 70) + "px";
      [[42, 96], [71, 96], [100, 96], [129, 96], [158, 96], [100, 130], [14, 96]].forEach(function (a) { var o = el("circle"); o.setAttribute("cx", a[0]); o.setAttribute("cy", a[1]); o.setAttribute("r", 9); play.append(o); });
      play.append(el("path", "", [[49, 60], [78, 60], [107, 60], [136, 60], [186, 46], [28, 40]].map(function (a) { return "M" + a[0] + " " + a[1] + "l14 14m0 -14l-14 14"; }).join("")));
      var man = el("circle", "pick"); man.setAttribute("cx", 212); man.setAttribute("cy", 96); man.setAttribute("r", 9); play.append(man);
      pass = el("path", "pass", "M212 84V40Q212 16 186 16H112M124 6L112 16L124 26"); pass.style.strokeDasharray = "230 230"; play.append(pass); layer.append(play);
      movers.push(function (s) { pass.style.strokeDashoffset = calm.matches ? 0 : 230 * (1 - Math.max(0, Math.min(1, (s + innerHeight * 0.75 - b.t) / (innerHeight * 0.35)))); });
    }
  }
  function stage(s) { movers.forEach(function (m) { m(s); }); }

  function rem() { return parseFloat(getComputedStyle(document.documentElement).fontSize) / 16; }
  function curve(p) {   // a smooth line through every point; returns four x, y pairs per gap
    var dir = p.map(function (q, i) {
      var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y) || 1;
      return [x / d, y / d];
    });
    return p.slice(1).map(function (q, i) {
      var a = p[i], h = Math.hypot(q[0] - a[0], q[1] - a[1]) * 0.37, u = dir[i], v = dir[i + 1];
      return [a[0], a[1], a[0] + u[0] * h, a[1] + u[1] * h, q[0] - v[0] * h, q[1] - v[1] * h, q[0], q[1]].map(Math.round);
    });
  }
  function el(name, cls, d) { var e = document.createElementNS(NS, name); if (cls) e.setAttribute("class", cls); if (d) e.setAttribute("d", d); return e; }

  function build() {
    if (layer) { layer.remove(); layer = null; }
    document.body.classList.toggle("flying", wide.matches);
    if (!wide.matches) return;
    var W = document.documentElement.clientWidth, p = plan(W), parts = curve(p), d = "M" + parts[0].slice(0, 2).join(" ") + parts.map(function (c) { return "C" + c.slice(2).join(" "); }).join("");
    layer = document.createElement("div"); layer.className = "route"; layer.setAttribute("aria-hidden", "true");
    layer.style.width = W + "px"; layer.style.height = box(".runway").b + "px";
    document.body.append(layer); scenes(W);
    var svg = el("svg"), line = el("path", "plan", d);
    trail = el("path", "trail", d); plane = document.createElement("div"); plane.className = "plane";
    svg.append(line, trail); layer.append(svg, plane);
    // where along the line each point is, and how far down the page you must be to reach it
    // (worked out here because asking the browser for thousands of points on a path freezes the page for seconds)
    var len = 0, key = p[0][1], x = parts[0][0], y = parts[0][1];
    stops = [[key, 0]]; dots = [[x, y]];
    parts.forEach(function (c, i) {
      for (var k = 1; k <= 200; k++) {
        var t = k / 200, u = 1 - t, e = u * u * u, f = 3 * u * u * t, g = 3 * u * t * t, h = t * t * t;
        var nx = e * c[0] + f * c[2] + g * c[4] + h * c[6], ny = e * c[1] + f * c[3] + g * c[5] + h * c[7], step = Math.hypot(nx - x, ny - y);
        while (dots.length * STEP <= len + step) { var part = (dots.length * STEP - len) / step; dots.push([x + (nx - x) * part, y + (ny - y) * part]); }
        len += step; x = nx; y = ny;
      }
      key = Math.max(key + 45, p[i + 1][1]); stops.push([key, len]);
    });
    whole = len; trail.setAttribute("pathLength", whole);
    stops[stops.length - 1][0] = Math.max(key, document.documentElement.scrollHeight - 12);   // roll out until the very end
    trail.style.strokeDasharray = whole + " " + whole;
    aim(); at = goal;
    if (calm.matches) { trail.style.display = "none"; at = goal = dots.length - 1; }
    sm = scrollY; stage(sm); place();
  }
  function aim() {
    var room = document.documentElement.scrollHeight - innerHeight, part = room > 0 ? Math.min(1, scrollY / room) : 1;
    var y = scrollY + innerHeight * (0.42 + 0.58 * part), i = 1;
    while (i < stops.length - 1 && stops[i][0] < y) i++;
    var a = stops[i - 1], b = stops[i], f = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
    goal = Math.min(dots.length - 1, (a[1] + (b[1] - a[1]) * f) / STEP);
  }
  function place() {
    var i = Math.max(0, Math.min(dots.length - 1, Math.round(at))), q = dots[i], a = dots[Math.max(0, i - 4)], b = dots[Math.min(dots.length - 1, i + 4)];
    var turn = Math.round(Math.atan2(b[0] - a[0], a[1] - b[1]) / (Math.PI / 4)) + (back ? 4 : 0);   // eighths of a turn, clockwise from up
    turn = (turn + 16) % 8;
    plane.classList.toggle("slant", turn % 2 === 1);
    plane.style.transform = "translate(" + Math.round(q[0]) + "px," + Math.round(q[1]) + "px) rotate(" + (turn >> 1) * 90 + "deg)";
    trail.style.strokeDashoffset = whole - i * STEP;
  }
  function fly(now) {
    var gap = goal - at, dt = Math.min(50, now - last); last = now; frame = 0;
    if (!layer) return;
    if (Math.abs(gap) > 2) back = gap < 0;
    at = Math.abs(gap) < 0.5 ? goal : at + gap * (1 - Math.exp(-dt / 170));
    if (at === goal) back = false;
    sm = Math.abs(scrollY - sm) < 0.5 ? scrollY : sm + (scrollY - sm) * (1 - Math.exp(-dt / 110));
    stage(sm); place();
    if (at !== goal || sm !== scrollY) frame = requestAnimationFrame(fly);
  }
  function go() { if (!layer || calm.matches) return; aim(); if (!frame && (goal !== at || sm !== scrollY)) { last = performance.now(); frame = requestAnimationFrame(fly); } }

  var later = 0;
  function rebuild() { clearTimeout(later); later = setTimeout(build, 150); }
  window.addEventListener("scroll", go, { passive: true });
  window.addEventListener("resize", rebuild);
  calm.addEventListener("change", rebuild);
  if (window.ResizeObserver) new ResizeObserver(rebuild).observe(document.querySelector("main")); else rebuild();
})();
