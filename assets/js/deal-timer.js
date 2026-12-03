/* "Deal ends in HH:MM:SS" countdown (10 minutes from page load).
   Updates every [data-deal-time] element on the page. On the product page it
   also injects a timer beside the price and above each Add to cart button. */
(function () {
  var DURATION = 10 * 60 * 1000;
  var end = Date.now() + DURATION;

  function injectStyles() {
    if (document.getElementById("deal-timer-css")) return;
    var css =
      ".deal-timer{display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:13px;color:#cc0c39;line-height:1.4}" +
      ".deal-timer-badge{background:#cc0c39;color:#fff;font-size:12px;font-weight:700;padding:3px 7px;border-radius:2px}" +
      ".deal-timer-time{font-weight:700;font-variant-numeric:tabular-nums}" +
      ".deal-timer--price{margin-left:12px;vertical-align:middle}" +
      ".deal-timer--cart{display:flex;margin:0 0 8px}";
    var s = document.createElement("style");
    s.id = "deal-timer-css";
    s.textContent = css;
    document.head.appendChild(s);
  }

  function makeTimer(mod) {
    var el = document.createElement("div");
    el.className = "deal-timer " + mod;
    el.innerHTML =
      '<span class="deal-timer-badge">Limited time deal</span>' +
      '<span><span data-deal-label>Deal ends in</span> ' +
      '<span class="deal-timer-time" data-deal-time>00:10:00</span></span>';
    return el;
  }

  function injectProductTimers() {
    var price = document.querySelector("#corePriceDisplay_desktop_feature_div .priceToPay");
    if (price && !price.parentNode.querySelector(".deal-timer--price")) {
      var t = makeTimer("deal-timer--price");
      t.style.display = "inline-flex";
      price.parentNode.insertBefore(t, price.nextSibling);
    }
    var buttons = document.querySelectorAll('[id="submit.add-to-cart"]');
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      var prev = b.previousElementSibling;
      if (prev && prev.classList.contains("deal-timer--cart")) continue;
      b.parentNode.insertBefore(makeTimer("deal-timer--cart"), b);
    }
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  var timer;
  function tick() {
    var left = Math.max(0, Math.round((end - Date.now()) / 1000));
    var text = pad(Math.floor(left / 3600)) + ":" + pad(Math.floor((left % 3600) / 60)) + ":" + pad(left % 60);
    var outs = document.querySelectorAll("[data-deal-time]");
    for (var i = 0; i < outs.length; i++) outs[i].textContent = left === 0 ? "" : text;
    if (left === 0) {
      var labels = document.querySelectorAll("[data-deal-label]");
      for (var j = 0; j < labels.length; j++) labels[j].textContent = "Deal ended";
      clearInterval(timer);
    }
  }

  function start() {
    injectStyles();
    injectProductTimers();
    tick();
    timer = setInterval(tick, 1000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
