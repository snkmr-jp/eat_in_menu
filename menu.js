// スプレッドシート（CSV）を読み込んで、メニュー表を組み立てる。
(function () {
  "use strict";

  var config = window.MENU_CONFIG || {};
  var SAMPLE_URL = "menu-sample.csv";
  var statusEl = document.getElementById("status");

  // CSVの文字列を「行の配列（各行はセルの配列）」に変換する。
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

  // 1行目の見出しを使って、各行を {カテゴリ: …, 品名: …} の形にする。
  function toItems(rows) {
    if (!rows.length) return [];
    var header = rows[0].map(function (h) { return h.trim(); });
    var missing = ["カテゴリ", "品名", "価格"].filter(function (name) {
      return header.indexOf(name) === -1;
    });
    if (missing.length) {
      throw new Error("シートの1行目に見出し「" + missing.join("」「") + "」がありません");
    }
    return rows.slice(1).map(function (cells) {
      var item = {};
      header.forEach(function (name, i) { item[name] = (cells[i] || "").trim(); });
      return item;
    }).filter(function (item) {
      return item["品名"] && !item["非表示"];
    });
  }

  // 数字だけの価格は「¥1,200」の形にする。それ以外（+300、時価 など）はそのまま出す。
  function formatPrice(value) {
    var plain = value.replace(/[,，¥￥円\s]/g, "");
    if (/^\d+$/.test(plain)) return "¥" + Number(plain).toLocaleString("ja-JP");
    return value;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function render(items) {
    var menu = document.getElementById("menu");
    menu.textContent = "";

    // シートに出てきた順のまま、カテゴリごとにまとめる。
    var order = [], groups = {};
    items.forEach(function (item) {
      var name = item["カテゴリ"] || "";
      if (!groups[name]) { groups[name] = []; order.push(name); }
      groups[name].push(item);
    });

    order.forEach(function (name) {
      var section = el("section", "category");
      if (name) section.appendChild(el("h2", null, name));
      groups[name].forEach(function (item) {
        var box = el("div", "item");
        var row = el("div", "item-row");
        row.appendChild(el("span", "item-name", item["品名"]));
        row.appendChild(el("span", "item-dots"));
        row.appendChild(el("span", "item-price", formatPrice(item["価格"])));
        box.appendChild(row);
        if (item["説明"]) box.appendChild(el("p", "item-desc", item["説明"]));
        section.appendChild(box);
      });
      menu.appendChild(section);
    });
  }

  function setStatus(text, isError) {
    statusEl.textContent = text;
    statusEl.className = isError ? "error" : "";
  }

  function load() {
    var usingSample = !config.sheetCsvUrl;
    var url = usingSample ? SAMPLE_URL : config.sheetCsvUrl;
    setStatus("読み込み中…");
    // 古い内容が残らないよう、毎回キャッシュを使わずに取り直す。
    return fetch(url, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("読み込みに失敗しました（" + res.status + "）");
        return res.text();
      })
      .then(function (text) {
        var items = toItems(parseCsv(text));
        render(items);
        var time = new Date().toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
        setStatus(
          (usingSample ? "サンプルを表示中（スプレッドシート未接続）" : "スプレッドシートの内容を表示中") +
          " ／ " + items.length + "品 ／ " + time + " 読み込み"
        );
      })
      .catch(function (err) {
        setStatus("エラー: " + err.message, true);
      });
  }

  document.getElementById("shop-name").textContent = config.shopName || "";
  document.getElementById("subtitle").textContent = config.subtitle || "";
  document.getElementById("footer-note").textContent = config.footerNote || "";
  document.title = (config.shopName ? config.shopName + " " : "") + "メニュー表";
  document.getElementById("reload").addEventListener("click", load);
  document.getElementById("print").addEventListener("click", function () { window.print(); });

  load();
})();
