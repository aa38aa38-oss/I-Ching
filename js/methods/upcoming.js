// 預留的起卦方法：學會之後再實作，只要把 available 改成 true 並寫好 mount()。
window.registerMethod({
  id: "yarrow",
  name: "大衍筮法（蓍草）",
  desc: "以五十根蓍草「分二、掛一、揲四、歸奇」，三變成一爻，十八變成一卦。最古老、最莊重的方法。",
  available: false
});

window.registerMethod({
  id: "meihua",
  name: "梅花易數",
  desc: "以時間、數字或所見之物起卦，取上卦、下卦與動爻，不需要任何工具。",
  available: false
});
