/* Shared cart store (localStorage). Used by the product page, the cart page and the home page.
   Each page sets window.SITE_ROOT ("../../", "../", "") before loading this file. */
(function () {
  "use strict";

  var KEY = "amzn-cart";
  var ROOT = window.SITE_ROOT || "";

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(v) ? v : [];
    } catch (e) {
      return [];
    }
  }

  function write(items) {
    localStorage.setItem(KEY, JSON.stringify(items));
    sync();
    document.dispatchEvent(new CustomEvent("cart:change", { detail: items }));
  }

  function find(items, id) {
    for (var i = 0; i < items.length; i++) if (items[i].id === id) return i;
    return -1;
  }

  var Cart = {
    root: ROOT,
    url: ROOT + "cart/",

    items: read,

    // Image/link paths are stored relative to the site root; resolve them for the current page.
    src: function (p) {
      return !p || /^(https?:|data:|blob:|file:|\/)/.test(p) ? p : ROOT + p;
    },

    has: function (id) {
      return find(read(), id) !== -1;
    },

    add: function (item, qty) {
      var items = read();
      var i = find(items, item.id);
      if (i === -1) items.push(Object.assign({}, item, { qty: qty || 1 }));
      else {
        items[i].price = item.price; // keep the latest price
        items[i].qty = Math.min(items[i].qty + (qty || 1), 10);
      }
      write(items);
    },

    setQty: function (id, qty) {
      var items = read();
      var i = find(items, id);
      if (i === -1) return;
      if (qty <= 0) items.splice(i, 1);
      else items[i].qty = Math.min(qty, 10);
      write(items);
    },

    setPrice: function (id, price) {
      var items = read();
      var i = find(items, id);
      if (i === -1 || items[i].price === price) return;
      items[i].price = price;
      write(items);
    },

    remove: function (id) {
      Cart.setQty(id, 0);
    },

    count: function () {
      return read().reduce(function (n, it) { return n + it.qty; }, 0);
    },

    subtotal: function () {
      return read().reduce(function (n, it) { return n + it.price * it.qty; }, 0);
    },

    // "₹1,50,900.00"
    money: function (n, decimals) {
      return "₹" + Number(n).toLocaleString("en-IN", {
        minimumFractionDigits: decimals === 0 ? 0 : 2,
        maximumFractionDigits: decimals === 0 ? 0 : 2,
      });
    },
  };

  // Keep every cart badge on the page in step with the store.
  function sync() {
    var n = Cart.count();
    var label = n + (n === 1 ? " item" : " items") + " in cart";

    // Amazon-markup navbar (product page)
    var amzCount = document.getElementById("nav-cart-count");
    if (amzCount) {
      amzCount.textContent = n;
      amzCount.className = amzCount.className
        .replace(/\bnav-cart-\d+\b/g, "")
        .trim() + " " + (n === 0 ? "nav-cart-0" : n < 10 ? "nav-cart-1" : n < 100 ? "nav-cart-2" : "nav-cart-20");
    }
    var amzLink = document.getElementById("nav-cart");
    if (amzLink) {
      amzLink.href = Cart.url;
      amzLink.setAttribute("aria-label", label);
    }

    // Home page navbar
    document.querySelectorAll(".cart-count").forEach(function (el) { el.textContent = n; });
    document.querySelectorAll("a.nav-cart").forEach(function (a) {
      a.href = Cart.url;
      a.setAttribute("aria-label", label);
    });
  }

  // Another tab changed the cart
  window.addEventListener("storage", function (e) {
    if (e.key === KEY) {
      sync();
      document.dispatchEvent(new CustomEvent("cart:change", { detail: read() }));
    }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync);
  else sync();

  window.AmznCart = Cart;
})();
