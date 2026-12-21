// 三枚銅錢法（火珠林法）
// 「模擬擲幣」：照傳統擲法——三枚銅錢合在掌心搖動，再撒到桌布上，共六次，由下往上成卦。
// 「實體銅錢」：自己用真的銅錢擲，再把每次的結果點進來。
//
// 立體銅錢：正反面是 Gemini 生成的乾隆通寶照片（字面＝2、滿文背面＝3），
// 中間疊 10 圈銅邊（img/coin-edge.webp）做出真實厚度，翻轉時看得到側邊。
// 桌布是一個傾斜的 3D 平面，每次擲錢鏡頭角度都不同；銅錢沿著桌面法線（z）飛起、翻滾、落下、晃動停住。
(function () {
  const VAL = window.Yi.VALUE_INFO;
  const SIZE = 84;          // 銅錢直徑（px）
  const THICK = 6;          // 銅錢厚度（px）
  const RIMS = 10;          // 側邊疊幾層

  function coinHTML(i) {
    const rims = Array.from({ length: RIMS }, (_, k) => {
      const z = -THICK / 2 + (THICK * (k + .5)) / RIMS;
      return `<i class="rim" style="transform: translateZ(${z.toFixed(2)}px)"></i>`;
    }).join("");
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

  function lineRowHTML(i, v) {
    if (!v) return `<div class="build-row empty"><span class="pos">${window.Yi.POS[i]}爻</span><span class="bar-slot"></span><span class="val">—</span></div>`;
    const info = VAL[v];
    return `<div class="build-row ${info.moving ? "moving" : ""}">
      <span class="pos">${window.Yi.POS[i]}爻</span>
      <span class="yao ${info.yang ? "yang" : "yin"}"><i></i><i></i></span>
      <span class="val">${v} ${info.name}${info.moving ? (info.yang ? " ○" : " ✕") : ""}</span>
    </div>`;
  }

  const rnd = (a, b) => a + Math.random() * (b - a);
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
            <p class="hint">像真的擲錢一樣：心中默念所問之事，<b>按住按鈕</b>（或按住桌布）把三枚銅錢合在掌心搖動，<b>放開</b>就撒到布上。共擲六次，由初爻（最下）排到上爻。</p>
            <div class="coin-tray">
              <div class="table">${[0, 1, 2].map(coinHTML).join("")}</div>
              <div class="tray-tip">按住搖錢，放開擲出</div>
            </div>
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
      const tray = $(".coin-tray"), table = $(".table"), tip = $(".tray-tip");
      const tossBtn = $(".toss-btn");
      const result = $(".toss-result");
      const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

      // 每枚銅錢在桌面上的狀態：x、y（桌面座標）、z（離桌面高度）、rz（在桌面上的轉角）、flip（0 字面朝上／180 背面朝上）
      const pos = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, rz: 0, flip: 0 }));
      // 鏡頭角度：tilt＝桌面往後倒的角度（0 是正上方俯拍），turn＝桌面水平旋轉
      let cam = { tilt: 28, turn: -6 };

      const tableSize = () => ({ W: table.clientWidth, H: table.clientHeight });
      const camT = c => `rotateX(${c.tilt}deg) rotateZ(${c.turn}deg)`;
      const coinT = (x, y, z, rz, rx, ry, s = 1) =>
        `translate3d(${x}px, ${y}px, ${z}px) rotateZ(${rz}deg) rotateX(${rx}deg) rotateY(${ry}deg) scale(${s})`;
      const shadowT = (x, y, z) => {
        const k = Math.max(.35, 1 - z / 320);
        return { transform: `translate3d(${x + z * .18}px, ${y + z * .12}px, .5px) scale(${k})`, opacity: Math.max(.12, .85 - z / 260) };
      };

      function place(i) {
        const p = pos[i];
        coins[i].style.transform = coinT(p.x, p.y, p.z, p.rz, p.flip, 0);
        const sh = shadowT(p.x, p.y, p.z);
        shadows[i].style.transform = sh.transform;
        shadows[i].style.opacity = sh.opacity;
      }
      function setCam(c, ms = 0) {
        if (ms) table.animate([{ transform: camT(cam) }, { transform: camT(c) }], { duration: ms, easing: "ease-in-out" });
        cam = c;
        table.style.transform = camT(c);
      }
      function layoutIdle() {
        const { W, H } = tableSize();
        const gap = Math.min(105, W / 4);
        [0, 1, 2].forEach(i => {
          Object.assign(pos[i], { x: W / 2 - SIZE / 2 + (i - 1) * gap, y: H / 2 - SIZE / 2 + [6, -8, 10][i], z: 0, rz: [-8, 4, 14][i] });
          place(i);
        });
        setCam(cam);
      }
      // 落點：桌面中央可見區，三枚錢之間保持距離
      function landingSpots() {
        const { W, H } = tableSize();
        const out = [];
        for (let i = 0; i < 3; i++) {
          let p, tries = 0;
          do {
            p = { x: rnd(W * .24, W * .76 - SIZE), y: rnd(H * .28, H * .7 - SIZE), rz: rnd(-180, 180) };
            tries++;
          } while (tries < 40 && out.some(q => Math.hypot(q.x - p.x, q.y - p.y) < SIZE * 1.35));
          out.push(p);
        }
        return out;
      }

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

      // ---- 搖錢：三枚錢被拾起，在掌心上方聚攏、彼此碰撞抖動 ----
      let shakeStart = 0, autoTimer = null, rattle = [];
      function startShake() {
        if (state.busy || state.values.length >= 6 || state.shaking) return;
        state.shaking = true;
        shakeStart = performance.now();
        result.innerHTML = "搖動銅錢中……放開就擲出";
        tip.textContent = "";
        tossBtn.classList.add("holding");
        if (navigator.vibrate) navigator.vibrate([20, 60, 20, 60, 20]);
        const { W, H } = tableSize();
        const cx = W / 2 - SIZE / 2, cy = H / 2 - SIZE / 2 + H * .06;
        // 鏡頭稍微拉低，像從側面看雙手搖錢
        setCam({ tilt: rnd(36, 44), turn: rnd(-15, 15) }, 350);
        coins.forEach((c, i) => {
          c.getAnimations().forEach(a => a.cancel());
          shadows[i].getAnimations().forEach(a => a.cancel());
          const from = { ...pos[i] };
          const to = { x: cx + [-10, 9, 0][i], y: cy + [5, 0, -7][i], z: 45 + i * 7, rz: rnd(-40, 40), flip: rnd(-25, 25) };
          c.animate([{ transform: coinT(from.x, from.y, from.z, from.rz, from.flip, 0) }, { transform: coinT(to.x, to.y, to.z, to.rz, to.flip, 0) }],
            { duration: 260, easing: "cubic-bezier(.3,.6,.4,1)" });
          Object.assign(pos[i], to); place(i);
        });
        // 搖動：每枚錢各自小幅上下、翻動，彼此錯開節奏
        rattle = reduce ? [] : coins.map((c, i) => {
          const p = pos[i];
          const k = [];
          for (let s = 0; s <= 6; s++) {
            const up = s % 2 ? 16 : 0;
            k.push({ transform: coinT(p.x + rnd(-6, 6), p.y + rnd(-6, 6), p.z + up + rnd(-4, 4), p.rz + rnd(-18, 18), p.flip + rnd(-35, 35), rnd(-20, 20)) });
          }
          k.push({ transform: coinT(p.x, p.y, p.z, p.rz, p.flip, 0) });
          return c.animate(k, { duration: 420 + i * 40, iterations: Infinity, delay: 260, easing: "ease-in-out" });
        });
      }
      function release() {
        if (!state.shaking) return;
        const held = performance.now() - shakeStart;
        if (held < 700) { clearTimeout(autoTimer); autoTimer = setTimeout(release, 700 - held); return; }
        state.shaking = false;
        tossBtn.classList.remove("holding");
        rattle.forEach(a => a.cancel());
        throwCoins();
      }

      // ---- 撒出：銅錢翻滾著飛起、落到桌布上彈一下，最後像真錢一樣晃幾下才躺平 ----
      function throwCoins() {
        state.busy = true;
        tossBtn.disabled = true;
        result.innerHTML = "銅錢撒出……";
        const faces = [0, 1, 2].map(() => window.Yi.tossCoin());
        const spots = landingSpots();
        if (navigator.vibrate) navigator.vibrate(25);

        // 鏡頭：飛行時低角度、落地時換成另一個比較好看清楚正反面的角度（每次不同）
        const endCam = { tilt: rnd(8, 34), turn: rnd(-25, 25) };
        const flyMs = reduce ? 500 : 1500;
        table.animate([
          { transform: camT(cam) },
          { transform: camT({ tilt: rnd(38, 46), turn: cam.turn + rnd(-20, 20) }), offset: .35 },
          { transform: camT(endCam) }
        ], { duration: flyMs + 500, easing: "ease-in-out" });
        cam = endCam;
        table.style.transform = camT(endCam);

        let longest = 0;
        coins.forEach((c, i) => {
          const s = { ...pos[i] }, e = spots[i];
          const flipEnd = (faces[i] === 3 ? 180 : 0) + 360 * (reduce ? 1 : 2 + Math.floor(rnd(0, 3)));
          const spinY = reduce ? 0 : rnd(-25, 25);
          const peak = reduce ? 50 : rnd(105, 145);
          const d = flyMs + i * 110;
          longest = Math.max(longest, d + 700);
          const mid = (a, b, t) => a + (b - a) * t;
          const rzEnd = e.rz;
          const frames = [
            { o: 0, x: s.x, y: s.y, z: s.z, rz: s.rz, rx: s.flip, ry: 0, ease: "cubic-bezier(.15,.6,.35,1)" },
            { o: .38, x: mid(s.x, e.x, .45), y: mid(s.y, e.y, .45), z: peak, rz: mid(s.rz, rzEnd, .4), rx: flipEnd * .45, ry: spinY, ease: "cubic-bezier(.55,0,.85,.45)" },
            { o: .66, x: e.x, y: e.y, z: 0, rz: rzEnd, rx: flipEnd - 14, ry: spinY * .4, ease: "ease-out" },   // 第一次落地
            { o: .74, x: e.x + rnd(-6, 6), y: e.y + rnd(-6, 6), z: 16, rz: rzEnd + rnd(-8, 8), rx: flipEnd + 8, ry: 0, ease: "ease-in" }, // 彈起
            { o: .8, x: e.x, y: e.y, z: 0, rz: rzEnd, rx: flipEnd - 6, ry: 0, ease: "ease-out" },
            // 躺平前的晃動（像硬幣在桌上嗡嗡轉幾圈），幅度逐漸變小
            { o: .86, x: e.x, y: e.y, z: 0, rz: rzEnd + 10, rx: flipEnd + 5, ry: 4, ease: "ease-in-out" },
            { o: .92, x: e.x, y: e.y, z: 0, rz: rzEnd + 16, rx: flipEnd - 2.5, ry: -2, ease: "ease-in-out" },
            { o: 1, x: e.x, y: e.y, z: 0, rz: rzEnd + 18, rx: flipEnd, ry: 0 }
          ];
          c.animate(frames.map(f => ({ transform: coinT(f.x, f.y, f.z, f.rz, f.rx, f.ry), offset: f.o, easing: f.ease })),
            { duration: d + 700, fill: "forwards" });
          shadows[i].animate(frames.map(f => ({ ...shadowT(f.x, f.y, f.z), offset: f.o })), { duration: d + 700, fill: "forwards" });
          // 光澤：翻轉時反光忽明忽暗
          c.querySelectorAll(".sheen").forEach(sh => sh.animate(
            [{ opacity: .1 }, { opacity: .55 }, { opacity: 0 }, { opacity: .45 }, { opacity: .05 }, { opacity: .25 }, { opacity: .12 }],
            { duration: d, easing: "ease-in-out", fill: "forwards" }));
          Object.assign(pos[i], { x: e.x, y: e.y, z: 0, rz: rzEnd + 18, flip: faces[i] === 3 ? 180 : 0 });
          state.timers.push(setTimeout(() => { if (navigator.vibrate) navigator.vibrate(12); }, d * .66));
        });

        state.timers.push(setTimeout(() => {
          coins.forEach((c, i) => { c.getAnimations().forEach(a => a.cancel()); shadows[i].getAnimations().forEach(a => a.cancel()); place(i); });
          const v = faces.reduce((a, b) => a + b, 0);
          const backs = faces.filter(f => f === 3).length;
          result.innerHTML = `${backs} 個背面、${3 - backs} 個字 → <b>${v} ${VAL[v].name}</b>${VAL[v].moving ? "（變爻）" : ""}`;
          state.busy = false;
          addValue(v);
          if (state.values.length < 6) tip.textContent = "按住搖錢，放開擲出";
        }, longest + 100));
      }

      // 按住按鈕或桌布都可以搖錢；鍵盤用空白鍵或 Enter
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
        if (state.busy || state.shaking) return;
        container.querySelectorAll(".seg-btn").forEach(x => x.classList.toggle("active", x === b));
        state.mode = b.dataset.mode;
        $(".mode-sim").classList.toggle("hidden", state.mode !== "sim");
        $(".mode-real").classList.toggle("hidden", state.mode !== "real");
        if (state.mode === "sim") requestAnimationFrame(layoutIdle);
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
