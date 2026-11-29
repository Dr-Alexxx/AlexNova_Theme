/* ==========================================================================
   AlexNova · theme scripts
   No dependencies. Everything degrades gracefully without JS.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- theme switching ---------- */
  var STORAGE_KEY = "alexnova-theme";

  function systemTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  }

  function applyTheme(mode) {
    root.dataset.theme = mode;
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", mode === "light" ? "#f5f6f8" : "#0f1216");
  }

  function initThemeToggle() {
    var buttons = $$("[data-theme-toggle]");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = root.dataset.theme === "light" ? "dark" : "light";
        applyTheme(next);
        try { localStorage.setItem(STORAGE_KEY, next); } catch (e) {}
      });
    });
  }

  /* ---------- mobile drawer ---------- */
  function initDrawer() {
    var drawer = $("#nav-drawer");
    if (!drawer) return;
    var panel = $(".drawer-panel", drawer);
    var openers = $$("[data-drawer-open]");
    var closers = $$("[data-drawer-close]", drawer);
    var lastFocus = null;

    function isOpen() {
      return drawer.classList.contains("is-open");
    }

    function setOpeners(expanded) {
      openers.forEach(function (b) {
        b.setAttribute("aria-expanded", expanded ? "true" : "false");
      });
    }

    function focusable() {
      if (!panel) return [];
      return $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', panel)
        .filter(function (el) { return el.offsetParent !== null; });
    }

    function open() {
      if (isOpen()) return;
      var active = document.activeElement;
      lastFocus = active && active !== document.body ? active : null;
      drawer.classList.add("is-open");
      drawer.setAttribute("aria-hidden", "false");
      document.body.classList.add("drawer-open");
      setOpeners(true);
      var first = focusable()[0];
      if (first) first.focus();
    }

    function close() {
      if (!isOpen()) return;
      drawer.classList.remove("is-open");
      drawer.setAttribute("aria-hidden", "true");
      document.body.classList.remove("drawer-open");
      setOpeners(false);
      var target = lastFocus || openers[0];
      if (target && typeof target.focus === "function") target.focus();
      lastFocus = null;
    }

    openers.forEach(function (b) { b.addEventListener("click", open); });
    closers.forEach(function (b) { b.addEventListener("click", close); });

    document.addEventListener("keydown", function (e) {
      if (!isOpen()) return;
      if (e.key === "Escape") { close(); return; }
      if (e.key !== "Tab") return;
      var items = focusable();
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    /* 视口切回桌面端时关闭抽屉，避免 body 一直锁滚动 */
    if (window.matchMedia) {
      var mq = window.matchMedia("(min-width: 961px)");
      var onChange = function (e) { if (e.matches) close(); };
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  /* ---------- dropdown ---------- */
  function initDropdown() {
    $$("[data-dropdown]").forEach(function (wrap) {
      var btn = $("button", wrap);
      var menu = $(".dropdown-menu", wrap);
      if (!btn || !menu) return;
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        menu.classList.toggle("is-open");
      });
      document.addEventListener("click", function () {
        menu.classList.remove("is-open");
      });
    });
  }

  /* ---------- reading progress ---------- */
  function initProgress() {
    var bar = $(".progress-bar");
    var body = $(".post-body");
    if (!bar || !body) return;

    function update() {
      var rect = body.getBoundingClientRect();
      var total = body.offsetHeight - window.innerHeight + 120;
      var passed = Math.min(Math.max(-rect.top + 120, 0), Math.max(total, 1));
      var pct = total > 0 ? (passed / total) * 100 : 0;
      bar.style.width = Math.min(100, Math.max(0, pct)) + "%";
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- table of contents ---------- */
  function initToc() {
    var host = $("#toc-list");
    var body = $(".post-body");
    if (!host || !body) return;

    var heads = $$("h2, h3", body);
    if (!heads.length) {
      var aside = host.closest(".toc");
      if (aside) aside.style.display = "none";
      return;
    }

    var frag = document.createDocumentFragment();
    heads.forEach(function (h, i) {
      if (!h.id) h.id = "sec-" + (i + 1);
      var a = document.createElement("a");
      a.href = "#" + h.id;
      a.textContent = h.textContent.replace(/^#+\s*/, "");
      a.className = h.tagName === "H3" ? "lvl-3" : "lvl-2";
      a.dataset.target = h.id;
      frag.appendChild(a);
    });
    host.appendChild(frag);

    var links = $$("a", host);
    function spy() {
      var current = links[0];
      var offset = 120;
      heads.forEach(function (h, i) {
        if (h.getBoundingClientRect().top <= offset) current = links[i];
      });
      links.forEach(function (l) { l.classList.toggle("is-active", l === current); });
    }
    window.addEventListener("scroll", spy, { passive: true });
    spy();
  }

  /* ---------- code copy ---------- */
  function initCodeCopy() {
    $$(".post-body pre").forEach(function (pre) {
      if (pre.querySelector(".copy-btn")) return;
      var code = pre.querySelector("code");
      if (!code) return;
      var btn = document.createElement("button");
      btn.className = "copy-btn";
      btn.type = "button";
      btn.textContent = "copy";
      btn.addEventListener("click", function () {
        var text = code.innerText;
        function done() {
          btn.textContent = "copied";
          setTimeout(function () { btn.textContent = "copy"; }, 1600);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, done);
        } else {
          var ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); } catch (e) {}
          document.body.removeChild(ta);
          done();
        }
      });
      pre.appendChild(btn);
    });
  }

  /* ---------- share ---------- */
  function initShare() {
    $$("[data-copy-link]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var text = location.href;
        var done = function () {
          var old = btn.textContent;
          btn.textContent = "已复制";
          setTimeout(function () { btn.textContent = old; }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, done);
        } else {
          done();
        }
      });
    });
  }

  /* ---------- search page ---------- */
  function initSearch() {
    var input = $("#search-input");
    var list = $("#search-results");
    var source = $("#search-source");
    if (!input || !list || !source) return;

    var items = $$("[data-post]", source).map(function (el) {
      return {
        url: el.getAttribute("data-url") || "#",
        title: (el.getAttribute("data-title") || "").trim(),
        excerpt: (el.getAttribute("data-excerpt") || "").trim(),
        date: el.getAttribute("data-date") || "",
        tags: (el.getAttribute("data-tags") || "").trim()
      };
    });

    var hint = $("#search-hint");
    if (hint) hint.textContent = "共 " + items.length + " 篇可搜索";

    function escapeHtml(s) {
      return s.replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }

    function highlight(text, q) {
      if (!q) return escapeHtml(text);
      var idx = text.toLowerCase().indexOf(q.toLowerCase());
      if (idx < 0) return escapeHtml(text);
      return (
        escapeHtml(text.slice(0, idx)) +
        "<mark>" + escapeHtml(text.slice(idx, idx + q.length)) + "</mark>" +
        escapeHtml(text.slice(idx + q.length))
      );
    }

    function render(q) {
      var query = (q || "").trim();
      if (!query) {
        list.innerHTML = "";
        return;
      }
      var lower = query.toLowerCase();
      var hits = items.filter(function (it) {
        return (
          it.title.toLowerCase().indexOf(lower) > -1 ||
          it.excerpt.toLowerCase().indexOf(lower) > -1 ||
          it.tags.toLowerCase().indexOf(lower) > -1
        );
      });

      if (!hits.length) {
        list.innerHTML = '<div class="empty"><strong>没有找到</strong>试试别的关键词</div>';
        return;
      }

      list.innerHTML = hits.slice(0, 50).map(function (it) {
        return (
          '<a class="search-result" href="' + escapeHtml(it.url) + '">' +
            '<div class="t">' + highlight(it.title, query) + "</div>" +
            '<div class="m">' + escapeHtml(it.date) +
              (it.tags ? " · " + escapeHtml(it.tags) : "") + "</div>" +
          "</a>"
        );
      }).join("");
    }

    var timer = null;
    input.addEventListener("input", function () {
      clearTimeout(timer);
      var v = input.value;
      timer = setTimeout(function () { render(v); }, 120);
    });

    var params = new URLSearchParams(location.search);
    var kw = params.get("keyword");
    if (kw) {
      input.value = kw;
      render(kw);
    }
  }

  /* ---------- scroll reveal (subtle) ---------- */
  function initReveal() {
    if (!("IntersectionObserver" in window)) return;
    var els = $$(".card, .panel, .category-card, .project-card");
    if (!els.length) return;
    els.forEach(function (el) {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "opacity .35s ease, transform .35s ease";
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.style.opacity = "1";
          entry.target.style.transform = "none";
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- syntax highlight ---------- */
  function initHighlight() {
    if (!window.hljs) return;
    $$(".post-body pre code").forEach(function (block) {
      if (block.dataset.highlighted) return;
      window.hljs.highlightElement(block);
      block.dataset.highlighted = "yes";
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    initHighlight();
    initThemeToggle();
    initDrawer();
    initDropdown();
    initProgress();
    initToc();
    initCodeCopy();
    initShare();
    initSearch();
    initReveal();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
