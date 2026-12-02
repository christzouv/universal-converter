// Website script (B design, 2026-12-02). The pages work without it; it only:
// 1. download page: puts the visitor's system first as the big card (the others stay below) - never starts a download;
// 2. links every download button straight to the newest file (installer, .dmg, .apk, .AppImage) and its virus scan
//    report to that file's VirusTotal page (found by SHA-256); without it, or if GitHub can't be reached, the links
//    open the releases page;
// 3. lets cards fade in as they scroll into view (not with reduced motion).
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
    var virus = {"dl-windows": "virus-scan", "dl-mac": "virus-mac", "dl-android": "virus-android", "dl-linux": "virus-linux"};
    var wanted = [
      ["dl-windows", function (a) { return /Setup.*\.exe$/i.test(a.name); }, function (r) { return !r.prerelease; }],
      ["dl-mac", function (a) { return /mac-arm64\.dmg$/i.test(a.name); }, function () { return true; }],
      ["dl-android", function (a) { return /\.apk$/i.test(a.name); }, function () { return true; }],
      ["dl-linux", function (a) { return /x86_64\.AppImage$/i.test(a.name); }, function () { return true; }]
    ];
    fetch("https://api.github.com/repos/christzouv/universal-converter/releases?per_page=30")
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
