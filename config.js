// ===== メニュー表の設定 =====
// ここだけ書き換えれば、店名やスプレッドシートの接続先を変更できます。
window.MENU_CONFIG = {
  // 各面のいちばん上に出る店名
  brand: "SANTA DELICA",

  // 各面のいちばん下に出る一文（不要なら "" にする）
  footer: "ALL PRICES INCLUDE TAX",

  // 裁断で切り落とす部分に出る、印刷・加工の覚え書き
  trimNote: "A4片面印刷 / 中央山折り / 下端32mm裁断 / 仕上がり 105×265mm",

  // Googleスプレッドシートの「ウェブに公開」で発行したCSVのURL。
  // 空 "" のあいだは、このリポジトリ内の menu.csv を表示します。
  sheetCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSPmaf7G1ZcEx1hlajiQK3f4K4LDRtzlLnNGHkoiqyd3wJ9S5C5x7KkC_kZbUxClTXdAgaQNTY8Q0u6/pub?gid=1206296096&single=true&output=csv",
};
