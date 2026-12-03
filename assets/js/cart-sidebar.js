/* Makes the product page's "Add to cart" button work: adds the phone to the cart and opens a sidebar
   with the subtotal, a Cart button and recommended accessories. Needs assets/js/cart.js loaded first. */
(function () {
  "use strict";

  var Cart = window.AmznCart;
  if (!Cart) return;
  var ROOT = Cart.root;

  // Shown if an accessory image is missing from assets/images.
  var PLACEHOLDER =
    "data:image/svg+xml," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150" viewBox="0 0 150 150">' +
        '<rect width="150" height="150" rx="12" fill="#f3f3f3"/>' +
        '<path d="M50 95l18-22 14 16 10-12 18 18H50z" fill="#d5d9d9"/><circle cx="92" cy="58" r="8" fill="#d5d9d9"/></svg>'
    );

  function search(q) {
    return "https://www.amazon.in/s?k=" + encodeURIComponent(q).replace(/%20/g, "+");
  }

  // Recommended accessories. Drop matching images into assets/images/ to replace the placeholders.
  var RECS = [
    {
      group: "Phone case",
      items: [
        {
          id: "acc-iphone17pro-clear-case",
          title: "Apple iPhone 17 Pro Clear Case with MagSafe",
          img: "assets/images/acc-clear-case.jpg",
          rating: 4.5,
          reviews: 786,
          price: 5900,
        },
      ],
    },
    {
      group: "Charger",
      items: [
        {
          id: "acc-35w-dual-usbc",
          title: "Apple 35W Dual USB-C Port Power Adapter",
          img: "assets/images/acc-35w-adapter.jpg",
          rating: 4.5,
          reviews: 297,
          price: 4899,
          mrp: 5800,
        },
        {
          id: "acc-magsafe-charger-2m",
          title: "Apple MagSafe Charger (2m)",
          img: "assets/images/acc-magsafe-charger.jpg",
          rating: 4.5,
          reviews: 366,
          price: 5900,
        },
      ],
    },
    {
      group: "Protection plans",
      items: [
        {
          id: "acc-applecare-iphone17pro",
          title: "Protect+ with AppleCare Services for iPhone 17 Pro (1 Year) (Email Delivery, No Physical Kit)",
          img: "assets/images/acc-applecare.jpg",
          price: 15599,
          mrp: 16999,
        },
      ],
    },
  ];
  RECS.forEach(function (g) {
    g.items.forEach(function (it) { it.url = search(it.title); });
  });

  /* ---------- the phone on this page ---------- */
  function text(sel) {
    var el = document.querySelector(sel);
    return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
  }

  // The price shown for the selected colour/size (the page's own script sets it; Deep Blue 512 GB shows ₹0).
  function pagePrice() {
    var whole =
      text("#corePriceDisplay_desktop_feature_div .a-price-whole") ||
      text("#corePrice_feature_div .a-price-whole") ||
      text(".a-price-whole");
    var n = parseInt(whole.replace(/[^\d]/g, ""), 10);
    return isNaN(n) ? 0 : n;
  }

  var PHONE_ID = "B0FQF5DG3P";

  function pageProduct() {
    var img = document.getElementById("landingImage");
    return {
      id: PHONE_ID,
      title: text("#productTitle") || document.title,
      price: pagePrice(),
      img: img ? img.currentSrc || img.src || img.getAttribute("data-old-hires") : "",
      url: location.pathname,
    };
  }

  // A phone added earlier may be stored at an old price: match it to the price on the page.
  Cart.setPrice(PHONE_ID, pagePrice());

  /* ---------- markup helpers ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var STAR_PATH = "M10 1.5l2.6 5.5 6 .7-4.4 4.1 1.2 5.9L10 14.8l-5.4 2.9 1.2-5.9L1.4 7.7l6-.7z";

  function stars(r) {
    var out = "";
    for (var i = 1; i <= 5; i++) {
      var fill = r >= i ? 1 : r >= i - 0.5 ? 0.5 : 0;
      var gid = "acs-half-" + i + "-" + Math.random().toString(36).slice(2, 7);
      out +=
        '<svg viewBox="0 0 20 20" aria-hidden="true">' +
        (fill === 0.5
          ? '<defs><linearGradient id="' + gid + '"><stop offset="50%" stop-color="#de7921"/><stop offset="50%" stop-color="#fff"/></linearGradient></defs>'
          : "") +
        '<path d="' + STAR_PATH + '" fill="' +
        (fill === 1 ? "#de7921" : fill === 0.5 ? "url(#" + gid + ")" : "#fff") +
        '" stroke="#de7921" stroke-width="1.2" stroke-linejoin="round"/></svg>';
    }
    return out;
  }

  function priceHtml(it) {
    var h =
      '<span class="acs-price-now"><sup>₹</sup>' + it.price.toLocaleString("en-IN") + "</span>";
    if (it.mrp && it.mrp > it.price) {
      var save = it.mrp - it.price;
      h +=
        '<span class="acs-price-mrp">' + Cart.money(it.mrp, 0) + "</span>" +
        "<span>Save " + Cart.money(save, 0) + " (" + Math.round((save / it.mrp) * 100) + "% off)</span>";
    }
    return h;
  }

  function itemHtml(it) {
    return (
      '<div class="acs-item">' +
        '<a class="acs-item-img" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true">' +
          '<img src="' + esc(Cart.src(it.img)) + '" alt="" loading="lazy" data-fallback>' +
        "</a>" +
        "<div>" +
          '<a class="acs-title" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">' + esc(it.title) + "</a>" +
          (it.rating
            ? '<div class="acs-rating"><span class="acs-stars" role="img" aria-label="' + it.rating + ' out of 5 stars">' +
              stars(it.rating) + "</span><span>" + it.reviews.toLocaleString("en-IN") + "</span></div>"
            : "") +
          '<div class="acs-price">' + priceHtml(it) + "</div>" +
          '<button type="button" class="acs-btn acs-btn-add" data-add="' + esc(it.id) + '">Add to Cart</button>' +
        "</div>" +
      "</div>"
    );
  }

  /* ---------- build the sidebar once ---------- */
  var root, panel, closeBtn, lastFocus, byId = {};

  function build() {
    if (root) return;
    RECS.forEach(function (g) { g.items.forEach(function (it) { byId[it.id] = it; }); });

    root = document.createElement("div");
    root.className = "acs";
    root.innerHTML =
      '<div class="acs-overlay" data-close></div>' +
      '<aside class="acs-panel" role="dialog" aria-modal="true" aria-labelledby="acs-heading" aria-hidden="true">' +
        '<div class="acs-head">' +
          '<span class="acs-spinner" role="status" aria-label="Adding to cart"></span>' +
          '<div class="acs-added">' +
            '<p class="acs-added-title" id="acs-heading">' +
              '<svg class="acs-check" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#067d62"/><path d="M5.5 10.3l3 3 6-6.3" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
              "Added to cart" +
            "</p>" +
            '<img class="acs-thumb" alt="">' +
          "</div>" +
          '<div class="acs-summary">' +
            '<p class="acs-subtotal" aria-live="polite"></p>' +
            '<a class="acs-btn acs-btn-cart" href="' + Cart.url + '">Cart</a>' +
          "</div>" +
          '<button type="button" class="acs-close" data-close aria-label="Close">' +
            '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M3 3l16 16M19 3L3 19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
          "</button>" +
        "</div>" +
        '<div class="acs-body">' +
          '<section class="acs-recs">' +
            "<h2>Recommended products with this phone</h2>" +
            RECS.map(function (g) {
              return (
                '<div class="acs-group"><h3>' + esc(g.group) + " (" + g.items.length + ")</h3>" +
                g.items.map(itemHtml).join("") +
                "</div>"
              );
            }).join("") +
          "</section>" +
        "</div>" +
      "</aside>";

    document.body.appendChild(root);
    panel = root.querySelector(".acs-panel");
    closeBtn = root.querySelector(".acs-close");

    root.querySelectorAll("img[data-fallback]").forEach(function (img) {
      img.addEventListener("error", function () {
        img.removeAttribute("data-fallback");
        img.src = PLACEHOLDER;
      }, { once: true });
    });

    root.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) return close();
      var add = e.target.closest("[data-add]");
      if (add && !add.classList.contains("is-added")) {
        var it = byId[add.getAttribute("data-add")];
        Cart.add({ id: it.id, title: it.title, price: it.price, img: it.img, url: it.url });
        showAdded(it.img);
        loading();
      }
    });

    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab") return;
      // keep focus inside the sidebar
      var f = panel.querySelectorAll('a[href]:not([tabindex="-1"]), button:not([disabled])');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    document.addEventListener("cart:change", render);
  }

  function showAdded(img) {
    var t = root.querySelector(".acs-thumb");
    t.src = Cart.src(img);
    t.onerror = function () { t.onerror = null; t.src = PLACEHOLDER; };
  }

  function render() {
    if (!root) return;
    var n = Cart.count();
    root.querySelector(".acs-subtotal").innerHTML =
      "<b>Cart subtotal</b> (" + n + (n === 1 ? " item" : " items") + '): <span class="acs-amount">' +
      Cart.money(Cart.subtotal()) + "</span>";
    root.querySelectorAll("[data-add]").forEach(function (b) {
      var added = Cart.has(b.getAttribute("data-add"));
      b.classList.toggle("is-added", added);
      b.innerHTML = added
        ? '<svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Added'
        : "Add to Cart";
      b.setAttribute("aria-disabled", added ? "true" : "false");
    });
  }

  function open(img) {
    build();
    render();
    showAdded(img);
    lastFocus = document.activeElement;
    document.documentElement.classList.add("acs-lock");
    panel.setAttribute("aria-hidden", "false");
    root.classList.add("acs-open");
    closeBtn.focus({ preventScroll: true });
    loading();
  }

  // Spinner in the header for a moment, then "Added to cart" + subtotal.
  var LOADING_MS = 900, loadTimer;
  function loading() {
    var head = root.querySelector(".acs-head");
    head.classList.add("is-loading");
    clearTimeout(loadTimer);
    loadTimer = setTimeout(function () { head.classList.remove("is-loading"); }, LOADING_MS);
  }

  function close() {
    if (!root) return;
    clearTimeout(loadTimer);
    root.classList.remove("acs-open");
    panel.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("acs-lock");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ---------- hook the page's Add to cart button ---------- */
  var ADD_SEL = '#add-to-cart-button, [name="submit.add-to-cart"], #submit\\.add-to-cart';

  function addPhone(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    var p = pageProduct();
    Cart.add(p);
    open(p.img);
  }

  // Capture phase so Amazon's own scripts never see the click and the form never posts to amazon.in.
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(ADD_SEL)) addPhone(e);
  }, true);

  document.addEventListener("submit", function (e) {
    var s = e.submitter;
    if (s && s.matches && s.matches(ADD_SEL)) addPhone(e);
  }, true);

  /* ---------- hook the page's "Buy Now" button ---------- */
  // Only the active one-click Buy Now; never the disabled "Buy Now with Exchange" button.
  var BUYNOW_SEL = '#buy-now-button, [name="submit.buy-now"]';

  function buyNow(e) {
    var btn = e.target.closest(BUYNOW_SEL);
    if (btn && (btn.disabled || btn.getAttribute("aria-disabled") === "true")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var p = pageProduct();
    p.qty = 1;
    try { sessionStorage.setItem("amzn-buynow", JSON.stringify(p)); } catch (err) {}
    window.location.href = ROOT + "buy/?mode=buynow";
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(BUYNOW_SEL)) buyNow(e);
  }, true);

  document.addEventListener("submit", function (e) {
    var s = e.submitter;
    if (s && s.matches && s.matches(BUYNOW_SEL)) buyNow(e);
  }, true);
})();
