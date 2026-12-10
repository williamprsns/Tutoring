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
  .flash-good{animation:g .4s}.flash-bad{animation:b .4s}
  @keyframes g{0%{background:#d1fae5}100%{background:#fff}}@keyframes b{0%{background:#fee2e2}100%{background:#fff}}
  `;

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
  async function saveAnswers(rows) {
    const s = session();
    if (!s || !rows.length) return false;
    try {
      const r = await fetch(`${SB_URL}/rest/v1/game_answers`, {
        method: "POST",
        headers: { apikey: SB_KEY, Authorization: `Bearer ${s.access_token}`, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(rows.map((x) => ({ ...x, student_id: s.user.id }))),
        keepalive: true,
      });
      return r.ok;
    } catch { return false; }
  }
  const TOPIC_NAMES = {
    "maths.mental": "mental arithmetic", "maths.place-value": "rounding", "maths.decimals": "decimals", "maths.time": "time", "maths.speed": "speed",
    "maths.mean": "averages", "maths.polygons": "polygons", "maths.triangles": "triangles", "maths.angles": "angles", "maths.area": "area and perimeter",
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
    const ROUND = cfg.seconds || 60, GOAL = cfg.goal || 12;
    const bestKey = `tutor-game-best-${cfg.set}`;
    const best = () => Number(localStorage.getItem(bestKey) || 0);

    function intro() {
      root.innerHTML = `<h1>${cfg.emoji} ${cfg.title}</h1><p class="sub">${cfg.intro}</p>
        <div class="card"><p>${GOAL} right answers gets you to the ${cfg.finish}. You have ${ROUND} seconds. Three in a row = bonus points.</p>
        <p class="tip">Best score on this device: <b>${best()}</b></p><button class="main" id="go">Start</button></div>`;
      root.querySelector("#go").onclick = play;
    }

    function play() {
      let score = 0, right = 0, streak = 0, left = ROUND, cur = null, done = false, shownAt = 0;
      const missed = [], log = [], pending = [];
      const flush = () => { const rows = pending.splice(0); if (rows.length) saveAnswers(rows); };
      root.innerHTML = `<h1>${cfg.emoji} ${cfg.title}</h1>
        <div class="bar"><span id="t">⏱ ${ROUND}s</span><span id="s">⭐ 0</span><span id="k">🔥 0</span></div>
        <div class="track" style="background:${cfg.track || "#38bdf8"}"><div class="lane"></div><div class="runner" id="r">${cfg.emoji}</div><div class="finish">${cfg.finishEmoji || "🏁"}</div></div>
        <div class="card" id="c"></div>`;
      const $ = (id) => root.querySelector(id);
      const move = () => { $("#r").style.left = `calc(${Math.min(right / GOAL, 1) * 85}% + 4px)`; };
      move();
      const timer = setInterval(() => { left--; $("#t").textContent = `⏱ ${left}s`; if (left <= 0) end(); }, 1000);

      function next() {
        cur = makers[Math.floor(Math.random() * makers.length)]();
        shownAt = Date.now();
        const c = $("#c");
        if (cur.options) {
          c.innerHTML = `<p class="q">${cur.q}</p><div class="opts">${cur.options.map((o) => `<button data-o="${o.replace(/"/g, "&quot;")}">${o}</button>`).join("")}</div><div class="tip" id="fb"></div>`;
          c.querySelectorAll("[data-o]").forEach((b) => (b.onclick = () => answer(b.getAttribute("data-o"))));
        } else {
          c.innerHTML = `<p class="q">${cur.q}</p><form id="f"><input id="a" autocomplete="off" inputmode="${/[A-Za-z]/.test(cur.answer) ? "text" : "decimal"}" aria-label="Your answer"><button class="main">Go</button></form><div class="tip" id="fb"></div>`;
          const inp = $("#a"); inp.focus();
          $("#f").onsubmit = (e) => { e.preventDefault(); answer(inp.value); };
        }
      }

      function answer(given) {
        if (done) return;
        const ok = same(given, cur.answer);
        const ms = Math.min(Date.now() - shownAt, 3599999);
        const row = { game: cfg.set, topic_key: cur.topic, subject: cur.subject, correct: ok, ms };
        log.push(row); pending.push(row);
        if (pending.length >= 5) flush();
        const c = $("#c");
        if (ok) { right++; streak++; score += 10 + (streak >= 3 ? 5 : 0); c.className = "card flash-good"; }
        else { streak = 0; missed.push({ q: cur.q, a: cur.answer, given, tip: cur.tip }); c.className = "card flash-bad"; }
        $("#s").textContent = `⭐ ${score}`; $("#k").textContent = `🔥 ${streak}`;
        move();
        if (right >= GOAL) { score += left * 2; return end(true); }
        setTimeout(() => { c.className = "card"; next(); }, ok ? 150 : 900);
        if (!ok) $("#fb").innerHTML = `<span class="bad">Answer: ${cur.answer}</span> · ${cur.tip || ""}`;
      }

      function end(won) {
        if (done) return; done = true; clearInterval(timer);
        flush();
        // Per-topic summary of this round
        const by = {};
        for (const x of log) { const t = (by[x.topic_key] = by[x.topic_key] || { n: 0, ok: 0, ms: 0 }); t.n++; if (x.correct) t.ok++; t.ms += x.ms; }
        const topics = Object.entries(by).map(([k, t]) => ({ k, n: t.n, pct: Math.round((t.ok / t.n) * 100), secs: (t.ms / t.n / 1000).toFixed(1) })).sort((a, b) => a.pct - b.pct || b.secs - a.secs);
        const signedIn = !!session();
        const was = best(); if (score > was) localStorage.setItem(bestKey, String(score));
        root.innerHTML = `<h1>${cfg.emoji} ${cfg.title}</h1><div class="card">
          <p class="big">${score}</p><p style="text-align:center">${won ? `You reached the ${cfg.finish} with ${left}s to spare! Time bonus added.` : `${right} right in ${ROUND} seconds.`}
          ${score > was ? "<br><b>New best!</b>" : `<br>Best: ${was}`}</p>
          ${topics.length ? `<p><b>How each topic went:</b></p><table style="width:100%;border-collapse:collapse;font-size:15px">${topics.map((t) => `<tr style="border-top:1px solid #eee"><td style="padding:6px 0">${TOPIC_NAMES[t.k] || t.k}</td><td style="text-align:right" class="${t.pct >= 80 ? "good" : t.pct < 50 ? "bad" : ""}">${t.pct}%</td><td style="text-align:right;color:#6b7280">${t.secs}s each</td></tr>`).join("")}</table>` : ""}
          ${signedIn ? `<p class="tip">Saved to your progress, so William can see what to work on.</p>` : ""}
          ${missed.length ? `<p><b>Learn from these:</b></p><ol>${missed.map((m) => `<li>${m.q}<br><span class="bad">You: ${m.given || "(blank)"}</span> · <span class="good">Answer: ${m.a}</span><div class="tip">${m.tip || ""}</div></li>`).join("")}</ol>` : "<p class='good'>No mistakes. Brilliant!</p>"}
          <button class="main" id="again">Play again</button></div>`;
        root.querySelector("#again").onclick = play;
      }

      next();
    }

    intro();
  };
})();
