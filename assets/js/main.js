/* ==========================================================================
   thesonagram.github.io — site script
   Vanilla JS, no dependencies. Loaded with `defer` on every page.
   Sections:
     1. Mobile navigation
     2. Current-page highlighting
     3. Image protection (casual-download deterrence)
     4. Footer year
     5. Content rendering from /data/*.json
     6. Category filtering
   ========================================================================== */
(function () {
  "use strict";

  /* ---------------------------------------------------------------------
     1. MOBILE NAVIGATION
     --------------------------------------------------------------------- */
  function initNav() {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;

    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });

    // Close the menu on Escape
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  /* ---------------------------------------------------------------------
     2. CURRENT-PAGE HIGHLIGHTING
     Adds aria-current="page" to the nav link matching the current URL.
     --------------------------------------------------------------------- */
  function initCurrentPage() {
    var path = window.location.pathname.replace(/\/index\.html$/, "/");
    var segment = path.split("/").filter(Boolean).pop() || "index.html";
    var base = segment.replace(/\.html$/, "");

    document.querySelectorAll(".site-nav a").forEach(function (a) {
      var href = a.getAttribute("href") || "";
      var target = href.split("/").filter(Boolean).pop() || "index.html";
      target = target.replace(/\.html$/, "").replace(/#.*$/, "");
      if (target === base || (base === "index" && target === "")) {
        a.setAttribute("aria-current", "page");
      }
    });
  }

  /* ---------------------------------------------------------------------
     3. IMAGE PROTECTION
     Deters casual saving: blocks right-click and drag on images.
     NOTE: this cannot stop a determined user (screenshots, devtools,
     disabling JS). It only removes the one-click path. See README.
     --------------------------------------------------------------------- */
  function initImageProtection() {
    document.addEventListener("contextmenu", function (e) {
      if (e.target.tagName === "IMG" || e.target.closest(".shot")) {
        e.preventDefault();
      }
    });
    document.addEventListener("dragstart", function (e) {
      if (e.target.tagName === "IMG") e.preventDefault();
    });
  }

  /* ---------------------------------------------------------------------
     4. FOOTER YEAR
     --------------------------------------------------------------------- */
  function initYear() {
    var el = document.getElementById("year");
    if (el) el.textContent = new Date().getFullYear();
  }

  /* ---------------------------------------------------------------------
     5. CONTENT RENDERING
     Listing pages declare what to load with data-* attributes:
       <div data-feed="data/posts.json" data-layout="list" data-limit="5"></div>
     Layouts: list | cards | books | gallery | publications
     --------------------------------------------------------------------- */
  var ROOT = document.documentElement.getAttribute("data-root") || "";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return esc(iso);
    return d.toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" });
  }

  function tagHtml(tags) {
    if (!tags || !tags.length) return "";
    return tags.map(function (t) { return '<span class="tag">' + esc(t) + "</span>"; }).join(" ");
  }

  var layouts = {
    list: function (item) {
      return '<li data-cat="' + esc((item.tags || []).join(" ")) + '">' +
        '<div class="meta"><time datetime="' + esc(item.date) + '">' + fmtDate(item.date) + "</time>" +
        tagHtml(item.tags) + "</div>" +
        '<h3><a href="' + ROOT + esc(item.url) + '">' + esc(item.title) + "</a></h3>" +
        "<p>" + esc(item.summary) + "</p></li>";
    },

    cards: function (item) {
      return '<article class="card" data-cat="' + esc((item.tags || []).join(" ")) + '">' +
        '<div class="meta"><time datetime="' + esc(item.date) + '">' + fmtDate(item.date) + "</time></div>" +
        '<h3><a href="' + ROOT + esc(item.url) + '">' + esc(item.title) + "</a></h3>" +
        "<p>" + esc(item.summary) + "</p></article>";
    },

    books: function (item) {
      var stars = item.rating ? "★".repeat(item.rating) + "☆".repeat(5 - item.rating) : "";
      var cover = item.cover
        ? '<a class="shot book-cover" href="' + ROOT + esc(item.url) + '"><img src="' + ROOT + esc(item.cover) +
          '" alt="Cover of ' + esc(item.title) + '" loading="lazy" width="300" height="450"></a>'
        : '<a class="shot book-cover" href="' + ROOT + esc(item.url) + '" aria-hidden="true"></a>';
      return '<article data-cat="' + esc((item.tags || []).join(" ")) + '">' + cover +
        '<h3><a href="' + ROOT + esc(item.url) + '">' + esc(item.title) + "</a></h3>" +
        '<div class="author">' + esc(item.author) + "</div>" +
        (stars ? '<div class="rating" aria-label="' + item.rating + ' out of 5">' + stars + "</div>" : "") +
        "</article>";
    },

    gallery: function (item) {
      return '<figure class="mb-0"><a class="shot" href="' + ROOT + esc(item.url) + '">' +
        '<img src="' + ROOT + esc(item.image) + '" alt="' + esc(item.alt || item.title) +
        '" loading="lazy" width="800" height="600"></a>' +
        '<figcaption>' + esc(item.title) + "</figcaption></figure>";
    },

    publications: function (item) {
      var links = [];
      if (item.doi)  links.push('<a href="https://doi.org/' + esc(item.doi) + '" rel="noopener">DOI</a>');
      if (item.pdf)  links.push('<a href="' + ROOT + esc(item.pdf) + '">PDF</a>');
      if (item.link) links.push('<a href="' + esc(item.link) + '" rel="noopener">Link</a>');
      return '<li data-cat="' + esc(item.type || "") + '">' +
        '<span class="pub-title">' + esc(item.title) + "</span>" +
        '<span class="pub-authors">' + esc(item.authors) + "</span><br>" +
        '<span class="pub-venue">' + esc(item.venue) + (item.year ? ", " + esc(item.year) : "") + "</span>" +
        (links.length ? '<div class="pub-links">' + links.join("") + "</div>" : "") +
        "</li>";
    }
  };

  function renderFeed(el) {
    var src = el.getAttribute("data-feed");
    var layout = el.getAttribute("data-layout") || "list";
    var limit = parseInt(el.getAttribute("data-limit"), 10) || Infinity;
    var filterTag = el.getAttribute("data-tag");
    var groupByYear = el.hasAttribute("data-group-by-year");
    var render = layouts[layout] || layouts.list;

    fetch(ROOT + src, { cache: "no-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status + " " + r.statusText);
        return r.json();
      })
      .then(function (data) {
        var items = Array.isArray(data) ? data : (data.items || []);

        items = items.filter(function (i) { return i.draft !== true; });
        if (filterTag) {
          items = items.filter(function (i) { return (i.tags || []).indexOf(filterTag) !== -1; });
        }
        items.sort(function (a, b) {
          return String(b.date || b.year || "").localeCompare(String(a.date || a.year || ""));
        });
        items = items.slice(0, limit);

        if (!items.length) {
          el.innerHTML = '<p class="empty-state">Nothing here yet — check back soon.</p>';
          return;
        }

        if (groupByYear) {
          var html = "", currentYear = null;
          items.forEach(function (item) {
            var y = item.year || (item.date || "").slice(0, 4);
            if (y !== currentYear) {
              if (currentYear !== null) html += "</ul>";
              html += '<h3 class="year-heading">' + esc(y) + '</h3><ul class="pub-list">';
              currentYear = y;
            }
            html += render(item);
          });
          html += "</ul>";
          el.innerHTML = html;
        } else {
          el.innerHTML = items.map(render).join("");
        }

        el.dispatchEvent(new CustomEvent("feed:rendered", { bubbles: true }));
      })
      .catch(function (err) {
        el.innerHTML = '<p class="empty-state">Content could not be loaded.</p>';
        if (window.console) console.error("Feed error for " + src + ":", err);
      });
  }

  function initFeeds() {
    document.querySelectorAll("[data-feed]").forEach(renderFeed);
  }

  /* ---------------------------------------------------------------------
     6. CATEGORY FILTERING
     <div class="filters" data-filter-target="#blog-feed"> <button data-cat="all">…
     --------------------------------------------------------------------- */
  function initFilters() {
    document.querySelectorAll("[data-filter-target]").forEach(function (bar) {
      var target = document.querySelector(bar.getAttribute("data-filter-target"));
      if (!target) return;

      bar.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-cat]");
        if (!btn) return;
        var cat = btn.getAttribute("data-cat");

        bar.querySelectorAll("button").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });

        target.querySelectorAll("[data-cat]").forEach(function (item) {
          var cats = (item.getAttribute("data-cat") || "").split(/\s+/);
          item.hidden = !(cat === "all" || cats.indexOf(cat) !== -1);
        });
      });
    });
  }

  /* --------------------------------------------------------------------- */
  function init() {
    initNav();
    initCurrentPage();
    initImageProtection();
    initYear();
    initFeeds();
    initFilters();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
