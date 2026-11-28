// ===== メニュー表の設定 =====
// ここだけ書き換えれば、店名やスプレッドシートの接続先を変更できます。
window.MENU_CONFIG = {
  // 各面のいちばん上に出る店名
  brand: "SANTA DELICA",

  // 各面のいちばん上に出すロゴ画像（"" にすると上の店名を文字で出す）
  //   logo-black.png … 黒1色（黒1色印刷用。ふだんはこちら）
  //   logo-color.png … 元の色のまま（カラー印刷するとき用）
  logo: "logo-black.png",

  // 各面のいちばん下に出る一文（不要なら "" にする）
  footer: "ALL PRICES INCLUDE TAX",

  // Googleスプレッドシートの「ウェブに公開」で発行したCSVのURL。
  // 空 "" のあいだは、このリポジトリ内の menu.csv を表示します。
  sheetCsvUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSPmaf7G1ZcEx1hlajiQK3f4K4LDRtzlLnNGHkoiqyd3wJ9S5C5x7KkC_kZbUxClTXdAgaQNTY8Q0u6/pub?gid=1206296096&single=true&output=csv",
};
