// 三枚銅錢法（火珠林法）
// 「模擬擲幣」：在畫面上擲三枚銅錢，共六次，由下往上成卦。
// 「實體銅錢」：自己用真的銅錢擲，再把每次的結果點進來。
(function () {
  const VAL = window.Yi.VALUE_INFO;

  // 銅錢用 Gemini 生成的寫實乾隆通寶照片：正面有字（字＝2），背面是滿文（背＝3）。
  function coinHTML(i) {
    return `
      <div class="coin-shadow" data-i="${i}"></div>
      <div class="coin" data-i="${i}">
        <div class="coin-inner">
          <img class="coin-face coin-front" src="img/coin-front.webp" alt="字面" draggable="false">
          <img class="coin-face coin-back" src="img/coin-back.webp" alt="背面" draggable="false">
        </div>
      </div>`;
  }

  function lineRowHTML(i, v) {
    if (!v) return `<div class="build-row empty"><span class="pos">${window.Yi.POS[i]}爻</span><span class="bar-slot"></span><span class="val">—</span></div>`;
    const info = VAL[v];
    return `<div class="build-row ${info.moving ? "moving" : ""}">
      <span class="pos">${window.Yi.POS[i]}爻</span>
      <span class="yao ${info.yang ? "yang" : "yin"}"><i></i><i></i></span>
      <span class="val">${v} ${info.name}${info.moving ? (info.yang ? " ○" : " ✕") : ""}</span>
    </div>`;
  }

  let state = null;

  window.registerMethod({
    id: "coins",
    name: "三枚銅錢法",
    desc: "擲三枚銅錢六次，由下往上排出六爻。最容易上手，也是現在最常用的方法。",
    available: true,

    mount(container, { onComplete }) {
      state = { values: [], busy: false, mode: "sim", timers: [] };

      container.innerHTML = `
        <div class="coins-method">
          <div class="seg" role="tablist">
            <button class="seg-btn active" data-mode="sim">模擬擲幣</button>
            <button class="seg-btn" data-mode="real">實體銅錢</button>
          </div>

          <div class="mode-sim">
            <p class="hint">像真的擲錢一樣：心中默念所問之事，<b>按住按鈕</b>（或按住紅布）把三枚銅錢合在掌心搖動，<b>放開</b>就撒到布上。共擲六次，由初爻（最下）排到上爻。</p>
            <div class="coin-tray">${[0, 1, 2].map(coinHTML).join("")}<div class="tray-tip">按住搖錢，放開擲出</div></div>
            <div class="toss-result" aria-live="polite">&nbsp;</div>
            <button class="btn primary big toss-btn">按住搖錢，放開擲出（第 1 爻）</button>
          </div>

          <div class="mode-real hidden">
            <p class="hint">用自己的三枚銅錢擲，每次數一下有幾個「背面」（沒有字的那面），點選對應的結果。由初爻開始。</p>
            <div class="real-pick">
              <button class="btn pick" data-v="6">0 個背面<br><small>三字・6 老陰 ✕</small></button>
              <button class="btn pick" data-v="7">1 個背面<br><small>7 少陽</small></button>
              <button class="btn pick" data-v="8">2 個背面<br><small>8 少陰</small></button>
              <button class="btn pick" data-v="9">3 個背面<br><small>三背・9 老陽 ○</small></button>
            </div>
            <button class="btn ghost undo-btn">復原上一爻</button>
          </div>

          <div class="build" aria-label="目前排出的卦"></div>
        </div>`;

      const $ = s => container.querySelector(s);
      const coins = [...container.querySelectorAll(".coin")];
      const shadows = [...container.querySelectorAll(".coin-shadow")];
      const tray = $(".coin-tray"), tip = $(".tray-tip");
      const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
      const SIZE = 84;
      // 每枚銅錢目前停在哪裡（相對紅布左上角），與目前朝上的面
      const pos = [0, 1, 2].map(() => ({ x: 0, y: 0, rz: 0, ry: 0 }));

      function trayBox() { return { w: tray.clientWidth, h: tray.clientHeight }; }
      function place(i, p) {
        coins[i].style.transform = `translate(${p.x}px, ${p.y}px) rotateZ(${p.rz}deg) rotateY(${p.ry}deg)`;
        shadows[i].style.transform = `translate(${p.x + 3}px, ${p.y + 6}px) scale(1)`;
        shadows[i].style.opacity = ".9";
      }
      function layoutIdle() {
        const { w, h } = trayBox();
        const gap = Math.min(110, (w - SIZE) / 3);
        [0, 1, 2].forEach(i => {
          Object.assign(pos[i], { x: w / 2 - SIZE / 2 + (i - 1) * gap, y: h / 2 - SIZE / 2 - 14, rz: [-8, 4, 12][i] });
          place(i, pos[i]);
        });
      }
      // 三枚錢落點：左中右各一區，加一點隨機，避免重疊
      function landingSpots() {
        const { w, h } = trayBox();
        const zone = (w - 24) / 3;
        return [0, 1, 2].map(i => ({
          x: 12 + zone * i + Math.random() * Math.max(0, zone - SIZE),
          y: 14 + Math.random() * Math.max(0, h - SIZE - 44),
          rz: Math.round(Math.random() * 360 - 180)
        })).sort(() => Math.random() - .5);
      }
      const tossBtn = $(".toss-btn");
      const result = $(".toss-result");

      function renderBuild() {
        const rows = [];
        for (let i = 5; i >= 0; i--) rows.push(lineRowHTML(i, state.values[i]));
        $(".build").innerHTML = rows.join("");
        const n = state.values.length;
        tossBtn.textContent = n < 6 ? `按住搖錢，放開擲出（第 ${n + 1} 爻）` : "成卦中…";
        tossBtn.disabled = n >= 6 || state.busy;
      }

      function addValue(v) {
        state.values.push(v);
        renderBuild();
        if (state.values.length === 6) {
          state.timers.push(setTimeout(() => onComplete(state.values.slice()), 900));
        }
      }

      // 傳統擲法：雙手合握三枚銅錢搖動（按住），放開時撒出，銅錢翻轉落在布上，看正反面記一爻。
      let shakeStart = 0, autoTimer = null;
      function startShake() {
        if (state.busy || state.values.length >= 6 || state.shaking) return;
        state.shaking = true;
        shakeStart = performance.now();
        result.innerHTML = "搖動銅錢中……放開就擲出";
        tossBtn.classList.add("holding");
        const { w, h } = trayBox();
        const cx = w / 2 - SIZE / 2, cy = h / 2 - SIZE / 2 - 10;
        coins.forEach((c, i) => {
          c.getAnimations().forEach(a => a.cancel());
          shadows[i].getAnimations().forEach(a => a.cancel());
          const p = { x: cx + [-16, 14, 0][i], y: cy + [6, 2, -10][i], rz: [-20, 25, 5][i], ry: pos[i].ry };
          c.animate([{ transform: coins[i].style.transform }, { transform: `translate(${p.x}px, ${p.y}px) rotateZ(${p.rz}deg) rotateY(${p.ry}deg)` }], { duration: 220, easing: "ease-out" });
          Object.assign(pos[i], p); place(i, pos[i]);
        });
        tray.classList.add("shaking");
        tip.textContent = "";
        if (navigator.vibrate) navigator.vibrate([20, 60, 20, 60, 20]);
      }
      function release() {
        if (!state.shaking) return;
        const held = performance.now() - shakeStart;
        // 只點一下也會自動搖一小段再擲出
        if (held < 650) { clearTimeout(autoTimer); autoTimer = setTimeout(release, 650 - held); return; }
        state.shaking = false;
        tossBtn.classList.remove("holding");
        tray.classList.remove("shaking");
        throwCoins();
      }

      function throwCoins() {
        state.busy = true;
        tossBtn.disabled = true;
        result.innerHTML = "銅錢撒出……";
        const faces = [0, 1, 2].map(() => window.Yi.tossCoin());
        const spots = landingSpots();
        const { w, h } = trayBox();
        const sx = w / 2 - SIZE / 2, sy = h / 2 - SIZE / 2 - 10;
        const from = pos.map(p => ({ ...p }));
        if (navigator.vibrate) navigator.vibrate(25);
        const dur = reduce ? 500 : 1300;
        let longest = 0;
        coins.forEach((c, i) => {
          const end = spots[i];
          const ry = (faces[i] === 3 ? 180 : 0) + 360 * (reduce ? 1 : 3 + Math.floor(Math.random() * 3));
          const rx = reduce ? 0 : 360 * (1 + Math.floor(Math.random() * 2));
          const peakX = (sx + end.x) / 2 + (Math.random() * 40 - 20);
          const peakY = Math.max(40, Math.min(sy, end.y) - 60 - Math.random() * 30);
          const d = dur + i * 120;
          longest = Math.max(longest, d);
          const T = (x, y, rz, rxv, ryv, sc) => `translate(${x}px, ${y}px) rotateZ(${rz}deg) rotateX(${rxv}deg) rotateY(${ryv}deg) scale(${sc})`;
          c.animate([
            { transform: T(from[i].x, from[i].y, from[i].rz, 0, from[i].ry, 1), offset: 0, easing: "cubic-bezier(.2,.7,.4,1)" },
            { transform: T(peakX, peakY, end.rz * .5, rx * .55, ry * .5, 1.35), offset: .42, easing: "cubic-bezier(.5,0,.8,.6)" },
            { transform: T(end.x, end.y, end.rz, rx, ry - 12, 1), offset: .78, easing: "ease-out" },
            { transform: T(end.x, end.y - 9, end.rz, rx, ry + 6, 1.04), offset: .87, easing: "ease-in" },
            { transform: T(end.x, end.y, end.rz, rx, ry, 1), offset: 1 }
          ], { duration: d, fill: "forwards" });
          shadows[i].animate([
            { transform: `translate(${from[i].x + 3}px, ${from[i].y + 6}px) scale(1)`, opacity: .8, offset: 0 },
            { transform: `translate(${peakX + 20}px, ${Math.min(h - SIZE, Math.max(peakY + 90, end.y))}px) scale(.55)`, opacity: .25, offset: .42 },
            { transform: `translate(${end.x + 3}px, ${end.y + 6}px) scale(1)`, opacity: .9, offset: .78 },
            { transform: `translate(${end.x + 3}px, ${end.y + 6}px) scale(1)`, opacity: .9, offset: 1 }
          ], { duration: d, fill: "forwards" });
          Object.assign(pos[i], { x: end.x, y: end.y, rz: end.rz, ry: faces[i] === 3 ? 180 : 0 });
        });
        state.timers.push(setTimeout(() => {
          if (navigator.vibrate) navigator.vibrate(15);
        }, dur * .78));
        state.timers.push(setTimeout(() => {
          const v = faces.reduce((a, b) => a + b, 0);
          const backs = faces.filter(f => f === 3).length;
          result.innerHTML = `${backs} 個背面、${3 - backs} 個字 → <b>${v} ${VAL[v].name}</b>${VAL[v].moving ? "（變爻）" : ""}`;
          state.busy = false;
          addValue(v);
          if (state.values.length < 6) tip.textContent = "按住搖錢，放開擲出";
        }, longest + 150));
      }

      // 按住按鈕或紅布都可以搖錢；鍵盤用空白鍵或 Enter
      [tossBtn, tray].forEach(el => {
        el.addEventListener("pointerdown", e => { e.preventDefault(); startShake(); });
        el.addEventListener("contextmenu", e => e.preventDefault());
      });
      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", release);
      tossBtn.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); startShake(); } });
      tossBtn.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") release(); });
      state.cleanup = () => { window.removeEventListener("pointerup", release); window.removeEventListener("pointercancel", release); clearTimeout(autoTimer); };
      container.querySelectorAll(".pick").forEach(b => b.addEventListener("click", () => {
        if (state.values.length < 6) addValue(Number(b.dataset.v));
      }));
      $(".undo-btn").addEventListener("click", () => { state.values.pop(); renderBuild(); });
      container.querySelectorAll(".seg-btn").forEach(b => b.addEventListener("click", () => {
        if (state.busy) return;
        container.querySelectorAll(".seg-btn").forEach(x => x.classList.toggle("active", x === b));
        state.mode = b.dataset.mode;
        $(".mode-sim").classList.toggle("hidden", state.mode !== "sim");
        $(".mode-real").classList.toggle("hidden", state.mode !== "real");
      }));

      renderBuild();
      requestAnimationFrame(layoutIdle);
    },

    unmount() {
      if (state) { state.timers.forEach(clearTimeout); if (state.cleanup) state.cleanup(); }
      state = null;
    }
  });
})();
