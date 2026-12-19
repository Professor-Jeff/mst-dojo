# MST Dojo

An in-browser practice board for COMP 220. Students build a **minimum
spanning tree** of a weighted graph by **carrying out Kruskal's algorithm or
lazy Prim's algorithm by hand**. The page simulates the algorithm alongside
them and refuses illegal moves, so any valid tie-break is accepted.
**Submit** produces one link that records the graph and every step (including
refused moves) with timing; opening it plays the work back.

Same conventions as the KS Dojo (`Professor-Jeff/ks-dojo`) and the SCC
explorer: state in the URL hash, sealed links, exam/per-student modes, saved
work in Canvas iframes, demo links, instructor key, batch grader with a Canvas
bookmarklet.

**Live:** https://professor-jeff.github.io/mst-dojo/ · grader: `grade.html`, kept locally (not published); open the file in a browser

## The board

- **Graph** (left): undirected, weighted, drawn without crossings. Tree edges
  are thick green, queued edges (Prim) orange, skipped edges dashed grey.
  Vertices can be dragged to untangle the picture.
- **Middle**: *Edges left* (Kruskal, listed by endpoints, **not** by weight:
  finding the lightest is the student's job) or the *Priority queue* (Prim,
  in the order edges were queued).
- **Right**: the tree (edges in the order added, running total weight) and
  the *Skipped* bin.
- Click an edge (picture or chip) to select it, then **Add to tree** or
  **Skip**; or drag it straight to the tree / Skipped. In Prim, clicking (or
  dragging to the queue) an edge that is not on the queue pushes it.

### Move rules (judged on the board as it stands, never against a key)

**Kruskal**
- sort (optional): a small ⇅ button (tooltip "Sort") at the top of *Edges
  left* re-lists them by weight. Nothing on the page tells students to press
  it, like the KS Dojo's reverse-edges button: sorting first is part of the
  algorithm, and when (or whether) they pressed it is logged and reported
  (playback *Sorted* row, grader *Sorted* column: first / late / never).
  Undo and Start over unsort;
- add / skip `e`: `e` has the lowest weight among edges not yet considered
  (ties: any of them);
- add: its ends are not yet joined by tree edges; skip: they are (cycle).

**Lazy Prim** (Sedgewick's `LazyPrimMST`)
- start: any vertex, or `st` if the link gives one;
- queue `e`: `e` is an edge of the vertex that just joined the tree, its other
  end is outside the tree, and it is not already queued;
- take `e` off the queue (add or skip): every such edge has been queued first,
  and `e` is a smallest edge on the queue;
- add: one end is outside the tree (that vertex joins); skip: both ends are
  already in the tree (obsolete).

Both stop automatically at V − 1 tree edges. Refused moves bounce with a
one-line reason and are **logged** with a category (not the lightest, cycle
edge added, tree edge skipped, wrong queue push, dequeued too early, start
vertex). Undo and Start over are allowed and logged.

A running **Refused moves** count sits under the Skipped bin while working
(practice, Test me and exam), with a line saying refusals stay in the record
and can cost points on an exam.

No component colouring on the board: seeing whether an edge closes a cycle
(Kruskal) is part of what is tested. Practice graphs offer a **Color the
trees** (Kruskal forest) / **Show the cut** (Prim crossing edges) view.

## Answers and grading

Every move the board accepts is a correct step, so a finished run is always a
minimum spanning tree. The evidence is in *how* the student got there:

- **Score**: tree edges placed / (V − 1) (or all-or-nothing), optionally minus
  a deduction per refused move with a cap (grader settings).
- **Playback summary**: algorithm, result and weight (minimum shown with the
  key), time, refused moves by kind, undos, start-overs, average pause before
  an add / a skip / a queue push.
- **Watermark**: playback draws the student's name and submit date faintly
  across the graph, so screenshots of a playback carry whose work it is.

Check / Show answer / the hint view / demo links: practice seeds only, unless
the instructor key is entered (footer link; same key and `scc_key` slot as the
other toys on professor-jeff.github.io).

## Test me (self-test)

Practice pages have a **Test me** button: a fresh random graph with
`test=1`. Until the tree is finished or the student presses **End test**,
the page behaves like an exam: no Check, Show answer, hint views, demo links
or 💡 hints, and refused moves get only the plain message. Then a **test
report** shows the exam-style score (tree edges placed out of V − 1), the
weight against the minimum, refused moves by kind, whether and when they
sorted (Kruskal), undos and time; the hints come back for a review run.
End test is logged (`e`) and cannot be undone.

Exam protection does not depend on hiding this: answers are offered only for
practice seeds (six lowercase letters/digits) or with the key, and exam
seeds like `F26-MST-1` never qualify. **Never use a six-character lowercase
seed for an exam**: deleting `lock=1` would turn it into a practice graph.
A Test me link submitted as an exam answer is flagged red in the grader
(*not exam*, *self-test*). `test=1` is sealed with its own key, so adding or
removing it by hand breaks the seal, and older links keep their seals.

## Links

| Purpose | Link |
| --- | --- |
| Practice (random graph; Check and Show answer available) | `…/mst-dojo/` |
| Exam, same graph for everyone, Kruskal | `…/#alg=k&s=F26-MST-1&n=8&lock=1` |
| Exam, a different graph per student, Prim from 0 | `…/#alg=p&s=F26-MST-2&n=8&st=0&lock=1&per=1` |
| Instructor-written graph | `…/#alg=k&g=0-1-4.1-2-7.0-2-5.2-3-1&lock=1&s=F26-MST-EX` |
| Demo (practice seed) | `…/#demo=1&alg=p&s=abcdef&n=8` |

Parameters: `v` version (1), `alg` `k` Kruskal / `p` lazy Prim, `s` seed, `n`
vertices (4–12; picker 5–12), `g` explicit edges `u-v-w` joined by `.`, `st`
Prim start vertex, `lock=1` exam, `per=1` per-student graph (random code `r`),
`test=1` self-test, `t0` start time, `name`, `a` step log, `p=1` playback, `at` submit time, `z`
seal; demo links carry `dz`.

**Step log** (`a`): `<seconds since previous>[x]<op><payload>` joined by `_`.
Ops: `e` end self-test, `o` Kruskal sort, `m v` Prim start, `q e` queue edge, `a e` add edge, `s e` skip edge, `r`
start over, `u` undo; `x` marks a refused move. Edge numbers index the edge
list sorted by (smaller end, larger end).

Seeded graphs: vertices on a jittered grid, the Euclidean MST first (keeps it
connected), then more short non-crossing edges to about 1.6 n; weights are
distinct integers independent of length, so the MST is unique. Instructor
graphs may have ties; any valid tie-break is accepted.

## Files

- `index.html`: the exercise, playback and demo.
- `mst-core.js`: generator, move rules (`judge`), replay, encoding, seals,
  demo runs, `analyze()` shared by playback and grader.
- `dojo-core.js`: copied unchanged from the KS Dojo.
- `grade.html` (local only, not in this repository): batch grader (key required): Student Analysis CSV or pasted
  links → score, refused moves by kind, algorithm, weight, time, flags
  (edited, impossible moves, not exam, code/variant/name mismatch, wrong
  algorithm, duplicate link/graph/steps, fast, no slips, late) and CSV.
  **MST → Canvas** bookmarklet posts scores, same mechanism as KS.

## Deploying

Public repo `Professor-Jeff/mst-dojo`, Pages from `main` /: edit locally,
commit, push to `main`; Pages redeploys within about a minute. Changing `mst-core.js` or `dojo-core.js`
can change how submitted links replay or seal: keep rules, encoding and seal
stable, or bump `v`.
