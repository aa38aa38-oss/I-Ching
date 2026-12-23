// 變卦解讀：6 條爻各有 4 種結果，4×4×4×4×4×4＝4096 種。
// 每一種都由「本卦＋有變的爻＋變成的卦」組合出工作、感情、財運三個示範回答。
(function () {
  const Yi = window.Yi;
  const STAGE = ["剛開始", "慢慢站穩", "碰到關卡", "往外踏一步", "最關鍵的位置", "快結束了"];
  const ASK = [
    { id: "career", name: "工作", q: "請問工作運勢？" },
    { id: "love", name: "感情", q: "請問感情運勢？" },
    { id: "money", name: "財運", q: "請問財運？" }
  ];
  const SIGN = { "+": "可以往前", "=": "慢慢來", "-": "先停一下" };
  // 總結：第一個記號是這次的重點，第二個是變成的卦給人的感覺。順序：工作、感情、財運。
  const END = {
    "++": ["放心去做，後面的路也順。", "大方往前，之後會越來越好。", "照計畫進行，後面也有收穫。"],
    "+=": ["這一步可以走，走完要放慢。", "可以往前一步，之後慢慢培養。", "這次可以動，之後要守住。"],
    "+-": ["這一步順，但後面有難關，先留退路。", "現在順，之後會有考驗，先把話說清楚。", "現在有收穫，後面會變緊，先留備用金。"],
    "=+": ["現在慢一點，撐過去就會變順。", "先別急，慢慢來就會變好。", "先守住，之後會慢慢變寬鬆。"],
    "==": ["穩穩做，不求快，先把眼前顧好。", "維持現在的步調，多觀察。", "收支平衡就好，先不要冒險。"],
    "=-": ["先別擴大，把後面的難關準備好。", "先別做大決定，留意關係變冷。", "先存錢，後面可能會變緊。"],
    "-+": ["先停下來改做法，改了就會變好。", "先停一下、別硬來，之後還有轉機。", "先止住虧損，之後還能好起來。"],
    "-=": ["先停手，整理好再慢慢前進。", "先冷靜，等心情穩了再談。", "先別花大錢，整理好再說。"],
    "--": ["現在不要硬撐，先求助、保住自己。", "先保護自己，別勉強留住。", "現在別投資、別借錢，先保本。"]
  };
  const topic = (h, id) => window.TOPIC_READ[h.n][window.TOPIC_ORDER.indexOf(id)];
  const tone = h => window.HEX_TONE[h.n - 1];

  // mask：六個字，由第 1 爻到第 6 爻，1＝有變、0＝沒變。
  function analyze(n, mask) {
    const ben = Yi.hexByNumber(n);
    const moving = [0, 1, 2, 3, 4, 5].filter(i => mask[i] === "1");
    const values = [...ben.bits].map((b, i) => mask[i] === "1" ? (b === "1" ? 9 : 6) : (b === "1" ? 7 : 8));
    const c = Yi.cast(values);
    const zhi = c.zhi || ben;
    const f = c.focus.primary[0];
    const lineSet = f.part === "line" ? window.CHANGE_LINES[f.hex.n][f.line] : null;
    const count = moving.length;
    const sign = lineSet ? lineSet[0] : tone(zhi);
    const no = i => `第 ${i + 1} 爻`;
    const how = [
      "六爻都沒有變，只看這一張圖就好。",
      `只有一爻變，重點就看${no(moving[0])}。`,
      `兩爻有變，兩個都看，比較上面的${no(moving[1])}更重要。`,
      "三爻變、三爻沒變，剛好一半，兩張圖一樣重要。",
      `四爻都變了，重點看變成的「${zhi.name}」，尤其是沒變的${no(f.line ?? 0)}。`,
      `五爻都變了，只有${no(f.line ?? 0)}沒變，重點就看它在「${zhi.name}」裡的意思。`,
      `六爻全變，情況整個翻過來，重點看變成的「${zhi.name}」。`
    ][count];
    return {
      ben, zhi, moving, values, count, sign, signText: SIGN[sign], how,
      index: (n - 1) * 64 + parseInt([...mask].reverse().join(""), 2) + 1,
      answers: ASK.map((a, k) => ({
        ...a,
        now: topic(ben, a.id),
        steps: moving.map(i => ({ i, stage: STAGE[i], from: ben.bits[i] === "1" ? "陽" : "陰", to: ben.bits[i] === "1" ? "陰" : "陽", main: f.part === "line" && f.hex === ben && f.line === i, text: window.CHANGE_LINES[ben.n][i][k + 1] })),
        still: lineSet && f.hex !== ben ? { i: f.line, text: lineSet[k + 1] } : null,
        next: count ? topic(zhi, a.id) : "",
        end: END[sign + tone(zhi)][k]
      }))
    };
  }
  const masks = Array.from({ length: 64 }, (_, i) => [...i.toString(2).padStart(6, "0")].reverse().join(""));
  window.Changes = { analyze, masks, STAGE, SIGN };
})();
