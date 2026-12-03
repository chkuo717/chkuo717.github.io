// Small theme drawings for the theme cards (Research index and Home), in the site's figure style (draw.js).
// Each drawing is a function of time s (seconds) and moves the way its mechanism moves; with reduced motion,
// or before the first frame, it is drawn at s = 0. Only drawings on screen are redrawn.
(function () {
  'use strict';
  if (!window.KD) return;
  var P = function (x, y) { return { x: x, y: y }; };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function rot(c, p, a) { var dx = p.x - c.x, dy = p.y - c.y, ca = Math.cos(a), sa = Math.sin(a); return P(c.x + dx * ca - dy * sa, c.y + dx * sa + dy * ca); }
  function ease(s, T) { var u = (s % (2 * T)) / T; u = u < 1 ? u : 2 - u; return u * u * (3 - 2 * u); }   // 0 -> 1 -> 0, smooth
  // the intersection of circles (a, ra) and (b, rb) on the same side of a->b as the reference point ref
  function meet(a, ra, b, rb, ref) {
    var d = dist(a, b), x = (d * d + ra * ra - rb * rb) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - x * x));
    var ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, side = Math.sign((b.x - a.x) * (ref.y - a.y) - (b.y - a.y) * (ref.x - a.x)) || 1;
    return P(a.x + ux * x - uy * h * side, a.y + uy * x + ux * h * side);
  }

  // fixed geometry, set once
  var gv = { O: P(48, 72), A: P(46, 18), L: Math.hypot(56, 40), th0: Math.atan2(40, 56) };
  var pr = { g: [P(26, 76), P(134, 76), P(80, 80)], k: [P(34, 50), P(126, 50), P(62, 60)], t: [P(56, 36), P(104, 36), P(80, 20)] };
  pr.l1 = pr.g.map(function (g, i) { return dist(g, pr.k[i]); }); pr.l2 = pr.k.map(function (k, i) { return dist(k, pr.t[i]); });
  var rc = { O: P(34, 74), Q: P(126, 74), A: P(52, 40), B: P(108, 30) };
  rc.a = dist(rc.O, rc.A); rc.b = dist(rc.A, rc.B); rc.c = dist(rc.Q, rc.B); rc.al0 = Math.atan2(rc.A.y - rc.O.y, rc.A.x - rc.O.x);
  var md = { G1: P(26, 72), G2: P(52, 72), R: P(124, 72), p: 27, q: 50 };
  var th = { P: P(108, 82), A1: P(36, 76), B1: P(74, 58), al: 80 * Math.PI / 180 };   // a large turn, so each arc stands well clear of its chord
  th.A2 = rot(th.P, th.A1, th.al); th.B2 = rot(th.P, th.B1, th.al);
  // the crank stands nearly upright, at an acute angle to the rod, so that the angle between them, and with it the
  // spring across them, changes a good deal as the float rises and falls
  var en = { G: P(100, 30), r: 22, x: 48, th0: -Math.PI / 2 };
  en.C0 = P(en.G.x + en.r * Math.cos(en.th0), en.G.y + en.r * Math.sin(en.th0)); en.l = dist(P(en.x, 63), en.C0);
  en.arc = function (deg) { var t = deg * Math.PI / 180; return P(en.G.x + 26 * Math.cos(t), en.G.y + 26 * Math.sin(t)); };

  var icons = {
    // a link pinned to the ground at O carries a mass; a spring from a fixed point holds it in any posture
    gravity: function (s) {
      var q = gv.th0 + 0.42 * Math.sin(0.8 * s), m = P(gv.O.x + gv.L * Math.cos(q), gv.O.y - gv.L * Math.sin(q));
      var pin = P(gv.O.x + (m.x - gv.O.x) * 0.38, gv.O.y + (m.y - gv.O.y) * 0.38);
      return KD.ground(gv.O, { w: 16 }) + KD.ground(gv.A, { w: 11, plain: true, up: true }) + KD.pin(gv.A) + KD.spring(gv.A, pin, 8, 3) +
             KD.link(gv.O, m) + KD.pin(pin) + KD.joint(gv.O, 4.5) + KD.mass(m, 8, 'm');
    },
    // a ring of magnets holds up an arm on a magnetised rotor at any angle
    magnetic: function (s) {
      var C = P(80, 46), R = 30, out = '';
      for (var i = 0; i < 8; i++) {
        var az = -Math.PI / 2 + i * Math.PI / 4, c = P(C.x + R * Math.cos(az), C.y + R * Math.sin(az)), mag = 2 * az + Math.PI / 2;
        out += KD.magnet(c, 13, 13, (mag + Math.PI / 2) * 180 / Math.PI, 'var(--mag-stator)', 'var(--mag-arrow)');
      }
      var a = 0.85 * Math.sin(0.6 * s), end = P(C.x + 24 * Math.sin(a), C.y - 24 * Math.cos(a));
      return out + '<circle cx="80" cy="46" r="11" fill="var(--card)" stroke="var(--fg)" stroke-width="1.2"/>' +
             '<g transform="rotate(' + (a * 180 / Math.PI).toFixed(1) + ' 80 46)"><rect x="75" y="38" width="10" height="16" rx="1.5" fill="var(--mag-rotor)" stroke="var(--fg)" stroke-width="1"/>' +
             KD.arrow(P(80, 51), P(80, 40), 'var(--mag-arrow-2)', 1.4, 5) + '</g>' + KD.link(P(C.x + 8 * Math.sin(a), C.y - 8 * Math.cos(a)), end, 2) + KD.mass(end, 5, '');
    },
    // a float rides the wave; a connecting rod of fixed length rocks the crank of a generator, stretching the spring
    energy: function (s) {
      var w = 1.4 * s, d = '', i, x;
      function wave(x) { return 68 + 5 * Math.sin(2 * Math.PI * (x - 10) / 38 - w); }
      for (i = 0; i <= 38; i++) { x = 10 + 2 * i; d += (i ? 'L' : 'M') + x + ',' + wave(x).toFixed(2); }
      var Bc = P(en.x, wave(en.x) - 5);
      var C = meet(en.G, en.r, Bc, en.l, en.C0);                     // crank pin: on the crank circle and one rod length from the float
      var ur = KD.unit(C, Bc), M = P(C.x + ur.x * 22, C.y + ur.y * 22), K = P(en.G.x + (C.x - en.G.x) * 0.35, en.G.y + (C.y - en.G.y) * 0.35);   // spring across rod and crank
      var a1 = en.arc(-58), a2 = en.arc(-14);
      return '<path d="' + d + 'L86,84L10,84Z" fill="var(--mag-stator)" opacity=".6"/><path d="' + d + '" fill="none" stroke="var(--accent)" stroke-width="1.4"/>' +
             KD.arrow(P(30, 52), P(30, 40), 'var(--cable)', 1.3, 6) + KD.arrow(P(30, 46), P(30, 58), 'var(--cable)', 1.3, 6) +
             KD.ground(en.G, { w: 16 }) + KD.mass(Bc, 7, '') + KD.link(Bc, C) + KD.link(en.G, C) + KD.spring(M, K, 6, 3) + KD.pin(M, 2) + KD.pin(K, 2) + KD.joint(en.G, 4.5) + KD.joint(C, 3.5) + KD.joint(Bc, 3) +
             '<path d="M' + KD.pt(a1) + ' A26,26 0 0 1 ' + KD.pt(a2) + '" fill="none" stroke="var(--cable)" stroke-width="1.3"/>' +
             KD.arrow(en.arc(-58), en.arc(-64), 'var(--cable)', 1.3, 5) + KD.arrow(en.arc(-14), en.arc(-8), 'var(--cable)', 1.3, 5);
    },
    // variable joints after Yan and Kuo, J. Mech. Des. 2006, shown in turn. Fig. 2: a round pin in a slot is a cam pair
    // (it slides and turns) until it reaches the end of the slot, where it can only turn, a revolute pair. Fig. 3: a
    // D-shaped pin in a slot that narrows at a rounded step is a cam pair in the wide part, a revolute pair against the
    // step, a cam pair again as it turns its flat to the slot, and a prismatic pair in the narrow part, where it can only
    // slide. The red arrows show the motions each pair allows.
    structural: function (s) {
      var R = 8.5, g = 1.5, W = R + g, a = 25 * Math.PI / 180, u = P(Math.cos(a), Math.sin(a)), n = P(Math.sin(a), -Math.cos(a)), O = P(20, 22);
      function S(sv, t) { return P(O.x + sv * u.x + t * n.x, O.y + sv * u.y + t * n.y); }    // s along the slot, t across it
      function sm(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
      function arcS(cs, ct, r, f0, f1) { var o = []; for (var i = 0; i <= 12; i++) { var f = f0 + (f1 - f0) * i / 12; o.push(S(cs + r * Math.cos(f), ct + r * Math.sin(f))); } return o; }
      function line(pts) { return '<polyline points="' + pts.map(KD.pt).join(' ') + '" fill="none" stroke="var(--fg)" stroke-width="1.5" stroke-linejoin="round"/>'; }
      function at(c, r, f) { return P(c.x + r * Math.cos(f), c.y + r * Math.sin(f)); }
      function cross(c) { return '<g stroke="var(--fg)" stroke-width="1">' + KD.line(P(c.x - 2.5, c.y), P(c.x + 2.5, c.y)) + KD.line(P(c.x, c.y - 2.5), P(c.x, c.y + 2.5)) + '</g>'; }
      function slide(sv, tw) { return KD.arrow(S(sv - 21, tw + 6), S(sv - 8, tw + 6), 'var(--red)', 1.4, 5); }
      function turn(c, b) {                                          // a curved arrow round the pin, across the link at angle b
        var o = []; for (var i = 0; i <= 8; i++) o.push(at(c, R + 4.5, b - 0.7 + 0.95 * i / 8));
        return '<polyline points="' + o.map(KD.pt).join(' ') + '" fill="none" stroke="var(--red)" stroke-width="1.4"/>' + KD.arrow(at(c, R + 4.5, b + 0.1), at(c, R + 4.5, b + 0.55), 'var(--red)', 1.4, 5);
      }
      var link = function (p, q) { return '<line x1="' + KD.f(p.x) + '" y1="' + KD.f(p.y) + '" x2="' + KD.f(q.x) + '" y2="' + KD.f(q.y) + '" stroke="var(--fg)" stroke-width="2" stroke-linecap="round"/>'; };
      var T = s % 19, out, name, sv, c, b, cam, rev;
      if (T < 7) {                                                   // Fig. 2: round pin, slot with a rounded end
        var sE = 96;
        if (T < 3) { sv = 22 + (sE - 22) * sm(T / 3); b = (115 - 20 * sm(T / 3)) * Math.PI / 180; name = 'cam pair'; }
        else { sv = sE; b = (95 + 35 * Math.sin(2 * Math.PI * Math.min(T - 3, 3) / 3)) * Math.PI / 180; name = 'revolute pair'; }
        c = S(sv, 0);
        out = line([S(0, W), S(sE, W)].concat(arcS(sE, 0, W, Math.PI / 2, -Math.PI / 2), [S(0, -W)])) +   // walls one line width outside the pin, so the outlines just touch
              link(at(c, R, b), at(c, R + 22, b)) + '<circle cx="' + KD.f(c.x) + '" cy="' + KD.f(c.y) + '" r="' + R + '" fill="var(--card)" stroke="var(--fg)" stroke-width="1.5"/>' + cross(c) +
              (name === 'cam pair' ? slide(sv, R) : '') + turn(c, b);
      } else {                                                       // Fig. 3: D-shaped pin, slot narrowing at a rounded step
        var t = T - 7, sS = 64, sN = 104, psi;
        if (t < 3) { sv = 22 + (sS - 22) * sm(t / 3); psi = -80 + 30 * sm(t / 3); name = 'cam pair'; cam = true; }
        else if (t < 6) { sv = sS; psi = -50 - 30 * Math.sin(2 * Math.PI * (t - 3) / 3); name = 'revolute pair'; rev = true; }
        else if (t < 8) { sv = sS; psi = -50 + 75 * sm((t - 6) / 2); name = 'cam pair'; cam = true; }
        else { sv = sS + (sN - R - sS) * sm((t - 8) / 3); psi = 25; name = 'prismatic pair'; }
        psi *= Math.PI / 180;
        c = S(sv, 0);
        var X = P(Math.cos(psi), Math.sin(psi)), Y = P(Math.sin(psi), -Math.cos(psi));
        var pin = function (x, y) { return P(c.x + x * X.x + y * Y.x, c.y + x * X.y + y * Y.y); };
        var d = [pin(-R, 0), pin(R, 0)]; for (var i = 1; i < 12; i++) d.push(pin(R * Math.cos(-Math.PI * i / 12), R * Math.sin(-Math.PI * i / 12)));
        var k0 = pin(-R, 0), k1 = pin(-R - 22 * 0.966, -22 * 0.259);  // the link, fixed to the pin at the end of its flat
        out = line([S(0, W), S(sS, W)].concat(arcS(sS, 0, W, Math.PI / 2, Math.asin(g / W)), arcS(sN, (g - W) / 2, (g + W) / 2, Math.PI / 2, -Math.PI / 2), [S(0, -W)])) +
              link(k0, k1) + '<polygon points="' + d.map(KD.pt).join(' ') + '" fill="var(--card)" stroke="var(--fg)" stroke-width="1.5" stroke-linejoin="round"/>' + cross(c) +
              (rev ? '' : slide(sv, name === 'prismatic pair' ? 0 : R)) + (cam || rev ? turn(c, Math.atan2(k0.y - c.y, k0.x - c.x)) : '');
      }
      return out + KD.note(P(152, 12), name, { size: 9, anchor: 'end', fill: 'var(--fg-2)' });
    },
    // three legs of fixed link lengths carry the platform as it moves
    parallel: function (s) {
      var dx = 7 * Math.sin(0.7 * s), dy = 4 * Math.sin(1.1 * s + 1), da = 0.08 * Math.sin(0.5 * s), c = P(80, 31);
      var t = pr.t.map(function (p) { var q = rot(c, p, da); return P(q.x + dx, q.y + dy); });
      var out = pr.g.map(function (g) { return KD.ground(g, { w: 13 }); }).join('');
      out += '<polygon points="' + t.map(KD.pt).join(' ') + '" fill="var(--link-fill)" stroke="var(--fg)" stroke-width="1.8" stroke-linejoin="round"/>';
      for (var i = 0; i < 3; i++) {
        var k = meet(pr.g[i], pr.l1[i], t[i], pr.l2[i], pr.k[i]);
        out += KD.link(pr.g[i], k) + KD.link(k, t[i]) + KD.joint(pr.g[i], 4) + KD.joint(k, 3.5) + KD.joint(t[i], 3.5);
      }
      return out;
    },
    // a four-bar moves; the dashed outline is its other configuration
    reconfigurable: function (s) {
      var O = rc.O, Q = rc.Q, al = rc.al0 + 0.22 * Math.sin(0.7 * s), A = P(O.x + rc.a * Math.cos(al), O.y + rc.a * Math.sin(al));
      var B = meet(A, rc.b, Q, rc.c, rc.B), A2 = P(74, 50), B2 = P(118, 48);
      return KD.ground(O, { w: 14 }) + KD.ground(Q, { w: 14 }) +
             '<g opacity=".55">' + KD.dashed(O, A2) + KD.dashed(A2, B2) + KD.dashed(Q, B2) + KD.joint(A2, 3.5) + KD.joint(B2, 3.5) + '</g>' +
             KD.link(O, A) + KD.link(A, B) + KD.link(Q, B) + KD.joint(O, 4.5) + KD.joint(Q, 4.5) + KD.joint(A, 3.5) + KD.joint2(B, 3.5) +
             '<path d="M70,58 A26,26 0 0 1 60,34" fill="none" stroke="var(--cable)" stroke-width="1.3"/>' + KD.arrow(P(61, 40), P(59, 32), 'var(--cable)', 1.3, 6);
    },
    // the double-parallelogram remote-centre-of-motion mechanism: two cranks turn about G1 and G2, whose line passes
    // through R; two bars parallel to that line carry the instrument parallel to the cranks, so the instrument
    // turns about R although there is no joint there
    medical: function (s) {
      var a = -Math.PI / 2 + 0.32 * Math.sin(0.7 * s), e = P(Math.cos(a), Math.sin(a));
      function at(b, t) { return P(b.x + t * e.x, b.y + t * e.y); }
      var A1 = at(md.G1, md.p), A2 = at(md.G2, md.p), A3 = at(md.R, md.p), B1 = at(md.G1, md.q), B2 = at(md.G2, md.q), B3 = at(md.R, md.q);
      return KD.ground(md.G1, { w: 12 }) + KD.ground(md.G2, { w: 12 }) + KD.dashed(P(md.G2.x + 7, md.G2.y), P(md.R.x - 5, md.R.y)) +
             KD.link(at(md.R, md.q + 9), at(md.R, -12), 1.6) + KD.link(md.G1, B1) + KD.link(md.G2, B2) + KD.link(A1, A3) + KD.link(B1, B3) +
             [md.G1, md.G2, A1, A2, A3, B1, B2, B3].map(function (q) { return KD.joint(q, 3.2); }).join('') +
             KD.disc(md.R, 3.2, 'var(--mass)') + KD.label(P(md.R.x + 9, md.R.y + 5), 'RCM', { size: 9 });
    },
    // the relative pole P12 of two positions of a link (as in his GeoGebra book): the perpendicular bisectors of the
    // chords A1A2 and B1B2 meet at P12, and the link turns from position 1 to position 2 about it, its ends on arcs
    theory: function (s) {
      var a = th.al * ease(s, 2.6), A = rot(th.P, th.A1, a), B = rot(th.P, th.B1, a), Pp = th.P;
      function bis(p, q) {                                           // chord, arc about P12, perpendicular bisector, right-angle mark
        var m = P((p.x + q.x) / 2, (p.y + q.y) / 2), u = KD.unit(p, q), v = KD.unit(m, Pp), r = dist(Pp, p), k = 3.5;
        var far = P(Pp.x - v.x * (r + 5), Pp.y - v.y * (r + 5));    // just past the arc's midpoint
        return KD.dashed(p, q) + KD.dashed(far, Pp) +
               '<path d="M' + KD.pt(p) + ' A' + KD.f(r) + ',' + KD.f(r) + ' 0 0 1 ' + KD.pt(q) + '" fill="none" stroke="var(--fg-2)" stroke-width="1.1" stroke-dasharray="1.5 2.5"/>' +
               '<polyline points="' + KD.pt(P(m.x + u.x * k, m.y + u.y * k)) + ' ' + KD.pt(P(m.x + (u.x + v.x) * k, m.y + (u.y + v.y) * k)) + ' ' +
               KD.pt(P(m.x + v.x * k, m.y + v.y * k)) + '" fill="none" stroke="var(--fg)" stroke-width=".9"/>';
      }
      return bis(th.A1, th.A2) + bis(th.B1, th.B2) +
             '<g opacity=".4">' + KD.link(th.A1, th.B1) + KD.link(th.A2, th.B2) + KD.joint(th.A1, 3) + KD.joint(th.B1, 3) + KD.joint(th.A2, 3) + KD.joint(th.B2, 3) + '</g>' +
             KD.link(A, B) + KD.joint(A, 3.5) + KD.joint(B, 3.5) +
             KD.disc(Pp, 3.5, 'var(--mass)') + KD.label(P(Pp.x + 7, Pp.y + 4), 'P', { size: 11, sub: '12' });
    }
  };

  var items = [];
  Array.prototype.forEach.call(document.querySelectorAll('svg.icon[data-icon]'), function (svg) {
    var fn = icons[svg.getAttribute('data-icon')];
    if (!fn) return;
    var it = { svg: svg, fn: fn, on: true };
    svg.innerHTML = fn(0);
    items.push(it);
  });
  if (reduce || !items.length) return;
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { items.forEach(function (it) { if (it.svg === e.target) it.on = e.isIntersecting; }); }); });
    items.forEach(function (it) { io.observe(it.svg); });
  }
  var t0 = null;
  requestAnimationFrame(function step(t) {
    if (t0 === null) t0 = t;
    var s = (t - t0) / 1000;
    items.forEach(function (it) { if (it.on) it.svg.innerHTML = it.fn(s); });
    requestAnimationFrame(step);
  });
})();
