// 起卦方法的登記處。
// 每個方法用 registerMethod() 登記，App 會自動把它列在「選擇起卦方法」。
// 方法物件需提供：
//   id, name, desc
//   available: false 表示尚未開放（顯示「即將推出」）
//   mount(container, { onComplete })：把操作畫面畫進 container，
//     完成後呼叫 onComplete(values)，values 是由初爻到上爻的六個爻值（6/7/8/9）。
//   unmount()：可選，離開時清理動畫或計時器。
// 之後要加入蓍草法、梅花易數，只要在 js/methods/ 新增一個檔案、照這個格式登記即可。
window.METHODS = [];
window.registerMethod = function (method) { window.METHODS.push(method); };
