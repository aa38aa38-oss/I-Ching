// 卦意考試：看懂每一卦的意思，並搭配問事的主題（感情、工作、財運…）。
// 網址：#/exam 首頁、#/exam/list 卦意表、#/exam/go/<題型> 開始考（mix、pick、which、fill、link、name）。
// 進度存在 yi.exam：{ topic, scope, hex:{ 卦序:{ r:答對, w:答錯, s:連續答對 } } }；連續答對 2 次算「懂了」。
(function () {
  const { HEXAGRAMS: H, CARDS, NAMES, Yi, EXAM_GROUPS, EXAM_CLASH, EXAM_FILL, EXAM_ASK, TOPIC_ORDER, TOPIC_READ, HEX_TONE } = window;
  const TOPICS = window.QUESTION_TOPICS;
  const TYPES = { mix: ["綜合考", "各種題型混著考"], pick: ["選擇題：這卦在說什麼", "卜到這一卦，該怎麼解釋"], which: ["選擇題：這是哪一卦", "看解釋，認出是哪一卦"], fill: ["填空題", "把字卡放進句子裡"], link: ["連連看", "把卦和意思連起來"], name: ["名字由來", "這一卦為什麼叫這個名字"] };
  let app, X;
  const group = {};
  Object.entries(EXAM_GROUPS).forEach(([g, ns]) => ns.forEach(n => { group[n] = g; }));

  const get = () => Object.assign({ topic: "all", scope: "all", hex: {} }, X.Store.get("yi.exam", {}));
  const edit = fn => { const p = get(); fn(p); X.Store.set("yi.exam", p); };
  const learned = () => Object.keys(X.Store.get("yi.course", {}).done || {}).map(Number);
  const known = p => Object.values(p.hex).filter(v => v.s >= 2).length;
  const img = h => `<img src="img/cards/${String(h.n).padStart(2, "0")}.webp" alt="" width="864" height="1152" loading="lazy">`;
  const tName = i => TOPICS.find(t => t.id === TOPIC_ORDER[i]).name;
  const says = (h, i) => TOPIC_READ[h.n][i];
  const plainFill = n => EXAM_FILL[n][0].replace(/[[\]]/g, "");

  // ---------- 避免兩個答案都對 ----------
  function alike(a, b) { // 兩句話有多少相同的兩字詞
    const bits = s => { s = s.replace(/[，；、。]/g, ""); return new Set([...s].slice(0, -1).map((c, i) => s.substr(i, 2))); };
    const A = bits(a), B = bits(b);
    return [...A].filter(x => B.has(x)).length / Math.min(A.size, B.size);
  }
  const apart = (a, b) => group[a.n] !== group[b.n] && !EXAM_CLASH.some(c => c.includes(group[a.n]) && c.includes(group[b.n]));
  const tone = h => HEX_TONE[h.n - 1];
  const far = (a, b, i) => apart(a, b) && tone(a) !== tone(b) && alike(says(a, i), says(b, i)) < .2;
  const clear = (h, i) => says(h, i).replace(/[，；、。]/g, "").length >= 9; // 太短的句子太籠統，不拿來考
  const others = (h, i) => H.filter(x => x !== h && far(h, x, i));
  function three(h, i) { // 挑三個錯的卦，彼此的句子也不能一樣
    const out = [];
    for (const x of X.shuffle(others(h, i))) if (out.length < 3 && out.every(o => says(o, i) !== says(x, i))) out.push(x);
    return out;
  }

  // ---------- 出題 ----------
  // 上下兩個元素：名稱和它帶來的感覺，讓人可以從畫面推出意思。
  const ELEM = { "111": ["天", "強壯、主動"], "000": ["地", "包容、配合"], "100": ["雷", "震動、行動"], "010": ["水", "危險、困難"], "001": ["山", "停住、穩重"], "011": ["風", "溫和、慢慢進入"], "101": ["火", "光明、熱情"], "110": ["湖", "開心、交流"] };
  const elems = h => `<div class="xelem">${[["上面", h.bits.slice(3)], ["下面", h.bits.slice(0, 3)]].map(([w, b]) => `<div>${X.triFigure(b)}<div><b>${w}${ELEM[b][0]}</b><small>${ELEM[b][1]}</small></div></div>`).join("")}</div>`;
  const mix = h => `<span class="xmix">${window.COURSE[h.n].mix}</span>`;
  const about = h => `<b>${h.name}卦：${CARDS[h.n].key}</b><br>${mix(h)}${CARDS[h.n].mean}`;
  const choice = (h, i, ask, label) => ({
    kind: "choice", hexes: [h], ask,
    opts: X.shuffle([h, ...three(h, i)]).map(x => ({ html: label(x), ok: x === h, h: x })),
    why: ok => `${about(h)}<br>問${tName(i)}：${says(h, i)}`
  });
  const make = {
    pick: (h, i) => clear(h, i) && three(h, i).length === 3 && choice(h, i,
      `<p class="xtopic">有人問${tName(i)}</p><p class="cq">「${EXAM_ASK[i]}」</p><div class="xdrew">${img(h)}<div><span class="muted">卜到</span><b>${h.name}卦</b>${elems(h)}</div></div><p>哪一句最像這一卦的意思？</p>`,
      x => says(x, i)),
    which: (h, i) => clear(h, i) && three(h, i).length === 3 && Object.assign(choice(h, i,
      `<p class="xtopic">有人問${tName(i)}</p><p class="cq">「${says(h, i)}」</p><p>這是卜到哪一卦的解釋？</p>`,
      x => `${img(x)}<b>${x.name}</b>`), { pics: true }),
    name: h => ({
      kind: "choice", hexes: [h],
      ask: `<div class="xdrew">${img(h)}<div><b>${h.name}</b>${elems(h)}</div></div><p class="cq">為什麼叫「${h.name}」？</p>`,
      opts: X.shuffle([h, ...X.shuffle(H.filter(x => x !== h && alike(NAMES[x.n][2], NAMES[h.n][2]) < .2)).slice(0, 3)]).map(x => ({ html: NAMES[x.n][2], ok: x === h, h: x })),
      why: () => `${NAMES[h.n][0]}<br>${NAMES[h.n][1]}`
    }),
    fill: h => {
      const [text, ...bad] = EXAM_FILL[h.n], good = [...text.matchAll(/\[(.+?)\]/g)].map(m => m[1]);
      return { kind: "fill", hexes: [h], text, good, cards: X.shuffle([...good, ...bad]),
        ask: `<div class="xdrew">${img(h)}<div><b>${h.name}卦</b>${elems(h)}</div></div>`,
        why: () => `${about(h)}<br>例如：${CARDS[h.n].eg}` };
    },
    link: (h, i, topical) => {
      const row = [h], word = x => (topical ? says(x, i) : CARDS[x.n].mean), size = topical ? 3 : 4;
      if (topical && !clear(h, i)) return null;
      for (const x of X.shuffle(H)) {
        if (row.length === size) break;
        if (row.every(r => r !== x && (topical ? far(r, x, i) && clear(x, i) : apart(r, x) && alike(word(r), word(x)) < .15))) row.push(x);
      }
      if (row.length < size) return null;
      return { kind: "link", hexes: row, left: X.shuffle(row), right: X.shuffle(row), word,
        ask: topical ? `<p class="xtopic">都是問${tName(i)}，卜到不同的卦</p><p>先點左邊的卦，再點它的意思。</p>` : `<p>先點左邊的卦，再點它的意思。</p>`,
        why: () => row.map(x => `<b>${x.name}</b>　${CARDS[x.n].key}`).join("<br>") };
    }
  };

  // 答錯過的先考，沒考過的其次，已經懂的最後。
  function order(pool, p) {
    const rank = n => { const v = p.hex[n]; return !v ? 1 : v.s >= 2 ? 3 : v.s === 0 ? 0 : 2; };
    return X.shuffle(pool).map(h => [rank(h.n) + Math.random() * 1.2, h]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  }
  function paper(type, only) {
    const p = get(), done = learned();
    const pool = only || (p.scope === "learned" && done.length ? H.filter(h => done.includes(h.n)) : H);
    const kinds = type === "mix" ? X.shuffle(["pick", "pick", "pick", "which", "which", "fill", "fill", "name", "link", "link"]) : Array(10).fill(type);
    const total = only ? Math.min(10, only.length) : 10;
    const qs = [], line = order(pool, p);
    for (let k = 0, tries = 0; qs.length < total && tries < 400; tries++) {
      const h = line[k++ % line.length];
      const i = p.topic === "all" ? Math.floor(Math.random() * 14) : TOPIC_ORDER.indexOf(p.topic);
      const kind = kinds[qs.length];
      // 連連看一半考卦的大意、一半考主題；其他主題句子太短的卦就改考填空。
      let q = make[kind](h, i, qs.length % 2 === 0);
      if (!q && kind === "link") q = make.link(h, i, false);
      if (!q && type === "mix") q = make.fill(h);
      if (q) qs.push(q);
    }
    return qs;
  }

  // ---------- 考試首頁 ----------
  function chips(p, all) {
    return `<div class="ans-topics">${(all ? [{ id: "all", name: "全部混合" }] : []).concat(TOPICS).map(t => `<button class="ans-topic ${p.topic === t.id ? "active" : ""}" data-t="${t.id}" aria-pressed="${p.topic === t.id}">${t.name}</button>`).join("")}</div>`;
  }
  function home() {
    const p = get(), n = known(p), done = learned().length;
    const weak = H.filter(h => p.hex[h.n] && p.hex[h.n].s === 0);
    app.innerHTML = `
      <div class="toolbar"><a class="btn ghost small" href="#/practice">← 練習</a></div>
      <section class="card">
        <h2>卦意考試</h2>
        <p>卜到這一卦，是什麼意思？先看卦意表，再來考自己。</p>
        <div class="cbar" role="img" aria-label="64 卦已懂 ${n} 卦"><i style="width:${n / 64 * 100}%"></i></div>
        <p class="small muted">已經懂 ${n}／64 卦（同一卦連續答對兩次）</p>
        <a class="btn big" href="#/exam/list">先看：64 卦的意思</a>
        <a class="btn big" href="#/exam/names">先看：為什麼叫這個名字</a>
      </section>
      <section class="card">
        <h2>問什麼事？</h2>
        ${chips(p, true)}
        <h2 class="xgap">考哪些卦？</h2>
        <div class="ans-topics">
          <button class="ans-topic ${p.scope === "all" || !done ? "active" : ""}" data-s="all">全部 64 卦</button>
          <button class="ans-topic ${p.scope === "learned" && done ? "active" : ""}" data-s="learned" ${done ? "" : "disabled"}>課程學過的（${done}）</button>
        </div>
        <a class="btn primary big" href="#/exam/go/mix">開始綜合考（10 題）</a>
        ${weak.length ? `<a class="btn big" href="#/exam/go/weak">重考答錯的卦（${weak.length}）</a>` : ""}
      </section>
      <section class="card">
        <h2>只練一種題型</h2>
        <div class="quizlist">${["pick", "which", "fill", "link", "name"].map(k => `<a class="quizitem" href="#/exam/go/${k}"><b>${TYPES[k][0]}</b><small>${TYPES[k][1]}</small></a>`).join("")}</div>
      </section>
      <p class="muted small">考的是每一卦的大意。真正占卜時，還要看問題和變動的那幾條線。</p>`;
    const y = () => window.scrollY;
    app.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => { const at = y(); edit(q => { q.topic = b.dataset.t; }); home(); window.scrollTo(0, at); }));
    app.querySelectorAll("[data-s]").forEach(b => b.addEventListener("click", () => { const at = y(); edit(q => { q.scope = b.dataset.s; }); home(); window.scrollTo(0, at); }));
  }

  // ---------- 卦意表 ----------
  function list(topic) {
    const p = get(), id = topic || (p.topic === "all" ? "overall" : p.topic), i = TOPIC_ORDER.indexOf(id);
    app.innerHTML = `
      <div class="toolbar"><a class="btn ghost small" href="#/exam">← 卦意考試</a></div>
      <section class="card"><h2>64 卦的意思</h2><p>選一個主題，看每一卦怎麼解釋。</p>${chips({ topic: id })}</section>
      ${H.map(h => { const v = p.hex[h.n]; return `<a class="card xmean" href="#/hex/${h.n}">${img(h)}<div>
        <h3>${h.n}　${h.name}${v ? `<small class="${v.s >= 2 ? "xok" : "xno"}">${v.s >= 2 ? "✓ 懂了" : v.s ? "再對一次" : "再複習"}</small>` : ""}</h3>
        <b>${CARDS[h.n].key}</b><p>${plainFill(h.n)}</p><p class="xsay"><span>${tName(i)}</span>${says(h, i)}</p></div></a>`; }).join("")}
      <a class="btn primary big" href="#/exam">看完了，去考試</a>`;
    app.querySelectorAll("[data-t]").forEach(b => b.addEventListener("click", () => { const at = window.scrollY; list(b.dataset.t); window.scrollTo(0, at); }));
  }

  function names() {
    app.innerHTML = `
      <div class="toolbar"><a class="btn ghost small" href="#/exam">← 卦意考試</a></div>
      <section class="card"><h2>為什麼叫這個名字？</h2><p>卦名大多來自三個地方：上下兩張圖合起來的畫面、六條線的形狀，還有那個字本來的意思。</p></section>
      ${H.map(h => `<a class="card xmean" href="#/hex/${h.n}"><div>${img(h)}${X.hexFigure(h.bits, [], { small: true })}</div><div><h3>${h.n}　${h.name}</h3><b>${NAMES[h.n][0]}</b><p>${NAMES[h.n][1]}</p></div></a>`).join("")}
      <a class="btn primary big" href="#/exam/go/name">考考我：名字由來</a>`;
  }

  // ---------- 考試進行 ----------
  function start(type, only) {
    if (type === "weak") { only = only || H.filter(h => (get().hex[h.n] || {}).s === 0); type = "mix"; if (!only.length) return X.go("exam"); }
    if (!TYPES[type]) return X.go("exam");
    const qs = paper(type, only), missed = new Set(), hash = location.hash;
    let at = 0, right = 0;

    function finish() {
      const score = Math.round(right / qs.length * 100), bad = [...missed];
      app.innerHTML = `
        <div class="toolbar"><a class="btn ghost small" href="#/exam">← 卦意考試</a></div>
        <section class="card cend"><h2>${score} 分</h2><p>答對 ${right}／${qs.length} 題${bad.length ? "，下面這幾卦再看一次" : "，全部答對！"}</p>
          ${bad.length ? `<button class="btn primary big" id="xagain">重考這 ${bad.length} 卦</button>` : ""}
          <button class="btn big ${bad.length ? "" : "primary"}" id="xmore">再考 10 題</button></section>
        ${bad.map(h => `<a class="card xmean" href="#/hex/${h.n}">${img(h)}<div><h3>${h.name}</h3><b>${CARDS[h.n].key}</b><p>${plainFill(h.n)}</p><p class="small muted">例如：${CARDS[h.n].eg}</p></div></a>`).join("")}`;
      if (bad.length) app.querySelector("#xagain").addEventListener("click", () => start("mix", bad));
      app.querySelector("#xmore").addEventListener("click", () => start(type));
      window.scrollTo(0, 0);
    }

    function ask() {
      if (location.hash !== hash) return;
      if (at >= qs.length) return finish();
      const q = qs[at];
      app.innerHTML = `
        <div class="toolbar"><a class="btn ghost small" href="#/exam">← 不考了</a><span class="spacer"></span><span class="muted small">第 ${at + 1}／${qs.length} 題・答對 ${right}</span></div>
        <section class="card cstep">${q.ask}<div class="xbody"></div>
          <div class="explain hidden" aria-live="polite"></div>
          <button class="btn primary big next hidden">${at + 1 < qs.length ? "下一題" : "看成績"}</button></section>`;
      // wrong：這一題弄錯的卦（空的就是答對）
      const over = wrong => {
        const ok = !wrong.length;
        if (ok) right++;
        wrong.forEach(h => missed.add(h));
        edit(p => q.hexes.forEach(h => {
          const v = p.hex[h.n] || (p.hex[h.n] = { r: 0, w: 0, s: 0 });
          if (wrong.includes(h)) { v.w++; v.s = 0; } else { v.r++; v.s++; }
        }));
        const ex = app.querySelector(".explain"), nx = app.querySelector(".next");
        ex.innerHTML = `<b>${ok ? "答對了！" : "記一下："}</b><br>${q.why()}`;
        ex.classList.remove("hidden"); nx.classList.remove("hidden");
        nx.addEventListener("click", () => { at++; ask(); });
        nx.scrollIntoView({ block: "nearest", behavior: "smooth" });
      };
      ({ choice: doChoice, fill: doFill, link: doLink })[q.kind](q, app.querySelector(".xbody"), over);
      window.scrollTo(0, 0);
    }
    ask();
    window.scrollTo(0, 0);
  }

  function doChoice(q, box, over) {
    box.innerHTML = `<div class="options ${q.pics ? "cpics" : ""}">${q.opts.map(o => `<button class="btn opt">${o.html}</button>`).join("")}</div>`;
    const bs = [...box.querySelectorAll(".opt")];
    bs.forEach((b, i) => b.addEventListener("click", () => {
      bs.forEach((x, j) => {
        x.disabled = true;
        if (q.opts[j].ok) x.classList.add("right");
        else if (!q.pics) x.insertAdjacentHTML("beforeend", `<small class="xfrom">${q.opts[j].h.name}卦</small>`); // 順便認識其他選項是哪一卦
      });
      if (!q.opts[i].ok) b.classList.add("wrong");
      over(q.opts[i].ok ? [] : q.hexes);
    }));
  }

  function doFill(q, box, over) {
    let k = 0;
    const put = [null, null];
    box.innerHTML = `<p class="xfill">${q.text.replace(/\[.+?\]/g, () => `<button class="xslot" data-k="${k++}"></button>`)}</p>
      <p class="muted small">點字卡放進空格；點空格可以拿回來。</p>
      <div class="xcards">${q.cards.map((c, i) => `<button class="btn" data-c="${i}">${c}</button>`).join("")}</div>
      <button class="btn primary big xcheck" disabled>對答案</button>`;
    const slots = [...box.querySelectorAll(".xslot")], cards = [...box.querySelectorAll("[data-c]")], check = box.querySelector(".xcheck");
    const draw = () => {
      slots.forEach((s, i) => { const v = put[i]; s.textContent = v == null ? "" : q.cards[v]; s.classList.toggle("full", v != null); s.setAttribute("aria-label", v == null ? `第 ${i + 1} 個空格` : `第 ${i + 1} 格：${q.cards[v]}`); });
      cards.forEach((c, i) => { c.disabled = put.includes(i); });
      check.disabled = put.includes(null);
    };
    cards.forEach((c, i) => c.addEventListener("click", () => { const e = put.indexOf(null); if (e >= 0) { put[e] = i; draw(); } }));
    slots.forEach((s, i) => s.addEventListener("click", () => { put[i] = null; draw(); }));
    check.addEventListener("click", () => {
      let ok = true;
      slots.forEach((s, i) => {
        const hit = q.cards[put[i]] === q.good[i];
        ok = ok && hit;
        s.disabled = true;
        s.classList.add(hit ? "right" : "wrong");
        if (!hit) s.insertAdjacentHTML("afterend", `<b class="xfix">${q.good[i]}</b>`);
      });
      cards.forEach(c => { c.disabled = true; });
      check.remove();
      over(ok ? [] : q.hexes);
    });
    draw();
  }

  function doLink(q, box, over) {
    box.innerHTML = `<div class="xlink"><svg aria-hidden="true"></svg>
      <div>${q.left.map((h, i) => `<button data-l="${i}">${img(h)}<b>${h.name}</b></button>`).join("")}</div>
      <div>${q.right.map((h, i) => `<button data-r="${i}">${q.word(h)}</button>`).join("")}</div></div><p class="xtip" aria-live="polite"></p>`;
    const L = [...box.querySelectorAll("[data-l]")], R = [...box.querySelectorAll("[data-r]")], svg = box.querySelector("svg"), tip = box.querySelector(".xtip");
    const wrong = new Set(), pairs = [];
    let l = null, r = null;
    const lines = () => {
      const o = svg.getBoundingClientRect();
      svg.innerHTML = pairs.map(([a, b]) => { const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(); return `<line x1="${A.right - o.left}" y1="${A.top + A.height / 2 - o.top}" x2="${B.left - o.left}" y2="${B.top + B.height / 2 - o.top}"/>`; }).join("");
    };
    const mark = () => { L.forEach((b, i) => { b.classList.toggle("on", i === l); b.setAttribute("aria-pressed", i === l); }); R.forEach((b, i) => { b.classList.toggle("on", i === r); b.setAttribute("aria-pressed", i === r); }); };
    const test = () => {
      if (l != null && r != null) {
        const a = L[l], b = R[r], h = q.left[l];
        if (h === q.right[r]) {
          pairs.push([a, b]);
          [a, b].forEach(x => { x.disabled = true; x.classList.add("right"); });
          tip.textContent = `連對了：${h.name}`;
          lines();
        } else {
          wrong.add(h);
          tip.textContent = `這句不是${h.name}卦，再想想。`;
          [a, b].forEach(x => { x.classList.add("wrong"); setTimeout(() => x.classList.remove("wrong"), 700); });
        }
        l = r = null;
      }
      mark();
      if (pairs.length === L.length) { tip.remove(); over([...wrong]); }
    };
    L.forEach((b, i) => b.addEventListener("click", () => { l = l === i ? null : i; test(); }));
    R.forEach((b, i) => b.addEventListener("click", () => { r = r === i ? null : i; test(); }));
    new ResizeObserver(lines).observe(svg); // 轉向或字體載入後重新畫線
  }

  function view(kind, arg) {
    if (kind === "list") { list(); return window.scrollTo(0, 0); }
    if (kind === "names") { names(); return window.scrollTo(0, 0); }
    if (kind === "go") return start(arg);
    home();
  }
  window.Exam = { init(el, tools) { app = el; X = tools; }, view, known: () => known(get()), paper };
})();
