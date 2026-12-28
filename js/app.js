// 主程式：頁面切換、卜卦流程、結果呈現、學習、練習與紀錄。
(function () {
  const Yi = window.Yi;
  const app = document.getElementById("app");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- 本機儲存 ----------
  const Store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
    set(key, val) { localStorage.setItem(key, JSON.stringify(val)); },
    records() { return Store.get("yi.records", []); },
    saveRecord(r) {
      const list = Store.records().filter(x => x.id !== r.id);
      list.unshift(r);
      Store.set("yi.records", list);
    },
    deleteRecord(id) { Store.set("yi.records", Store.records().filter(x => x.id !== id)); }
  };

  // ---------- 卦畫 ----------
  // bits 由初到上；畫面由上往下畫。
  function hexFigure(bits, moving = [], opts = {}) {
    const rows = [];
    for (let i = 5; i >= 0; i--) {
      const yang = bits[i] === "1";
      const mv = moving.includes(i);
      rows.push(`<div class="yao ${yang ? "yang" : "yin"} ${mv ? "mv" : ""}"><i></i><i></i>${mv && opts.marks !== false ? `<b class="mark">${yang ? "○" : "✕"}</b>` : ""}</div>`);
    }
    return `<div class="hexfig ${opts.small ? "small" : ""}">${rows.join("")}</div>`;
  }
  function triFigure(bits) {
    const rows = [];
    for (let i = 2; i >= 0; i--) rows.push(`<div class="yao ${bits[i] === "1" ? "yang" : "yin"}"><i></i><i></i></div>`);
    return `<div class="hexfig tri">${rows.join("")}</div>`;
  }

  function hexCard(hex, moving, caption) {
    const t = Yi.trigrams(hex);
    return `<div class="hexcard">
      <div class="cap">${caption}</div>
      ${hexFigure(hex.bits, moving)}
      <div class="hexname">${hex.name}</div>
      <div class="hexsub">第 ${hex.n} 卦・${Yi.fullName(hex)}</div>
      <div class="hexsub">上${t.upper.name}${t.upper.symbol}　下${t.lower.name}${t.lower.symbol}</div>
    </div>`;
  }

  // ---------- 經文區塊 ----------
  function focusKey(f) { return `${f.hex.n}-${f.part}-${f.line ?? ""}`; }

  // 白話解釋與生活例子（js/data/plain.js）。pair 是 [白話, 例子]，或只有白話的字串。
  function plainBox(pair) {
    if (!pair) return "";
    const [say, eg] = Array.isArray(pair) ? pair : [pair, ""];
    return `<div class="plain"><p><span class="pl">白話</span>${esc(say)}</p>${eg ? `<p class="eg"><span class="pl">例子</span>${esc(eg)}</p>` : ""}</div>`;
  }

  function textBlock(hex, { moving = [], focus = null, open = true } = {}) {
    const P = new Set((focus?.primary || []).map(focusKey));
    const S = new Set((focus?.secondary || []).map(focusKey));
    const cls = k => (P.has(k) ? "hl-primary" : S.has(k) ? "hl-secondary" : "");
    const jk = `${hex.n}-judgment-`;
    const pl = (window.PLAIN || {})[hex.n] || {};
    const lines = hex.lines.map((L, i) => ({ L, i })).reverse().map(({ L, i }) => {
      const k = `${hex.n}-line-${i}`;
      return `<div class="line-text ${moving.includes(i) ? "is-moving" : ""} ${cls(k)}">
        <div class="lt-head"><span class="lbl">${L.label}</span>${moving.includes(i) ? '<span class="tag">變爻</span>' : ""}</div>
        <div class="lt-body">${esc(L.text)}</div>
        ${plainBox((pl.l || [])[i])}
        <div class="lt-xiang"><span>小象</span>${esc(L.xiang)}</div>
      </div>`;
    }).join("");
    const use = hex.use ? `<div class="line-text ${cls(`${hex.n}-use-`)}">
        <div class="lt-head"><span class="lbl">${hex.use.label}</span></div>
        <div class="lt-body">${esc(hex.use.text)}</div>
        ${plainBox(pl.u)}
        <div class="lt-xiang"><span>小象</span>${esc(hex.use.xiang)}</div></div>` : "";
    return `<details class="scripture" ${open ? "open" : ""}>
      <summary>${hex.name}卦（${Yi.fullName(hex)}）經文</summary>
      <div class="judg ${cls(jk)}"><span class="lbl">卦辭</span><p>${hex.name}：${esc(hex.judgment)}</p>${plainBox(pl.j)}</div>
      <div class="dxiang"><span class="lbl">大象</span><p>象曰：${esc(hex.xiang)}</p>${plainBox(pl.x)}</div>
      <div class="lines">${lines}${use}</div>
    </details>`;
  }

  function focusText(f) {
    if (f.part === "judgment") return `${f.hex.name}卦卦辭：「${f.hex.judgment}」`;
    if (f.part === "use") return `${f.hex.name}卦${f.hex.use.label}：「${f.hex.use.text}」`;
    const L = f.hex.lines[f.line];
    return `${f.hex.name}卦${L.label}：「${L.text}」`;
  }

  // ---- 直接解釋：依所問的類別，先用白話說這一卦是什麼意思 ----
  function topicText(hex, id) {
    const i = (window.TOPIC_ORDER || []).indexOf(id);
    return ((window.TOPIC_READ || {})[hex.n] || [])[i] || "";
  }
  function focusPlain(f) {
    const pl = (window.PLAIN || {})[f.hex.n] || {};
    if (f.part === "judgment") return pl.j;
    if (f.part === "use") return pl.u;
    return (pl.l || [])[f.line];
  }
  function focusName(f) {
    if (f.part === "judgment") return `${f.hex.name}卦卦辭`;
    if (f.part === "use") return `${f.hex.name}卦${f.hex.use.label}`;
    return `${f.hex.name}卦${f.hex.lines[f.line].label}`;
  }
  function answerBody(c, id) {
    const t = (window.QUESTION_TOPICS || []).find(x => x.id === id) || { name: "整體運勢" };
    const now = topicText(c.ben, id), next = c.zhi ? topicText(c.zhi, id) : "";
    return `
      <div class="ans-row"><span class="ans-lbl">${c.zhi ? "現在" : "結論"}</span><p><b>${c.ben.name}卦</b>・問${esc(t.name)}：${esc(now)}</p></div>
      ${c.zhi ? `<div class="ans-row"><span class="ans-lbl alt">之後</span><p>事情會往<b>${c.zhi.name}卦</b>發展：${esc(next)}</p></div>` : ""}
      ${id === "health" ? `<p class="small muted">身體不舒服請找醫生，占卜只當作提醒。</p>` : ""}`;
  }
  function answerHTML(rec, c) {
    const id = rec.topic || "overall";
    const f = c.focus.primary[0];
    const key = f ? focusPlain(f) : null;
    const topics = window.QUESTION_TOPICS || [];
    return `
      <section class="card answer">
        <h3>直接解釋</h3>
        <div class="ans-body">${answerBody(c, id)}</div>
        ${key ? `<div class="ans-key"><div class="ans-key-h">這次最要看的一句：${esc(focusName(f))}</div>${plainBox(key)}</div>` : ""}
        <p class="chg-link"><a class="btn" href="#/change/${c.ben.n}/${rec.values.map(v => v === 6 || v === 9 ? 1 : 0).join("")}">用圖卡看這次的變化</a></p>
        <p class="small muted">換個角度看這一卦（點一下就換）：</p>
        <div class="ans-topics">${topics.map(t => `<button class="ans-topic ${t.id === id ? "active" : ""}" data-topic="${t.id}">${esc(t.name)}</button>`).join("")}</div>
      </section>`;
  }
  function bindAnswer(root, rec) {
    const c = Yi.cast(rec.values);
    root.querySelectorAll(".ans-topic").forEach(b => b.addEventListener("click", () => {
      root.querySelectorAll(".ans-topic").forEach(x => x.classList.toggle("active", x === b));
      root.querySelector(".ans-body").innerHTML = answerBody(c, b.dataset.topic);
    }));
  }

  function resultHTML(rec) {
    const c = Yi.cast(rec.values);
    const rule = window.READING_RULES[c.moving.length].rule;
    const valuesRow = rec.values.map((v, i) => `<span>${Yi.POS[i]}：${v}</span>`).join("");
    return `
      <div class="result">
        <div class="meta">
          ${rec.question ? `<div class="q">問：${esc(rec.question)}</div>` : ""}
          <div class="who">${rec.subject === "other" ? `幫 ${esc(rec.subjectName || "他人")} 占・` : ""}${rec.practice ? "練習・" : ""}${new Date(rec.time).toLocaleString("zh-TW")}・${esc(rec.methodName)}</div>
        </div>
        <div class="hexpair">
          ${hexCard(c.ben, c.moving, "本卦")}
          ${c.zhi ? `<div class="arrow">→</div>${hexCard(c.zhi, [], "之卦")}` : `<div class="nochange">六爻皆不變<br>沒有之卦</div>`}
        </div>
        <div class="values">${valuesRow}</div>

        ${answerHTML(rec, c)}

        <section class="card guide">
          <h3>經文怎麼讀？</h3>
          <p>變爻 ${c.moving.length} 個${c.moving.length ? `：${c.moving.map(i => c.ben.lines[i].label).join("、")}` : ""}。</p>
          <p class="rule">${rule}</p>
          <div class="focus">
            ${c.focus.primary.map(f => `<div class="f primary"><span>主</span>${esc(focusText(f))}</div>`).join("")}
            ${c.focus.secondary.map(f => `<div class="f secondary"><span>輔</span>${esc(focusText(f))}</div>`).join("")}
          </div>
          <p class="small muted">取辭原則依朱熹《易學啟蒙》。這只是讀卦的起點，還要配合所問之事、卦象與上下卦一起體會。</p>
        </section>

        ${textBlock(c.ben, { moving: c.moving, focus: c.focus })}
        ${c.zhi ? textBlock(c.zhi, { focus: c.focus, open: c.moving.length >= 3 }) : ""}

        <section class="card notes">
          <h3>我的解讀</h3>
          <textarea class="note" rows="4" placeholder="寫下你對這一卦的理解…">${esc(rec.note || "")}</textarea>
          <h3>後續應驗</h3>
          <textarea class="outcome" rows="3" placeholder="事情後來怎麼發展？回頭對照，是最好的學習。">${esc(rec.outcome || "")}</textarea>
          <div class="row"><button class="btn primary save-note">儲存筆記</button><span class="saved muted"></span></div>
        </section>
      </div>`;
  }

  function bindNotes(root, rec) {
    root.querySelector(".save-note").addEventListener("click", () => {
      rec.note = root.querySelector(".note").value;
      rec.outcome = root.querySelector(".outcome").value;
      Store.saveRecord(rec);
      const s = root.querySelector(".saved");
      s.textContent = "已儲存 ✓";
      setTimeout(() => (s.textContent = ""), 2000);
    });
  }

  // ---------- 卜卦 ----------
  let activeMethod = null;
  function leaveMethod() { if (activeMethod?.unmount) activeMethod.unmount(); activeMethod = null; }

  function viewDivine() {
    const last = Store.get("yi.lastForm", { practice: false, method: "coins" });
    app.innerHTML = `
      <section class="card">
        <h2>起卦</h2>
        <div class="field"><span>想問哪一類的事？</span>
          <div class="topics">${(window.QUESTION_TOPICS || []).map(t => `<button class="topic" data-topic="${t.id}"><i>${t.icon}</i>${t.name}</button>`).join("")}</div>
          <div class="qpicks hidden"></div>
        </div>
        <label class="field"><span>所問之事</span>
          <textarea id="q" rows="3" placeholder="例如：這次換工作是否順利？（一次只問一件事，問得越具體越好）"></textarea></label>
        <label class="check"><input type="checkbox" id="practice" ${last.practice ? "checked" : ""}> 這是練習（紀錄裡會標示「練習」）</label>
      </section>
      <section class="card">
        <h2>起卦方法</h2>
        <div class="methods">
          ${window.METHODS.map(m => `
            <button class="method ${m.available ? "" : "disabled"} ${m.id === last.method && m.available ? "active" : ""}" data-id="${m.id}" ${m.available ? "" : "disabled"}>
              <b>${m.name}</b>${m.available ? "" : '<span class="soon">即將推出</span>'}<small>${m.desc}</small>
            </button>`).join("")}
        </div>
        <button class="btn primary big" id="start">開始起卦</button>
      </section>`;

    // 問題分類：點分類列出常見問法，點問法就填入，之後可以自己再改。
    const qbox = app.querySelector("#q"), picks = app.querySelector(".qpicks");
    app.querySelectorAll(".topic").forEach(b => b.addEventListener("click", () => {
      const on = !b.classList.contains("active");
      app.querySelectorAll(".topic").forEach(x => x.classList.toggle("active", on && x === b));
      const t = window.QUESTION_TOPICS.find(x => x.id === b.dataset.topic);
      picks.classList.toggle("hidden", !on);
      picks.innerHTML = on ? `<p class="hint">點一個問法帶入下方，再依你的情況修改（例如加上人名、時間）：</p>` +
        t.qs.map(q => `<button class="qpick">${esc(q)}</button>`).join("") : "";
      picks.querySelectorAll(".qpick").forEach(p => p.addEventListener("click", () => {
        qbox.value = p.textContent;
        picks.querySelectorAll(".qpick").forEach(x => x.classList.toggle("active", x === p));
        qbox.focus();
      }));
    }));
    let method = window.METHODS.find(m => m.id === last.method && m.available) ? last.method : "coins";
    app.querySelectorAll(".method:not(.disabled)").forEach(b => b.addEventListener("click", () => {
      method = b.dataset.id;
      app.querySelectorAll(".method").forEach(x => x.classList.toggle("active", x === b));
    }));
    app.querySelector("#start").addEventListener("click", () => {
      const form = {
        question: app.querySelector("#q").value.trim(),
        topic: (app.querySelector(".topic.active") || {}).dataset?.topic || "",
        practice: app.querySelector("#practice").checked,
        method
      };
      Store.set("yi.lastForm", { practice: form.practice, method });
      startCasting(form);
    });
  }

  let pendingForm = null;
  function startCasting(form) {
    pendingForm = form;
    if (location.hash === "#/cast") route(); else location.hash = "#/cast";
  }

  function runMethod(form) {
    const m = window.METHODS.find(x => x.id === form.method);
    app.innerHTML = `
      <section class="card casting">
        <div class="casting-head">
          <button class="btn ghost small" id="back">← 返回</button>
          <h2>${m.name}</h2>
        </div>
        ${form.question ? `<p class="q">問：${esc(form.question)}</p>` : ""}
        <div id="method-root"></div>
      </section>`;
    app.querySelector("#back").addEventListener("click", () => go("divine"));
    activeMethod = m;
    m.mount(app.querySelector("#method-root"), {
      onComplete(values) {
        leaveMethod();
        const rec = {
          id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          time: Date.now(), values, methodId: m.id, methodName: m.name,
          question: form.question, topic: form.topic, practice: form.practice,
          note: "", outcome: ""
        };
        Store.saveRecord(rec);
        pendingForm = null;
        location.hash = `#/record/${rec.id}/new`;
      }
    });
  }

  function showRecord(rec, fresh) {
    app.innerHTML = `
      <div class="toolbar">
        <button class="btn ghost small" id="back">← ${fresh ? "再占一卦" : "返回紀錄"}</button>
      </div>
      ${resultHTML(rec)}`;
    app.querySelector("#back").addEventListener("click", () => go(fresh ? "divine" : "records"));
    bindNotes(app, rec);
    bindAnswer(app, rec);
    window.scrollTo(0, 0);
  }

  // ---------- 學習 ----------
  function viewLearn(sub) {
    sub = sub || "course";
    const tabs = [["course", "課程"], ["intro", "入門"], ["trigrams", "八卦"], ["cards", "圖卡"], ["change", "變卦"], ["hexagrams", "六十四卦"]];
    app.innerHTML = `
      <div class="subtabs">${tabs.map(([k, n]) => `<a href="#/learn/${k}" class="${k === sub ? "active" : ""}">${n}</a>`).join("")}</div>
      <div id="learn-body"></div>`;
    const body = app.querySelector("#learn-body");
    if (sub === "course") window.Course.home();
    if (sub === "intro") body.innerHTML = learnIntro();
    if (sub === "trigrams") body.innerHTML = learnTrigrams();
    if (sub === "cards") body.innerHTML = learnCards();
    if (sub === "change") {
      body.innerHTML = learnChange();
      body.querySelector("#chg-rand").addEventListener("click", () => go(randomChange()));
    }
    if (sub === "hexagrams") {
      body.innerHTML = learnHexagrams();
      const input = body.querySelector("#hexsearch");
      input.addEventListener("input", () => {
        const q = input.value.trim();
        body.querySelectorAll(".hexgrid a").forEach(a => a.classList.toggle("hidden", q && !a.dataset.search.includes(q)));
      });
    }
  }

  function learnIntro() {
    return `
      <section class="card">
        <h2>易經是什麼？</h2>
        <p>《易經》（《周易》）由「經」與「傳」組成。<b>經</b>是六十四卦的卦畫、卦辭和爻辭；<b>傳</b>是後人解釋經文的十篇文章，又稱「十翼」，像〈彖傳〉、〈象傳〉、〈繫辭傳〉。</p>
        <p>卜卦就是用一個方法得到一個卦，再讀這個卦的經文，思考它和所問之事的關係。</p>
      </section>
      <section class="card">
        <h2>名詞解釋</h2>
        <dl class="glossary">${window.GLOSSARY.map(g => `<dt>${g.term}</dt><dd>${g.desc}</dd>`).join("")}</dl>
      </section>
      <section class="card">
        <h2>三枚銅錢法怎麼做？</h2>
        <ol class="steps">
          <li>準備三枚相同的銅錢（十元硬幣也可以）。約定「有字的一面」為<b>字</b>、另一面為<b>背</b>。</li>
          <li>靜心，把問題想清楚。一次只問一件事。</li>
          <li>三枚一起擲出。<b>字記 2、背記 3</b>，三枚相加：
            <table class="mini">
              <tr><th>結果</th><th>總和</th><th>名稱</th><th>畫成</th></tr>
              <tr><td>三個背</td><td>9</td><td>老陽</td><td>⚊ 陽爻，會變成陰（記 ○）</td></tr>
              <tr><td>兩字一背</td><td>7</td><td>少陽</td><td>⚊ 陽爻，不變</td></tr>
              <tr><td>一字兩背</td><td>8</td><td>少陰</td><td>⚋ 陰爻，不變</td></tr>
              <tr><td>三個字</td><td>6</td><td>老陰</td><td>⚋ 陰爻，會變成陽（記 ✕）</td></tr>
            </table></li>
          <li>共擲六次。第一次是<b>初爻</b>，畫在最下面，依序往上，第六次是<b>上爻</b>。</li>
          <li>六爻排成的就是<b>本卦</b>；把 ○ 和 ✕ 的爻翻轉，得到<b>之卦</b>。</li>
        </ol>
        <p class="small muted">註：字、背哪一面記 2 或 3，各家說法不同，自己固定一種用法就好。本平台採「背 3、字 2」。</p>
      </section>
      <section class="card">
        <h2>讀卦的原則（變爻取辭）</h2>
        <p>擲完之後，經文那麼多，要先看哪一段？以下是朱熹在《易學啟蒙》整理的原則，卜卦結果頁會自動幫你標出來：</p>
        <ul class="rules">${window.READING_RULES.map(r => `<li>${r.rule}</li>`).join("")}</ul>
      </section>`;
  }

  function learnTrigrams() {
    const order = ["111", "110", "101", "100", "011", "010", "001", "000"];
    return `
      <section class="card">
        <h2>八卦</h2>
        <p>八卦是三條爻的所有組合。記法口訣（朱熹〈八卦取象歌〉）：</p>
        <p class="verse">乾三連，坤六斷；震仰盂，艮覆碗；<br>離中虛，坎中滿；兌上缺，巽下斷。</p>
        <div class="trigrid">
          ${order.map(b => { const t = window.TRIGRAMS[b]; return `
            <div class="tri-card">
              ${triFigure(b)}
              <div class="t-name">${t.symbol} ${t.name}</div>
              <div class="t-info">象：${t.nature}・性：${t.trait}</div>
              <div class="t-info">家人：${t.family}・方位：${t.direction}</div>
              <div class="t-info">動物：${t.animal}・身體：${t.body}</div>
            </div>`; }).join("")}
        </div>
      </section>`;
  }

  // ---------- 圖卡（看圖記卦） ----------
  const cardImg = n => `img/cards/${String(n).padStart(2, "0")}.webp`;

  function learnCards() {
    return `
      <section class="card">
        <h2>看圖記卦</h2>
        <p class="muted">先看圖、記住紅字那句話，再點進去看意思。</p>
        <div class="cardgrid">
          ${window.HEXAGRAMS.map(h => `
            <a href="#/hex/${h.n}">
              <img src="${cardImg(h.n)}" alt="" width="864" height="1152" loading="lazy" decoding="async">
              <b>${h.n} ${h.name}</b><span>${window.CARDS[h.n].key}</span>
            </a>`).join("")}
        </div>
      </section>`;
  }

  function pictureCard(h) {
    const c = (window.CARDS || {})[h.n];
    if (!c) return "";
    const { upper, lower } = Yi.trigrams(h);
    const lake = t => t.nature === "澤" ? "澤（湖）" : t.nature;
    const both = upper === lower ? "也是" : "是";
    return `
      <section class="picard">
        <img src="${cardImg(h.n)}" alt="${h.name}卦插畫：${c.key}" width="864" height="1152">
        <div class="pic-body">
          <div class="pic-head">
            <span class="pic-name${h.name.length > 1 ? " two" : ""}">${h.name}</span>
            <div><b>${Yi.fullName(h)}</b><span>第 ${h.n} 卦・${c.py}</span><span>上面是${lake(upper)}，下面${both}${lake(lower)}</span></div>
            ${hexFigure(h.bits, [], { small: true })}
          </div>
          <p class="pic-key">${c.key}</p>
          <dl>${c.see.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>
          <p><b>意思：</b>${c.mean}</p>
          <p><b>例子：</b>${c.eg}</p>
        </div>
      </section>`;
  }

  // ---------- 變卦（4096 種） ----------
  const Seen = {
    all() { return new Set(Store.get("yi.seenChanges", [])); },
    add(i) { const s = Seen.all(); if (!s.has(i)) { s.add(i); Store.set("yi.seenChanges", [...s]); } return s.size; }
  };
  const randomChange = () => `change/${1 + Math.floor(Math.random() * 64)}/${pick(window.Changes.masks)}`;
  const moveName = m => m.length === 0 ? "都沒變" : m.length === 6 ? "六爻全變" : `第 ${m.map(i => i + 1).join("、")} 爻變`;

  function learnChange() {
    const seen = Seen.all();
    const per = {};
    seen.forEach(i => { const n = Math.floor((i - 1) / 64) + 1; per[n] = (per[n] || 0) + 1; });
    return `
      <section class="card chg-intro">
        <h2>變卦是什麼？</h2>
        <p>把卦想成一張圖。<b>有的線會變，圖就換成另一張</b>：第一張是「現在」，第二張是「之後」。</p>
        <div class="chg-demo">
          <figure><img src="${cardImg(1)}" alt="" width="864" height="1152"><figcaption>現在：乾</figcaption></figure>
          <span>第 1 爻變<br>→</span>
          <figure><img src="${cardImg(44)}" alt="" width="864" height="1152"><figcaption>之後：姤</figcaption></figure>
        </div>
        <ol class="chg-steps">
          <li><b>一個卦有 6 條線</b>，每一條叫一「爻」。從最下面往上數，最下面是第 1 爻。</li>
          <li><b>線有兩種：</b>整條的叫「陽」，中間斷開的叫「陰」。</li>
          <li><b>每一爻有 4 種結果：</b>陽不變、陰不變、陽變陰、陰變陽。</li>
          <li><b>6 條線都有 4 種</b>，4×4×4×4×4×4，一共 4096 種。</li>
        </ol>
        <p><b>第幾爻變，代表事情走到哪裡：</b></p>
        <ul class="chg-stage">${window.Changes.STAGE.map((s, i) => `<li><b>第 ${i + 1} 爻</b>${s}</li>`).join("")}</ul>
        <p class="muted">不用背。先隨便抽幾種來看，看多了就懂。</p>
        <div class="row"><a class="btn primary" href="#/change/1/100000">看第一個例子</a><button class="btn" id="chg-rand">隨機抽一種</button></div>
        <p class="small muted">你看過 ${seen.size} / 4096 種</p>
      </section>
      <section class="card">
        <h2>選一張圖開始</h2>
        <p class="muted">每張圖都有 64 種變化。</p>
        <div class="cardgrid mini">
          ${window.HEXAGRAMS.map(h => `
            <a href="#/change/${h.n}"><img src="${cardImg(h.n)}" alt="" width="864" height="1152" loading="lazy" decoding="async">
              <b>${h.n} ${h.name}</b><span>${per[h.n] ? `看過 ${per[h.n]} 種` : "還沒看"}</span></a>`).join("")}
        </div>
      </section>`;
  }

  function viewChangeList(n) {
    const h = Yi.hexByNumber(Number(n));
    if (!h) return go("learn/change");
    const seen = Seen.all();
    const groups = [[], [], [], [], [], [], []];
    window.Changes.masks.forEach(m => { const r = window.Changes.analyze(h.n, m); groups[r.count].push([m, r]); });
    const title = ["都沒有變", "1 爻變", "2 爻變", "3 爻變", "4 爻變", "5 爻變", "6 爻全變"];
    app.innerHTML = `
      <div class="toolbar"><a class="btn ghost small" href="#/learn/change">← 變卦</a><span class="spacer"></span><a class="btn ghost small" href="#/hex/${h.n}">看${h.name}卦圖卡</a></div>
      <section class="card">
        <h2>${h.name}卦的 64 種變化</h2>
        <p>「${window.CARDS[h.n].key}」，會變成哪一張圖？先從「1 爻變」看起，最好懂。</p>
        ${groups.map((g, i) => `
          <details class="chg-group" ${i === 1 ? "open" : ""}><summary>${title[i]}（${g.length} 種）</summary>
            <div class="cardgrid mini">${g.map(([m, r]) => `
              <a href="#/change/${h.n}/${m}"><img src="${cardImg(r.zhi.n)}" alt="" width="864" height="1152" loading="lazy" decoding="async">
                <b>${i ? "→ " : ""}${r.zhi.name}</b><span>${moveName(r.moving)}${seen.has(r.index) ? " ✓" : ""}</span></a>`).join("")}</div>
          </details>`).join("")}
      </section>`;
    window.scrollTo(0, 0);
  }

  function viewChange(n, mask, keepScroll) {
    const h = Yi.hexByNumber(Number(n));
    if (!h) return go("learn/change");
    if (mask === undefined) return viewChangeList(n);
    if (!/^[01]{6}$/.test(mask)) return go(`change/${h.n}`);
    const r = window.Changes.analyze(h.n, mask);
    const { ben, zhi, moving } = r;
    const seen = Seen.add(r.index);
    const at = i => { const k = (i + 4096) % 4096; return `#/change/${Math.floor(k / 64) + 1}/${window.Changes.masks[k % 64]}`; };
    const bar = yang => `<span class="hexfig small"><span class="yao ${yang ? "yang" : "yin"}"><i></i><i></i></span></span>`;
    const side = (x, cap) => `<a class="chg-side" href="#/hex/${x.n}"><em>${cap}</em><img src="${cardImg(x.n)}" alt="${x.name}卦插畫：${window.CARDS[x.n].key}" width="864" height="1152"><b>${x.name}</b><span>${window.CARDS[x.n].key}</span></a>`;
    app.innerHTML = `
      <div class="toolbar">
        <a class="btn ghost small" href="#/change/${h.n}">← ${h.name}卦 64 種</a><span class="spacer"></span>
        <a class="btn ghost small" href="${at(r.index - 2)}" aria-label="上一種">‹ 上一種</a>
        <a class="btn ghost small" href="${at(r.index)}" aria-label="下一種">下一種 ›</a>
      </div>
      <section class="card chg">
        <p class="small muted">第 ${r.index} 種 / 4096（你看過 ${seen} 種）</p>
        <h2>${r.count ? `${ben.name} → ${zhi.name}` : `${ben.name}，沒有變`}</h2>
        <div class="chg-pair ${r.count ? "" : "one"}">${side(ben, r.count ? "現在" : "現在和之後")}${r.count ? `<span class="chg-arrow">→</span>${side(zhi, "之後")}` : ""}</div>

        <h3>哪幾爻有變？</h3>
        <p class="small muted">點任何一條線，就能改成「變」或「不變」。</p>
        <div class="chg-lines">
          ${[5, 4, 3, 2, 1, 0].map(i => `
            <button class="chg-line ${mask[i] === "1" ? "on" : ""}" data-i="${i}" aria-pressed="${mask[i] === "1"}">
              <span class="chg-no">第 ${i + 1} 爻</span>${bar(ben.bits[i] === "1")}
              <span class="chg-st">${mask[i] === "1" ? `${ben.bits[i] === "1" ? "陽變陰" : "陰變陽"}` : "不變"}</span>${bar(zhi.bits[i] === "1")}
            </button>`).join("")}
        </div>
        <p class="chg-how"><span class="sig s${r.sign === "+" ? "p" : r.sign === "-" ? "m" : "e"}">${r.signText}</span>${r.how}</p>
      </section>
      ${r.answers.map(a => `
        <section class="card chg-ans">
          <h3>問：「${a.q}」</h3>
          <p><span class="ans-lbl">現在</span>${esc(a.now)}</p>
          ${a.steps.length ? `<div class="chg-turn"><b>變化在這裡</b><ul>${a.steps.map(s => `<li class="${s.main ? "main" : ""}"><b>第 ${s.i + 1} 爻・${s.stage}${s.main ? "（重點）" : ""}</b>${esc(s.text)}</li>`).join("")}
            ${a.still ? `<li class="main"><b>沒變的第 ${a.still.i + 1} 爻（重點）</b>${esc(a.still.text)}</li>` : ""}</ul></div>` : ""}
          ${a.next ? `<p><span class="ans-lbl alt">之後</span>${esc(a.next)}</p>` : ""}
          <p class="chg-end"><b>所以：</b>${a.end}</p>
        </section>`).join("")}
      <div class="row"><a class="btn primary" href="${at(r.index)}">看下一種</a><button class="btn" id="chg-rand">隨機抽一種</button></div>
      <p class="small muted">這是學習用的示範回答，只供參考；投資理財請自己評估風險。</p>`;
    app.querySelectorAll(".chg-line").forEach(b => b.addEventListener("click", () => {
      const i = Number(b.dataset.i);
      const m = mask.slice(0, i) + (mask[i] === "1" ? "0" : "1") + mask.slice(i + 1);
      history.replaceState(null, "", `#/change/${h.n}/${m}`);
      viewChange(h.n, m, true);
      app.querySelector(`.chg-line[data-i="${i}"]`).focus({ preventScroll: true });
    }));
    app.querySelector("#chg-rand").addEventListener("click", () => go(randomChange()));
    if (!keepScroll) window.scrollTo(0, 0);
  }

  function learnHexagrams() {
    return `
      <section class="card">
        <h2>六十四卦</h2>
        <input id="hexsearch" class="search" placeholder="搜尋卦名、卦序或上下卦，例如：屯、23、水火">
        <div class="hexgrid">
          ${window.HEXAGRAMS.map(h => `
            <a href="#/hex/${h.n}" data-search="${h.n} ${h.name} ${Yi.fullName(h)}">
              ${hexFigure(h.bits, [], { small: true })}
              <span class="n">${h.n}</span><span class="nm">${h.name}</span>
            </a>`).join("")}
        </div>
      </section>`;
  }

  function viewHex(n) {
    const h = Yi.hexByNumber(Number(n));
    if (!h) return go("learn/hexagrams");
    const prev = h.n > 1 ? h.n - 1 : 64, next = h.n < 64 ? h.n + 1 : 1;
    app.innerHTML = `
      <div class="toolbar">
        <a class="btn ghost small" href="#/learn/cards">← 圖卡</a>
        <span class="spacer"></span>
        <a class="btn ghost small" href="#/hex/${prev}">‹ ${Yi.hexByNumber(prev).name}</a>
        <a class="btn ghost small" href="#/hex/${next}">${Yi.hexByNumber(next).name} ›</a>
      </div>
      ${pictureCard(h)}
      <p class="chg-link"><a class="btn primary" href="#/course/hex/${h.n}">互動學這一卦</a> <a class="btn" href="#/change/${h.n}">看${h.name}卦的 64 種變化</a></p>
      <section class="card"><h2>為什麼叫「${h.name}」？</h2><p><b>${window.NAMES[h.n][0]}</b></p><p>${window.NAMES[h.n][1]}</p></section>
      ${textBlock(h)}`;
    window.scrollTo(0, 0);
  }

  // ---------- 練習 ----------
  const QUIZZES = {
    trigram: {
      name: "認八卦", desc: "看卦畫，選出是哪一卦。",
      make() {
        const keys = Object.keys(window.TRIGRAMS);
        const ans = pick(keys);
        const opts = shuffle([ans, ...shuffle(keys.filter(k => k !== ans)).slice(0, 3)]);
        return {
          prompt: `<div class="qfig">${triFigure(ans)}</div><p>這是哪一卦？</p>`,
          options: opts.map(k => ({ label: `${window.TRIGRAMS[k].symbol} ${window.TRIGRAMS[k].name}（${window.TRIGRAMS[k].nature}）`, correct: k === ans })),
          explain: `${window.TRIGRAMS[ans].name}，象${window.TRIGRAMS[ans].nature}，性${window.TRIGRAMS[ans].trait}。`
        };
      }
    },
    hexname: {
      name: "認卦名", desc: "看六爻卦畫，選出卦名。提示：先拆成上下兩個八卦。",
      make() {
        const ans = pick(window.HEXAGRAMS);
        const opts = shuffle([ans, ...shuffle(window.HEXAGRAMS.filter(h => h !== ans)).slice(0, 3)]);
        return {
          prompt: `<div class="qfig">${hexFigure(ans.bits)}</div><p>這是哪一卦？</p>`,
          options: opts.map(h => ({ label: `${h.name}（${Yi.fullName(h)}）`, correct: h === ans })),
          explain: `第 ${ans.n} 卦 ${Yi.fullName(ans)}：上${Yi.trigrams(ans).upper.name}下${Yi.trigrams(ans).lower.name}。卦辭：${ans.judgment}`,
          plain: ((window.PLAIN || {})[ans.n] || {}).j,
          link: `#/hex/${ans.n}`
        };
      }
    },
    coinvalue: {
      name: "銅錢判讀", desc: "看三枚銅錢的結果，判斷是哪一種爻。",
      make() {
        const faces = [0, 1, 2].map(() => Yi.tossCoin());
        const v = faces.reduce((a, b) => a + b, 0);
        const coin = f => `<span class="qcoin" title="${f === 3 ? "背" : "字"}"><img src="img/coin-${f === 3 ? "back" : "front"}.webp" alt="${f === 3 ? "背面（3）" : "字面（2）"}"></span>`;
        return {
          prompt: `<div class="qcoins">${faces.map(coin).join("")}</div><p>這一次擲出的是？（字＝2、背＝3）</p>`,
          options: [6, 7, 8, 9].map(x => ({ label: `${x} ${Yi.VALUE_INFO[x].name}${Yi.VALUE_INFO[x].moving ? "（變）" : ""}`, correct: x === v })),
          explain: `${faces.map(f => (f === 3 ? 3 : 2)).join(" + ")} = ${v}，${Yi.VALUE_INFO[v].name}。`
        };
      }
    },
    zhigua: {
      name: "找之卦", desc: "本卦有變爻時，變出來的之卦是哪一卦？",
      make() {
        const values = [0, 0, 0, 0, 0, 0].map(() => [6, 7, 8, 9][Math.floor(Math.random() * 4)]);
        if (!values.some(v => v === 6 || v === 9)) values[Math.floor(Math.random() * 6)] = pick([6, 9]);
        const c = Yi.cast(values);
        const opts = shuffle([c.zhi, ...shuffle(window.HEXAGRAMS.filter(h => h !== c.zhi)).slice(0, 3)]);
        return {
          prompt: `<div class="qfig">${hexFigure(c.ben.bits, c.moving)}</div><p>本卦是<b>${c.ben.name}</b>，○ ✕ 是變爻。之卦是？</p>`,
          options: opts.map(h => ({ label: `${h.name}（${Yi.fullName(h)}）`, correct: h === c.zhi })),
          explain: `把 ${c.moving.map(i => c.ben.lines[i].label).join("、")} 翻轉，得到 ${Yi.fullName(c.zhi)}。`
        };
      }
    },
    yaoci: {
      name: "爻辭出處", desc: "讀一條爻辭，猜猜它出自哪一卦。",
      make() {
        const ans = pick(window.HEXAGRAMS);
        const li = Math.floor(Math.random() * 6), L = ans.lines[li];
        const opts = shuffle([ans, ...shuffle(window.HEXAGRAMS.filter(h => h !== ans)).slice(0, 3)]);
        return {
          prompt: `<blockquote class="qtext">${esc(L.label)}：${esc(L.text)}</blockquote><p>這條爻辭出自哪一卦？</p>`,
          options: opts.map(h => ({ label: `${h.name}（${Yi.fullName(h)}）`, correct: h === ans })),
          explain: `出自第 ${ans.n} 卦 ${ans.name}・${L.label}。小象：${L.xiang}`,
          plain: (((window.PLAIN || {})[ans.n] || {}).l || [])[li],
          link: `#/hex/${ans.n}`
        };
      }
    }
  };

  function viewPractice(id) {
    const scores = Store.get("yi.scores", {});
    if (!id || !QUIZZES[id]) {
      app.innerHTML = `
        <section class="card">
          <h2>卦意考試</h2>
          <p>卜到這一卦是什麼意思？搭配感情、工作、財運等主題，用選擇題、填空題、連連看考考自己。</p>
          <p class="small muted">已經懂 ${window.Exam.known()}／64 卦</p>
          <a class="btn primary big" href="#/exam">去考試</a>
        </section>
        <section class="card">
          <h2>其他練習</h2>
          <p>從小測驗熟悉卦象與經文。想練習實際卜卦，到「卜卦」頁勾選「這是練習」即可。</p>
          <div class="quizlist">
            ${Object.entries(QUIZZES).map(([k, q]) => { const s = scores[k] || { right: 0, total: 0 }; return `
              <a class="quizitem" href="#/practice/${k}">
                <b>${q.name}</b><small>${q.desc}</small>
                <span class="score">${s.total ? `答對 ${s.right} / ${s.total}（${Math.round((s.right / s.total) * 100)}%）` : "還沒練習"}</span>
              </a>`; }).join("")}
          </div>
          <button class="btn ghost small" id="reset-scores">清除成績</button>
        </section>`;
      app.querySelector("#reset-scores").addEventListener("click", () => {
        if (confirm("確定要清除所有練習成績？")) { Store.set("yi.scores", {}); viewPractice(); }
      });
      return;
    }
    const quiz = QUIZZES[id];
    let streak = 0;
    function round() {
      const q = quiz.make();
      const s = Store.get("yi.scores", {})[id] || { right: 0, total: 0 };
      app.innerHTML = `
        <div class="toolbar"><a class="btn ghost small" href="#/practice">← 練習</a><span class="spacer"></span>
          <span class="muted small">連續答對 ${streak}・累計 ${s.right}/${s.total}</span></div>
        <section class="card quiz">
          <h2>${quiz.name}</h2>
          ${q.prompt}
          <div class="options">${q.options.map((o, i) => `<button class="btn opt" data-i="${i}">${o.label}</button>`).join("")}</div>
          <div class="explain hidden"></div>
          <button class="btn primary big next hidden">下一題</button>
        </section>`;
      app.querySelectorAll(".opt").forEach(b => b.addEventListener("click", () => {
        const o = q.options[Number(b.dataset.i)];
        app.querySelectorAll(".opt").forEach((x, i) => { x.disabled = true; if (q.options[i].correct) x.classList.add("right"); });
        if (!o.correct) b.classList.add("wrong");
        streak = o.correct ? streak + 1 : 0;
        const all = Store.get("yi.scores", {});
        all[id] = { right: (all[id]?.right || 0) + (o.correct ? 1 : 0), total: (all[id]?.total || 0) + 1 };
        Store.set("yi.scores", all);
        const ex = app.querySelector(".explain");
        ex.innerHTML = `<b>${o.correct ? "答對了！" : "再想想。"}</b> ${esc(q.explain)}${q.link ? ` <a href="${q.link}">看全卦 →</a>` : ""}${plainBox(q.plain)}`;
        ex.classList.remove("hidden");
        app.querySelector(".next").classList.remove("hidden");
      }));
      app.querySelector(".next").addEventListener("click", round);
    }
    round();
  }

  // ---------- 紀錄 ----------
  function viewRecords() {
    let filter = Store.get("yi.recFilter", "all");
    if (!["all", "real", "practice"].includes(filter)) filter = "all";
    const all = Store.records();
    const list = all.filter(r => filter === "all" || (filter === "real" && !r.practice) || (filter === "practice" && r.practice));
    app.innerHTML = `
      <section class="card">
        <h2>占卜紀錄</h2>
        <div class="seg filters">
          ${[["all", "全部"], ["real", "正式"], ["practice", "練習"]].map(([k, n]) => `<button class="seg-btn ${k === filter ? "active" : ""}" data-f="${k}">${n}</button>`).join("")}
        </div>
        ${list.length ? `<ul class="reclist">${list.map(r => { const c = Yi.cast(r.values); return `
          <li data-id="${r.id}">
            ${hexFigure(c.ben.bits, c.moving, { small: true, marks: false })}
            <div class="rec-main">
              <div class="rec-title">${c.ben.name}${c.zhi ? ` → ${c.zhi.name}` : ""}${r.practice ? ' <span class="tag">練習</span>' : ""}${r.subject === "other" ? ` <span class="tag alt">${esc(r.subjectName || "他人")}</span>` : ""}</div>
              <div class="rec-q">${esc(r.question || "（未填寫問題）")}</div>
              <div class="rec-time muted small">${new Date(r.time).toLocaleString("zh-TW")}${r.note ? "・有筆記" : ""}${r.outcome ? "・有應驗" : ""}</div>
            </div>
            <button class="del" title="刪除" aria-label="刪除這筆紀錄">✕</button>
          </li>`; }).join("")}</ul>` : `<p class="muted">還沒有紀錄。到「卜卦」頁起第一卦吧。</p>`}
      </section>
      <section class="card">
        <h3>備份</h3>
        <p class="small muted">紀錄只存在這台裝置的瀏覽器裡。換手機或清除瀏覽器資料前，請先匯出備份。</p>
        <div class="row">
          <button class="btn" id="export">匯出備份</button>
          <label class="btn">匯入備份<input type="file" id="import" accept="application/json" hidden></label>
        </div>
      </section>`;
    app.querySelectorAll("[data-f]").forEach(b => b.addEventListener("click", () => { Store.set("yi.recFilter", b.dataset.f); viewRecords(); }));
    app.querySelectorAll(".reclist li").forEach(li => {
      li.addEventListener("click", e => {
        const rec = all.find(r => r.id === li.dataset.id);
        if (e.target.closest(".del")) {
          if (confirm("確定要刪除這筆紀錄？")) { Store.deleteRecord(rec.id); viewRecords(); }
          return;
        }
        location.hash = `#/record/${rec.id}`;
      });
    });
    app.querySelector("#export").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify({ app: "i-ching", version: 1, records: Store.records(), scores: Store.get("yi.scores", {}), course: Store.get("yi.course", {}), exam: Store.get("yi.exam", {}) }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `易經紀錄-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    app.querySelector("#import").addEventListener("change", async e => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        const incoming = Array.isArray(data) ? data : data.records;
        if (!Array.isArray(incoming)) throw new Error();
        const map = new Map(Store.records().map(r => [r.id, r]));
        incoming.filter(r => r && r.id && Array.isArray(r.values) && r.values.length === 6).forEach(r => map.set(r.id, r));
        Store.set("yi.records", [...map.values()].sort((a, b) => b.time - a.time));
        if (data.exam && typeof data.exam === "object") {  // 卦意考試：同一卦以這台的成績為準
          const mine = Store.get("yi.exam", {});
          Store.set("yi.exam", { ...data.exam, ...mine, hex: { ...data.exam.hex, ...mine.hex } });
        }
        if (data.course && typeof data.course === "object") {  // 課程進度：兩邊合併，不蓋掉這台已學的
          const mine = Store.get("yi.course", {}), merged = {};
          ["basic", "done", "miss", "test"].forEach(k => { merged[k] = { ...data.course[k], ...mine[k] }; });
          Store.set("yi.course", merged);
        }
        alert(`已匯入 ${incoming.length} 筆紀錄。`);
        viewRecords();
      } catch { alert("檔案格式不正確，無法匯入。"); }
    });
  }

  // ---------- 路由 ----------
  function go(path) { location.hash = "#/" + path; }

  function route() {
    leaveMethod();
    const [page, arg, extra] = location.hash.replace(/^#\/?/, "").split("/");
    const tab = ["learn", "hex", "change", "course"].includes(page) ? "learn" : page === "exam" ? "practice" : page === "record" ? (extra === "new" ? "divine" : "records") : page === "cast" ? "divine" : (page || "divine");
    document.querySelectorAll(".tabbar a").forEach(a => a.classList.toggle("active", a.dataset.tab === tab));
    switch (page) {
      case "learn": viewLearn(arg); break;
      case "hex": viewHex(arg); break;
      case "exam": window.Exam.view(arg, extra); break;
      case "course": arg ? window.Course.view(arg, extra) : viewLearn("course"); break;
      case "change": viewChange(arg, extra); break;
      case "practice": viewPractice(arg); break;
      case "records": viewRecords(); break;
      case "cast":
        pendingForm ? runMethod(pendingForm) : go("divine");
        break;
      case "record": {
        const rec = Store.records().find(r => r.id === arg);
        rec ? showRecord(rec, extra === "new") : go("records");
        break;
      }
      default: viewDivine();
    }
    if (page !== "record") window.scrollTo(0, 0);
  }

  window.Exam.init(app, { Store, pick, shuffle, go, hexFigure, triFigure });
  window.Course.init(app, { Store, esc, pick, shuffle, go, hexFigure, triFigure });
  window.addEventListener("hashchange", route);
  route();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
