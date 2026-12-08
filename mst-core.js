/* mst-core.js: the MST Dojo's logic, shared by the exercise (index.html) and
   the batch grader (grade.html) so both build the same graph, judge the same
   moves and give the same grade. Exposes window.MST.
   Needs dojo-core.js (window.DOJO) loaded first.                           */
(function (root) {
'use strict';
var D = root.DOJO;
function num(a, b) { return a - b; }
var W = 600, H = 480;

/* ================= graph generation =================
   Vertices on a jittered grid; edges are short straight segments that never
   cross each other or pass close to a third vertex, so every weight label is
   readable. The Euclidean minimum spanning tree goes in first (it is planar),
   which keeps the graph connected; then more short edges up to about 1.7 n.
   Weights are distinct integers chosen independently of length, so the MST
   is unique and is not simply "the short edges".                          */
function generate(seedStr, n) {
  var rnd = D.mulberry32(D.hashStr('mst|' + seedStr + '|' + n));
  var cols = Math.ceil(Math.sqrt(n * W / H * 1.15)), rows = Math.ceil(n * 1.15 / cols);
  while (cols * rows < n) rows++;
  var cells = [];
  for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) cells.push([r, c]);
  D.shuffle(cells, rnd);
  var M = 48, cw = (W - 2 * M) / Math.max(1, cols - 1 || 1), ch = (H - 2 * M) / Math.max(1, rows - 1 || 1);
  var pos = cells.slice(0, n).map(function (rc) {
    return { x: M + rc[1] * cw + (rnd() - .5) * cw * .45, y: M + rc[0] * ch + (rnd() - .5) * ch * .45 };
  });
  pos.forEach(function (p) { p.x = Math.max(M - 20, Math.min(W - M + 20, p.x)); p.y = Math.max(M - 20, Math.min(H - M + 20, p.y)); });

  var cand = [];
  for (var u = 0; u < n; u++) for (var v = u + 1; v < n; v++) cand.push([u, v, Math.hypot(pos[u].x - pos[v].x, pos[u].y - pos[v].y)]);
  cand.sort(function (a, b) { return a[2] - b[2]; });
  var chosen = [];
  function ok(e) {
    for (var i = 0; i < chosen.length; i++) if (crosses(pos, e, chosen[i])) return false;
    for (var w = 0; w < n; w++) if (w !== e[0] && w !== e[1] && segDist(pos[w], pos[e[0]], pos[e[1]]) < 26) return false;
    return true;
  }
  // Euclidean MST first (connected, planar)
  var par = Array.from({ length: n }, function (_, i) { return i; });
  function find(x) { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }
  cand.forEach(function (e) { var a = find(e[0]), b = find(e[1]); if (a !== b && ok(e)) { par[a] = b; chosen.push(e); } });
  cand.forEach(function (e) {                       // a fallback that keeps it connected even if a near-vertex test bit
    var a = find(e[0]), b = find(e[1]); if (a !== b) { par[a] = b; chosen.push(e); }
  });
  var target = Math.min(Math.round(n * 1.7), 3 * n - 6);
  cand.forEach(function (e) {
    if (chosen.length >= target) return;
    if (chosen.some(function (c) { return c[0] === e[0] && c[1] === e[1]; })) return;
    if (rnd() < .8 && ok(e)) chosen.push(e);
  });
  var pool = Array.from({ length: Math.max(20, chosen.length * 2) }, function (_, i) { return i + 1; });
  D.shuffle(pool, rnd);
  return finish(n, chosen.map(function (e, i) { return [e[0], e[1], pool[i]]; }), pos);
}
function crosses(P, e, f) {
  if (e[0] === f[0] || e[0] === f[1] || e[1] === f[0] || e[1] === f[1]) return false;
  var a = P[e[0]], b = P[e[1]], c = P[f[0]], d = P[f[1]];
  function o(p, q, r) { return Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)); }
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}
function segDist(p, a, b) {
  var dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/* An instructor-written graph: g=0-1-4.1-2-7.0-2-5 (u-v-weight, edges joined
   by dots; weights are whole numbers, ties allowed).                        */
function parseGraph(g, nHint) {
  var list = [], n = 0;
  String(g).split('.').forEach(function (tok) {
    var m = /^(\d+)-(\d+)-(\d+)$/.exec(tok.trim()); if (!m) return;
    var u = +m[1], v = +m[2], w = +m[3]; if (u === v || u > 25 || v > 25 || w > 999) return;
    if (u > v) { var t = u; u = v; v = t; }
    if (!list.some(function (e) { return e[0] === u && e[1] === v; })) list.push([u, v, w]);
    n = Math.max(n, u + 1, v + 1);
  });
  n = Math.max(n, Math.min(26, parseInt(nHint, 10) || 0));
  return finish(n, list, layout(n, list, D.mulberry32(D.hashStr('mstg|' + g))));
}
function finish(n, list, pos) {
  list = list.map(function (e) { return e[0] < e[1] ? e : [e[1], e[0], e[2]]; });
  list.sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; });
  var adj = Array.from({ length: n }, function () { return []; });
  list.forEach(function (e, i) { adj[e[0]].push(i); adj[e[1]].push(i); });
  adj.forEach(function (a, v) { a.sort(function (i, j) { return other(list[i], v) - other(list[j], v); }); });
  return { n: n, edges: list, adj: adj, pos: pos };
}
function other(e, v) { return e[0] === v ? e[1] : e[0]; }
function layout(n, edges, rnd) {                  // force layout for instructor graphs
  var P = [];
  for (var i = 0; i < n; i++) { var a = 2 * Math.PI * i / n + rnd() * .3; P.push({ x: W / 2 + 180 * Math.cos(a), y: H / 2 + 160 * Math.sin(a) }); }
  var kk = Math.sqrt(W * H / Math.max(1, n)) * .62, temp = 60;
  for (var it = 0; it < 400; it++) {
    var F = P.map(function () { return { x: 0, y: 0 }; });
    for (var u = 0; u < n; u++) for (var v = u + 1; v < n; v++) {
      var dx = P[u].x - P[v].x, dy = P[u].y - P[v].y, d = Math.max(1, Math.hypot(dx, dy)), f = kk * kk / d;
      F[u].x += dx / d * f; F[u].y += dy / d * f; F[v].x -= dx / d * f; F[v].y -= dy / d * f;
    }
    edges.forEach(function (e) {
      var u = e[0], v = e[1], dx = P[u].x - P[v].x, dy = P[u].y - P[v].y, d = Math.max(1, Math.hypot(dx, dy)), f = d * d / kk;
      F[u].x -= dx / d * f; F[u].y -= dy / d * f; F[v].x += dx / d * f; F[v].y += dy / d * f;
    });
    for (var w = 0; w < n; w++) {
      F[w].x += (W / 2 - P[w].x) * .02 * kk / 10; F[w].y += (H / 2 - P[w].y) * .02 * kk / 10;
      var dl = Math.max(1e-6, Math.hypot(F[w].x, F[w].y)), m = Math.min(dl, temp);
      P[w].x += F[w].x / dl * m; P[w].y += F[w].y / dl * m;
    }
    temp = Math.max(1.5, temp * .985);
  }
  var xs = P.map(function (p) { return p.x; }), ys = P.map(function (p) { return p.y; });
  var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
  var M = 40, sx = (W - 2 * M) / Math.max(1, x1 - x0), sy = (H - 2 * M) / Math.max(1, y1 - y0);
  return P.map(function (p) { return { x: M + (p.x - x0) * sx, y: M + (p.y - y0) * sy }; });
}

/* ================= the true MST (Kruskal), for answers and grading =================
   With ties there can be several minimum spanning trees; the board accepts
   any of them (every move is judged on its own), and this one is only drawn
   by Show answer. weight is the same for all of them.                     */
function mst(G) {
  var ord = G.edges.map(function (_, i) { return i; }).sort(function (a, b) { return G.edges[a][2] - G.edges[b][2] || a - b; });
  var par = Array.from({ length: G.n }, function (_, i) { return i; }), out = [], wt = 0;
  function find(x) { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }
  ord.forEach(function (i) { var e = G.edges[i], a = find(e[0]), b = find(e[1]); if (a !== b) { par[a] = b; out.push(i); wt += e[2]; } });
  return { edges: out, weight: wt, spanning: out.length === G.n - 1 };
}
function connected(G) { return mst(G).spanning; }

/* ================= the board, and the moves on it =================
   alg 'k' Kruskal: consider the edges lightest first; add one whose ends are
     not yet joined by tree edges, skip one that would close a cycle.
   alg 'p' lazy Prim (Sedgewick's LazyPrimMST): start the tree at a vertex
     and put its edges on the priority queue; repeatedly take the smallest
     edge off the queue: skip it if both ends are already in the tree
     (obsolete), otherwise add it, and queue the new vertex's edges to
     vertices outside the tree.
   The page never compares against an answer key: each move is judged on the
   board as it stands, so ties may be broken either way.

   Moves (op letter, payload):
     o     Kruskal: sort the edges left by weight (optional; only the
           list's order changes, but when it is pressed is evidence)
     m v   Prim: start the tree at vertex v
     q e   Prim: put edge e on the priority queue
     a e   take e (the lightest left / smallest on the queue) into the tree
     s e   take e and skip it (Kruskal: closes a cycle; Prim: obsolete)
     e     end a self-test (test=1 links): the page shows the report; the
           board does not change and the step cannot be undone
     r     start over
     u     undo the previous move that changed the board
   A refused move is logged with an x in front (xa4, xq7) and changes nothing.
   Encoded as <seconds since previous>[x]<op><payload>, joined by _:
     3m0_4q1_2q2_9xa2_1a1 ...   (Kruskal: 5o_3a4_2a7 ...)                                               */
function emptyState(G, alg) {
  var E = G.edges.length;
  return { alg: alg, considered: new Array(E).fill(false), inTree: new Array(E).fill(false), tree: [], skipped: [],
           marked: new Array(G.n).fill(false), pq: [], queued: new Array(E).fill(false), last: -1, done: false, sorted: false };
}
function clone(s) {
  return { alg: s.alg, considered: s.considered.slice(), inTree: s.inTree.slice(), tree: s.tree.slice(), skipped: s.skipped.slice(),
           marked: s.marked.slice(), pq: s.pq.slice(), queued: s.queued.slice(), last: s.last, done: s.done, sorted: s.sorted };
}
/* Kruskal's forest: comp[v] = a representative of v's tree */
function forest(G, s) {
  var par = Array.from({ length: G.n }, function (_, i) { return i; });
  function find(x) { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }
  s.tree.forEach(function (i) { var e = G.edges[i]; par[find(e[0])] = find(e[1]); });
  return G.pos.map(function (_, v) { return find(v); });
}
function minLeft(G, s) {           // Kruskal: lightest weight not yet considered
  var m = Infinity; G.edges.forEach(function (e, i) { if (!s.considered[i] && e[2] < m) m = e[2]; }); return m;
}
function minPQ(G, s) { var m = Infinity; s.pq.forEach(function (i) { if (G.edges[i][2] < m) m = G.edges[i][2]; }); return m; }
/* Prim: edges of the newest tree vertex that still have to go on the queue */
function pending(G, s) {
  if (s.last < 0) return [];
  return G.adj[s.last].filter(function (i) { return !s.queued[i] && !s.marked[other(G.edges[i], s.last)]; });
}
function eName(G, i) { var e = G.edges[i]; return e[0] + '–' + e[1] + ' (' + e[2] + ')'; }

/* null if the move is allowed, otherwise {c: category, m: a sentence for the
   student}. Categories feed the grader:
     min     not the lightest edge left / smallest on the queue
     cycle   tried to add an edge whose ends are already connected
     keep    tried to skip an edge the algorithm adds
     queue   a wrong push onto the priority queue
     early   took an edge off the queue before queuing the new vertex's edges
     start   a wrong start vertex, or started twice
     other   anything else                                                   */
function judge(G, s, op, start) {
  var E = G.edges.length, i = op.v;
  function no(c, m) { return { c: c, m: m }; }
  if (op.op === 'r' || op.op === 'e') return null;
  if (s.done) return no('other', 'The tree is complete: it already has ' + (G.n - 1) + ' edges (one fewer than the number of vertices).');
  if (op.op === 'o') {
    if (s.alg !== 'k') return no('other', 'Sorting the edge list belongs to Kruskal\'s algorithm.');
    if (s.sorted) return no('other', 'The edges are already sorted.');
    return null;
  }
  if (s.alg === 'k') {
    if (op.op === 'm' || op.op === 'q') return no('other', 'That step belongs to Prim\'s algorithm.');
    if (!(i >= 0 && i < E)) return no('other', 'No such edge.');
    if (s.considered[i]) return no('other', eName(G, i) + ' has already been considered.');
    if (G.edges[i][2] > minLeft(G, s)) return no('min', 'A lighter edge has not been considered yet. Kruskal\'s algorithm takes the edges in order of weight, lightest first.');
    var F = forest(G, s), e = G.edges[i], joined = F[e[0]] === F[e[1]];
    if (op.op === 'a' && joined) return no('cycle', e[0] + ' and ' + e[1] + ' are already connected by tree edges, so adding ' + e[0] + '–' + e[1] + ' would make a cycle.');
    if (op.op === 's' && !joined) return no('keep', e[0] + ' and ' + e[1] + ' are not connected by tree edges yet, so ' + e[0] + '–' + e[1] + ' does not make a cycle: it belongs in the tree.');
    return null;
  }
  // lazy Prim
  var anyMarked = s.marked.some(Boolean);
  if (op.op === 'm') {
    if (anyMarked) return no('start', 'The tree has already started. It grows only by taking edges off the priority queue.');
    if (!(i >= 0 && i < G.n)) return no('other', 'No such vertex.');
    if (start != null && i !== start) return no('start', 'This tree starts at ' + start + '.');
    return null;
  }
  if (!anyMarked) return no('start', 'Start by choosing the vertex the tree grows from' + (start != null ? ' (' + start + ')' : '') + '.');
  if (!(i >= 0 && i < E)) return no('other', 'No such edge.');
  var ed = G.edges[i], L = s.last;
  if (op.op === 'q') {
    if (s.pq.indexOf(i) >= 0) return no('queue', eName(G, i) + ' is already on the priority queue.');
    if (s.queued[i]) return no('queue', eName(G, i) + ' has already been taken off the queue.');
    if (ed[0] !== L && ed[1] !== L) return no('queue', 'Only edges of ' + L + ', the vertex just added to the tree, go onto the queue now.');
    if (s.marked[other(ed, L)]) return no('queue', 'Both ends of ' + ed[0] + '–' + ed[1] + ' are already in the tree, so it does not go on the queue.');
    return null;
  }
  var pend = pending(G, s);
  if (pend.length) return no('early', L + ' still has an edge to a vertex outside the tree that is not on the queue. Queue all of ' + L + '\'s edges first.');
  if (s.pq.indexOf(i) < 0) return no('other', eName(G, i) + ' is not on the priority queue.');
  if (ed[2] > minPQ(G, s)) return no('min', eName(G, i) + ' is not the smallest edge on the queue.');
  var both = s.marked[ed[0]] && s.marked[ed[1]];
  if (op.op === 'a' && both) return no('cycle', 'Both ' + ed[0] + ' and ' + ed[1] + ' are already in the tree, so this edge is obsolete: adding it would make a cycle.');
  if (op.op === 's' && !both) return no('keep', (s.marked[ed[0]] ? ed[1] : ed[0]) + ' is not in the tree yet, so ' + ed[0] + '–' + ed[1] + ' is not obsolete: it is the lightest edge leaving the tree.');
  return null;
}
function whyNot(G, s, op, start) { var j = judge(G, s, op, start); return j ? j.m : null; }
function apply(G, s, op) {
  var t = clone(s), i = op.v;
  if (op.op === 'r') return emptyState(G, s.alg);
  if (op.op === 'o') t.sorted = true;
  else if (op.op === 'm') { t.marked[i] = true; t.last = i; }
  else if (op.op === 'q') { t.pq.push(i); t.queued[i] = true; }
  else if (op.op === 'a' || op.op === 's') {
    t.considered[i] = true;
    var k = t.pq.indexOf(i); if (k >= 0) t.pq.splice(k, 1);
    if (op.op === 'a') {
      t.inTree[i] = true; t.tree.push(i);
      if (t.alg === 'p') { var e = G.edges[i], nv = t.marked[e[0]] ? e[1] : e[0]; t.marked[nv] = true; t.last = nv; }
      t.done = t.tree.length === G.n - 1;
    } else t.skipped.push(i);
  }
  return t;
}
/* states[k] = board after the first k moves; why[k-1] = {c, m} for a refused
   move (or null); undoable[k] = whether an undo is possible after move k   */
function replay(G, alg, ops, start) {
  var states = [emptyState(G, alg)], why = [], undoable = [false], stack = [];
  ops.forEach(function (op) {
    var cur = states[states.length - 1], w = null;
    if (op.op === 'e' && !op.x) { states.push(cur); why.push(null); undoable.push(stack.length > 0); return; }
    if (op.op === 'u') { if (stack.length) states.push(stack.pop()); else { w = { c: 'other', m: 'Nothing to undo.' }; states.push(cur); } }
    else if (op.x) { w = judge(G, cur, op, start) || { c: 'other', m: 'Refused.' }; states.push(cur); }
    else {
      w = judge(G, cur, op, start);
      if (w) { op.forged = true; states.push(cur); }          // only a hand-edited link gets here
      else { stack.push(cur); states.push(apply(G, cur, op)); }
    }
    why.push(w); undoable.push(stack.length > 0);
  });
  return { states: states, why: why, undoable: undoable };
}
function encodeOps(ops) {
  return ops.map(function (o) { return o.dt + (o.x ? 'x' : '') + o.op + (o.v != null && o.v >= 0 ? o.v : ''); }).join('_');
}
function decodeOps(str) {
  if (!str) return [];
  return String(str).split('_').map(function (tok) {
    var m = /^(\d+)(x?)([omqasrue])(\d*)$/.exec(tok); if (!m) return null;
    var o = { dt: +m[1], op: m[3] };
    if (m[2]) o.x = true;
    if (m[4] !== '') o.v = +m[4];
    return o;
  }).filter(Boolean);
}
function describe(G, o) {
  return o.op === 'o' ? 'Sort the edges by weight'
    : o.op === 'm' ? 'Start the tree at ' + o.v
    : o.op === 'q' ? 'Queue ' + eName(G, o.v)
    : o.op === 'a' ? 'Add ' + eName(G, o.v) + ' to the tree'
    : o.op === 's' ? 'Skip ' + eName(G, o.v)
    : o.op === 'r' ? 'Start over' : o.op === 'e' ? 'End test' : 'Undo';
}

/* ================= demo: a correct run =================
   Kruskal: edges by weight (ties by edge number). Prim: start at st (or 0),
   queue each new vertex's edges in order of the far end, take the smallest
   (ties: the one queued first).                                            */
function demoRun(G, alg, start) {
  var ops = [];
  function add(op) { op.dt = 2; ops.push(op); }
  var s = emptyState(G, alg);
  function go(op) { add(op); s = apply(G, s, op); }
  if (alg === 'k') {
    go({ op: 'o' });
    var ord = G.edges.map(function (_, i) { return i; }).sort(function (a, b) { return G.edges[a][2] - G.edges[b][2] || a - b; });
    for (var k = 0; k < ord.length && !s.done; k++) { var F = forest(G, s), e = G.edges[ord[k]]; go({ op: F[e[0]] === F[e[1]] ? 's' : 'a', v: ord[k] }); }
    return ops;
  }
  go({ op: 'm', v: start != null ? start : 0 });
  var guard = 0;
  while (!s.done && guard++ < 1000) {
    var p = pending(G, s);
    if (p.length) { go({ op: 'q', v: p[0] }); continue; }
    if (!s.pq.length) break;
    var m = minPQ(G, s), i = s.pq.filter(function (x) { return G.edges[x][2] === m; })[0], ed = G.edges[i];
    go({ op: s.marked[ed[0]] && s.marked[ed[1]] ? 's' : 'a', v: i });
  }
  return ops;
}
var DEMO_FIELDS = ['demo', 'alg', 's', 'n', 'g', 'st'];
var DEMO_SEALER = D.makeSealer([70, 88, 95, 87, 79, 78, 70, 68, 87, 99, 64, 24, 81, 6, 18, 95, 125, 74].map(function (c) { return String.fromCharCode(c ^ 0x2b); }).join(''), DEMO_FIELDS);
function demoLink(base, q) {
  var d = { demo: '1', alg: algOf(q), s: q.s, n: q.n, g: q.g, st: q.st };
  var parts = []; DEMO_FIELDS.forEach(function (k) { if (d[k] !== undefined && d[k] !== null && d[k] !== '') parts.push(k + '=' + D.enc(d[k])); });
  return base + '#' + parts.join('&') + '&dz=' + DEMO_SEALER.seal(d);
}
function demoOk(q) {
  if (q.lock || q.per) return false;                           // never an exam graph
  if (!q.g && /^[a-z0-9]{6}$/.test(q.s || '')) return true;    // practice seed
  var d = {}; DEMO_FIELDS.forEach(function (k) { d[k] = q[k]; });
  return q.dz === DEMO_SEALER.seal(d);
}

/* ================= links =================
   #alg=k|p&s=<seed>&n=<vertices>[&g=<edges>][&st=<start>][&lock=1][&per=1]
    [&r=..][&t0=..][&name=..][&p=1][&at=..][&a=<moves>][&z=<seal>]          */
/* test=1: a self-test on a practice graph (Test me): no Check, answers or
   hints until the tree is finished or the student presses End test. It is
   not part of SEAL_FIELDS (that would break every seal already issued);
   instead a test link is sealed with a second key, so adding or removing
   test=1 by hand breaks the seal.                                          */
var SEAL_FIELDS = ['v', 'alg', 's', 'n', 'g', 'st', 'lock', 'per', 'r', 't0', 'name', 'p', 'at', 'a'];
var FIELDS = ['v', 'alg', 's', 'n', 'g', 'st', 'test', 'lock', 'per', 'r', 't0', 'name', 'p', 'at', 'a'];   // order in the link
var SEAL_KEY = [70, 88, 95, 87, 79, 68, 65, 68, 87, 92, 19, 121, 93, 6, 25, 90, 103, 91].map(function (c) { return String.fromCharCode(c ^ 0x2b); }).join('');
var SEALER = D.makeSealer(SEAL_KEY, SEAL_FIELDS), TEST_SEALER = D.makeSealer(SEAL_KEY + '|test', SEAL_FIELDS);
function seal(q) { return (q.test === '1' ? TEST_SEALER : SEALER).seal(q); }
function sealOk(q) { return !q.a && !q.p ? true : q.z === seal(q); }
function clampN(n) { return Math.max(4, Math.min(12, parseInt(n, 10) || 8)); }
function algOf(q) { return q.alg === 'p' ? 'p' : 'k'; }
function graphOf(q) {
  if (q.g) return parseGraph(q.g, q.n);
  return generate(D.graphSeedOf(q), clampN(q.n));
}
function startOf(q, G) { if (algOf(q) !== 'p') return null; var v = parseInt(q.st, 10); return v >= 0 && v < G.n ? v : null; }
var ALG_TEXT = { k: 'Kruskal', p: 'Prim (lazy)' };

/* ================= grading =================
   Every move the board accepts is a correct step, so a finished run is
   always a minimum spanning tree. The score is how far the student got
   (tree edges placed out of V − 1); the refused moves, by kind, show how
   they got there.                                                          */
function analyze(link) {
  var q = D.readHash(link), G = graphOf(q), alg = algOf(q), start = startOf(q, G);
  var T = mst(G), ops = decodeOps(q.a), R = replay(G, alg, ops, start), S = R.states, fin = S[S.length - 1];
  var times = [0]; ops.forEach(function (o, i) { times.push(times[i] + o.dt); });
  var cats = { min: 0, cycle: 0, keep: 0, queue: 0, early: 0, start: 0, other: 0 }, refused = 0, forged = 0, undos = 0, restarts = 0;
  var testEndAt = null; ops.forEach(function (o, i) { if (o.op === 'e' && !o.x && testEndAt === null) testEndAt = times[i + 1]; });
  var waits = { a: [], s: [], q: [] }, sortAt = null, sortedFirst = false, decided = false;
  ops.forEach(function (o, i) {
    if (o.forged) { forged++; return; }
    if (o.x) { refused++; cats[(R.why[i] && R.why[i].c) || 'other']++; return; }
    if (o.op === 'o' && sortAt === null) { sortAt = times[i + 1]; sortedFirst = !decided; }
    if (o.op === 'a' || o.op === 's') decided = true;
    if (o.op === 'u') { undos++; return; }
    if (o.op === 'r') { restarts++; return; }
    if (waits[o.op]) waits[o.op].push(o.dt);
  });
  function mean(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
  var weight = fin.tree.reduce(function (t, i) { return t + G.edges[i][2]; }, 0);
  var seconds = times[times.length - 1];
  return {
    q: q, G: G, alg: alg, start: start, T: T, ops: ops, R: R, final: fin, times: times,
    sealOk: sealOk(q), forged: forged, test: q.test === '1', testEndAt: testEndAt,
    placed: fin.tree.length, need: G.n - 1, weight: weight, optWeight: T.weight,
    done: fin.done, perfect: fin.done && !forged,
    refused: refused, cats: cats, sortAt: sortAt, sortedFirst: sortedFirst, undos: undos, restarts: restarts, skips: fin.skipped.length,
    seconds: seconds, meanAddWait: mean(waits.a), meanSkipWait: mean(waits.s), meanQueueWait: mean(waits.q),
    submitted: D.toDate(q.at), started: D.toDate(q.t0),
    total_s: q.t0 && q.at ? Math.max(0, Math.round((parseInt(q.at, 36) - parseInt(q.t0, 36)) / 1000)) : null
  };
}
var CAT_TEXT = { min: 'not the lightest', cycle: 'added a cycle edge', keep: 'skipped a tree edge', queue: 'wrong queue push', early: 'dequeued too early', start: 'start vertex', other: 'other' };

root.MST = { generate: generate, parseGraph: parseGraph, graphOf: graphOf, startOf: startOf, algOf: algOf, clampN: clampN, ALG_TEXT: ALG_TEXT,
  mst: mst, connected: connected, other: other, eName: eName, forest: forest, pending: pending, minLeft: minLeft, minPQ: minPQ,
  emptyState: emptyState, judge: judge, whyNot: whyNot, apply: apply, replay: replay,
  encodeOps: encodeOps, decodeOps: decodeOps, describe: describe,
  FIELDS: FIELDS, seal: seal, sealOk: sealOk, analyze: analyze, CAT_TEXT: CAT_TEXT,
  demoRun: demoRun, demoLink: demoLink, demoOk: demoOk, W: W, H: H };
})(typeof window !== 'undefined' ? window : global);
