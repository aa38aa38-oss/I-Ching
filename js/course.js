// 看圖學易經：互動課程（學習頁「課程」）。
// 網址：#/course 首頁、#/course/basic/1～2 先修、#/course/hex/卦序 單卦、#/course/test/1～8 章考、#/course/review 複習。
// 進度存在 yi.course：{ basic:{1:1}, done:{卦序:時間}, miss:{卦序:還要再複習幾次}, test:{章:最高分} }
(function () {
  const ORDER = ["111", "000", "100", "010", "001", "011", "101", "110"]; // 章節順序（上面的卦），每章裡面也照這個順序
  const { TRIGRAMS: T, COURSE: C, COURSE_TRI: TR, COURSE_POS: P, CARDS, HEXAGRAMS: H, Yi } = window;
  const NUM = ["一", "二", "三", "四", "五", "六", "七", "八"];
  const SIGN = { "+": ["可以往前", "sp"], "=": ["慢慢來", "se"], "-": ["先停一下", "sm"] };
  let app, X; // X＝app.js 給的共用工具

  const imgOf = n => `img/cards/${String(n).padStart(2, "0")}.webp`;
  const nat = b => (T[b].nature === "澤" ? "湖" : T[b].nature);
  const chapterOf = c => {
    const up = ORDER[c - 1];
    return [up, ...ORDER.filter(b => b !== up)].map(lo => Yi.hexByBits(lo + up));
  };
  const chapterNo = h => ORDER.indexOf(h.bits.slice(3)) + 1;
  const path = () => ORDER.flatMap((_, i) => chapterOf(i + 1));

  const Prog = {
    get() { return Object.assign({ basic: {}, done: {}, miss: {}, test: {} }, X.Store.get("yi.course", {})); },
    edit(fn) { const p = Prog.get(); fn(p); X.Store.set("yi.course", p); return p; }
  };

  const triPic = (b, cls = "") => `<span class="tripic ${cls}" role="img" aria-label="${nat(b)}" style="background-image:url(${imgOf(TR[b].card)});background-position:${TR[b].pos}"></span>`;
  const bar = yang => `<span class="yao ${yang ? "yang" : "yin"}"><i></i><i></i></span>`;
  const top = (back, label, right = "") => `<div class="toolbar"><a class="btn ghost small" href="#/${back}">← ${label}</a><span class="spacer"></span><span class="muted small">${right}</span></div>`;
  const toTop = () => window.scrollTo(0, 0);

  // ---------- 課程首頁 ----------
  function home() {
    const p = Prog.get(), n = Object.keys(p.done).length;
    const basicLeft = [1, 2].find(i => !p.basic[i]);
    const nextHex = path().find(h => !p.done[h.n]);
    const next = basicLeft ? [`course/basic/${basicLeft}`, basicLeft === 1 ? "先認八張圖" : "爬六階樓梯"]
      : nextHex ? [`course/hex/${nextHex.n}`, `${nextHex.name}卦：${CARDS[nextHex.n].key}`] : ["course/review", "全部學完了，來複習"];
    const openCh = basicLeft ? 0 : nextHex ? chapterNo(nextHex) : 0;
    app.querySelector("#learn-body").innerHTML = `
      <section class="card">
        <h2>看圖學易經</h2>
        <p>不用背古文。每一卦看一張圖、記一句話，再像爬樓梯一樣認識六條線。</p>
        <div class="cbar" role="img" aria-label="64 卦學會 ${n} 卦"><i style="width:${n / 64 * 100}%"></i></div>
        <p class="small muted">64 卦已學會 ${n} 卦</p>
        <a class="btn primary big" href="#/${next[0]}">${n || p.basic[1] ? "繼續" : "開始"}：${next[1]}</a>
        ${n ? `<a class="btn big" href="#/course/review">複習學過的卦</a>` : ""}
      </section>
      <section class="card">
        <h2>先修：兩堂小課</h2>
        <div class="cbasic">
          <a href="#/course/basic/1">${triPic("101")}<b>先認八張圖</b><span>${p.basic[1] ? "✓ 學會了" : "天地雷水山風火湖"}</span></a>
          <a href="#/course/basic/2"><span class="tripic" style="background-image:url(${imgOf(46)});background-position:50% 40%"></span><b>爬六階樓梯</b><span>${p.basic[2] ? "✓ 學會了" : "六條線的位置"}</span></a>
        </div>
      </section>
      ${ORDER.map((b, i) => {
        const hs = chapterOf(i + 1), d = hs.filter(h => p.done[h.n]).length;
        return `<details class="card cch" ${openCh === i + 1 ? "open" : ""}>
          <summary>${triPic(b, "sm")}<span><b>第${NUM[i]}章　上面都是${nat(b)}</b><small>學會 ${d}／8${p.test[i + 1] != null ? `・章考 ${p.test[i + 1]} 分` : ""}</small></span></summary>
          <div class="cgrid">${hs.map(h => `<a href="#/course/hex/${h.n}" class="${p.done[h.n] ? "got" : ""}"><img src="${imgOf(h.n)}" alt="" width="864" height="1152" loading="lazy" decoding="async"><b>${h.name}</b></a>`).join("")}</div>
          <a class="btn big" href="#/course/test/${i + 1}">第${NUM[i]}章考試</a>
        </details>`;
      }).join("")}`;
  }

  // ---------- 先修一：八張圖 ----------
  function basic1() {
    let i = 0;
    (function card() {
      const b = ORDER[i], t = TR[b];
      app.innerHTML = `${top("course", "課程", `${i + 1}／8`)}
        <section class="card cstep">
          <h2>${i === 0 ? "所有的卦，都是這八張圖拼起來的" : "先認八張圖"}</h2>
          ${i === 0 ? `<p>線只有兩種：<b>一整條</b>叫「陽」，<b>斷成兩段</b>叫「陰」。三條線疊起來，就是一張圖。</p>` : ""}
          <div class="ctri">${triPic(b, "big")}<div>${X.triFigure(b)}<b class="cbig">${nat(b)}</b><span class="muted">古名「${T[b].name}」</span></div></div>
          <p class="cshape">${t.shape}</p>
          <p class="chook">${t.hook}</p>
          <div class="cnav"><button class="btn" data-go="-1" ${i ? "" : "disabled"}>上一張</button><button class="btn primary" data-go="1">${i < 7 ? "下一張" : "考考我"}</button></div>
        </section>`;
      app.querySelectorAll("[data-go]").forEach(x => x.addEventListener("click", () => {
        i += Number(x.dataset.go);
        if (i > 7) runQuiz({ title: "八張圖小考", back: "course", make: () => X.shuffle(ORDER).map((k, j) => (j % 2 ? qTriPic(k) : qTriLine(k))),
          end: () => { Prog.edit(p => { p.basic[1] = 1; }); return { msg: "八張圖都認得了！", next: ["course/basic/2", "下一課：爬六階樓梯"] }; } });
        else card();
        toTop();
      }));
    })();
    toTop();
  }
  const triOpts = k => X.shuffle([k, ...X.shuffle(ORDER.filter(b => b !== k)).slice(0, 3)]);
  const qTriLine = k => ({ ask: `<div class="qfig">${X.triFigure(k)}</div><p>這三條線是哪張圖？</p>`, pics: true, opts: triOpts(k).map(b => ({ html: `${triPic(b)}<b>${nat(b)}</b>`, ok: b === k })), why: `${TR[k].shape}＝${nat(k)}。${TR[k].hook}` });
  const qTriPic = k => ({ ask: `<div class="ctri one">${triPic(k, "big")}</div><p>「${nat(k)}」的三條線長怎樣？</p>`, pics: true, opts: triOpts(k).map(b => ({ html: X.triFigure(b), ok: b === k })), why: `${nat(k)}＝${TR[k].shape}。${TR[k].hook}` });

  // ---------- 先修二：六個位置 ----------
  function basic2() {
    let i = 0;
    app.innerHTML = `${top("course", "課程")}
      <section class="card cstep">
        <h2>六條線，就像爬六階樓梯</h2>
        <p>一個卦有六條線，每條叫一「爻」（音同「搖」）。<b>從最下面開始數</b>，往上爬。</p>
        <div class="cpic"><img src="${imgOf(46)}" alt="一棵大樹，樓梯從樹根繞到樹頂" width="864" height="1152">
          ${P.map((s, k) => `<button class="cdot" data-k="${k}" style="left:${s.at[0]}%;top:${s.at[1]}%" aria-label="第 ${k + 1} 爻">${k + 1}</button>`).join("")}</div>
        <div class="csay" aria-live="polite"></div>
        <div class="cnav"><button class="btn primary" id="cnext"></button></div>
      </section>`;
    const say = app.querySelector(".csay"), next = app.querySelector("#cnext");
    function show(k) {
      i = Math.max(i, k);
      app.querySelectorAll(".cdot").forEach((d, j) => { d.classList.toggle("on", j === k); d.classList.toggle("seen", j <= i); });
      say.innerHTML = `<b>第 ${k + 1} 爻・${P[k].name}（${P[k].say}）</b><p>${P[k].tip}</p>`;
      next.textContent = i < 5 ? "往上爬一階" : "下一步：線的名字";
    }
    app.querySelectorAll(".cdot").forEach(d => d.addEventListener("click", () => show(Number(d.dataset.k))));
    next.addEventListener("click", () => (i < 5 ? show(i + 1) : names()));
    show(0);
    toTop();
  }
  function names() {
    app.innerHTML = `${top("course", "課程")}
      <section class="card cstep">
        <h2>線的名字，只有兩個零件</h2>
        <p>完整的線叫<b>九</b>，斷開的線叫<b>六</b>。再加上位置，就是它的名字。</p>
        <div class="cnames">${[5, 4, 3, 2, 1, 0].map(k => { const y = "101010"[k] === "1"; return `<div><span>第 ${k + 1} 爻</span>${bar(y)}<b>${Yi.lineLabel(k, y)}</b></div>`; }).join("")}</div>
        <p>最下面叫「初」（開始），最上面叫「上」（到頂），中間就叫二、三、四、五。</p>
        <div class="cnav"><button class="btn primary" id="cnext">考考我</button></div>
      </section>`;
    app.querySelector("#cnext").addEventListener("click", () => runQuiz({
      title: "六個位置小考", back: "course",
      make: () => X.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3).map(qPos).concat(X.shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3).map(qName)),
      end: () => { Prog.edit(p => { p.basic[2] = 1; }); return { msg: "樓梯爬完了，可以開始學 64 卦！", next: ["course/hex/1", "第一卦：乾"] }; }
    }));
    toTop();
  }
  const four = (k, all) => X.shuffle([k, ...X.shuffle(all.filter(x => x !== k)).slice(0, 3)]);
  const qPos = k => ({ ask: `<p class="cq">「${P[k].name}・${P[k].say}」是第幾爻？</p>`, opts: four(k, [0, 1, 2, 3, 4, 5]).sort().map(j => ({ html: `第 ${j + 1} 爻`, ok: j === k })), why: `第 ${k + 1} 爻是${P[k].name}。${P[k].tip}` });
  const qName = k => {
    const y = Math.random() < .5, ans = Yi.lineLabel(k, y), o = (k + 1 + Math.floor(Math.random() * 5)) % 6;
    const opts = X.shuffle([ans, Yi.lineLabel(k, !y), Yi.lineLabel(o, y), Yi.lineLabel(o, !y)]);
    return { ask: `<div class="cnames one"><div><span>第 ${k + 1} 爻</span>${bar(y)}<b>？</b></div></div><p>這條線叫什麼？</p>`, opts: opts.map(s => ({ html: s, ok: s === ans })), why: `${y ? "完整的線叫九" : "斷開的線叫六"}，第 ${k + 1} 爻，所以是「${ans}」。` };
  };

  // ---------- 單卦課程：四步 ----------
  const STEPS = ["看圖", "拆開", "六爻", "小考"];
  function lesson(n, step = 0) {
    const h = Yi.hexByNumber(Number(n));
    if (!h) return X.go("course");
    const c = C[h.n], card = CARDS[h.n];
    const head = `${top("course", "課程", `第 ${h.n} 卦・${Yi.fullName(h)}`)}
      <ol class="csteps">${STEPS.map((s, i) => `<li><button data-s="${i}" class="${i === step ? "on" : i < step ? "past" : ""}" ${i === step ? 'aria-current="step"' : ""}>${s}</button></li>`).join("")}</ol>`;
    const bind = () => {
      app.querySelectorAll("[data-s]").forEach(b => b.addEventListener("click", () => lesson(h.n, Number(b.dataset.s))));
      toTop();
    };

    if (step === 0) {
      const seen = new Set();
      app.innerHTML = `${head}<section class="card cstep">
          <h2>${h.name}（${card.py}）</h2>
          <p class="chint">點圖上的三個圈圈，找出三個線索。</p>
          <div class="cpic"><img src="${imgOf(h.n)}" alt="${h.name}卦插畫：${card.key}" width="864" height="1152">
            ${c.at.map((a, i) => `<button class="cdot" data-k="${i}" style="left:${a[0]}%;top:${a[1]}%" aria-label="線索 ${i + 1}">${i + 1}</button>`).join("")}</div>
          <div class="csay" aria-live="polite"><p class="muted">還沒點線索</p></div>
          <p class="pic-key ckey hidden">${card.key}</p>
          <div class="cnav"><button class="btn primary" id="cnext">下一步：拆開來看</button></div>
        </section>`;
      app.querySelectorAll(".cdot").forEach(d => d.addEventListener("click", () => {
        const k = Number(d.dataset.k);
        seen.add(k);
        app.querySelectorAll(".cdot").forEach((x, j) => { x.classList.toggle("on", j === k); x.classList.toggle("seen", seen.has(j)); });
        app.querySelector(".csay").innerHTML = `<b>${card.see[k][0]}</b><p>${card.see[k][1]}</p>`;
        if (seen.size === 3) {
          app.querySelector(".chint").textContent = "三個線索都找到了，記住下面這句話。";
          app.querySelector(".ckey").classList.remove("hidden");
        }
      }));
      app.querySelector("#cnext").addEventListener("click", () => lesson(h.n, 1));
      return bind();
    }

    if (step === 1) {
      const lo = h.bits.slice(0, 3), up = h.bits.slice(3), mine = Array(6).fill(null);
      const half = (b, w) => `<div>${triPic(b)}<div class="cfig">${[2, 1, 0].map(i => bar(b[i] === "1")).join("")}</div><b>${w}${nat(b)}</b></div>`;
      app.innerHTML = `${head}<section class="card cstep">
          <h2>${h.name}＝${nat(up)}＋${nat(lo)}</h2>
          <div class="csplit">${half(up, "上面")}${half(lo, "下面")}</div>
          <p class="chook">${c.mix}</p>
          <h2 class="xgap">為什麼叫「${h.name}」？</h2>
          <p><b>${window.NAMES[h.n][0]}</b></p><p>${window.NAMES[h.n][1]}</p>
        </section>
        <section class="card cstep">
          <h2>換你排一次</h2>
          <p class="chint">點每一格切換線條，從最下面排起。先遮住上面的圖更好記。</p>
          <div class="cbuild">${[5, 4, 3, 2, 1, 0].map(i => `<button data-i="${i}" aria-label="第 ${i + 1} 爻，還沒排"><span>${i + 1}</span><span class="cslot"></span></button>`).join("")}</div>
          <div class="csay" aria-live="polite"></div>
          <div class="cnav"><button class="btn" id="ccheck">對答案</button><button class="btn primary" id="cnext">下一步：六爻</button></div>
        </section>`;
      app.querySelectorAll(".cbuild button").forEach(b => b.addEventListener("click", () => {
        const i = Number(b.dataset.i);
        mine[i] = mine[i] === "1" ? "0" : "1";
        b.className = "";
        b.setAttribute("aria-label", `第 ${i + 1} 爻，${mine[i] === "1" ? "完整" : "斷開"}`);
        b.querySelector(".cslot").innerHTML = bar(mine[i] === "1");
      }));
      app.querySelector("#ccheck").addEventListener("click", () => {
        const say = app.querySelector(".cbuild ~ .csay");
        if (mine.includes(null)) { say.innerHTML = "<p>還有格子沒排，六條都要排喔。</p>"; return; }
        const bad = mine.filter((v, i) => v !== h.bits[i]).length;
        app.querySelectorAll(".cbuild button").forEach(b => { b.className = mine[b.dataset.i] === h.bits[b.dataset.i] ? "right" : "wrong"; });
        say.innerHTML = bad ? `<p>有 ${bad} 條不對，紅色的再點一下就好。</p>` : `<b>排對了！</b><p>${nat(up)}在上、${nat(lo)}在下，就是${h.name}卦。</p>`;
      });
      app.querySelector("#cnext").addEventListener("click", () => lesson(h.n, 2));
      return bind();
    }

    if (step === 2) {
      let up = 0;
      const plain = window.PLAIN[h.n].l, tone = window.CHANGE_LINES[h.n];
      app.innerHTML = `${head}<section class="card cstep">
          <h2>${h.name}卦的六階樓梯</h2>
          <p class="chint">從最下面往上爬，每爬一階，圖就亮一格。</p>
          <div class="cclimb">
            <div class="cpic"><img src="${imgOf(h.n)}" alt="" width="864" height="1152">${[5, 4, 3, 2, 1, 0].map(i => `<span class="cband" data-b="${i}"></span>`).join("")}</div>
            <div class="cladder">${[5, 4, 3, 2, 1, 0].map(i => `<button data-i="${i}" aria-label="第 ${i + 1} 爻"><span class="cno">${i + 1}</span><span class="cem">？</span>${bar(h.bits[i] === "1")}</button>`).join("")}</div>
          </div>
          <div class="csay cline" aria-live="polite"></div>
          <div class="cnav"><button class="btn primary" id="cnext"></button></div>
        </section>`;
      const next = app.querySelector("#cnext");
      const show = k => {
        up = Math.max(up, k);
        app.querySelectorAll(".cladder button").forEach(b => {
          const i = Number(b.dataset.i);
          b.disabled = i > up;
          b.classList.toggle("on", i === k);
          b.querySelector(".cem").textContent = i <= up ? c.l[i][0] : "？";
        });
        app.querySelectorAll(".cband").forEach(b => b.classList.toggle("lit", Number(b.dataset.b) <= up));
        const s = SIGN[tone[k][0]];
        app.querySelector(".cline").innerHTML = `
          <div class="cmemo"><span class="cemo">${c.l[k][0]}</span><div><span class="muted small">第 ${k + 1} 爻・${h.lines[k].label}・${P[k].name}</span><b>${c.l[k][1]}</b></div></div>
          <p>${X.esc(plain[k][0])}</p>
          <p class="small">${X.esc(plain[k][1])}</p>
          <p class="small"><span class="sig ${s[1]}">${s[0]}</span></p>`;
        next.textContent = up < 5 ? `往上爬：第 ${up + 2} 爻` : "下一步：小考";
      };
      app.querySelectorAll(".cladder button").forEach(b => b.addEventListener("click", () => show(Number(b.dataset.i))));
      next.addEventListener("click", () => (up < 5 ? show(up + 1) : lesson(h.n, 3)));
      show(0);
      return bind();
    }

    const ch = chapterNo(h), order = path(), nx = order[order.indexOf(h) + 1];
    const ks = X.shuffle([0, 1, 2, 3, 4, 5]);
    runQuiz({
      title: `${h.name}卦小考`, back: `course/hex/${h.n}`, backLabel: "重看這一卦",
      make: () => [qHexPic(h), qHexMix(h), qLineOf(h, ks[0]), qLineNo(h, ks[1]), qLineOf(h, ks[2])],
      end: () => {
        Prog.edit(p => { p.done[h.n] = Date.now(); });
        const last = nx && chapterNo(nx) !== ch || !nx;
        return { pic: h, msg: `學會${h.name}卦了！`, sub: card.key, next: last ? [`course/test/${ch}`, `第${NUM[ch - 1]}章考試`] : [`course/hex/${nx.n}`, `下一卦：${nx.name}`] };
      }
    });
  }

  // ---------- 考題 ----------
  // 錯的選項優先挑長得像的卦（上面或下面一樣），才真的學會分辨。
  function near(h) {
    const like = H.filter(x => x !== h && (x.bits.slice(3) === h.bits.slice(3) || x.bits.slice(0, 3) === h.bits.slice(0, 3)));
    return X.shuffle([h, ...X.shuffle(like).slice(0, 3)]);
  }
  const mixWord = h => `上面${nat(h.bits.slice(3))}、下面${nat(h.bits.slice(0, 3))}`;
  const pic = (h, name) => `<img src="${imgOf(h.n)}" alt="${h.name}卦插畫" width="864" height="1152">${name ? `<b>${h.name}</b>` : ""}`;
  const qHexPic = h => ({ hex: h.n, ask: `<div class="qfig">${X.hexFigure(h.bits)}</div><p>這六條線是哪張圖？</p>`, pics: true, opts: near(h).map(x => ({ html: pic(x, true), ok: x === h })), why: `${mixWord(h)}＝${h.name}。${CARDS[h.n].key}。` });
  const qHexMix = h => ({ hex: h.n, ask: `<div class="cqpic"><img src="${imgOf(h.n)}" alt="卦的插畫" width="864" height="1152"></div><p>這張圖是哪一卦的線？</p>`, pics: true, opts: near(h).map(x => ({ html: X.hexFigure(x.bits), ok: x === h })), why: `這是${h.name}卦，${mixWord(h)}。` });
  const qHexName = h => ({ hex: h.n, ask: `<div class="cqpic"><img src="${imgOf(h.n)}" alt="卦的插畫" width="864" height="1152"></div><p>這張圖叫什麼卦？</p>`, opts: near(h).map(x => ({ html: `${x.name}（${Yi.fullName(x)}）`, ok: x === h })), why: `${h.name}卦：${CARDS[h.n].key}。` });
  const memo = m => `<span class="cem">${m[0]}</span>${m[1]}`;
  const qLineOf = (h, k) => ({ hex: h.n, ask: `<p class="cq">${h.name}卦第 ${k + 1} 爻（${P[k].name}）是哪一個？</p>`, opts: four(k, [0, 1, 2, 3, 4, 5]).map(j => ({ html: memo(C[h.n].l[j]), ok: j === k })), why: `第 ${k + 1} 爻：${window.PLAIN[h.n].l[k][0]}` });
  const qLineNo = (h, k) => ({ hex: h.n, ask: `<p class="cq">${h.name}卦：<span class="cemo">${C[h.n].l[k][0]}</span>${C[h.n].l[k][1]}</p><p>是第幾爻？</p>`, opts: four(k, [0, 1, 2, 3, 4, 5]).sort().map(j => ({ html: `第 ${j + 1} 爻・${P[j].name}`, ok: j === k })), why: `這是第 ${k + 1} 爻：${window.PLAIN[h.n].l[k][0]}` });
  const anyQ = h => X.pick([qHexPic, qHexMix, qHexName, x => qLineOf(x, Math.floor(Math.random() * 6)), x => qLineNo(x, Math.floor(Math.random() * 6))])(h);

  // 出題：答錯的題目會排到最後再考一次，全部答對才結束。
  function runQuiz({ title, back, backLabel = "課程", make, end }) {
    const list = make().map(q => ({ q, again: false })), total = list.length;
    let right = 0;
    const hash = location.hash;
    (function round() {
      if (location.hash !== hash) return;
      if (!list.length) {
        const r = end(Math.round(right / total * 100));
        app.innerHTML = `${top("course", "課程")}
          <section class="card cstep cend">
            ${r.pic ? `<div class="cqpic"><img src="${imgOf(r.pic.n)}" alt="${r.pic.name}卦插畫" width="864" height="1152"></div>` : ""}
            <h2>${r.msg}</h2>${r.sub ? `<p class="pic-key">${r.sub}</p>` : ""}
            <p>第一次就答對 ${right}／${total} 題</p>
            <a class="btn primary big" href="#/${r.next[0]}" data-next>${r.next[1]}</a>
            <a class="btn big" href="#/course">回課程</a>
          </section>`;
        // 下一步是同一頁時（例如再複習一次），網址不會變，要自己重新開始。
        app.querySelector("[data-next]").addEventListener("click", e => { if (e.currentTarget.getAttribute("href") === location.hash) { e.preventDefault(); view(...location.hash.split("/").slice(2)); } });
        return toTop();
      }
      const { q, again } = list.shift();
      app.innerHTML = `<div class="toolbar"><button class="btn ghost small" id="cback">← ${backLabel}</button><span class="spacer"></span><span class="muted small">${again ? "再試一次・" : ""}還有 ${list.length + 1} 題</span></div>
        <section class="card cstep">
          <h2>${title}</h2>${q.ask}
          <div class="options ${q.pics ? "cpics" : ""}">${q.opts.map((o, i) => `<button class="btn opt" data-i="${i}">${o.html}</button>`).join("")}</div>
          <div class="explain hidden" aria-live="polite"></div>
          <button class="btn primary big next hidden">${list.length ? "下一題" : "完成"}</button>
        </section>`;
      app.querySelector("#cback").addEventListener("click", () => { const to = `#/${back}`; to === location.hash ? view(...to.split("/").slice(2)) : (location.hash = to); });
      const bs = [...app.querySelectorAll(".opt")], nextB = app.querySelector(".next");
      bs.forEach((b, i) => b.addEventListener("click", () => {
        const ok = q.opts[i].ok;
        bs.forEach((x, j) => { x.disabled = true; if (q.opts[j].ok) x.classList.add("right"); });
        if (!ok) { b.classList.add("wrong"); list.push({ q, again: true }); } else if (!again) right++;
        if (q.hex && !again) Prog.edit(p => {
          if (!ok) p.miss[q.hex] = 2;
          else if (p.miss[q.hex] && --p.miss[q.hex] <= 0) delete p.miss[q.hex];
        });
        const ex = app.querySelector(".explain");
        ex.innerHTML = `<b>${ok ? "答對了！" : "記一下："}</b>${X.esc(q.why)}`;
        ex.classList.remove("hidden");
        nextB.textContent = list.length ? "下一題" : "完成";
        nextB.classList.remove("hidden");
        nextB.scrollIntoView({ block: "nearest" });
      }));
      nextB.addEventListener("click", round);
      toTop();
    })();
  }

  function test(c) {
    c = Number(c);
    if (!(c >= 1 && c <= 8)) return X.go("course");
    runQuiz({
      title: `第${NUM[c - 1]}章考試：上面都是${nat(ORDER[c - 1])}`, back: "course",
      make: () => { const hs = X.shuffle(chapterOf(c)); return [...hs.map((h, i) => (i % 2 ? qHexPic : qHexName)(h)), ...hs.slice(0, 4).map((h, i) => (i % 2 ? qLineOf : qLineNo)(h, Math.floor(Math.random() * 6)))]; },
      end: score => {
        Prog.edit(p => { p.test[c] = Math.max(p.test[c] || 0, score); });
        const first = c < 8 && chapterOf(c + 1)[0];
        return { msg: `第${NUM[c - 1]}章考完了，${score} 分`, next: first ? [`course/hex/${first.n}`, `下一章：上面都是${nat(ORDER[c])}`] : ["course/review", "全部複習"] };
      }
    });
  }

  function review() {
    const p = Prog.get(), done = Object.keys(p.done).map(Number);
    if (!done.length) return X.go("course");
    runQuiz({
      title: "複習", back: "course",
      make: () => {
        // 答錯過的先考，再來是最久以前學的。
        const missed = X.shuffle(done.filter(n => p.miss[n]));
        const rest = done.filter(n => !p.miss[n]).sort((a, b) => p.done[a] - p.done[b]);
        const ns = [...missed, ...rest].slice(0, 10);
        const qs = ns.map(n => anyQ(Yi.hexByNumber(n)));
        while (qs.length < 5) qs.push(anyQ(Yi.hexByNumber(X.pick(ns))));
        return qs;
      },
      end: () => {
        Prog.edit(q => { done.filter(n => !p.miss[n]).sort((a, b) => p.done[a] - p.done[b]).slice(0, 10).forEach(n => { q.done[n] = Date.now(); }); });
        return { msg: "複習完成！", next: ["course/review", "再複習一次"] };
      }
    });
  }

  function view(kind, arg) {
    if (kind === "basic") return arg === "2" ? basic2() : basic1();
    if (kind === "hex") return lesson(arg);
    if (kind === "test") return test(arg);
    if (kind === "review") return review();
    X.go("learn/course");
  }

  window.Course = { init(el, tools) { app = el; X = tools; }, home, view };
})();
