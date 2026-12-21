// Website script (B design, 2026-12-02). The pages work without it; it only:
// 1. download page: puts the visitor's system first as the big card (the others stay below) - never starts a download;
// 2. links every download button straight to the newest file (installer, .dmg, .apk, .AppImage) and its virus scan
//    report to that file's VirusTotal page (found by SHA-256); without it, or if GitHub can't be reached, the links
//    open the releases page;
// 3. lets cards fade in as they scroll into view (not with reduced motion);
// 4. keeps every language's layout whole (2026-12-05): a heading whose longest word is wider than its column gets
//    smaller until the word fits (never cut in two), and header menu links that didn't fit on the row are hidden
//    from the keyboard too. Without it the CSS still keeps the header to one row.
(function () {
  function sticksOut(h) {   // exact (sub-pixel) text edges: scrollWidth rounds, a word 0.3 px too wide was still cut
    var b = h.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(h);
    var rs = r.getClientRects();
    for (var i = 0; i < rs.length; i++) if (rs[i].width && (rs[i].right > b.right + 0.01 || rs[i].left < b.left - 0.01)) return true;
    return false;
  }
  function fit() {
    document.querySelectorAll("h1,h2").forEach(function (h) {
      h.style.fontSize = ""; h.style.overflowWrap = "normal";
      var size = parseFloat(getComputedStyle(h).fontSize), min = Math.max(size * 0.4, 16);
      while (sticksOut(h) && size > min) { size *= 0.95; h.style.fontSize = size + "px"; }
      h.style.overflowWrap = "";
    });
    document.querySelectorAll("header.top nav a").forEach(function (a) {
      a.classList.toggle("clipped", a.offsetTop > a.parentNode.firstElementChild.offsetTop);
    });
  }
  // 5. support page (2026-12-05): the Ko-fi card opens Ko-fi's panel below the cards (without JavaScript it is a link
  //    to the Ko-fi page). Nothing is loaded from Ko-fi before the click (the privacy page says so).
  var panel = document.getElementById("pay-embed"), kofi = document.querySelector("[data-embed=kofi]");
  if (panel && kofi) {
    kofi.setAttribute("aria-controls", "pay-embed"); kofi.setAttribute("aria-expanded", "false");
    kofi.addEventListener("click", function (ev) {
      ev.preventDefault();
      if (!panel.firstChild) {
        var f = document.createElement("iframe");
        f.src = panel.getAttribute("data-kofi"); f.title = "Ko-fi"; f.height = "712";
        panel.appendChild(f);
      }
      panel.hidden = false; kofi.classList.add("on"); kofi.setAttribute("aria-expanded", "true");
      panel.scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest"});
    });
  }
  fit();
  var timer; addEventListener("resize", function () { clearTimeout(timer); timer = setTimeout(fit, 100); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
// 6. phones (2026-12-20): the menu button opens the page links, Support and the language list (closes on a link, a tap
//    outside or Escape); the bar slides away while scrolling down and comes back on the way up (never while open).
(function () {
  var head = document.querySelector("header.top"), btn = head && head.querySelector(".menu-btn");
  if (!btn) return;
  function setOpen(on) {
    head.classList.toggle("open", on); btn.setAttribute("aria-expanded", on ? "true" : "false");
    if (on) head.classList.remove("away");
  }
  btn.addEventListener("click", function () { setOpen(!head.classList.contains("open")); });
  head.querySelectorAll("nav a, .nav-support").forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
  document.addEventListener("click", function (ev) { if (!head.contains(ev.target)) setOpen(false); });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && head.classList.contains("open")) { setOpen(false); btn.focus(); }
  });
  var last = scrollY;
  addEventListener("scroll", function () {
    var y = scrollY, d = y - last;
    if (Math.abs(d) < 8 && y > 0) return;
    head.classList.toggle("away", d > 0 && y > head.offsetHeight && innerWidth <= 700 && !head.classList.contains("open"));
    last = y;
  }, {passive: true});
})();
(function () {
  var u = navigator.userAgent;
  var os = /Android/i.test(u) ? "android" : /iPhone|iPad/i.test(u) ? null : /Mac/i.test(u) ? "mac" : /Linux|X11|CrOS/i.test(u) ? "linux" : "win";
  var box = document.getElementById("dl");
  if (box && os && os !== "win") {
    var grid = box.querySelector(".dl-grid"), mine = box.querySelector('[data-os="' + os + '"]'), win = box.querySelector('[data-os="win"]');
    win.classList.remove("dl-main"); win.querySelector("details").open = false;
    grid.insertBefore(win, grid.firstChild);
    mine.classList.add("dl-main"); mine.querySelector("details").open = true;
    box.insertBefore(mine, box.firstChild);
  }
  if (box) {
    var virus = {"dl-windows": "virus-scan", "dl-mac": "virus-mac", "dl-linux": "virus-linux"};  // (4.9: Android = Google Play only)
    var wanted = [
      ["dl-windows", function (a) { return /Setup.*\.exe$/i.test(a.name); }, function (r) { return !r.prerelease; }],
      ["dl-mac", function (a) { return /mac-arm64\.dmg$/i.test(a.name); }, function () { return true; }],
      ["dl-linux", function (a) { return /x86_64\.AppImage$/i.test(a.name); }, function () { return true; }]
    ];
    fetch("/releases.json")  // written by build_site.py (GitHub's API allows 60 requests an hour per connection)
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (releases) {
        wanted.forEach(function (w) {
          for (var i = 0; i < releases.length; i++) {
            var rel = releases[i], file = w[2](rel) && rel.assets.filter(w[1])[0];
            if (!file) continue;
            var a = document.getElementById(w[0]); if (a) a.href = file.browser_download_url;
            var sha = /^sha256:/.test(file.digest || "") && file.digest.slice(7), v = document.getElementById(virus[w[0]]);
            if (sha && v) v.href = "https://www.virustotal.com/gui/file/" + sha;
            break;
          }
        });
      }).catch(function () {});
  }
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, {rootMargin: "0px 0px -8% 0px"});
    document.querySelectorAll(".tile,.stat,.more>div,.how,.tasks a,.faq details,.support,.end,.dl-card,.pay-card,.sp-info>div").forEach(function (el, i) {
      el.classList.add("rv"); el.style.transitionDelay = (i % 4) * 60 + "ms"; io.observe(el);
    });
  }
})();
