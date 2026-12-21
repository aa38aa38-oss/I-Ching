// 三枚銅錢法（火珠林法）
// 「模擬擲幣」：在畫面上擲三枚銅錢，共六次，由下往上成卦。
// 「實體銅錢」：自己用真的銅錢擲，再把每次的結果點進來。
(function () {
  const VAL = window.Yi.VALUE_INFO;

  function coinHTML(i) {
    return `
      <div class="coin" data-i="${i}">
        <div class="coin-inner">
          <div class="coin-face coin-front"><span class="coin-hole"></span>
            <span class="cw t">易</span><span class="cw b">經</span><span class="cw r">通</span><span class="cw l">寶</span></div>
          <div class="coin-face coin-back"><span class="coin-hole"></span></div>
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
            <p class="hint">心中默念所問之事，每擲一次點一下按鈕。共擲六次，由初爻（最下）排到上爻。</p>
            <div class="coin-tray">${[0, 1, 2].map(coinHTML).join("")}</div>
            <div class="toss-result" aria-live="polite">&nbsp;</div>
            <button class="btn primary big toss-btn">擲銅錢（第 1 爻）</button>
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
      const tossBtn = $(".toss-btn");
      const result = $(".toss-result");

      function renderBuild() {
        const rows = [];
        for (let i = 5; i >= 0; i--) rows.push(lineRowHTML(i, state.values[i]));
        $(".build").innerHTML = rows.join("");
        const n = state.values.length;
        tossBtn.textContent = n < 6 ? `擲銅錢（第 ${n + 1} 爻）` : "成卦中…";
        tossBtn.disabled = n >= 6 || state.busy;
      }

      function addValue(v) {
        state.values.push(v);
        renderBuild();
        if (state.values.length === 6) {
          state.timers.push(setTimeout(() => onComplete(state.values.slice()), 900));
        }
      }

      function toss() {
        if (state.busy || state.values.length >= 6) return;
        state.busy = true;
        tossBtn.disabled = true;
        result.innerHTML = "&nbsp;";
        const faces = [0, 1, 2].map(() => window.Yi.tossCoin());
        if (navigator.vibrate) navigator.vibrate(30);
        coins.forEach((c, i) => {
          c.classList.remove("show-front", "show-back");
          void c.offsetWidth; // 重新觸發動畫
          c.classList.add("tossing");
          c.style.setProperty("--delay", `${i * 90}ms`);
          state.timers.push(setTimeout(() => {
            c.classList.remove("tossing");
            c.classList.add(faces[i] === 3 ? "show-back" : "show-front");
          }, 1000 + i * 90));
        });
        state.timers.push(setTimeout(() => {
          const v = faces.reduce((a, b) => a + b, 0);
          const backs = faces.filter(f => f === 3).length;
          result.innerHTML = `${backs} 個背面、${3 - backs} 個字 → <b>${v} ${VAL[v].name}</b>${VAL[v].moving ? "（變爻）" : ""}`;
          state.busy = false;
          addValue(v);
        }, 1350));
      }

      tossBtn.addEventListener("click", toss);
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
    },

    unmount() {
      if (state) state.timers.forEach(clearTimeout);
      state = null;
    }
  });
})();
