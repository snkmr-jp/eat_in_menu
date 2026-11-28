// スプレッドシート（CSV）を読み込んで、印刷用メニューを組み立てる。
//
// 読み込むのは、スプレッドシートの「印刷用データ」タブ（面ごとのタブを自動でまとめたもの）。
// 上から順に読み、「種別」列で行の役割を決める。
//   面     … 新しい面（105×265mm）を始める。名前=大見出し、補足=副題（シート側で自動で入る）
//   グループ … 面の中の見出し。名前=英語見出し、補足=日本語
//   品     … ふつうの品（空欄でも同じ）。価格が空なら ■ 付きの項目になる
//   サイズ  … 味ごとのサイズ別価格（8個 650 / 4個 350 [店内限定]）
//   サブ   … 右寄せの追加行（だしつゆ追加 など）
//   表     … 2列の価格表の1行
//   説明   … グループ内の説明文
//   注釈   … グループ末尾の小さな注釈
(function () {
  "use strict";

  var config = window.MENU_CONFIG || {};
  var LOCAL_URL = "menu.csv";
  var REQUIRED = ["種別", "名前", "価格"];
  var KINDS = ["", "品", "面", "グループ", "サイズ", "サブ", "表", "説明", "注釈"];
  var statusEl = document.getElementById("status");
  var sheetsEl = document.getElementById("sheets");

  // ---------- CSV ----------
  // "…" で囲まれたセル内のカンマ・改行・"" にも対応。
  function parseCsv(text) {
    var rows = [], row = [], cell = "", inQuotes = false;
    text = text.replace(/^﻿/, "");
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { cell += '"'; i++; } else { inQuotes = false; }
        } else {
          cell += c;
        }
      } else if (c === '"') {
        inQuotes = true;
      } else if (c === ",") {
        row.push(cell); cell = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); cell = "";
        rows.push(row); row = [];
      } else {
        cell += c;
      }
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  // 1行目の見出しを使って、各行を {種別: …, 名前: …} の形にする。
  function toRecords(rows) {
    if (!rows.length) throw new Error("シートが空です");
    var header = rows[0].map(function (h) { return h.trim(); });
    var missing = REQUIRED.filter(function (name) { return header.indexOf(name) === -1; });
    if (missing.length) {
      throw new Error("シートの1行目に見出し「" + missing.join("」「") + "」がありません");
    }
    var records = [];
    rows.slice(1).forEach(function (cells, i) {
      var rec = { line: i + 2 };
      header.forEach(function (name, col) { rec[name] = (cells[col] || "").trim(); });
      // 「非表示」はチェックボックス（TRUE / FALSE）。FALSE と空欄は表示する。
      var hidden = rec["非表示"] && rec["非表示"].toUpperCase() !== "FALSE";
      delete rec["非表示"];
      var blank = header.every(function (name) { return !rec[name]; });
      if (!blank && !hidden) records.push(rec);
    });
    return records;
  }

  // ---------- 価格 ----------
  // 数字（¥やカンマ付きでも可）は「1,200」に整える（¥は付けない）。0 は未定の価格として「000」を出す。
  // それ以外（時価 など）は書かれたまま出す。
  var placeholderCount = 0;
  function formatPrice(value) {
    var plain = value.replace(/[,，¥￥円\s]/g, "");
    if (!/^\d+$/.test(plain)) return value;
    var n = Number(plain);
    if (n === 0) { placeholderCount++; return "000"; }
    return n.toLocaleString("ja-JP");
  }

  // ---------- 部品 ----------
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function nameSpan(rec) {
    var name = el("span", "name", rec["名前"]);
    if (rec["補足"]) name.appendChild(el("span", "note", rec["補足"]));
    return name;
  }

  function plainItem(rec, extraClass) {
    var li = el("li", "item" + (extraClass ? " " + extraClass : ""));
    li.appendChild(nameSpan(rec));
    if (rec["価格"]) li.appendChild(el("span", "price", formatPrice(rec["価格"])));
    return li;
  }

  function sizesItem(rec) {
    var li = el("li", "item item--sizes");
    li.appendChild(nameSpan(rec));
    var sizes = el("span", "sizes");
    [["価格", "価格の見出し", ""], ["価格2", "価格2の見出し", "価格2のタグ"]].forEach(function (cols) {
      if (!rec[cols[0]]) return;
      var size = el("span", "size");
      if (rec[cols[1]]) size.appendChild(el("span", "qty", rec[cols[1]]));
      size.appendChild(el("span", "amt", formatPrice(rec[cols[0]])));
      if (cols[2] && rec[cols[2]]) size.appendChild(el("span", "tag", rec[cols[2]]));
      sizes.appendChild(size);
    });
    li.appendChild(sizes);
    return li;
  }

  // 連続する「表」の行をまとめて1つの価格表にする。列見出しは最初の行のものを使う。
  function priceTable(recs) {
    var table = el("table", "price-table");
    var headRow = el("tr");
    headRow.appendChild(el("th"));
    ["価格の見出し", "価格2の見出し"].forEach(function (col) {
      var th = el("th", null, recs[0][col] || "");
      th.scope = "col";
      headRow.appendChild(th);
    });
    var thead = el("thead");
    thead.appendChild(headRow);
    table.appendChild(thead);
    var tbody = el("tbody");
    recs.forEach(function (rec) {
      var tr = el("tr");
      var th = el("th", null, rec["名前"]);
      th.scope = "row";
      tr.appendChild(th);
      ["価格", "価格2"].forEach(function (col) {
        tr.appendChild(el("td", null, rec[col] ? formatPrice(rec[col]) : ""));
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    return table;
  }

  // ---------- 組み立て ----------
  function buildPanels(records) {
    var panels = [], warnings = [];
    var panel = null, group = null, list = null, tableRecs = null;

    function flushTable() {
      if (tableRecs) { group.appendChild(priceTable(tableRecs)); tableRecs = null; }
    }
    function needGroup() {
      if (!panel) startPanel({ "名前": "", "補足": "" });
      if (!group) { group = el("div", "group"); panel.body.appendChild(group); }
    }
    function startPanel(rec) {
      flushTable();
      var section = el("section", "panel");
      var head = el("header", "panel-head");
      head.appendChild(el("div", "brand", config.brand || ""));
      head.appendChild(el("h1", "title", rec["名前"]));
      if (rec["補足"]) head.appendChild(el("div", "subtitle", rec["補足"]));
      var body = el("div", "panel-body");
      section.appendChild(head);
      section.appendChild(body);
      if (config.footer) section.appendChild(el("footer", "panel-foot", config.footer));
      panel = { section: section, body: body, title: rec["名前"] };
      panels.push(panel);
      group = null; list = null;
    }

    records.forEach(function (rec) {
      var kind = rec["種別"];
      if (KINDS.indexOf(kind) === -1) {
        warnings.push(rec.line + "行目: 種別「" + kind + "」は使えません");
        return;
      }
      if (kind === "面") { startPanel(rec); return; }
      if (kind !== "表") flushTable();
      if (kind === "グループ") {
        if (!panel) startPanel({ "名前": "", "補足": "" });
        group = el("div", "group");
        var h2 = el("h2", "group-title", rec["名前"]);
        if (rec["補足"]) {
          h2.appendChild(document.createTextNode(" "));
          h2.appendChild(el("span", "ja", rec["補足"]));
        }
        group.appendChild(h2);
        panel.body.appendChild(group);
        list = null;
        return;
      }
      needGroup();
      if (kind === "説明") { group.appendChild(el("p", "lead", rec["名前"])); list = null; return; }
      if (kind === "注釈") { group.appendChild(el("p", "foot-note", rec["名前"])); list = null; return; }
      if (kind === "表") { (tableRecs = tableRecs || []).push(rec); list = null; return; }
      if (!list) { list = el("ul", "items"); group.appendChild(list); }
      if (kind === "サイズ") list.appendChild(sizesItem(rec));
      else if (kind === "サブ") list.appendChild(plainItem(rec, "item--sub"));
      else list.appendChild(plainItem(rec));
    });
    flushTable();
    return { panels: panels, warnings: warnings };
  }

  // 面を2つずつA4のシートに並べる（1つ目=左面、2つ目=右面）。
  function render(panels) {
    sheetsEl.textContent = "";
    var total = Math.ceil(panels.length / 2);
    for (var i = 0; i < panels.length; i += 2) {
      var sheet = el("div", "sheet");
      panels[i].section.classList.add("panel--left");
      sheet.appendChild(panels[i].section);
      if (panels[i + 1]) {
        panels[i + 1].section.classList.add("panel--right");
        sheet.appendChild(panels[i + 1].section);
      }
      var trim = el("div", "trim");
      trim.appendChild(el("div", "trim-fold"));
      trim.appendChild(el("div", "trim-note", config.trimNote || ""));
      trim.appendChild(el("div", "trim-no", (i / 2 + 1) + "/" + total));
      sheet.appendChild(trim);
      sheetsEl.appendChild(sheet);
    }
  }

  // 面の高さに収まらない面は、余白を段階的に詰めて（fit-1〜3）1面に収める。
  // それでも収まらない面を「はみ出し」として返す。
  var FIT_LEVELS = ["fit-1", "fit-2", "fit-3"];
  function isOver(p) { return p.body.scrollHeight > p.body.clientHeight + 1; }
  function fitPanels(panels) {
    var fitted = [], over = [];
    panels.forEach(function (p) {
      FIT_LEVELS.forEach(function (c) { p.section.classList.remove(c); });
      for (var i = 0; i < FIT_LEVELS.length && isOver(p); i++) {
        if (i > 0) p.section.classList.remove(FIT_LEVELS[i - 1]);
        p.section.classList.add(FIT_LEVELS[i]);
      }
      var stillOver = isOver(p);
      p.section.classList.toggle("overflow", stillOver);
      if (stillOver) over.push(p.title);
      else if (p.section.className.indexOf("fit-") !== -1) fitted.push(p.title);
    });
    return { fitted: fitted, over: over };
  }

  function setStatus(text, level) {
    statusEl.textContent = text;
    statusEl.className = level || "";
  }

  function load() {
    var usingLocal = !config.sheetCsvUrl;
    setStatus("読み込み中…");
    // 古い内容が残らないよう、毎回キャッシュを使わずに取り直す。
    return fetch(usingLocal ? LOCAL_URL : config.sheetCsvUrl, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("読み込みに失敗しました（" + res.status + "）");
        return res.text();
      })
      .then(function (text) {
        placeholderCount = 0;
        var built = buildPanels(toRecords(parseCsv(text)));
        render(built.panels);
        // 文字幅が確定してから、はみ出しを調べる。
        return (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
          var notes = built.warnings.slice();
          var fit = fitPanels(built.panels);
          var over = fit.over;
          if (over.length) notes.push("はみ出し: " + over.join("・") + "（余白を詰めても入りません。行を減らしてください）");
          if (placeholderCount) notes.push("価格未定（000）が" + placeholderCount + "か所");
          var time = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
          var source = usingLocal ? "menu.csv を表示中（スプレッドシート未接続）" : "スプレッドシートを表示中";
          var fittedNote = fit.fitted.length ? " ／ 余白を詰めて表示: " + fit.fitted.join("・") : "";
          if (notes.length) setStatus("要確認: " + notes.join(" ／ ") + fittedNote, "warn");
          else setStatus(source + " ／ " + time + " 読み込み" + fittedNote);
        });
      })
      .catch(function (err) {
        setStatus("エラー: " + err.message, "error");
      });
  }

  document.title = (config.brand ? config.brand + " " : "") + "Menu";
  document.getElementById("toggle-kraft").addEventListener("change", function (e) {
    document.body.classList.toggle("kraft", e.target.checked);
  });
  document.getElementById("toggle-guides").addEventListener("change", function (e) {
    document.body.classList.toggle("guides", e.target.checked);
  });
  document.getElementById("btn-reload").addEventListener("click", load);
  document.getElementById("btn-print").addEventListener("click", function () { window.print(); });

  load();
})();
