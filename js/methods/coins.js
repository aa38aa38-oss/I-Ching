// 三枚銅錢法（火珠林法）
// 「模擬擲幣」：心中默念所問之事，按住＝三枚銅錢被拿起來在掌中搖（畫面上看不到手，只有錢被拿離桌面），
//              放開＝銅錢從上方撒進畫面，翻滾著落到桌布上，彈跳、滑一點、晃幾圈才躺平。共六次，由下往上成卦。
// 「實體銅錢」：自己用真的銅錢擲，再把每次的結果點進來。
//
// 立體銅錢：正反面是 Gemini 生成的乾隆通寶照片（字面＝2、滿文背面＝3），中間疊幾圈銅色圓環做出厚度。
// 桌布是傾斜的 3D 平面；銅錢的動作只用 transform／opacity（交給顯示卡處理），避免卡頓。
(function () {
  const VAL = window.Yi.VALUE_INFO;
  const SIZE = 84;          // 銅錢直徑（px）
  const THICK = 6;          // 銅錢厚度（px）
  const RIMS = 8;           // 側邊疊幾圈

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
            <p class="hint">心中默念所問之事，<b>按住按鈕</b>（或按住桌布）把三枚銅錢拿起來在掌中搖，<b>放開</b>就撒到布上。共擲六次，由初爻（最下）排到上爻。</p>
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
      const sheens = coins.map(c => [...c.querySelectorAll(".sheen")]);
      const tray = $(".coin-tray"), table = $(".table"), tip = $(".tray-tip");
      const tossBtn = $(".toss-btn");
      const result = $(".toss-result");
      const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

      // 每枚銅錢的狀態：x、y（桌面座標）、z（離桌面高度）、rz（在桌面上的轉角）、rx（翻面角度：0 字面朝上、180 背面朝上）、ry（側傾）
      const pos = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, rz: 0, rx: 0, ry: 0 }));
      // 鏡頭：tilt＝桌面往後倒的角度（0 是正上方俯拍），turn＝桌面水平旋轉
      let cam = { tilt: 26, turn: -6 };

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
      function layoutIdle() {
        const spots = landingSpots();
        [0, 1, 2].forEach(i => { Object.assign(pos[i], spots[i], { z: 0, rx: 0, ry: 0 }); place(i); });
        table.style.transform = camT(cam);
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

      // ---- 按住：三枚錢被拿起來，往上離開畫面（在掌中搖）----
      let shakeStart = 0, autoTimer = null, buzz = null;
      function startShake() {
        if (state.busy || state.values.length >= 6 || state.shaking) return;
        state.shaking = true;
        shakeStart = performance.now();
        result.innerHTML = "銅錢在掌中搖動……放開就撒出";
        tip.textContent = "";
        tossBtn.classList.add("holding");
        coins.forEach((c, i) => {
          stopCoin(i);
          const from = { ...pos[i] };
          const mid = { ...from, z: 28, ry: rnd(-15, 15), rx: from.rx + rnd(-15, 15) };
          const to = { ...from, x: from.x + rnd(-10, 10), y: from.y - 330 - i * 20, z: 70, rx: from.rx + rnd(-40, 40) };
          const d = reduce ? 150 : 420 + i * 60;
          c.animate([{ transform: coinT(from) }, { transform: coinT(mid), offset: .3 }, { transform: coinT(to) }],
            { duration: d, easing: "cubic-bezier(.45,0,.7,.4)", fill: "forwards" });
          shadows[i].animate([shadowK(from), { ...shadowK(mid), offset: .3 }, { ...shadowK(to), opacity: 0 }], { duration: d, fill: "forwards" });
          Object.assign(pos[i], to);
        });
        // 掌中搖錢的手感：手機震動
        if (navigator.vibrate) {
          navigator.vibrate([18, 70, 18, 70, 18, 70, 18]);
          buzz = setInterval(() => navigator.vibrate([18, 70, 18, 70, 18]), 520);
        }
      }
      function release() {
        if (!state || !state.shaking) return;
        const held = performance.now() - shakeStart;
        // 只點一下也會先搖一小段再撒出
        if (held < 650) { clearTimeout(autoTimer); autoTimer = setTimeout(release, 650 - held); return; }
        state.shaking = false;
        clearInterval(buzz);
        tossBtn.classList.remove("holding");
        throwCoins();
      }

      // ---- 放開：銅錢從上方撒進畫面，翻滾落下、撞到布彈起、往前滑一點、晃幾圈躺平 ----
      function throwCoins() {
        state.busy = true;
        tossBtn.disabled = true;
        result.innerHTML = "銅錢撒出……";
        const faces = [0, 1, 2].map(() => window.Yi.tossCoin());
        const spots = landingSpots();
        if (navigator.vibrate) navigator.vibrate(20);

        // 每次換一個鏡頭角度（在看得清楚正反面的範圍內）
        const newCam = { tilt: rnd(12, 30), turn: rnd(-15, 15) };
        table.animate([{ transform: camT(cam) }, { transform: camT(newCam) }], { duration: reduce ? 200 : 900, easing: "cubic-bezier(.3,.1,.3,1)" });
        cam = newCam;
        table.style.transform = camT(newCam);

        let longest = 0;
        coins.forEach((c, i) => {
          stopCoin(i);
          const e = spots[i];
          const up = faces[i] === 3 ? 180 : 0;
          const turns = reduce ? 1 : 2 + Math.floor(rnd(0, 3));            // 空中翻幾圈
          const sgn = Math.random() < .5 ? 1 : -1;
          const rxEnd = up + 360 * turns * sgn;
          // 撞到布之後沿著飛行方向（往畫面下方）再滑一點
          const slide = rnd(10, 22), dirX = rnd(-.6, .6);
          const land = { x: e.x - dirX * slide, y: e.y - slide };
          const start = { x: land.x + rnd(-40, 40), y: land.y - rnd(230, 300), z: rnd(150, 190), rz: e.rz + rnd(-90, 90), rx: rnd(-60, 60), ry: rnd(-20, 20) };
          const tilt = rnd(10, 16), spin = rnd(0, 360);
          const P = [];
          const push = (o, p, ease) => P.push({ o, p, ease });
          // 落下：照重力（高度隨時間平方減少）逐格取樣，邊落邊翻
          const impactRx = rxEnd - 22 * sgn, F = 8;
          for (let k = 0; k < F; k++) {
            const t = k / F, o = .46 * t;
            push(o, { x: lerp(start.x, land.x, t), y: lerp(start.y, land.y, t), z: start.z * (1 - t * t), rz: lerp(start.rz, e.rz - 6, t), rx: lerp(start.rx, impactRx, t), ry: start.ry * (1 - t) + 6 * t }, "linear");
          }
          // 第一次撞到布（還差一點才平）
          push(.46, { x: land.x, y: land.y, z: 0, rz: e.rz - 6, rx: impactRx, ry: 6 }, "cubic-bezier(.2,.7,.4,1)");
          // 彈起兩次，高度遞減，同時往前滑
          push(.54, { x: lerp(land.x, e.x, .45), y: lerp(land.y, e.y, .45), z: 34, rz: e.rz - 3, rx: rxEnd + 14 * sgn, ry: -4 }, "cubic-bezier(.6,0,.9,.5)");
          push(.61, { x: lerp(land.x, e.x, .75), y: lerp(land.y, e.y, .75), z: 1, rz: e.rz - 1, rx: rxEnd - 8 * sgn, ry: 3 }, "cubic-bezier(.2,.7,.4,1)");
          push(.66, { x: lerp(land.x, e.x, .9), y: lerp(land.y, e.y, .9), z: 15, rz: e.rz, rx: rxEnd + 5 * sgn, ry: -2 }, "cubic-bezier(.6,0,.9,.5)");
          // 躺平前的晃動：傾斜方向一圈圈轉，幅度越來越小、轉得越來越快（像真的銅錢在桌上嗡嗡響）
          const N = reduce ? 0 : 8;
          for (let k = 0; k <= N; k++) {
            const t = k / Math.max(1, N);
            const a = k === N ? 0 : tilt * Math.pow(1 - t, 1.6);
            const ph = (spin + k * 95 * (1 + t)) * Math.PI / 180;
            push(.7 + .3 * t, { x: e.x, y: e.y, z: 0, rz: e.rz, rx: rxEnd + a * Math.cos(ph), ry: a * Math.sin(ph) }, "ease-in-out");
          }
          if (!N) push(1, { x: e.x, y: e.y, z: 0, rz: e.rz, rx: rxEnd, ry: 0 }, "linear");

          const d = (reduce ? 700 : 2300) + i * 140;
          longest = Math.max(longest, d);
          c.animate(P.map(f => ({ transform: coinT(f.p), offset: f.o, easing: f.ease })), { duration: d, fill: "forwards" });
          shadows[i].animate(P.map(f => ({ ...shadowK(f.p), offset: f.o })), { duration: d, fill: "forwards" });
          // 翻轉時銅面反光忽明忽暗
          sheens[i].forEach(sh => sh.animate(
            [{ opacity: .1 }, { opacity: .4 }, { opacity: .05 }, { opacity: .35 }, { opacity: .08 }, { opacity: .22 }, { opacity: .12 }],
            { duration: d * .7, easing: "ease-in-out", fill: "forwards" }));
          Object.assign(pos[i], { x: e.x, y: e.y, z: 0, rz: e.rz, rx: rxEnd, ry: 0 });
          state.timers.push(setTimeout(() => { if (navigator.vibrate) navigator.vibrate(10); }, d * .46));
        });

        state.timers.push(setTimeout(() => {
          // 動畫結束：把最後位置寫回去再取消動畫（畫面不會跳）
          coins.forEach((c, i) => { pos[i].rx = ((pos[i].rx % 360) + 360) % 360; place(i); stopCoin(i); });
          const v = faces.reduce((a, b) => a + b, 0);
          const backs = faces.filter(f => f === 3).length;
          result.innerHTML = `${backs} 個背面、${3 - backs} 個字 → <b>${v} ${VAL[v].name}</b>${VAL[v].moving ? "（變爻）" : ""}`;
          state.busy = false;
          addValue(v);
          if (state.values.length < 6) tip.textContent = "按住搖錢，放開擲出";
        }, longest + 60));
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
      state.cleanup = () => {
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
