// Wireframe kit: wraps <main id="page"> in the common app shell (sidebar + header, common-spec §1)
// and turns on item-ID annotations with ?annot=1. Usage: <body data-nav="相対取引入力"> … <script src="…/wireframe-kit.js"></script>
(function () {
  var nav = [
    ["共通", ["ホーム"]],
    ["ロット", ["ロット受付", "ロット一覧・評価"]],
    ["取引", ["相対取引入力", "せり結果入力", "取引一覧", "訂正申請"]],
    ["引渡し", ["引渡し状況・記録"]],
    ["照合・締め", ["日次照合・業務日ロック", "完納奨励金", "料率版管理", "日次取引集計"]],
    ["参加者", ["参加者管理"]],
    ["管理", ["アカウント・権限", "監査ログ"]],
  ];
  var b = document.body, on = b.getAttribute("data-nav") || "", user = b.getAttribute("data-user") || "取引 花子 ／ 取引";
  var side = '<aside class="side"><div class="brand">桜水産市場<br><span style="font-weight:400;font-size:12px">運営支援システム</span></div>' +
    nav.map(function (g) {
      return '<div class="grp">' + g[0] + "</div>" + g[1].map(function (n) { return '<div class="nav' + (n === on ? " on" : "") + '">' + n + "</div>"; }).join("");
    }).join("") + '<div class="grp" style="margin-top:18px">※ロールにより表示メニューが変わる</div></aside>';
  var top = '<div class="top"><span class="day">業務日 2026-12-10</span><div class="user"><span>' + user + '</span><span class="btn sm">ログアウト</span></div></div>';
  var page = document.getElementById("page");
  var frame = document.createElement("div");
  frame.className = "frame";
  frame.innerHTML = side + '<div class="main">' + top + '<div class="content"></div></div>';
  frame.querySelector(".content").appendChild(page);
  page.style.display = "contents";
  b.insertBefore(frame, b.firstChild);
  if (/[?&]annot=1/.test(location.search)) b.classList.add("annot");
})();
