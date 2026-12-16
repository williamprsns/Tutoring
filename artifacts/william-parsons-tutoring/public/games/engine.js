// A small race game shared by every lesson game. Each correct answer moves the runner along the
// track; 60 seconds a round; streaks give bonus points; misses are shown at the end to learn from.
// Usage: TutorGame({ title, set, emoji, finish, track, intro, tune })
(function () {
  const css = `
  *{box-sizing:border-box}body{margin:0;font-family:Arial,Helvetica,sans-serif;background:#fbfaf7;color:#1f2937}
  .wrap{max-width:640px;margin:0 auto;padding:16px}
  h1{font-size:24px;margin:4px 0 4px}.sub{color:#6b7280;margin:0 0 12px;font-size:15px}
  .bar{display:flex;justify-content:space-between;font-weight:bold;margin:8px 0}
  .track{position:relative;height:64px;border-radius:12px;margin:8px 0 16px;overflow:hidden}
  .lane{position:absolute;left:0;right:0;top:50%;border-top:3px dashed rgba(255,255,255,.7)}
  .runner{position:absolute;top:8px;font-size:40px;transition:left .35s ease;transform:scaleX(-1)}
  .finish{position:absolute;right:6px;top:12px;font-size:32px}
  .card{background:#fff;border:1px solid #e5e1d8;border-radius:12px;padding:16px}
  .q{font-size:20px;line-height:1.4;margin:0 0 12px}
  .opts{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  button{font:inherit;min-height:48px;border-radius:10px;border:1px solid #d6d1c4;background:#fff;cursor:pointer;padding:8px 12px;color:#1f2937}
  button.main{background:#2f4a6b;color:#fff;border-color:#2f4a6b;font-weight:bold;width:100%;margin-top:12px}
  input{font:inherit;font-size:22px;min-height:52px;width:100%;border:2px solid #d6d1c4;border-radius:10px;padding:8px 12px}
  .good{color:#047857}.bad{color:#b91c1c}.tip{color:#6b7280;font-size:14px;margin-top:8px}
  .big{font-size:48px;font-weight:bold;text-align:center;margin:8px 0}
  ol{padding-left:20px}li{margin:6px 0}
  .pic{display:flex;justify-content:center;margin:0 0 8px}
  .back{display:inline-block;color:#2f4a6b;font-size:15px;padding:10px 0;text-decoration:none}
  .note{background:#fef3c7;border:1px solid #fcd34d;color:#78350f;border-radius:10px;padding:8px 12px;font-size:14px}
  .chips{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 12px;padding:0;list-style:none}.chips li{margin:0;background:#e0f2fe;color:#0c4a6e;border:1px solid #7dd3fc;border-radius:999px;padding:3px 10px;font-size:14px}
  .qtag{display:inline-block;background:#f1f5f9;color:#334155;border-radius:999px;padding:2px 10px;font-size:13px;margin-bottom:8px}
  .how{background:#f0f9ff;border-radius:8px;padding:8px 10px;margin:6px 0;font-size:16px}
  a.main.link{display:flex;align-items:center;justify-content:center;text-decoration:none;border-radius:10px;background:#fff;color:#2f4a6b;border:1px solid #2f4a6b;min-height:48px;margin-top:8px;font-weight:bold}
  button:disabled{opacity:.6;cursor:default}button.main:disabled{opacity:1}
  .flash-good{animation:g .4s}.flash-bad{animation:b .4s}
  @keyframes g{0%{background:#d1fae5}100%{background:#fff}}@keyframes b{0%{background:#fee2e2}100%{background:#fff}}
  `;

  const escH = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function same(given, answer) {
    const g = String(given).trim().replace(/,/g, ""), a = String(answer).trim().replace(/,/g, "");
    if (g === "") return false;
    const gn = Number(g), an = Number(a);
    if (!Number.isNaN(gn) && !Number.isNaN(an) && /^-?[\d.]+$/.test(g)) return Math.abs(gn - an) < 1e-9;
    return g.toLowerCase().replace(/\s+/g, " ") === a.toLowerCase().replace(/\s+/g, " ");
  }

  // If a pupil is signed in to the tutoring portal on this site, save each answer (topic, right or
  // wrong, time taken) so the tutor can see strengths and gaps. Visitors who aren't signed in save nothing.
  const SB_URL = "https://vhnbnayygcvmwdxijgik.supabase.co";
  const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZobmJuYXl5Z2N2bXdkeGlqZ2lrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MzI3NDUsImV4cCI6MjExMjUwODc0NX0.ETaoUO1KOc7yQvebK80DBrepYhKeIgAWxwC2-dAckXc";
  function session() {
    try {
      const s = JSON.parse(localStorage.getItem("wp-tutoring-auth") || "null");
      if (!s || !s.access_token || !s.user || (s.expires_at && s.expires_at * 1000 < Date.now())) return null;
      return s;
    } catch { return null; }
  }
  // ?preview=1 comes from the tutor's "View as" mode: everything works, nothing is saved.
  // ?back=/portal/... is where "Back to my dashboard" goes (same-site paths only).
  const P = new URLSearchParams(location.search);
  const PREVIEW = P.get("preview") === "1";
  const BACK = /^\/(?!\/)/.test(P.get("back") || "") ? P.get("back") : "/portal";
  // Inside a live lesson the game sits in a box on his lesson page, so there's no "back" to go to.
  const EMBEDDED = window.self !== window.top;
  async function post(table, rows) {
    const s = session();
    if (PREVIEW || !s || !rows.length) return false;
    try {
      const r = await fetch(`${SB_URL}/rest/v1/${table}`, {
        method: "POST",
        headers: { apikey: SB_KEY, Authorization: `Bearer ${s.access_token}`, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(rows.map((x) => ({ ...x, student_id: s.user.id }))),
        keepalive: true,
      });
      return r.ok;
    } catch { return false; }
  }
  // During a live lesson, tell William's console what he's doing in the game (live_ping only records
  // when a live lesson is running, so outside lessons this does nothing and the game just saves answers).
  let lastPing = 0, pingTimer = null, pingState = null;
  function livePing(state, now) {
    // Inside his lesson page, hand the state to the page; it reports it along with the lesson.
    if (EMBEDDED) { try { window.parent.postMessage({ type: "tutor-game", state }, location.origin); } catch { /* ignore */ } return; }
    const s = session();
    if (PREVIEW || !s) return;
    pingState = state;
    const go = () => {
      lastPing = Date.now(); pingTimer = null;
      fetch(`${SB_URL}/rest/v1/rpc/live_ping`, {
        method: "POST",
        headers: { apikey: SB_KEY, Authorization: `Bearer ${s.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ p_page: `game: ${pingState.title}`, p_key: null, p_tool: { kind: "game", ...pingState, at: new Date().toISOString() } }),
        keepalive: true,
      }).catch(() => {});
    };
    if (!livePing.beat) livePing.beat = setInterval(() => { if (pingState && !document.hidden) livePing(pingState, true); }, 5000);
    if (now || Date.now() - lastPing > 1200) { if (pingTimer) clearTimeout(pingTimer); go(); }
    else if (!pingTimer) pingTimer = setTimeout(go, 1200 - (Date.now() - lastPing));
  }
  const plain = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();

  // Best score for this pupil from their account (any device); falls back to this browser.
  async function accountBest(game) {
    const s = session();
    if (PREVIEW || !s) return null;
    try {
      const r = await fetch(`${SB_URL}/rest/v1/game_rounds?select=score&game=eq.${encodeURIComponent(game)}&student_id=eq.${s.user.id}&order=score.desc&limit=1`,
        { headers: { apikey: SB_KEY, Authorization: `Bearer ${s.access_token}` } });
      if (!r.ok) return null;
      const rows = await r.json();
      return rows[0]?.score ?? 0;
    } catch { return null; }
  }
  const TOPIC_NAMES = {
    "maths.mental": "mental arithmetic", "maths.place-value": "rounding", "maths.decimals": "decimals", "maths.time": "time", "maths.speed": "speed",
    "maths.mean": "averages", "maths.polygons": "polygons", "maths.triangles": "triangles", "reasoning.spatial": "shapes, nets and rotations", "science.mixtures": "separating mixtures", "science.light": "light", "maths.angles": "angles", "maths.area": "area and perimeter",
    "maths.fractions-of": "fractions of amounts", "maths.equivalent": "equivalent fractions", "maths.fdp": "fractions, decimals and percentages",
    "maths.percentages": "percentages", "maths.ordering": "ordering numbers", "maths.primes": "primes", "maths.hcf-lcm": "HCF and LCM",
    "maths.powers": "squares", "maths.algebra-one": "one-step equations", "maths.algebra-two": "two-step equations", "maths.sequences": "sequences",
    "reasoning.codes": "codes", "science.forces": "forces", "science.weight": "weight", "science.sound": "sound", "maths.ratio": "ratio", "maths.proportion": "proportion",
  };

  window.TutorGame = function (cfg) {
    const style = document.createElement("style"); style.textContent = css; document.head.appendChild(style);
    document.title = cfg.title;
    const root = document.createElement("div"); root.className = "wrap"; document.body.appendChild(root);
    const makers = (window.TutorQuestionSets[cfg.set] || []).map((k) => window.TutorQuestions[k]).filter(Boolean);
    const nice = (k) => { const n = TOPIC_NAMES[k] || k; return n.charAt(0).toUpperCase() + n.slice(1); };
    // What this game practises: one tag per topic its questions are drawn from.
    const topicKeys = [...new Set(makers.map((m) => { try { return m().topic; } catch { return null; } }).filter(Boolean))];
    const chips = topicKeys.length ? `<p style="margin:8px 0 0;font-weight:bold">What you're practising</p><ul class="chips" aria-label="What you're practising">${topicKeys.map((k) => `<li>${escH(nice(k))}</li>`).join("")}</ul>` : "";
    const ROUND = cfg.seconds || 60, GOAL = cfg.goal || 12;
    // A picture that changes with every answer (scenes.js), and optional checkpoints (every CP right answers).
    const SCENE = !!(cfg.scene && window.TutorScenes);
    const CP = cfg.checkpoint || 0, cpKey = `tutor-game-cp-${cfg.set}`;
    const savedCp = () => { try { return Number(localStorage.getItem(cpKey) || 0); } catch { return 0; } };
    const bestRight = Number(localStorage.getItem(`tutor-game-bestright-${cfg.set}`) || 0);
    // Clock text: "45s" for short rounds, "29:59" once a round is two minutes or more.
    const clock = (n) => (ROUND >= 120 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}` : `${n}s`);
    const span = ROUND >= 120 ? `${Math.round(ROUND / 60)} minutes` : `${ROUND} seconds`;
    const bestKey = `tutor-game-best-${cfg.set}`;
    let bestScore = Number(localStorage.getItem(bestKey) || 0), bestFromAccount = false;
    const best = () => bestScore;
    const backLink = EMBEDDED ? "" : `<a class="back" href="${BACK}">← ${PREVIEW ? "Back to his dashboard" : "My dashboard"}</a>`;
    const previewNote = PREVIEW ? `<p class="note">Preview: this plays exactly as it does for him, but nothing is saved.</p>` : "";

    function intro() {
      root.innerHTML = `${backLink}<h1>${cfg.emoji} ${cfg.title}</h1><p class="sub">${cfg.intro}</p>${chips}${previewNote}
        <div class="card"><p>${GOAL} right answers gets you to the ${cfg.finish}. You have ${span}. Three in a row = bonus points. Get one wrong and the clock stops while you see how to do it.</p>
        <p class="tip" id="best">Your best: <b>${best()}</b></p>
        ${CP && savedCp() ? `<button class="main" id="cont">Continue from checkpoint ${savedCp() / CP}${window.TutorScenes && cfg.scene === "quest" ? `: ${window.TutorScenes.LANDS[savedCp() / CP - 1][1]}` : ""}</button>` : ""}
        <button class="main" id="go"${CP && savedCp() ? ' style="background:#fff;color:#2f4a6b"' : ""}>${CP && savedCp() ? "Start from the beginning" : "Start"}</button></div>`;
      root.querySelector("#go").onclick = () => { try { localStorage.removeItem(cpKey); } catch {} play(0); };
      const cont = root.querySelector("#cont"); if (cont) cont.onclick = () => play(savedCp());
      livePing({ slug: cfg.set, title: cfg.title, emoji: cfg.emoji, phase: "start", goal: GOAL, right: 0, score: 0, streak: 0, clock: clock(ROUND) }, true);
      accountBest(cfg.set).then((b) => {
        if (b == null) return;
        bestScore = b; bestFromAccount = true;
        const el = root.querySelector("#best"); if (el) el.innerHTML = `Your best: <b>${b}</b>`;
      });
    }

    function play(startAt = 0) {
      let score = 0, right = startAt, streak = 0, left = ROUND, cur = null, done = false, shownAt = 0;
      let locked = false, paused = false, saveFailed = false, saved = 0, roundSaved = false;
      const missed = [], log = [], pending = [], saves = [];
      // Each go is one attempt: its answers carry the attempt's id, so William can see every attempt answer by answer.
      const roundId = (crypto.randomUUID && crypto.randomUUID()) || `${Date.now()}-${Math.random()}`.replace(/[^0-9a-f-]/g, "");
      const startedAt = Date.now();
      const saveRound = (finished) => {
        if (roundSaved || !log.length) return;
        roundSaved = true;
        saves.push(post("game_rounds", [{ id: roundId, game: cfg.set, score, right_count: right, finished, answered: log.length, duration_ms: Date.now() - startedAt }])
          .then((ok) => { if (!ok) saveFailed = true; }));
      };
      // Leaving mid-game (back link, closing the tab) still saves what he did.
      const leave = () => { if (!done) { flush(); saveRound(false); } };
      window.addEventListener("pagehide", leave);
      const flush = () => {
        const rows = pending.splice(0);
        if (!rows.length) return;
        saves.push(post("game_answers", rows).then((ok) => { if (ok) saved += rows.length; else saveFailed = true; }));
      };
      root.innerHTML = `${previewNote}<h1>${cfg.emoji} ${cfg.title}</h1>
        <div class="bar"><span id="t">⏱ ${clock(ROUND)}</span><span id="s">⭐ 0</span><span id="k">🔥 0</span></div>
        ${SCENE ? `<div id="scene" style="margin:8px 0 16px"></div>` : `<div class="track" style="background:${cfg.track || "#38bdf8"}"><div class="lane"></div><div class="runner" id="r">${cfg.emoji}</div><div class="finish">${cfg.finishEmoji || "🏁"}</div></div>`}
        <div class="card" id="c"></div>`;
      const $ = (id) => root.querySelector(id);
      let phase = "playing", typed = "", last = null;
      const st = () => ({ slug: cfg.set, title: cfg.title, emoji: cfg.emoji, phase, goal: GOAL, right, score, streak, clock: clock(left), wrong: missed.length,
        topic: cur ? nice(cur.topic) : "", q: cur ? plain(cur.q) : "", options: cur?.options ?? null, svg: cur?.svg && cur.svg.length < 6000 ? cur.svg : null, typed, last });
      let lastOk = null, lastMs = 0;
      const move = () => {
        if (SCENE) { window.TutorScenes.draw(cfg.scene, $("#scene"), { right, goal: GOAL, streak, wrong: missed.length, ok: lastOk, ms: lastMs, left, round: ROUND, best: bestRight }); return; }
        $("#r").style.left = `calc(${Math.min(right / GOAL, 1) * 85}% + 4px)`;
      };
      move();
      // The clock stops while he reads how to do one he got wrong.
      const timer = setInterval(() => { if (paused) return; left--; $("#t").textContent = `⏱ ${clock(left)}`; if (left <= 0) end(); }, 1000);

      function next() {
        cur = makers[Math.floor(Math.random() * makers.length)]();
        shownAt = Date.now();
        locked = false;
        const c = $("#c");
        c.className = "card";
        const pic = cur.svg ? `<div class="pic">${cur.svg}</div>` : "";
        if (cur.options) {
          c.innerHTML = `<span class="qtag">${escH(nice(cur.topic))}</span>${pic}<p class="q">${cur.q}</p><div class="opts">${cur.options.map((o) => `<button data-o="${o.replace(/"/g, "&quot;")}">${o}</button>`).join("")}</div><div class="tip" id="fb"></div>`;
          c.querySelectorAll("[data-o]").forEach((b) => (b.onclick = () => answer(b.getAttribute("data-o"))));
        } else {
          c.innerHTML = `<span class="qtag">${escH(nice(cur.topic))}</span>${pic}<p class="q">${cur.q}</p><form id="f"><input id="a" autocomplete="off" inputmode="${/[A-Za-z]/.test(cur.answer) ? "text" : "decimal"}" aria-label="Your answer"><button class="main">Go</button></form><div class="tip" id="fb"></div>`;
          const inp = $("#a"); inp.focus();
          inp.addEventListener("input", () => { typed = inp.value; livePing(st()); });
          $("#f").onsubmit = (e) => { e.preventDefault(); answer(inp.value); };
        }
        phase = "playing"; typed = ""; livePing(st(), true);
      }

      function answer(given) {
        // Lock straight away, so a double tap or fast typing can't answer the same question twice.
        if (done || locked) return;
        locked = true;
        $("#c").querySelectorAll("button, input").forEach((el) => { el.disabled = true; });
        const ok = same(given, cur.answer);
        const ms = Math.min(Date.now() - shownAt, 3599999);
        const row = { game: cfg.set, topic_key: cur.topic, subject: cur.subject, correct: ok, ms, round_id: roundId };
        log.push(row); pending.push(row);
        flush(); // every answer is saved straight away
        const c = $("#c");
        if (ok) { right++; streak++; score += 10 + (streak >= 3 ? 5 : 0); c.className = "card flash-good"; }
        else { streak = 0; missed.push({ q: cur.q, a: cur.answer, given, tip: cur.tip }); c.className = "card flash-bad"; }
        $("#s").textContent = `⭐ ${score}`; $("#k").textContent = `🔥 ${streak}`;
        lastOk = ok; lastMs = ms;
        move();
        // Boss Level and other checkpoint games: remember the last checkpoint reached, so the next go can start there.
        if (ok && CP && right % CP === 0 && right < GOAL) { try { localStorage.setItem(cpKey, String(right)); } catch {} }
        last = { q: plain(cur.q), given: String(given ?? ""), ok, answer: plain(cur.answer) };
        if (!ok) { phase = "wrong"; livePing(st(), true); }
        if (right >= GOAL) { score += left * 2; return end(true); }
        if (ok) { setTimeout(next, 250); return; }
        // A mistake is the best moment to learn: stop the clock and show how, until he taps "Got it".
        paused = true;
        $("#fb").innerHTML = `<p><span class="bad">You put: ${escH(given) || "(blank)"}</span> · <span class="good">Answer: <b>${cur.answer}</b></span></p><p class="how">${cur.tip || ""}</p><button class="main" id="gotit">Got it</button>`;
        // "Got it" wakes up after a moment, so a double Enter or double tap can't skip the explanation.
        const g = $("#gotit"); g.disabled = true;
        setTimeout(() => { g.disabled = false; g.focus(); }, 900);
        g.onclick = () => { if (g.disabled) return; paused = false; next(); };
      }

      function end(won) {
        if (done) return; done = true; paused = false; clearInterval(timer);
        if (won && CP) { try { localStorage.removeItem(cpKey); } catch {} }
        try { if (right > bestRight) localStorage.setItem(`tutor-game-bestright-${cfg.set}`, String(right)); } catch {}
        flush();
        window.removeEventListener("pagehide", leave);
        phase = "done"; livePing(st(), true);
        saveRound(true);
        // Per-topic summary of this round
        const by = {};
        for (const x of log) { const t = (by[x.topic_key] = by[x.topic_key] || { n: 0, ok: 0, ms: 0 }); t.n++; if (x.correct) t.ok++; t.ms += x.ms; }
        const topics = Object.entries(by).map(([k, t]) => ({ k, n: t.n, pct: Math.round((t.ok / t.n) * 100), secs: (t.ms / t.n / 1000).toFixed(1) })).sort((a, b) => a.pct - b.pct || b.secs - a.secs);
        const signedIn = !!session();
        const was = best(); if (score > was) { bestScore = score; localStorage.setItem(bestKey, String(score)); }
        root.innerHTML = `<h1>${cfg.emoji} ${cfg.title}</h1><div class="card">
          <p class="big">${score}</p><p style="text-align:center">${won ? `You reached the ${cfg.finish} with ${clock(left)} to spare! Time bonus added.` : `${right} right in ${span}.`}
          ${score > was ? "<br><b>New best!</b>" : `<br>Best: ${was}`}</p>
          ${topics.length ? `<p><b>How each topic went:</b></p><table style="width:100%;border-collapse:collapse;font-size:15px">${topics.map((t) => `<tr style="border-top:1px solid #eee"><td style="padding:6px 0">${TOPIC_NAMES[t.k] || t.k}</td><td style="text-align:right" class="${t.pct >= 80 ? "good" : t.pct < 50 ? "bad" : ""}">${t.pct}%</td><td style="text-align:right;color:#6b7280">${t.secs}s each</td></tr>`).join("")}</table>` : ""}
          <p class="tip" id="saved">${PREVIEW ? "Preview: nothing was saved." : signedIn ? "Saving…" : `Not saved. <a href="/portal/login">Sign in</a> first so William can see your progress.`}</p>
          ${missed.length ? `<p><b>Learn from these:</b></p><ol>${missed.map((m) => `<li>${m.q}<br><span class="bad">You: ${escH(m.given) || "(blank)"}</span> · <span class="good">Answer: ${m.a}</span><div class="tip">${m.tip || ""}</div></li>`).join("")}</ol>` : "<p class='good'>No mistakes. Brilliant!</p>"}
          <button class="main" id="again">Play again</button>
          ${EMBEDDED ? "" : `<a class="main link" href="${BACK}">${PREVIEW ? "Back to his dashboard" : "Back to my dashboard"}</a>`}</div>`;
        root.querySelector("#again").onclick = () => play(CP && !won ? savedCp() : 0);
        // Only say "saved" once the database has actually said yes.
        if (!PREVIEW && signedIn) Promise.all(saves).then(() => {
          const el = root.querySelector("#saved"); if (!el) return;
          el.innerHTML = saveFailed
            ? `<span class="bad">This round didn't save.</span> Check you're signed in as yourself, then play again.`
            : `Saved to your progress, so William can see what to work on.`;
        });
      }

      next();
    }

    intro();
  };
})();
