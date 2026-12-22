// 三枚銅錢法（火珠林法）
// 「模擬擲幣」：心中默念所問之事，按住＝三枚銅錢在桌上微微跳動（手機震動），
//              放開＝像用拇指彈硬幣：銅錢往上飛、朝鏡頭靠近、快速翻轉，落回桌面彈一下、晃幾圈躺平。共六次，由下往上成卦。
// 「實體銅錢」：自己用真的銅錢擲，再把每次的結果點進來。
//
// 立體銅錢：正反面是 Gemini 生成的乾隆通寶照片（字面＝2、滿文背面＝3），中間疊幾圈銅色圓環做出厚度。
// 桌布是傾斜的 3D 平面；銅錢的動作只用 transform／opacity（交給顯示卡處理），避免卡頓。
(function () {
  const VAL = window.Yi.VALUE_INFO;
  const SIZE = 84;          // 銅錢直徑（px）
  const THICK = 10;         // 銅錢厚度（px）：做得比真錢稍厚，翻轉時才看得出是一塊實心的銅
  const EDGE = 22;          // 外圈銅邊分幾片（片數越多越圓）
  const HOLE = SIZE * .2125;  // 方孔邊長（量過圖片：孔寬約 21%）

  // 實心銅錢：外圈是一片片窄銅片圍成的圓柱，方孔四周也有內壁，翻到側面時看得到厚度
  function coinHTML(i) {
    const R = SIZE / 2 - .4;
    const w = 2 * R * Math.tan(Math.PI / EDGE) + .8;
    const edge = Array.from({ length: EDGE }, (_, k) => {
      const a = 360 * k / EDGE;
      const lit = .7 + .3 * Math.cos((a - 35) * Math.PI / 180);   // 固定一邊受光、一邊背光（直接算進顏色，不另外疊一層）
      const c = (r, g, b) => `rgb(${Math.round(r * lit)},${Math.round(g * lit)},${Math.round(b * lit)})`;
      const bg = `linear-gradient(to bottom,${c(62, 46, 23)},${c(154, 124, 71)} 22%,${c(209, 178, 115)} 46%,${c(160, 129, 74)} 70%,${c(74, 56, 32)})`;
      return `<i class="edge" style="width:${w.toFixed(2)}px;margin-left:${(-w / 2).toFixed(2)}px;background:${bg};transform: rotateZ(${a}deg) translateY(${R.toFixed(2)}px) rotateX(90deg)"></i>`;
    }).join("");
    const walls = [0, 90, 180, 270].map(a =>
      `<i class="hole-wall" style="transform: rotateZ(${a}deg) translateY(${(HOLE / 2).toFixed(2)}px) rotateX(90deg)"></i>`).join("");
    const rims = edge + walls;
    return `
      <div class="coin-shadow" data-i="${i}"></div>
      <div class="coin" data-i="${i}">
        <div class="coin-inner">
          ${rims}
          <div class="coin-face coin-front" style="transform: translateZ(${THICK / 2}px)"><i class="sheen"></i></div>
          <div class="coin-face coin-back" style="transform: rotateX(180deg) translateZ(${THICK / 2}px)"><i class="sheen"></i></div>
        </div>
      </div>`;
  }

  function lineRowHTML(i, v, mark = "") {
    if (!v) return `<div class="build-row empty ${mark}"><span class="pos">${window.Yi.POS[i]}爻</span><span class="bar-slot"></span><span class="val">${mark ? "← 這一爻" : "—"}</span></div>`;
    const info = VAL[v];
    return `<div class="build-row ${info.moving ? "moving" : ""} ${mark}">
      <span class="pos">${window.Yi.POS[i]}爻</span>
      <span class="yao ${info.yang ? "yang" : "yin"}"><i></i><i></i></span>
      <span class="val">${v} ${info.name}${info.moving ? (info.yang ? " ○" : " ✕") : ""}</span>
    </div>`;
  }

  const rnd = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;
  let state = null;

  window.registerMethod({
    id: "coins",
    name: "三枚銅錢法",
    desc: "擲三枚銅錢六次，由下往上排出六爻。最容易上手，也是現在最常用的方法。",
    available: true,

    mount(container, { onComplete }) {
      state = { values: [], busy: false, shaking: false, mode: "sim", timers: [] };

      container.innerHTML = `
        <div class="coins-method">
          <div class="seg" role="tablist">
            <button class="seg-btn active" data-mode="sim">模擬擲幣</button>
            <button class="seg-btn" data-mode="real">實體銅錢</button>
          </div>

          <div class="mode-sim">
            <div class="coin-tray">
              <div class="scene"><div class="table">${[0, 1, 2].map(coinHTML).join("")}</div></div>
              <div class="tray-tip">按住準備，放開擲出</div>
            </div>
            <div class="toss-result" aria-live="polite">心中默念所問之事，共擲六次</div>
            <button class="btn primary big toss-btn">按住準備，放開擲出（第 1 爻）</button>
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
      const sheens = coins.map(c => [...c.querySelectorAll(".sheen")]);
      const tray = $(".coin-tray"), table = $(".table"), tip = $(".tray-tip");
      const tossBtn = $(".toss-btn");
      const result = $(".toss-result");
      const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

      // 每枚銅錢的狀態：x、y（桌面座標）、z（離桌面高度）、rz（在桌面上的轉角）、rx（翻面角度：0 字面朝上、180 背面朝上）、ry（側傾）
      const pos = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, rz: 0, rx: 0, ry: 0 }));
      // 鏡頭：tilt＝桌面往後倒的角度（0 是正上方俯拍），turn＝桌面水平旋轉
      let cam = { tilt: 14, turn: 0 };   // 固定從正前上方看，像錄影裡的視角

      const tableSize = () => ({ W: table.clientWidth, H: table.clientHeight });
      const camT = c => `rotateX(${c.tilt}deg) rotateZ(${c.turn}deg)`;
      // 銅錢傾斜時要抬高，讓最低的邊剛好碰到桌面（否則一半會陷進桌布、看起來像破掉）
      const liftZ = p => {
        const a = ((p.rx % 180) + 180) % 180, dev = Math.min(a, 180 - a);
        const tilt = Math.min(90, Math.hypot(dev, p.ry)) * Math.PI / 180;
        return Math.max(p.z, (SIZE / 2) * Math.sin(tilt) + (THICK / 2) * Math.cos(tilt) + .5);
      };
      const coinT = p => `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, ${liftZ(p).toFixed(1)}px) rotateZ(${p.rz.toFixed(1)}deg) rotateX(${p.rx.toFixed(1)}deg) rotateY(${p.ry.toFixed(1)}deg)`;
      const shadowK = p => {
        const k = Math.max(.3, 1 - p.z / 300);
        return { transform: `translate3d(${(p.x + p.z * .16).toFixed(1)}px, ${(p.y + p.z * .1).toFixed(1)}px, .5px) scale(${k.toFixed(3)})`, opacity: Math.max(0, .85 - p.z / 240).toFixed(3) };
      };

      function place(i) {
        const p = pos[i];
        coins[i].style.transform = coinT(p);
        const sh = shadowK(p);
        shadows[i].style.transform = sh.transform;
        shadows[i].style.opacity = sh.opacity;
      }
      function stopCoin(i) {
        coins[i].getAnimations().forEach(a => a.cancel());
        shadows[i].getAnimations().forEach(a => a.cancel());
        sheens[i].forEach(s => s.getAnimations().forEach(a => a.cancel()));
      }
      // 落點：畫面看得到的範圍內排成不規則三角形（每次隨機旋轉、鏡像），三枚錢不會疊在一起
      function landingSpots() {
        const { W, H } = tableSize();
        const vx0 = W * .2 + 6, vx1 = W * .8 - 6 - SIZE;   // 桌面比畫面大，只用中間看得到的部分
        const vy0 = H * .22 + 6, vy1 = H * .78 - 30 - SIZE;
        const tri = [[.1, .15], [.9, .35], [.4, .9]];
        const mirror = Math.random() < .5, flipY = Math.random() < .5;
        return tri.map(([u, v]) => {
          u = Math.min(1, Math.max(0, (mirror ? 1 - u : u) + rnd(-.1, .1)));
          v = Math.min(1, Math.max(0, (flipY ? 1 - v : v) + rnd(-.08, .08)));
          return { x: lerp(vx0, vx1, u), y: lerp(vy0, vy1, v), rz: rnd(-180, 180) };
        }).sort(() => Math.random() - .5);
      }
      // 桌布比較矮（小手機）時，整個場景等比例縮小，三枚錢才不會擠在一起或飛出框
      function setScale() {
        const k = Math.max(.45, Math.min(1, tray.clientHeight / 310, tray.clientWidth / 320));
        tray.style.setProperty("--k", k.toFixed(3));
      }
      // keep＝保留目前的正反面（畫面大小改變時重新排位置用）
      function layoutIdle(keep) {
        setScale();
        const spots = landingSpots();
        [0, 1, 2].forEach(i => { Object.assign(pos[i], spots[i], { z: 0, rx: keep === true ? pos[i].rx : 0, ry: 0 }); place(i); });
        table.style.transform = camT(cam);
      }

      function renderBuild() {
        // 六爻由下往上排：剛擲出的那一爻有出現動畫（new），下一個要擲的位置標出來（next）
        const rows = [], n = state.values.length;
        for (let i = 5; i >= 0; i--) rows.push(lineRowHTML(i, state.values[i], i === n ? "next" : i === n - 1 ? "new" : ""));
        $(".build").innerHTML = rows.join("");
        tossBtn.textContent = n < 6 ? `按住準備，放開擲出（第 ${n + 1} 爻）` : "成卦中…";
        tossBtn.disabled = n >= 6 || state.busy;
      }

      function addValue(v) {
        state.values.push(v);
        renderBuild();
        if (state.values.length === 6) {
          state.timers.push(setTimeout(() => onComplete(state.values.slice()), 1600));
        }
      }

      // ---- 按住：三枚錢在桌上微微跳動，準備擲出（手機同時震動）----
      let shakeStart = 0, autoTimer = null, buzz = null;
      function startShake() {
        if (state.busy || state.values.length >= 6 || state.shaking) return;
        state.shaking = true;
        shakeStart = performance.now();
        result.innerHTML = "心中默念所問之事……放開就擲出";
        tip.textContent = "";
        tossBtn.classList.add("holding");
        coins.forEach((c, i) => {
          stopCoin(i);
          const p = pos[i];
          const hop = (z, rx, ry) => ({ transform: coinT({ ...p, z, rx: p.rx + rx, ry }) });
          c.animate([hop(0, 0, 0), hop(7, rnd(-10, 10), rnd(-8, 8)), hop(0, 0, 0), hop(4, rnd(-8, 8), rnd(-6, 6)), hop(0, 0, 0)],
            { duration: 300 + i * 37, iterations: Infinity, easing: "ease-in-out", delay: i * 60 });
        });
        if (navigator.vibrate) {
          navigator.vibrate([18, 70, 18, 70, 18, 70, 18]);
          buzz = setInterval(() => navigator.vibrate([18, 70, 18, 70, 18]), 520);
        }
      }
      function release() {
        if (!state || !state.shaking) return;
        const held = performance.now() - shakeStart;
        // 只點一下也會先跳一小段再擲出
        if (held < 450) { clearTimeout(autoTimer); autoTimer = setTimeout(release, 450 - held); return; }
        state.shaking = false;
        clearInterval(buzz);
        tossBtn.classList.remove("holding");
        throwCoins();
      }

      // ---- 放開：像用拇指彈硬幣——銅錢往上飛、朝鏡頭靠近、快速翻轉，再落回桌面彈一下、晃幾圈躺平 ----
      function throwCoins() {
        state.busy = true;
        tossBtn.disabled = true;
        result.innerHTML = "銅錢翻轉中……";
        const faces = [0, 1, 2].map(() => window.Yi.tossCoin());
        // 每枚錢落在跟起點同一側的位置（依左右順序配對），三枚錢在空中不會擠成一團
        const raw = landingSpots().sort((a, b) => a.x - b.x);
        const order = [0, 1, 2].sort((a, b) => pos[a].x - pos[b].x);
        const spots = [];
        order.forEach((ci, k) => { spots[ci] = raw[k]; });
        const { W, H } = tableSize();
        if (navigator.vibrate) navigator.vibrate(25);

        let longest = 0;
        coins.forEach((c, i) => {
          stopCoin(i);
          const s0 = { ...pos[i], z: 0, ry: 0 };
          s0.rx = ((s0.rx % 360) + 360) % 360;
          const e = spots[i];
          const up = faces[i] === 3 ? 180 : 0;
          const turns = reduce ? 1 : 4 + Math.floor(rnd(0, 3));            // 空中翻幾圈（越多越像真的彈硬幣）
          const rxEnd = up + 360 * turns;
          // 往上飛主要是「朝鏡頭靠近」（變大），畫面上只往上一點，高點落在畫面中段，才不會飛出框
          const peakZ = rnd(120, 145);
          const peakY = Math.min(H * .56, Math.max(H * .42, (s0.y + e.y) / 2 - H * .04)) - SIZE / 2;
          const peakX = Math.min(W * .7 - SIZE, Math.max(W * .3, (s0.x + e.x) / 2));   // 高點時銅錢變大，左右留邊才不會出框
          const flight = reduce ? 500 : rnd(1050, 1250);
          const settle = reduce ? 250 : 900;
          const d = flight + settle;
          const fo = flight / d;                                            // 落地的時間點（比例）
          const P = [];
          const push = (o, p, ease) => P.push({ o, p, ease });
          // 飛行：高度是拋物線；翻轉一開始快、落地前稍慢；畫面位置從起點經過高點到落點
          const F = reduce ? 4 : 18;
          for (let k = 0; k < F; k++) {
            const t = k / F;
            const z = 4 * peakZ * t * (1 - t);
            const y = t < .5 ? lerp(s0.y, peakY, 1 - Math.pow(1 - 2 * t, 2)) : lerp(peakY, e.y, Math.pow(2 * t - 1, 2));
            const spinT = 1 - Math.pow(1 - t, 1.35);
            const x = t < .5 ? lerp(s0.x, peakX, 2 * t) : lerp(peakX, e.x, 2 * t - 1);
            push(fo * t, { x, y, z, rz: lerp(s0.rz, e.rz, t), rx: lerp(s0.rx, rxEnd + 30, spinT), ry: 6 * Math.sin(t * Math.PI * 2) }, "linear");
          }
          // 落地：還差一點才平 → 小彈一下 → 晃幾圈（幅度越來越小、越轉越快）→ 躺平
          const tilt = rnd(10, 15), spin = rnd(0, 360);
          const so = o => fo + (1 - fo) * o;
          push(fo, { ...e, z: 0, rx: rxEnd + 22, ry: 4 }, "cubic-bezier(.2,.7,.4,1)");
          push(so(.16), { ...e, z: 16, rx: rxEnd - 10, ry: -3 }, "cubic-bezier(.6,0,.9,.5)");
          push(so(.3), { ...e, z: 0, rx: rxEnd + 6, ry: 2 }, "ease-in-out");
          const N = reduce ? 0 : 7;
          for (let k = 1; k <= N; k++) {
            const t = k / N;
            const a = k === N ? 0 : tilt * .6 * Math.pow(1 - t, 1.5);
            const ph = (spin + k * 100 * (1 + t)) * Math.PI / 180;
            push(so(.3 + .7 * t), { ...e, z: 0, rx: rxEnd + a * Math.cos(ph), ry: a * Math.sin(ph) }, "ease-in-out");
          }
          if (!N) push(1, { ...e, z: 0, rx: rxEnd, ry: 0 }, "linear");

          const delay = i * 90;
          longest = Math.max(longest, d + delay);
          const opt = { duration: d, delay, fill: "both" };
          c.animate(P.map(f => ({ transform: coinT(f.p), offset: f.o, easing: f.ease })), opt);
          shadows[i].animate(P.map(f => ({ ...shadowK(f.p), offset: f.o })), opt);
          // 翻轉時銅面反光一閃一閃
          sheens[i].forEach(sh => sh.animate(
            [{ opacity: .1 }, { opacity: .45 }, { opacity: .05 }, { opacity: .4 }, { opacity: .05 }, { opacity: .35 }, { opacity: .12 }],
            { duration: flight, delay, easing: "linear", fill: "both" }));
          Object.assign(pos[i], { x: e.x, y: e.y, z: 0, rz: e.rz, rx: rxEnd, ry: 0 });
          state.timers.push(setTimeout(() => { if (navigator.vibrate) navigator.vibrate(12); }, delay + flight));
        });

        state.timers.push(setTimeout(() => {
          // 動畫結束：把最後位置寫回去再取消動畫（畫面不會跳）
          coins.forEach((c, i) => { pos[i].rx = ((pos[i].rx % 360) + 360) % 360; place(i); stopCoin(i); });
          const v = faces.reduce((a, b) => a + b, 0);
          const backs = faces.filter(f => f === 3).length;
          result.innerHTML = `${backs} 個背面、${3 - backs} 個字 → <b>${v} ${VAL[v].name}</b>${VAL[v].moving ? "（變爻）" : ""}`;
          state.busy = false;
          addValue(v);
          if (state.values.length < 6) tip.textContent = "按住準備，放開擲出";
        }, longest + 60));
      }

      // 按住按鈕或桌布都可以搖錢；鍵盤用空白鍵或 Enter
      [tossBtn, tray].forEach(el => {
        el.addEventListener("pointerdown", e => { e.preventDefault(); startShake(); });
        el.addEventListener("contextmenu", e => e.preventDefault());
      });
      const onResize = () => { if (state && !state.busy && !state.shaking && state.mode === "sim") layoutIdle(true); };
      window.addEventListener("resize", onResize);
      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", release);
      tossBtn.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); startShake(); } });
      tossBtn.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") release(); });
      state.cleanup = () => {
        window.removeEventListener("resize", onResize);
        window.removeEventListener("pointerup", release); window.removeEventListener("pointercancel", release);
        clearTimeout(autoTimer); clearInterval(buzz);
      };

      container.querySelectorAll(".pick").forEach(b => b.addEventListener("click", () => {
        if (state.values.length < 6) addValue(Number(b.dataset.v));
      }));
      $(".undo-btn").addEventListener("click", () => { state.values.pop(); renderBuild(); });
      container.querySelectorAll(".seg-btn").forEach(b => b.addEventListener("click", () => {
        if (state.busy || state.shaking) return;
        container.querySelectorAll(".seg-btn").forEach(x => x.classList.toggle("active", x === b));
        state.mode = b.dataset.mode;
        $(".mode-sim").classList.toggle("hidden", state.mode !== "sim");
        $(".mode-real").classList.toggle("hidden", state.mode !== "real");
        fit();
        if (state.mode === "sim") requestAnimationFrame(() => layoutIdle());
      }));

      // 模擬擲幣時整張卡片剛好塞滿一個手機畫面（桌布、六爻、按鈕同時看得到，不用捲動）
      const card = container.closest(".casting");
      function fit() { if (card) card.classList.toggle("fit", state.mode === "sim"); }

      renderBuild();
      fit();
      requestAnimationFrame(() => layoutIdle());
    },

    unmount() {
      if (state) { state.timers.forEach(clearTimeout); if (state.cleanup) state.cleanup(); }
      state = null;
    }
  });
})();
