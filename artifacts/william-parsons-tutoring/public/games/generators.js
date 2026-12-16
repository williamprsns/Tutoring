// Question makers for the lesson games. Each returns { q, answer, options? , tip }.
// answer is a string; for number answers the game accepts any equal number (e.g. "2" and "2.0").
(function () {
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];
  const shuffle = (xs) => xs.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };
  const primeFactors = (n) => { const f = []; let m = n; for (let p = 2; m > 1; p++) while (m % p === 0) { f.push(p); m /= p; } return f; };
  /** The quickest reason a number isn't prime, in his words. */
  const shortWhy = (n) => n % 2 === 0 ? "even, so ÷ 2" : n % 5 === 0 ? "ends in 5, so ÷ 5"
    : String(n).split("").reduce((a, d) => a + +d, 0) % 3 === 0 ? `digits add to ${String(n).split("").reduce((a, d) => a + +d, 0)}, so ÷ 3`
      : n % 7 === 0 ? `${n} = 7 × ${n / 7}` : isPrime(n) ? "prime" : `÷ ${primeFactors(n)[0]}`;
  const primeWhy = (n) => {
    const s = String(n).split("").reduce((a, d) => a + +d, 0);
    const parts = [`Not even, and doesn't end in 0 or 5, so 2 and 5 don't go in.`, `Digits add to ${s}: ${s % 3 === 0 ? `that's in the 3 times table, so 3 goes in. <b>Not prime</b> (${n} = 3 × ${n / 3}).` : "not a multiple of 3, so 3 doesn't go in."}`];
    if (s % 3 !== 0) parts.push(n % 7 === 0 ? `7 × ${n / 7} = ${n}, so 7 goes in. <b>Not prime.</b>` : `7 doesn't go in either (7 × ${Math.floor(n / 7)} = ${7 * Math.floor(n / 7)}). You only need to test primes up to 7 for numbers under 100, so <b>${n} is prime</b>.`);
    return parts.join(" ");
  };
  /** Factor tree steps: split off the smallest prime each time. */
  const treeSteps = (n) => { const out = []; let m = n; while (!isPrime(m)) { const p = primeFactors(m)[0]; out.push({ from: m, p, rest: m / p }); m = m / p; } return out; };
  /** A factor tree picture: primes circled in green down the left, the rest carrying on down the right. hideRest hides one number. */
  const treeSvg = (n, hideRest = -1) => {
    const steps = treeSteps(n); const H = 46 * steps.length + 50, W = 60 + 44 * steps.length + 70;
    let g = "", x = 40, y = 24;
    const node = (cx, cy, txt, prime) => `<circle cx="${cx}" cy="${cy}" r="16" fill="${prime ? "#dcfce7" : "#fff"}" stroke="${prime ? "#15803d" : "#2f4a6b"}" stroke-width="2.5"/><text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="14" font-weight="bold">${txt}</text>`;
    g += node(x, y, n, false);
    steps.forEach((st, i) => {
      const ly = y + 46, lx = x - 22, rx = x + 44;
      g += `<line x1="${x}" y1="${y + 16}" x2="${lx}" y2="${ly - 16}" stroke="#2f4a6b" stroke-width="2"/><line x1="${x}" y1="${y + 16}" x2="${rx}" y2="${ly - 16}" stroke="#2f4a6b" stroke-width="2"/>`;
      g += node(lx, ly, st.p, true) + node(rx, ly, i === hideRest ? "?" : st.rest, i !== hideRest && isPrime(st.rest));
      x = rx; y = ly;
    });
    return svgWrap(g, `0 0 ${Math.max(W, 160)} ${H}`, `factor tree of ${n}`).replace("max-height:170px", `max-height:${Math.min(60 * steps.length + 60, 300)}px`);
  };

  const choice = (q, answer, wrong, tip) => ({ q, answer: String(answer), options: shuffle([String(answer), ...wrong.map(String)]).slice(0, 4), tip });
  const uniq = (ans, ws) => [...new Set(ws.map(String))].filter((w) => w !== String(ans)).slice(0, 3);
  const fmt1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;


  // ---------- Pictures for shape questions (ZiChen learns visually) ----------
  const STROKE = 'fill="#e0f2fe" stroke="#2f4a6b" stroke-width="2.5" stroke-linejoin="round"';
  const svgWrap = (inner, vb = "0 0 220 150", label = "diagram") => `<svg viewBox="${vb}" width="100%" style="max-height:170px" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg" font-family="Arial" font-size="13" fill="#1f2937">${inner}</svg>`;
  const pts = (ps) => ps.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");
  const tick = (a, b, n) => { // n small marks across the middle of side a-b, for "equal sides"
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, px = -uy * 6, py = ux * 6;
    let out = ""; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 5; out += `<line x1="${mx + ux * o - px}" y1="${my + uy * o - py}" x2="${mx + ux * o + px}" y2="${my + uy * o + py}" stroke="#b91c1c" stroke-width="2"/>`; } return out;
  };
  const polySvg = (n, irregular = false) => {
    const ps = Array.from({ length: n }, (_, i) => { const t = -Math.PI / 2 + (i * 2 * Math.PI) / n, rad = irregular ? 40 + ((i * 37) % 25) : 58; return [110 + rad * Math.cos(t), 75 + rad * Math.sin(t)]; });
    return svgWrap(`<polygon points="${pts(ps)}" ${STROKE}/>`, "0 0 220 150", `a shape with ${n} sides`);
  };
  const triSvg = (type) => {
    const T = { equilateral: [[60, 130], [160, 130], [110, 43.4]], isosceles: [[75, 130], [145, 130], [110, 25]], scalene: [[40, 130], [180, 130], [80, 50]], "right-angled": [[60, 130], [170, 130], [60, 40]] }[type];
    const [a, b, c] = T; let marks = "";
    if (type === "equilateral") marks = tick(a, b, 1) + tick(b, c, 1) + tick(c, a, 1);
    if (type === "isosceles") marks = tick(b, c, 1) + tick(c, a, 1);
    if (type === "right-angled") marks = `<polyline points="60,116 74,116 74,130" fill="none" stroke="#b91c1c" stroke-width="2"/>`;
    return svgWrap(`<polygon points="${pts(T)}" ${STROKE}/>${marks}`, "0 0 220 150", `a ${type} triangle`);
  };
  const angleSvg = (A, B) => { // base 150 long; angles A (left) and B (right) in degrees; apex found by intersection
    const a = (A * Math.PI) / 180, b = (B * Math.PI) / 180, base = 150, t = (base * Math.sin(b)) / Math.sin(a + b);
    const P = [0, 0], Q = [base, 0], R = [t * Math.cos(a), -t * Math.sin(a)];
    const xs = [P[0], Q[0], R[0]], ys = [P[1], Q[1], R[1]], minX = Math.min(...xs) - 30, maxX = Math.max(...xs) + 30, minY = Math.min(...ys) - 25, maxY = 25;
    return svgWrap(`<polygon points="${pts([P, Q, R])}" ${STROKE}/><text x="${P[0] + Math.cos(a / 2) * 42}" y="${-Math.sin(a / 2) * 42 + 5}" text-anchor="middle">${A}°</text><text x="${Q[0] - Math.cos(b / 2) * 42}" y="${-Math.sin(b / 2) * 42 + 5}" text-anchor="middle">${B}°</text><text x="${R[0] - 5}" y="${R[1] + 22}" font-weight="bold" fill="#b91c1c">?</text>`,
      `${minX} ${minY} ${maxX - minX} ${maxY - minY}`, `triangle with angles ${A} and ${B} degrees`);
  };
  const rectSvg = (l, w, unit) => { const s = Math.min(160 / l, 100 / w), W = l * s, H = w * s, x = (220 - W) / 2, y = (150 - H) / 2;
    return svgWrap(`<rect x="${x}" y="${y}" width="${W}" height="${H}" ${STROKE}/><text x="110" y="${y - 6}" text-anchor="middle">${l} ${unit}</text><text x="${x + W + 6}" y="${y + H / 2 + 4}">${w} ${unit}</text>`, "0 0 220 150", `rectangle ${l} by ${w}`); };
  const lSvg = (a, b, c, d) => { const s = Math.min(150 / a, 110 / b), x0 = 30, y0 = 20, W = a * s, H = b * s, cw = c * s, dh = d * s;
    const ps = [[x0, y0], [x0 + W - cw, y0], [x0 + W - cw, y0 + dh], [x0 + W, y0 + dh], [x0 + W, y0 + H], [x0, y0 + H]];
    return svgWrap(`<rect x="${x0 + W - cw}" y="${y0}" width="${cw}" height="${dh}" fill="none" stroke="#9ca3af" stroke-dasharray="4 3"/><polygon points="${pts(ps)}" ${STROKE}/>
      <text x="${x0 + W / 2}" y="${y0 + H + 16}" text-anchor="middle">${a}</text><text x="${x0 - 8}" y="${y0 + H / 2}" text-anchor="end">${b}</text>
      <text x="${x0 + W - cw / 2}" y="${y0 + dh / 2 + 4}" text-anchor="middle" fill="#6b7280">${c}×${d}</text>`, "0 0 220 160", `L-shape ${a} by ${b} with a ${c} by ${d} corner cut out`); };
  const namedShapeSvg = (name) => {
    if (name === "a square") return svgWrap(`<rect x="60" y="25" width="100" height="100" ${STROKE}/>`);
    if (name === "a rectangle that isn't a square") return svgWrap(`<rect x="25" y="40" width="170" height="70" ${STROKE}/>`);
    if (name === "an equilateral triangle") return triSvg("equilateral");
    if (name === "a kite") return svgWrap(`<polygon points="110,15 150,60 110,140 70,60" ${STROKE}/>`);
    return polySvg(8);
  };

  const G = {
    // Lesson 1: swimming splits and number sense
    splitsAdd() { const a = r(300, 420) / 10, b = r(300, 420) / 10; return { q: `Two 50 m lengths took ${fmt1(a)} s and ${fmt1(b)} s. Total time in seconds?`, answer: fmt1(a + b), tip: "Add the whole seconds, then the tenths." }; },
    splitsMinSec() { const s = r(61, 299); return choice(`${s} seconds is how many minutes and seconds?`, mmss(s), uniq(mmss(s), [mmss(s + 10), mmss(s - 10), `${Math.floor(s / 60)}:${String((s % 60) + 1).padStart(2, "0")}`, `${Math.floor(s / 100)}:${String(s % 100).padStart(2, "0")}`]), "60 seconds make a minute, not 100."); },
    splitsAverage() { const avg = r(30, 45); const d = [r(-3, 3), r(-3, 3), r(-3, 3)]; const laps = [avg + d[0], avg + d[1], avg + d[2], avg - d[0] - d[1] - d[2]]; return { q: `Four lap times: ${laps.join(" s, ")} s. What is the mean lap time in seconds?`, answer: String(avg), tip: "Add them all, then divide by 4." }; },
    splitsSpeed() { const t = pick([20, 25, 40, 50, 100]); const d = pick([50, 100, 200]); const v = d / t; if (!Number.isInteger(v * 10)) return G.splitsSpeed(); return { q: `A swimmer covers ${d} m in ${t} s. Speed in metres per second?`, answer: String(v), tip: "Speed = distance ÷ time." }; },
    rounding() { const n = r(1001, 98999); const to = pick([10, 100, 1000]); const ans = Math.round(n / to) * to; return { q: `Round ${n.toLocaleString("en-GB")} to the nearest ${to.toLocaleString("en-GB")}.`, answer: String(ans), tip: "Look at the digit to the right: 5 or more rounds up." }; },

    mentalAddSub() { const a = r(25, 499), b = r(11, 299); return Math.random() < 0.5 ? { q: `${a} + ${b}`, answer: String(a + b), tip: "Add the hundreds, then tens, then ones." } : { q: `${a + b} − ${b}`, answer: String(a), tip: "Count up from the smaller number, or subtract in parts." }; },
    mentalTimes() { const a = r(2, 12), b = r(2, 12); return Math.random() < 0.6 ? { q: `${a} × ${b}`, answer: String(a * b), tip: "Know your tables: split hard ones, e.g. 7 × 8 = 7 × 4 × 2." } : { q: `${a * b} ÷ ${a}`, answer: String(b), tip: "Division is the times table backwards." }; },

    // Lesson 2: shapes and area
    polygonName() { const names = { 3: "triangle", 4: "quadrilateral", 5: "pentagon", 6: "hexagon", 7: "heptagon", 8: "octagon", 9: "nonagon", 10: "decagon" }; const n = r(3, 10); const o = choice(`What is this shape called? (count the sides)`, names[n], uniq(names[n], Object.values(names).filter((x) => x !== names[n]).sort(() => Math.random() - 0.5)), "Penta 5, hexa 6, hepta 7, octa 8, nona 9, deca 10."); o.svg = polySvg(n, Math.random() < 0.4); return o; },
    triangleType() { const t = pick([["three equal sides", "equilateral"], ["exactly two equal sides", "isosceles"], ["no equal sides", "scalene"], ["one angle of exactly 90°", "right-angled"]]); const o = choice(`A triangle with ${t[0]} is…`, t[1], uniq(t[1], ["equilateral", "isosceles", "scalene", "right-angled"]), "Equi = equal; iso = same (two); scalene = none. Red marks show equal sides."); o.svg = triSvg(t[1]); return o; },
    missingAngle() { const a = r(20, 100), b = r(20, 160 - a); return { q: `Two angles of a triangle are ${a}° and ${b}°. What is the third angle?`, answer: String(180 - a - b), tip: "Angles in a triangle add to 180°.", svg: angleSvg(a, b) }; },
    rectArea() { const l = r(3, 15), w = r(2, 12); return { q: `A rectangle is ${l} cm by ${w} cm. Area in cm²?`, answer: String(l * w), tip: "Area = length × width.", svg: rectSvg(l, w, "cm") }; },
    lShapeArea() { const a = r(6, 12), b = r(6, 12), c = r(2, a - 2), d = r(2, b - 2); return { q: `An L-shape is a ${a} × ${b} rectangle with a ${c} × ${d} corner cut out. Area?`, answer: String(a * b - c * d), tip: "Big rectangle minus the missing corner.", svg: lSvg(a, b, c, d) }; },
    perimeter() { const l = r(3, 20), w = r(2, 15); return { q: `Perimeter of a ${l} m by ${w} m rectangle?`, answer: String(2 * (l + w)), tip: "Add all four sides: 2 × (length + width).", svg: rectSvg(l, w, "m") }; },
    regular() { const t = pick([["a square", "regular"], ["a rectangle that isn't a square", "irregular"], ["an equilateral triangle", "regular"], ["a kite", "irregular"], ["a stop-sign octagon", "regular"]]); const o = choice(`Is ${t[0]} a regular or irregular polygon?`, t[1], ["regular", "irregular"].filter((x) => x !== t[1]), "Regular = all sides AND all angles equal."); o.svg = namedShapeSvg(t[0]); return o; },

    // Triangle Trek: names, equal sides and equal angles, and the isosceles "two answers" trap.
    triangleFromAngles() {
      const kind = pick(["isosceles", "isosceles", "scalene", "right-angled", "equilateral"]);
      let a;
      if (kind === "equilateral") a = [60, 60, 60];
      else if (kind === "isosceles") { let x = r(23, 79); if (x === 60) x = 61; a = [x, x, 180 - 2 * x]; }
      else if (kind === "right-angled") { let x = r(17, 73); if (x === 45) x = 46; a = [90, x, 90 - x]; }
      else { let x, y; do { x = r(21, 109); y = r(21, 159 - x); } while (new Set([x, y, 180 - x - y, 90, 60]).size < 5); a = [x, y, 180 - x - y]; }
      const sh = shuffle(a);
      return choice(`A triangle has angles of ${sh[0]}°, ${sh[1]}° and ${sh[2]}°. What type of triangle is it?`, kind, uniq(kind, ["equilateral", "isosceles", "scalene", "right-angled"]),
        "Two equal angles means two equal sides: isosceles. All 60° is equilateral. A 90° angle is right-angled. All different is scalene.");
    },
    isoBase() { let top = r(24, 148); if (top % 2) top++; return { q: `An isosceles triangle has a top angle of ${top}°. The other two angles are equal. What is each of them?`, answer: String((180 - top) / 2), tip: `180 − ${top} = ${180 - top}, shared equally between the two equal angles.`, svg: angleSvg((180 - top) / 2, (180 - top) / 2) }; },
    isoApex() { const b = r(23, 87); return { q: `An isosceles triangle has two equal angles of ${b}°. What is the third angle?`, answer: String(180 - 2 * b), tip: `${b} + ${b} = ${2 * b}, and the three angles make 180°.`, svg: angleSvg(b, b) }; },
    isoTwoWays() {
      let x = 2 * r(16, 44); if (x === 60) x = 62; const odd = pick([true, false]);
      return odd
        ? { q: `An isosceles triangle has an angle of ${x}°. There are two possible triangles. In the one where ${x}° is the ODD angle, what is each of the equal angles?`, answer: String((180 - x) / 2), tip: `Two answers! If ${x}° is the odd one, the others share ${180 - x}°. If it's one of the pair, the odd one is ${180 - 2 * x}°.` }
        : { q: `An isosceles triangle has an angle of ${x}°. There are two possible triangles. In the one where ${x}° is one of the EQUAL PAIR, what is the odd angle?`, answer: String(180 - 2 * x), tip: `Two answers! If ${x}° is one of the pair, ${x} + ${x} = ${2 * x}, so the odd one is ${180 - 2 * x}°. If it's the odd one, each other angle is ${(180 - x) / 2}°.` };
    },
    isoTrap() { const x = r(91, 140); return choice(`An isosceles triangle has an angle of ${x}°. Can ${x}° be one of its two EQUAL angles?`, "no", ["yes"], `${x} + ${x} = ${2 * x}, which is already more than 180°. So ${x}° must be the odd angle, and there's only one answer.`); },

    // Shape Shifter: non-verbal reasoning (sequences of shapes, turns, symmetry, dice, painted cubes, moving stars).
    shapeSeq() {
      const alt = Math.random() < 0.4;
      let seq;
      if (alt) { const a = r(3, 5), up = r(2, 4), down = r(1, up - 1); seq = [a]; for (let i = 1; i < 5; i++) seq.push(seq[i - 1] + (i % 2 ? up : -down)); }
      else { const a = r(3, 5), d0 = r(0, 1); seq = [a]; for (let i = 1; i < 4; i++) seq.push(seq[i - 1] + d0 + i); }
      const nextV = alt ? seq[4] + up_(seq) : seq[3] + (seq[3] - seq[2]) + 1;
      function up_(s) { return s[1] - s[0]; }
      const shown = alt ? seq : seq;
      return { q: `Count the sides: ${shown.join(", ")}, … How many sides does the next shape have?`, answer: String(nextV),
        tip: alt ? "Two jumps take turns: write them under the gaps (+, −, +, −…)." : "The gaps grow by one each time.",
        svg: svgWrap(shown.map((n, i) => { const cx = 30 + i * 52; const ps = Array.from({ length: Math.min(n, 12) }, (_, k) => { const t = -Math.PI / 2 + (k * 2 * Math.PI) / Math.min(n, 12); return [cx + 20 * Math.cos(t), 40 + 20 * Math.sin(t)]; }); return `<polygon points="${pts(ps)}" ${STROKE}/><text x="${cx}" y="80" text-anchor="middle">${n}</text>`; }).join("") + `<text x="${30 + shown.length * 52}" y="48" text-anchor="middle" font-size="26">?</text>`, `0 0 ${60 + shown.length * 52} 90`, "a row of shapes") };
    },
    arrowTurn() {
      const D = ["up", "right", "down", "left"], start = r(0, 3), k = pick([1, 2, 3]), cw = pick([true, false]);
      const end = (start + (cw ? k : -k) + 8) % 4, deg = k * 90;
      const rot = start * 90;
      const svg = svgWrap(`<g transform="rotate(${rot} 110 75)"><line x1="110" y1="125" x2="110" y2="40" stroke="#2f4a6b" stroke-width="7" stroke-linecap="round"/><polygon points="110,22 92,50 128,50" fill="#2f4a6b"/></g>`, "0 0 220 150", `an arrow pointing ${D[start]}`);
      const o = choice(`This arrow is turned ${deg}° ${cw ? "clockwise" : "anticlockwise"}. Which way does it point now?`, D[end], D.filter((x) => x !== D[end]), `${deg}° is ${k} quarter turn${k > 1 ? "s" : ""}. Clockwise goes up → right → down → left.`);
      o.svg = svg; return o;
    },
    symmetryLines() {
      const t = pick([["a square", 4], ["a rectangle (not a square)", 2], ["a rhombus (not a square)", 2], ["a kite", 1], ["an isosceles triangle", 1], ["an equilateral triangle", 3], ["a parallelogram (not a rectangle)", 0], ["a regular pentagon", 5], ["a regular hexagon", 6], ["a regular octagon", 8]]);
      return { q: `How many lines of symmetry does ${t[0]} have?`, answer: String(t[1]), tip: "Fold it in your head: both halves must match exactly. Diagonals only work when all the sides are equal (and a parallelogram never folds onto itself)." };
    },
    diceHidden() {
      if (Math.random() < 0.5) { const top = r(1, 6); return { q: `Opposite faces of a dice add to 7. The top shows ${top}. What's on the bottom?`, answer: String(7 - top), tip: "Opposite faces always make 7." }; }
      const n = r(2, 4), top = r(1, 6);
      return { q: `${n} dice are stacked in a tower on a table. The top face shows ${top}. What do all the faces you can't see, where the dice touch each other and the table, add up to?`, answer: String(7 * n - top), tip: `Every dice hides a top-and-bottom pair (7), except the top dice, which only hides its bottom (7 − ${top}). So ${n} × 7 − ${top}.` };
    },
    paintedCube() {
      const n = r(3, 5), k = pick([3, 2, 1, 0]);
      const ans = k === 3 ? 8 : k === 2 ? 12 * (n - 2) : k === 1 ? 6 * (n - 2) ** 2 : (n - 2) ** 3;
      const where = { 3: "the corners (8 of them)", 2: `the edges, not the corners: ${n - 2} on each of 12 edges`, 1: `the middle of each face: ${n - 2} × ${n - 2} on each of 6 faces`, 0: `the hidden inside: a ${n - 2} × ${n - 2} × ${n - 2} cube` }[k];
      return { q: `A ${n} × ${n} × ${n} cube is painted on the outside, then cut into small cubes. How many small cubes have paint on exactly ${k} face${k === 1 ? "" : "s"}?`, answer: String(ans), tip: `Look at ${where}.` };
    },
    starGrid() {
      const P = ["top left", "top right", "bottom right", "bottom left"], jump = pick([1, 1, 2, 3]), steps = r(3, 23);
      const end = (jump * steps) % 4;
      return choice(`A star starts in the top-left square of a 2 × 2 grid and moves ${jump} square${jump > 1 ? "s" : ""} clockwise each step. Where is it after ${steps} steps?`, P[end], P.filter((x) => x !== P[end]),
        `It moves ${jump * steps} squares altogether. Every 4 squares it's back at the start, so look at the remainder when you divide by 4.`);
    },

    // Letter Leap: letter positions fast (M = 13 is halfway; count back from Z = 26).
    letterPos() {
      const n = pick([r(1, 26), r(14, 26), r(14, 26)]), L = String.fromCharCode(64 + n);
      return { q: `What number is the letter ${L} in the alphabet? (A = 1)`, answer: String(n), tip: n > 13 ? `Count back from Z = 26: ${L} is ${26 - n} before Z, so 26 − ${26 - n} = ${n}. (M = 13 is halfway.)` : `Count on from A = 1, or back from M = 13.` };
    },
    posLetter() {
      const n = r(1, 26), L = String.fromCharCode(64 + n), w = uniq(L, [String.fromCharCode(64 + Math.min(26, n + 1)), String.fromCharCode(64 + Math.max(1, n - 1)), String.fromCharCode(64 + (27 - n)), String.fromCharCode(64 + Math.min(26, n + 2))]);
      return choice(`Which letter is number ${n} in the alphabet?`, L, w, n > 13 ? `Start at Z = 26 and count back ${26 - n}.` : "Start at A = 1, or M = 13, and count.");
    },
    mirrorLetter() {
      const n = r(1, 26), L = String.fromCharCode(64 + n), M = String.fromCharCode(64 + (27 - n));
      return choice(`Write the alphabet backwards, so Z is the 1st letter. Which letter is in ${L}'s place?`, M, uniq(M, [String.fromCharCode(64 + Math.min(26, 28 - n)), String.fromCharCode(64 + Math.max(1, 26 - n)), L, String.fromCharCode(64 + ((n + 12) % 26) + 1)]), `A and Z swap, B and Y swap… The two letters' numbers always add up to 27: ${n} + ${27 - n}.`);
    },
    wordValue() {
      const w = pick(["CAT", "DOG", "SWIM", "GOAL", "BAT", "FISH", "BALL", "KITE", "POOL", "LION"]);
      return { q: `If A = 1, B = 2 … Z = 26, what is ${w} worth? Add the letters.`, answer: String([...w].reduce((t, c) => t + c.charCodeAt(0) - 64, 0)), tip: [...w].map((c) => `${c} = ${c.charCodeAt(0) - 64}`).join(", ") + ". Letters after M: count back from Z = 26." };
    },
    letterJump() {
      const n = r(1, 22), k = r(2, 4), back = Math.random() < 0.4;
      const from = back ? n + k : n, to = back ? n : n + k;
      const A = String.fromCharCode(64 + from), B = String.fromCharCode(64 + to);
      return choice(`Which letter is ${k} places ${back ? "before" : "after"} ${A}?`, B, uniq(B, [String.fromCharCode(64 + (back ? to - 1 : to + 1)), String.fromCharCode(64 + (back ? to + 1 : to - 1)), String.fromCharCode(64 + (back ? from + k > 26 ? 26 : from + k : Math.max(1, from - k)))]), `${A} is ${from}. ${from} ${back ? "−" : "+"} ${k} = ${to}, which is ${B}.`);
    },

    // Separation Station: how to separate mixtures, and transparent / translucent / opaque.
    separateMethod() {
      const m = pick([["sand and water", "filter it"], ["chalk dust and water", "filter it"], ["salt dissolved in water", "evaporate the water"], ["sugar dissolved in water", "evaporate the water"],
        ["iron filings and sand", "use a magnet"], ["steel paperclips and rice", "use a magnet"], ["pebbles and sand", "use a sieve"], ["dried peas and flour", "use a sieve"]]);
      return choice(`How would you get the solid back out of ${m[0]}?`, m[1], ["filter it", "evaporate the water", "use a magnet", "use a sieve"].filter((x) => x !== m[1]),
        { "filter it": "It doesn't dissolve, and the bits are tiny, so a filter paper catches them.", "evaporate the water": "It has dissolved, so it goes straight through a filter. Evaporating the water leaves it behind.", "use a magnet": "Iron and steel are magnetic, so a magnet pulls them out.", "use a sieve": "The bits are much bigger than the rest, so they can't fit through the holes." }[m[1]]);
    },
    ttoMaterial() {
      const m = pick([["clear glass", "transparent"], ["cling film", "transparent"], ["clean water", "transparent"], ["tracing paper", "translucent"], ["frosted glass", "translucent"], ["tissue paper", "translucent"], ["a wooden door", "opaque"], ["cardboard", "opaque"], ["a brick wall", "opaque"], ["aluminium foil", "opaque"]]);
      return choice(`Is ${m[0]} transparent, translucent or opaque?`, m[1], ["transparent", "translucent", "opaque"].filter((x) => x !== m[1]),
        "Transparent: you can see clearly through it. Translucent: some light gets through, but everything looks blurry. Opaque: no light gets through, so it makes a dark shadow.");
    },
    whatsLeft() {
      const m = pick([["You evaporate all the water from salty water. What is left in the dish?", "salt crystals", ["nothing at all", "sand", "sugar water"]],
        ["You pour muddy water through filter paper. What collects in the paper?", "the mud", ["the water", "nothing", "salt"]],
        ["You stir sugar into water until you can't see it. What has the sugar done?", "dissolved", ["melted", "evaporated", "disappeared for good"]],
        ["Which of these dissolves in water?", "salt", ["sand", "chalk", "pebbles"]],
        ["Which of these can a magnet pull out of a mixture?", "iron filings", ["aluminium foil", "sand", "salt"]]]);
      return choice(m[0], m[1], m[2], "Dissolved solids are still there, just in tiny particles. Filters catch big bits; evaporating leaves dissolved solids behind.");
    },

    // Lesson 3: forces
    resultant() { const L = r(10, 90), R = r(10, 90); if (L === R) return { q: `A hockey ball is pushed ${L} N left and ${R} N right. Resultant force in N?`, answer: "0", tip: "Equal and opposite forces are balanced." }; const big = L > R ? "left" : "right"; return { q: `A sledge is pulled ${L} N to the left and ${R} N to the right. What's the resultant force in N (towards the ${big})?`, answer: String(Math.abs(L - R)), tip: "Opposite forces: take the smaller from the bigger." }; },
    weight() { const m = r(1, 60); return { q: `On Earth gravity is about 10 N per kg. Weight of a ${m} kg object in N?`, answer: String(m * 10), tip: "Weight (N) = mass (kg) × 10." }; },
    balanced() { return pick([
      choice("A swimmer glides at a steady speed. The forces on her are…", "balanced", ["unbalanced forwards", "unbalanced backwards"], "Steady speed in a straight line means balanced forces."),
      choice("Which force slows a swimmer down?", "water resistance (drag)", ["gravity", "magnetism", "upthrust"], "Drag pushes against the direction of motion."),
      choice("Why do hockey pitches with water on them make the ball go further?", "less friction", ["more gravity", "more air resistance", "the ball gets lighter"], "Water makes surfaces smoother, so friction falls."),
      choice("What does a streamlined shape reduce?", "drag", ["weight", "mass", "upthrust"], "Streamlined = less water or air resistance."),
      choice("A ball sits still on the ground. Its weight is balanced by…", "the push of the ground", ["friction", "air resistance", "nothing"], "The ground pushes up as hard as gravity pulls down."),
      choice("Forces are measured in…", "newtons", ["kilograms", "metres", "joules"], "Named after Isaac Newton."),
    ]); },

    // Lesson 4: fractions, decimals and percentages
    fractionOf() { const b = pick([2, 3, 4, 5, 6, 8, 10]), a = r(1, b - 1), n = b * r(2, 12); return { q: `What is ${a}/${b} of ${n}?`, answer: String((n / b) * a), tip: "Divide by the bottom, times by the top." }; },
    equivFrac() { const a = r(1, 6), b = r(a + 1, 9), k = r(2, 6); return { q: `${a}/${b} = ?/${b * k}`, answer: String(a * k), tip: "Whatever you do to the bottom, do to the top." }; },
    fdp() { const t = pick([["1/2", "50"], ["1/4", "25"], ["3/4", "75"], ["1/5", "20"], ["2/5", "40"], ["1/10", "10"], ["3/10", "30"], ["1/8", "12.5"]]); return { q: `Write ${t[0]} as a percentage (just the number).`, answer: t[1], tip: "Make the bottom 100, or divide top by bottom and × 100." }; },
    percentOf() { const p = pick([10, 20, 25, 50, 75, 5]), n = pick([40, 60, 80, 120, 200, 360, 440]); return { q: `${p}% of ${n}?`, answer: String((p * n) / 100), tip: "10% is ÷ 10; build the rest from that." }; },
    biggest() { const fs = shuffle([[1, 2], [2, 3], [3, 4], [3, 5], [5, 8], [7, 10], [4, 9]]).slice(0, 4); const best = fs.reduce((x, y) => (x[0] / x[1] >= y[0] / y[1] ? x : y)); const s = (f) => `${f[0]}/${f[1]}`; return choice(`Which is biggest?`, s(best), fs.filter((f) => f !== best).map(s), "Turn them into decimals or a common denominator."); },

    // Lesson 5: factors, multiples and primes
    isPrimeQ() { const n = r(2, 99); return choice(`Is ${n} prime?`, isPrime(n) ? "prime" : "not prime", [isPrime(n) ? "not prime" : "prime"], "A prime has exactly two factors: 1 and itself."); },
    hcf() { const k = pick([2, 3, 4, 5, 6, 8, 9, 12]); const a = k * r(1, 9), b = k * r(1, 9); if (a === b) return G.hcf(); return { q: `Highest common factor of ${a} and ${b}?`, answer: String(gcd(a, b)), tip: "List the factors of the smaller one; find the biggest that also divides the other." }; },
    lcm() { const a = r(2, 12), b = r(2, 12); if (a === b) return G.lcm(); return { q: `Lowest common multiple of ${a} and ${b}?`, answer: String((a * b) / gcd(a, b)), tip: "Count up in the bigger number until the smaller one divides it." }; },
    // Is it prime? The method he needs: only test the primes 2, 3, 5, 7 (for numbers under 100).
    primeCheck() {
      let n; do { n = r(51, 99); } while (n % 2 === 0 || n % 5 === 0);
      return choice(`Is ${n} prime?`, isPrime(n) ? "prime" : "not prime", [isPrime(n) ? "not prime" : "prime"], primeWhy(n));
    },
    countPrimes() {
      const a = pick([20, 30, 40, 50, 60, 70, 80, 90]), b = a + 10;
      const list = []; for (let k = a + 1; k < b; k++) if (isPrime(k)) list.push(k);
      const lines = []; for (let k = a + 1; k < b; k++) lines.push(`${k}: ${isPrime(k) ? "<b>prime</b>" : shortWhy(k)}`);
      return { q: `How many prime numbers are there between ${a} and ${b}?`, answer: String(list.length),
        tip: `Cross out the evens and anything ending in 5 first, then test the rest with 3 (add the digits) and 7.<br>${lines.join("<br>")}<br>So there ${list.length === 1 ? "is 1" : `are ${list.length}`}: ${list.join(", ") || "none"}.` };
    },
    whichDivides() {
      const p = pick([3, 7, 7, 7]); let n; do { n = p * r(7, 33); } while (n > 99 || n % 2 === 0 || n % 5 === 0 || (p === 7 ? n % 3 === 0 : n % 7 === 0));
      return choice(`Which prime number goes into ${n}?`, p, [2, 3, 5, 7].filter((x) => x !== p), `${shortWhy(n)}. You only ever need to test primes: if 9 went in, 3 would too.`);
    },
    factorTree() {
      const n = pick([12, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48, 50, 54, 56, 60, 63, 66, 70, 72, 75, 80, 84, 90, 96]);
      const f = primeFactors(n), right = f.join(" × ");
      const wrong = new Set();
      const split = n / f[0];
      if (!isPrime(split)) wrong.add(`${f[0]} × ${split}`);
      if (f.length > 2) wrong.add(f.slice(1).join(" × "));
      wrong.add([...f, 1].join(" × "));
      if (f.length >= 2) wrong.add([...f.slice(0, -2), f[f.length - 2] * f[f.length - 1]].join(" × "));
      wrong.add([...f.slice(0, -1), f[f.length - 1] + 2].join(" × "));
      return { ...choice(`Write ${n} as a product of prime numbers.`, right, [...wrong].filter((w) => w !== right).slice(0, 3),
        `Split off the smallest prime each time until every branch is prime:<br>${treeSvg(n)}${n} = ${right}`) };
    },
    treeMissing() {
      const n = pick([24, 30, 36, 40, 42, 60, 72, 84, 90]);
      const steps = treeSteps(n); const k = r(0, steps.length - 1); const hide = steps[k].rest;
      return { q: `What number is missing from this factor tree of ${n}?`, svg: treeSvg(n, k), answer: String(hide),
        tip: `${steps[k].from} = ${steps[k].p} × ${steps[k].rest}, so the missing number is ${steps[k].from} ÷ ${steps[k].p} = ${hide}.` };
    },
    nextPrime() { let n = r(10, 90), p = n + 1; while (!isPrime(p)) p++; return { q: `What is the first prime number after ${n}?`, answer: String(p), tip: "Check each number: does 2, 3, 5 or 7 divide it?" }; },
    squareNum() { const n = r(2, 15); return { q: `What is ${n}²?`, answer: String(n * n), tip: "Squared means times itself." }; },

    // Lesson 6: equations that balance
    eqAdd() { const x = r(1, 30), a = r(2, 40); return { q: `x + ${a} = ${x + a}. What is x?`, answer: String(x), tip: "Take the same off both sides." }; },
    eqMul() { const x = r(2, 12), a = r(2, 12); return { q: `${a}x = ${a * x}. What is x?`, answer: String(x), tip: "Divide both sides by the number in front of x." }; },
    eqTwoStep() { const x = r(1, 12), a = r(2, 9), b = r(1, 20); return { q: `${a}x + ${b} = ${a * x + b}. What is x?`, answer: String(x), tip: "Undo the + first, then the ×." }; },
    thinkNumber() { const x = r(2, 20), a = pick([2, 3, 4, 5]), b = r(1, 15); return { q: `I think of a number, multiply by ${a}, then add ${b}. I get ${a * x + b}. What was my number?`, answer: String(x), tip: "Work backwards: subtract, then divide." }; },
    checkSub() { const x = r(2, 9), a = r(2, 6), b = r(1, 10), wrong = x + pick([1, -1, 2]); return choice(`Which value of x makes ${a}x + ${b} = ${a * x + b} true?`, x, uniq(x, [wrong, x + 3, Math.max(0, x - 2)]), "Put each one back in and check both sides balance."); },

    // Lesson 7: patterns and codes
    seqArith() { const a = r(1, 30), d = pick([2, 3, 4, 5, 6, 7, 9, 11, -3, -4]); const s = [0, 1, 2, 3].map((i) => a + 50 * (d < 0 ? 1 : 0) + i * d); return { q: `Next number: ${s.join(", ")}, …`, answer: String(s[3] + d), tip: "Find the difference between neighbours." }; },
    seqGeo() { const a = r(1, 5), k = pick([2, 3]); const s = [0, 1, 2, 3].map((i) => a * k ** i); return { q: `Next number: ${s.join(", ")}, …`, answer: String(s[3] * k), tip: "Each term is multiplied by the same number." }; },
    seqSquares() { const o = r(0, 4); const s = [1, 2, 3, 4].map((i) => (i + o) ** 2); return { q: `Next number: ${s.join(", ")}, …`, answer: String((5 + o) ** 2), tip: "These are square numbers." }; },
    seqFib() { const a = r(1, 4), b = r(a, 6); const s = [a, b]; for (let i = 0; i < 4; i++) s.push(s[s.length - 1] + s[s.length - 2]); return { q: `Next number: ${s.slice(0, 5).join(", ")}, …`, answer: String(s[5]), tip: "Add the two before." }; },
    code() { const k = r(1, 3); const enc = (w) => w.replace(/[A-Z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 65 + k) % 26) + 65)); const w1 = pick(["CAT", "SWIM", "HOCKEY", "PIANO", "BAT"]), w2 = pick(["DOG", "BALL", "GOAL", "POOL", "NOTE"]); return { q: `If ${w1} is written ${enc(w1)}, how is ${w2} written?`, answer: enc(w2), tip: "Each letter moves the same number of places along the alphabet." }; },

    // Lesson 8: sound
    thunder() { const t = r(1, 9); return { q: `Sound travels about 340 m every second. You hear thunder ${t} s after the lightning. How far away is the storm in metres?`, answer: String(t * 340), tip: "Distance = speed × time." }; },
    soundFacts() { return pick([
      choice("A higher frequency vibration sounds…", "higher in pitch", ["louder", "quieter", "lower in pitch"], "Frequency is how many vibrations per second; it sets pitch."),
      choice("A bigger amplitude vibration sounds…", "louder", ["higher", "lower", "faster"], "Amplitude is how big the vibration is; it sets loudness."),
      choice("Sound cannot travel through…", "a vacuum", ["water", "steel", "air"], "Sound needs particles to pass the vibration along."),
      choice("On a guitar or violin, a shorter string gives a…", "higher note", ["lower note", "louder note", "quieter note"], "Shorter string, faster vibration, higher pitch."),
      choice("Opening more holes on a clarinet makes the air column shorter, so the note is…", "higher", ["lower", "louder", "the same"], "Shorter air column, higher pitch."),
      choice("Sound travels fastest through…", "solids", ["liquids", "gases", "a vacuum"], "Particles are closest together in solids."),
      choice("Frequency is measured in…", "hertz (Hz)", ["decibels", "newtons", "metres"], "Hertz = vibrations per second. Loudness is decibels."),
    ]); },
    frequency() { const f = pick([110, 220, 440, 880]); return choice(`A note one octave above ${f} Hz has a frequency of…`, `${f * 2} Hz`, [`${f / 2} Hz`, `${f + 12} Hz`, `${f * 4} Hz`], "Going up an octave doubles the frequency."); },

    // Lesson 9: ratio and proportion
    shareRatio() { const a = r(1, 5), b = r(1, 5), k = r(2, 12); if (a === b) return G.shareRatio(); return { q: `Share ${(a + b) * k} sweets in the ratio ${a}:${b}. How many in the bigger share?`, answer: String(Math.max(a, b) * k), tip: "Add the parts, find one part, then multiply." }; },
    simplifyRatio() { const a = r(1, 6), b = r(1, 6), k = r(2, 8); if (gcd(a, b) !== 1 || a === b) return G.simplifyRatio(); return choice(`Simplify ${a * k}:${b * k}`, `${a}:${b}`, [`${a * 2}:${b * 2}`, `${b}:${a}`, `${a + 1}:${b + 1}`], "Divide both sides by the highest common factor."); },
    recipe() { const per = pick([2, 4]), want = per === 2 ? pick([4, 6, 8]) : pick([2, 6, 8, 12]); const g = per * r(10, 50); return { q: `A recipe for ${per} people uses ${g} g of flour. How much for ${want} people, in grams?`, answer: String((g / per) * want), tip: "Find the amount for 1 person first." }; },
    bestBuy() { const p1 = r(2, 6) * 50, q1 = pick([2, 4, 5]), q2 = q1 * 2, p2 = p1 * 2 + pick([-40, -20, 20, 40]); const u1 = p1 / q1, u2 = p2 / q2; if (u1 === u2) return G.bestBuy(); return choice(`${q1} cans cost ${p1}p and ${q2} cans cost ${p2}p. Which is better value?`, u1 < u2 ? `${q1} cans` : `${q2} cans`, [u1 < u2 ? `${q2} cans` : `${q1} cans`, "same value"], "Work out the price of one can each time."); },
    proportion() { const t = r(2, 6), n = r(2, 5); return { q: `${n} pencils cost ${n * t * 10}p. How much do ${n + 3} pencils cost, in pence?`, answer: String((n + 3) * t * 10), tip: "Find one pencil, then multiply." }; },
  };

  // Which topic each kind of question practises. Keys match the topic tiles in the tutoring portal.
  const T = {
    splitsAdd: "maths.decimals", splitsMinSec: "maths.time", splitsAverage: "maths.mean", splitsSpeed: "maths.speed", rounding: "maths.place-value",
    mentalAddSub: "maths.mental", mentalTimes: "maths.mental",
    polygonName: "maths.polygons", regular: "maths.polygons", triangleType: "maths.triangles", triangleFromAngles: "maths.triangles", isoBase: "maths.triangles", isoApex: "maths.triangles", isoTwoWays: "maths.triangles", isoTrap: "maths.triangles", letterPos: "reasoning.codes", posLetter: "reasoning.codes", mirrorLetter: "reasoning.codes", wordValue: "reasoning.codes", letterJump: "reasoning.codes", separateMethod: "science.mixtures", ttoMaterial: "science.light", whatsLeft: "science.mixtures", shapeSeq: "reasoning.spatial", arrowTurn: "reasoning.spatial", symmetryLines: "reasoning.spatial", diceHidden: "reasoning.spatial", paintedCube: "reasoning.spatial", starGrid: "reasoning.spatial", missingAngle: "maths.angles", rectArea: "maths.area", lShapeArea: "maths.area", perimeter: "maths.area",
    resultant: "science.forces", balanced: "science.forces", weight: "science.weight",
    fractionOf: "maths.fractions-of", equivFrac: "maths.equivalent", fdp: "maths.fdp", percentOf: "maths.percentages", biggest: "maths.ordering",
    isPrimeQ: "maths.primes", nextPrime: "maths.primes", primeCheck: "maths.primes", countPrimes: "maths.primes", whichDivides: "maths.primes", factorTree: "maths.primes", treeMissing: "maths.primes", hcf: "maths.hcf-lcm", lcm: "maths.hcf-lcm", squareNum: "maths.powers",
    eqAdd: "maths.algebra-one", eqMul: "maths.algebra-one", checkSub: "maths.algebra-one", eqTwoStep: "maths.algebra-two", thinkNumber: "maths.algebra-two",
    seqArith: "maths.sequences", seqGeo: "maths.sequences", seqSquares: "maths.sequences", seqFib: "maths.sequences", code: "reasoning.codes",
    thunder: "science.sound", soundFacts: "science.sound", frequency: "science.sound",
    shareRatio: "maths.ratio", simplifyRatio: "maths.ratio", recipe: "maths.proportion", bestBuy: "maths.proportion", proportion: "maths.proportion",
  };
  const subjectOf = (topic) => ({ maths: "Maths", science: "Science", reasoning: "Reasoning" })[topic.split(".")[0]] || "Maths";
  // Wrap every maker so its question carries its topic and subject.
  for (const k of Object.keys(G)) {
    const make = G[k];
    G[k] = function () { const q = make(); q.topic = q.topic || T[k] || "maths.mental"; q.subject = subjectOf(q.topic); return q; };
  }

  window.TutorQuestions = G;
  window.TutorQuestionSets = {
    "swim-splits": ["splitsAdd", "splitsMinSec", "splitsAverage", "splitsSpeed", "rounding", "mentalAddSub", "mentalTimes"],
    "polygon-hunter": ["polygonName", "triangleType", "missingAngle", "rectArea", "lShapeArea", "perimeter", "regular"],
    "triangle-trek": ["triangleType", "triangleFromAngles", "isoBase", "isoApex", "isoTwoWays", "isoTrap", "missingAngle"],
    "letter-leap": ["letterPos", "posLetter", "mirrorLetter", "wordValue", "letterJump"],
    "separation-station": ["separateMethod", "ttoMaterial", "whatsLeft"],
    "shape-shifter": ["shapeSeq", "arrowTurn", "symmetryLines", "diceHidden", "paintedCube", "starGrid"],
    "hockey-forces": ["resultant", "weight", "balanced"],
    "fraction-cricket": ["fractionOf", "equivFrac", "fdp", "percentOf", "biggest"],
    "prime-time": ["primeCheck", "countPrimes", "whichDivides", "factorTree", "treeMissing", "isPrimeQ", "hcf", "lcm", "nextPrime", "squareNum"],
    "balance-scales": ["eqAdd", "eqMul", "eqTwoStep", "thinkNumber", "checkSub"],
    "pattern-breaker": ["seqArith", "seqGeo", "seqSquares", "seqFib", "code"],
    "pitch-perfect": ["thunder", "soundFacts", "frequency", "soundFacts"],
    "recipe-relay": ["shareRatio", "simplifyRatio", "recipe", "bestBuy", "proportion"],
  };
  window.TutorQuestionSets["boss-level"] = Object.values(window.TutorQuestionSets).flat();
})();
