// A picture for each game that changes as he answers: each right answer builds, moves or lights something up.
// TutorScenes.draw(kind, el, s) with s = { right, goal, streak, wrong, ok (last answer right?), ms (its time),
// left, round, best }. Every scene is one SVG, 640 × 160, redrawn after each answer.
(function () {
  const W = 640, H = 160;
  const svg = (body, bg) => `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" style="display:block;border-radius:12px;background:${bg}">${body}</svg>`;
  const frac = (s) => Math.min(s.right / s.goal, 1);
  const lerp = (a, b, t) => a + (b - a) * t;
  const T = (x, y, t, size = 14, extra = "") => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" font-family="Arial" ${extra}>${t}</text>`;

  // Boss Level: a quest across five lands; a checkpoint every few right answers.
  const LANDS = [["🌲", "the Forest"], ["🌊", "the River"], ["⛰️", "the Mountain Pass"], ["🐉", "the Dragon's Cave"], ["🏰", "the Castle"]];
  function quest(s) {
    const pts = [[40, 120], [150, 70], [270, 115], [390, 60], [500, 110], [600, 55]];
    const path = "M " + pts.map((p) => p.join(" ")).join(" L ");
    const per = s.goal / LANDS.length, reached = Math.floor(s.right / per);
    const seg = Math.min(s.right / per, LANDS.length), i = Math.min(Math.floor(seg), LANDS.length - 1), t = seg - Math.floor(seg);
    const [hx, hy] = seg >= LANDS.length ? pts[LANDS.length] : [lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)];
    let b = `<path d="M0 135 Q160 110 320 135 T640 130 V160 H0Z" fill="#bbf7d0"/><path d="M300 0 L380 70 L460 0Z" fill="#e2e8f0" opacity=".7"/>`;
    b += `<path d="${path}" fill="none" stroke="#d6b98c" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="${path}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="1 9"/>`;
    b += LANDS.map(([e, n], k) => { const [x, y] = pts[k + 1], got = reached > k; return `<circle cx="${x}" cy="${y}" r="17" fill="${got ? "#dcfce7" : "#fff"}" stroke="${got ? "#16a34a" : "#94a3b8"}" stroke-width="2.5"/>${T(x, y + 6, e, 18)}${got ? T(x + 14, y - 12, "✓", 12, 'fill="#16a34a" font-weight="bold"') : ""}`; }).join("");
    b += `${T(pts[0][0], pts[0][1] + 6, "🏕️", 18)}${T(hx, hy - 24, "🧝", 24)}`;
    const msg = s.right && s.right % per === 0 && s.ok ? `Checkpoint! You reached ${LANDS[Math.min(reached, LANDS.length) - 1][1]}` : `Next: ${LANDS[Math.min(reached, LANDS.length - 1)][1]} (${Math.ceil((reached + 1) * per) - s.right} to go)`;
    b += `<rect x="150" y="128" width="340" height="26" rx="13" fill="#1e3a5f" opacity=".85"/>${T(320, 146, msg, 13, 'fill="#fff" font-weight="bold"')}`;
    return svg(b, "linear-gradient(#e0f2fe,#f0fdf4)");
  }

  // Fraction Cricket: a scoreboard; quick answers hit sixes, wrong answers lose wickets.
  function cricket(s) {
    s.mem.runs = s.mem.runs || 0;
    if (s.ok === true) s.mem.runs += s.ms < 6000 ? 6 : s.ms < 12000 ? 4 : 1;
    const shot = s.ok === true ? (s.ms < 6000 ? "SIX! 🏏" : s.ms < 12000 ? "FOUR!" : "1 run") : s.ok === false ? "OUT! Wicket 🎯" : "Ready to bat";
    let b = `<rect width="640" height="160" fill="#16a34a"/><ellipse cx="320" cy="80" rx="300" ry="70" fill="#22c55e"/><rect x="290" y="30" width="60" height="100" fill="#d9c08a" rx="4"/>`;
    b += `<rect x="20" y="20" width="200" height="120" rx="10" fill="#0f172a"/>${T(120, 50, "RUNS", 13, 'fill="#94a3b8"')}${T(120, 92, s.mem.runs, 40, 'fill="#fde047" font-weight="bold"')}${T(120, 126, `Wickets ${Math.min(s.wrong, 10)} · Target ${s.goal}`, 12, 'fill="#e2e8f0"')}`;
    b += `${T(320, 90, s.ok === false ? "🎯" : "🏏", 34)}${T(500, 70, shot, 22, `fill="#fff" font-weight="bold"`)}${T(500, 100, `${s.right} of ${s.goal} to the boundary`, 13, 'fill="#ecfdf5"')}`;
    return svg(b, "#16a34a");
  }

  // Swim Splits: a pool from above; you race your own best.
  function pool(s) {
    const x = lerp(30, 590, frac(s)), elapsed = 1 - s.left / s.round, ghost = s.best ? lerp(30, 590, Math.min((s.best / Math.max(s.goal, 1)) * elapsed, 1)) : null;
    let b = `<rect width="640" height="160" fill="#38bdf8"/>`;
    for (let k = 1; k < 4; k++) b += `<line x1="0" y1="${k * 40}" x2="640" y2="${k * 40}" stroke="#fef08a" stroke-width="3" stroke-dasharray="10 8"/>`;
    b += `<rect x="600" y="0" width="40" height="160" fill="#0ea5e9"/>${T(620, 86, "🧱", 22)}`;
    b += `${T(x, 66, "🏊", 30)}${ghost != null ? T(ghost, 106, "🏊", 26, 'opacity=".35"') + T(ghost, 146, "your best", 11, 'fill="#0c4a6e"') : ""}`;
    b += T(100, 150, `${s.right} of ${s.goal} lengths`, 13, 'fill="#0c4a6e" font-weight="bold"');
    return svg(b, "#38bdf8");
  }

  // Prime Time: a tree that grows a branch and a leaf for every right answer.
  function forest(s) {
    const n = Math.min(s.right, s.goal);
    let b = `<rect y="140" width="640" height="20" fill="#a3e635"/><path d="M320 140 L320 60" stroke="#92400e" stroke-width="10" stroke-linecap="round"/>`;
    for (let k = 0; k < n; k++) {
      const side = k % 2 ? 1 : -1, y = 125 - k * (80 / s.goal), len = 40 + (k % 3) * 15, x2 = 320 + side * len, y2 = y - 18;
      b += `<path d="M320 ${y} Q ${320 + side * len / 2} ${y - 4} ${x2} ${y2}" stroke="#92400e" stroke-width="4" fill="none"/>${T(x2, y2 + 5, k === n - 1 && s.ok ? "🌸" : "🍃", 16)}`;
    }
    b += `${T(320, 36, n >= s.goal ? "🌳 Fully grown!" : `${n} branches · ${s.goal - n} to go`, 14, 'fill="#365314" font-weight="bold"')}`;
    return svg(b, "linear-gradient(#ecfccb,#fefce8)");
  }

  // Balance Scales: weights stack up; the beam tips when you're wrong and levels when you're right.
  function seesaw(s) {
    const tilt = s.ok === false ? 12 : 0, n = Math.min(s.right, s.goal);
    let b = `<path d="M300 150 L320 110 L340 150Z" fill="#64748b"/><g transform="rotate(${tilt} 320 110)"><rect x="110" y="104" width="420" height="10" rx="5" fill="#7c3aed"/>`;
    for (let k = 0; k < n; k++) { const side = k % 2 ? 1 : -1, col = Math.floor(k / 2); b += `<rect x="${320 + side * (60 + (col % 5) * 32) - 13}" y="${78 - Math.floor(col / 5) * 26}" width="26" height="24" rx="4" fill="${side < 0 ? "#a78bfa" : "#c4b5fd"}"/>`; }
    b += `</g>${T(320, 30, s.ok === false ? "Wobble! Check both sides" : n >= s.goal ? "Perfectly balanced ✅" : "Balanced ⚖️", 15, 'fill="#4c1d95" font-weight="bold"')}`;
    return svg(b, "#f5f3ff");
  }

  // Hockey Forces: dribble past a defender with each right answer, then score.
  function hockey(s) {
    const x = lerp(40, 560, frac(s)), defenders = 5;
    let b = `<rect width="640" height="160" fill="#15803d"/><line x1="320" y1="0" x2="320" y2="160" stroke="#fff" stroke-width="2" opacity=".6"/><path d="M640 40 Q560 80 640 120" fill="none" stroke="#fff" stroke-width="2"/><rect x="618" y="60" width="22" height="40" fill="#fff" opacity=".85"/>`;
    for (let k = 0; k < defenders; k++) { const dx = lerp(120, 540, k / (defenders - 1)), past = x > dx; b += T(dx, k % 2 ? 60 : 110, past ? "✓" : "🧍", past ? 18 : 26, past ? 'fill="#bbf7d0" font-weight="bold"' : ""); }
    b += `${T(x, 92, "🏑", 28)}${T(x + 18, 100, "⚪", 10)}${T(320, 150, frac(s) >= 1 ? "GOAL! 🥅" : `${s.right} of ${s.goal}: beat the defence`, 13, 'fill="#fff" font-weight="bold"')}`;
    return svg(b, "#15803d");
  }

  // Pattern Breaker: a vault with a tumbler for every right answer.
  function vault(s) {
    const n = Math.min(s.right, s.goal);
    let b = `<rect x="200" y="12" width="240" height="136" rx="16" fill="#475569"/><circle cx="320" cy="80" r="52" fill="#334155" stroke="#94a3b8" stroke-width="4"/>`;
    for (let k = 0; k < s.goal; k++) { const a = (k / s.goal) * Math.PI * 2 - Math.PI / 2; b += `<circle cx="${320 + Math.cos(a) * 40}" cy="${80 + Math.sin(a) * 40}" r="5" fill="${k < n ? "#facc15" : "#1e293b"}"/>`; }
    b += `<line x1="320" y1="80" x2="${320 + Math.cos((n / s.goal) * Math.PI * 2 - Math.PI / 2) * 30}" y2="${80 + Math.sin((n / s.goal) * Math.PI * 2 - Math.PI / 2) * 30}" stroke="#facc15" stroke-width="4" stroke-linecap="round"/>`;
    b += `${T(320, 86, n >= s.goal ? "🔓" : "🔒", 18)}${T(530, 80, n >= s.goal ? "Vault open!" : `Click! ${n} of ${s.goal}`, 15, 'fill="#9f1239" font-weight="bold"')}${s.ok === false ? T(110, 80, "Jammed! 🔧", 14, 'fill="#9f1239"') : ""}`;
    return svg(b, "#ffe4e6");
  }

  // Pitch Perfect: a stave fills with notes; at the end, the tune plays.
  const SCALE = [262, 294, 330, 349, 392, 440, 494, 523, 587, 659, 698, 784];
  function stave(s) {
    const n = Math.min(s.right, s.goal);
    let b = "";
    for (let k = 0; k < 5; k++) b += `<line x1="30" y1="${45 + k * 16}" x2="610" y2="${45 + k * 16}" stroke="#a16207" stroke-width="1.5"/>`;
    b += T(60, 100, "🎼", 40);
    for (let k = 0; k < n; k++) { const x = 130 + k * (460 / s.goal), y = 109 - (k % 8) * 8; b += `<ellipse cx="${x}" cy="${y}" rx="8" ry="6" fill="#713f12" transform="rotate(-20 ${x} ${y})"/><line x1="${x + 7}" y1="${y}" x2="${x + 7}" y2="${y - 34}" stroke="#713f12" stroke-width="2"/>`; }
    b += T(320, 150, n >= s.goal ? "🎻 Your tune is complete! Listen…" : `${n} of ${s.goal} notes`, 13, 'fill="#713f12" font-weight="bold"');
    if (s.ok && n && typeof AudioContext !== "undefined") play([SCALE[(n - 1) % 8]], 0.18);
    if (n >= s.goal && s.ok && !s.mem.played) { s.mem.played = true; setTimeout(() => play(Array.from({ length: s.goal }, (_, k) => SCALE[k % 8]), 0.22), 400); }
    return svg(b, "#fef9c3");
  }
  let ac = null;
  function play(freqs, dur) {
    try {
      ac = ac || new AudioContext();
      freqs.forEach((f, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.type = "triangle"; g.gain.value = 0.08; o.connect(g); g.connect(ac.destination); const t = ac.currentTime + k * dur; o.start(t); g.gain.setTargetAtTime(0, t + dur * 0.7, 0.05); o.stop(t + dur); });
    } catch { /* sound is a bonus */ }
  }

  // Polygon Hunter: each right answer uncovers a piece of the treasure map.
  function map(s) {
    const cols = Math.ceil(s.goal / 2), n = Math.min(s.right, s.goal), w = 560 / cols;
    let b = `<rect x="40" y="16" width="560" height="128" fill="#fde68a"/><path d="M60 120 Q160 40 260 100 T460 60 T580 110" stroke="#b45309" stroke-width="3" stroke-dasharray="6 6" fill="none"/>${T(590, 116, "❌", 18)}${T(70, 124, "⛵", 20)}${T(300, 60, "🌴", 22)}${T(460, 128, "🐊", 18)}`;
    for (let k = 0; k < s.goal; k++) if (k >= n) b += `<rect x="${40 + (k % cols) * w}" y="${16 + Math.floor(k / cols) * 64}" width="${w + 0.5}" height="64.5" fill="#a16207"/>${T(40 + (k % cols) * w + w / 2, 16 + Math.floor(k / cols) * 64 + 38, "🔺", 14, 'opacity=".35"')}`;
    b += T(320, 156, n >= s.goal ? "💎 Treasure found!" : `${n} of ${s.goal} map pieces`, 12, 'fill="#065f46" font-weight="bold"');
    return svg(b, "#d1fae5");
  }

  // Recipe Relay: the cake gets a layer for every right answer.
  function cake(s) {
    const n = Math.min(s.right, s.goal), cols = ["#fbcfe8", "#fde68a", "#fed7aa", "#bbf7d0", "#c7d2fe"];
    let b = `<rect x="180" y="140" width="280" height="8" rx="4" fill="#cbd5e1"/>`;
    for (let k = 0; k < n; k++) { const wdt = 240 - k * (120 / s.goal); b += `<rect x="${320 - wdt / 2}" y="${132 - (k + 1) * (110 / s.goal)}" width="${wdt}" height="${110 / s.goal}" rx="4" fill="${cols[k % cols.length]}" stroke="#fff"/>`; }
    if (n >= s.goal) b += T(320, 22, "🍒", 18);
    b += T(560, 80, n >= s.goal ? "Bake complete! 👨‍🍳" : `${n} of ${s.goal} layers`, 14, 'fill="#9a3412" font-weight="bold"') + (s.ok === false ? T(90, 80, "Oops, a crumb fell!", 12, 'fill="#9a3412"') : "");
    return svg(b, "#fff7ed");
  }

  const KINDS = { quest, cricket, pool, forest, seesaw, hockey, vault, stave, map, cake };
  const memory = new WeakMap();
  window.TutorScenes = {
    draw(kind, el, s) {
      const f = KINDS[kind]; if (!f || !el) return false;
      if (!memory.has(el)) memory.set(el, {});
      el.innerHTML = f({ ...s, mem: memory.get(el) });
      return true;
    },
    LANDS,
  };
})();
