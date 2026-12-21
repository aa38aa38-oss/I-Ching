// 卦象運算的核心邏輯：與畫面無關，所有起卦方法都共用。
// 一次占卜的結果統一用「六個爻值」表示，由初爻到上爻，每個值是 6、7、8、9：
//   6 老陰（陰，會變）  7 少陽（陽，不變）  8 少陰（陰，不變）  9 老陽（陽，會變）
(function () {
  const POS = ["初", "二", "三", "四", "五", "上"];

  const byBits = {};
  window.HEXAGRAMS.forEach(h => { byBits[h.bits] = h; });

  const Yi = {
    POS,
    VALUE_INFO: {
      6: { name: "老陰", yang: false, moving: true },
      7: { name: "少陽", yang: true, moving: false },
      8: { name: "少陰", yang: false, moving: false },
      9: { name: "老陽", yang: true, moving: true }
    },

    hexByBits(bits) { return byBits[bits]; },
    hexByNumber(n) { return window.HEXAGRAMS[n - 1]; },

    trigrams(hex) {
      return { lower: window.TRIGRAMS[hex.bits.slice(0, 3)], upper: window.TRIGRAMS[hex.bits.slice(3)] };
    },

    // 完整卦名，例如「水雷屯」、「乾為天」。
    fullName(hex) {
      const { lower, upper } = Yi.trigrams(hex);
      if (lower === upper) return `${lower.name}為${lower.nature}`;
      return `${upper.nature}${lower.nature}${hex.name}`;
    },

    // 由六個爻值算出本卦、之卦與變爻位置。
    cast(values) {
      const benBits = values.map(v => (v === 7 || v === 9 ? "1" : "0")).join("");
      const moving = values.map((v, i) => (v === 6 || v === 9 ? i : -1)).filter(i => i >= 0);
      const zhiBits = values.map(v => (v === 6 || v === 9 ? (v === 9 ? "0" : "1") : (v === 7 ? "1" : "0"))).join("");
      const ben = byBits[benBits];
      const zhi = moving.length ? byBits[zhiBits] : null;
      return { values, ben, zhi, moving, focus: Yi.readingFocus(ben, zhi, moving) };
    },

    // 依朱熹變爻取辭原則，決定這次應先讀哪幾段經文。
    // 回傳 { primary: [...], secondary: [...] }，每個元素是 { hex, part, line }，part 為 judgment / line / use。
    readingFocus(ben, zhi, moving) {
      const n = moving.length;
      const unchanged = [0, 1, 2, 3, 4, 5].filter(i => !moving.includes(i));
      switch (n) {
        case 0: return { primary: [{ hex: ben, part: "judgment" }], secondary: [] };
        case 1: return { primary: [{ hex: ben, part: "line", line: moving[0] }], secondary: [] };
        case 2: return {
          primary: [{ hex: ben, part: "line", line: moving[1] }],
          secondary: [{ hex: ben, part: "line", line: moving[0] }]
        };
        case 3: return {
          primary: [{ hex: ben, part: "judgment" }],
          secondary: [{ hex: zhi, part: "judgment" }]
        };
        case 4: return {
          primary: [{ hex: zhi, part: "line", line: unchanged[0] }],
          secondary: [{ hex: zhi, part: "line", line: unchanged[1] }]
        };
        case 5: return { primary: [{ hex: zhi, part: "line", line: unchanged[0] }], secondary: [] };
        default:
          if (ben.use) return { primary: [{ hex: ben, part: "use" }], secondary: [] };
          return { primary: [{ hex: zhi, part: "judgment" }], secondary: [] };
      }
    },

    // 三枚銅錢：每枚「字」面記 2、「背」面記 3，三枚相加得 6～9。
    tossCoin() {
      const a = new Uint32Array(1);
      (window.crypto || window.msCrypto).getRandomValues(a);
      return a[0] % 2 === 0 ? 2 : 3;
    },

    lineLabel(index, yang) {
      const p = POS[index];
      const n = yang ? "九" : "六";
      return index === 0 || index === 5 ? p + n : n + p;
    }
  };

  window.Yi = Yi;
})();
