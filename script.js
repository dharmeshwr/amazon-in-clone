// ===== Sidebar ("All" menu) =====
const body = document.body;
const sidebar = document.getElementById("sidebar");

function setMenu(open) {
  body.classList.toggle("menu-open", open);
  sidebar.setAttribute("aria-hidden", String(!open));
}

document.getElementById("open-menu").addEventListener("click", () => setMenu(true));
document.getElementById("open-menu-m").addEventListener("click", () => setMenu(true));
document.getElementById("close-menu").addEventListener("click", () => setMenu(false));
document.getElementById("overlay").addEventListener("click", () => setMenu(false));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setMenu(false);
});

// ===== Search category dropdown =====
const catSelect = document.getElementById("search-cat");
const catLabel = document.getElementById("search-cat-label");
catSelect.addEventListener("change", () => {
  const value = catSelect.value;
  catLabel.textContent = value === "All Categories" ? "All" : value;
});

// ===== Hero carousel =====
const track = document.getElementById("hero-track");
const prev = document.querySelector(".hero-arrow.prev");
const next = document.querySelector(".hero-arrow.next");

function pageWidth() {
  const tile = track.querySelector(".hero-tile");
  const gap = parseFloat(getComputedStyle(track).gap) || 0;
  const tileW = tile.getBoundingClientRect().width + gap;
  // scroll by as many whole tiles as fit on screen (at least 1)
  return Math.max(1, Math.floor(track.clientWidth / tileW)) * tileW;
}

function updateArrows() {
  const max = track.scrollWidth - track.clientWidth - 2;
  prev.hidden = track.scrollLeft <= 2;
  next.hidden = track.scrollLeft >= max;
}

prev.addEventListener("click", () => track.scrollBy({ left: -pageWidth() }));
next.addEventListener("click", () => track.scrollBy({ left: pageWidth() }));
track.addEventListener("scroll", updateArrows, { passive: true });
window.addEventListener("resize", updateArrows);
updateArrows();

// Auto-advance every 6s; pauses while hovering the carousel
let autoTimer;
function startAuto() {
  stopAuto();
  autoTimer = setInterval(() => {
    const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
    track.scrollTo({ left: atEnd ? 0 : track.scrollLeft + pageWidth() });
  }, 6000);
}
function stopAuto() {
  clearInterval(autoTimer);
}
const hero = document.querySelector(".hero");
hero.addEventListener("mouseenter", stopAuto);
hero.addEventListener("mouseleave", startAuto);
startAuto();

// Video tiles: muted autoplay on loop (some browsers need an explicit play())
document.querySelectorAll(".hero-video").forEach((video) => {
  video.muted = true;
  video.play().catch(() => {});
});

// ===== Lazy loading =====
const wait = (min, max) => new Promise((r) => setTimeout(r, min + Math.random() * (max - min)));

// Fade carousel images in from a grey placeholder once loaded (cards show instantly)
function fadeImages(root) {
  root.querySelectorAll(".deal-img img, .hero-bg").forEach((img) => {
    img.classList.add("fade");
    const done = () => img.classList.add("loaded");
    if (img.complete && img.naturalWidth) done();
    else img.addEventListener("load", done, { once: true });
  });
}

function loadImages(root) {
  const imgs = [...root.querySelectorAll("img[data-src]")];
  return Promise.all(
    imgs.map(
      (img) =>
        new Promise((res) => {
          img.addEventListener("load", res, { once: true });
          img.addEventListener("error", res, { once: true });
          img.src = img.dataset.src;
          img.removeAttribute("data-src");
        })
    )
  );
}

fadeImages(document);

// Carousel: tiles after the first five show a spinner until they scroll into view
const tileObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(async (entry) => {
      if (!entry.isIntersecting) return;
      const tile = entry.target;
      tileObserver.unobserve(tile);
      await Promise.all([loadImages(tile), wait(400, 900)]);
      tile.classList.add("ready");
    });
  },
  { root: track, rootMargin: "0px 40px 0px 0px", threshold: 0.05 }
);

// Wait for an image without failing on errors
const imgReady = (img) =>
  img.complete ? Promise.resolve() : new Promise((r) => {
    img.addEventListener("load", r, { once: true });
    img.addEventListener("error", r, { once: true });
  });

// Page load: reveal the first five carousel tiles one by one (fast),
// then the cards below them, then start lazy loading the rest.
async function initialLoad() {
  const firstTiles = [...track.querySelectorAll(".hero-tile:not(.lazy)")];
  for (const tile of firstTiles) {
    await Promise.all([...tile.querySelectorAll("img")].map(imgReady).concat(wait(120, 220)));
    tile.classList.add("ready");
  }

  track.querySelectorAll(".hero-tile.lazy").forEach((tile) => tileObserver.observe(tile));

  cardsGrid.classList.add("ready");
  feedObserver.observe(feedLoader);
}

// Feed: reveal the remaining cards in batches as you scroll near the bottom
const cardsGrid = document.getElementById("cards");
const moreCards = document.getElementById("more-cards").content;
const feedLoader = document.getElementById("feed-loader");
const BATCH = 8;
let loadingFeed = false;

async function loadNextBatch() {
  if (loadingFeed) return;
  loadingFeed = true;
  await wait(600, 1200);

  const batch = [...moreCards.children].slice(0, BATCH);
  batch.forEach((card) => cardsGrid.appendChild(card));
  loadingFeed = false;

  if (!moreCards.children.length) {
    feedLoader.classList.add("done");
    feedObserver.disconnect();
  } else {
    // if the spinner is still on screen (tall window), keep loading
    feedObserver.unobserve(feedLoader);
    feedObserver.observe(feedLoader);
  }
}

const feedObserver = new IntersectionObserver(
  (entries) => {
    if (entries.some((e) => e.isIntersecting)) loadNextBatch();
  },
  { rootMargin: "0px 0px 200px 0px" }
);

initialLoad();

// ===== Popups =====
const isMobile = () => window.matchMedia("(max-width: 640px)").matches;

// One-time sign-in sheet (demo only: nothing typed here is sent or stored).
// Shown once, on a phone's first ever visit; after that every Sign in link
// just navigates to the ap/signin/ page instead.
const modal = document.getElementById("signin-modal");

function closeSignin() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  body.classList.remove("modal-open");
}

document.querySelectorAll("[data-close-modal]").forEach((el) => el.addEventListener("click", closeSignin));
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeSignin();
});
// Continue goes on to the full sign-in page, like the real sheet does
document.getElementById("btn-continue").addEventListener("click", () => {
  window.location.href = "ap/signin/";
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal.classList.contains("open")) closeSignin();
});

// Desktop: Account & Lists flyout also opens on tap (for touch laptops)
const accountWrap = document.getElementById("account-wrap");
document.addEventListener("click", (e) => {
  if (!accountWrap.contains(e.target)) accountWrap.classList.remove("open");
});

// Mobile: "Exclusive offers" toast
const toast = document.getElementById("offer-toast");
function hideToast() {
  toast.classList.remove("show");
}
document.getElementById("toast-close").addEventListener("click", hideToast);

// Mobile: orange "Search for products and brands" tip
const searchTip = document.getElementById("search-tip");
const searchInput = document.querySelector(".nav-search input");
searchInput.addEventListener("focus", () => searchTip.classList.remove("show"));
searchTip.addEventListener("click", () => {
  searchTip.classList.remove("show");
  searchInput.focus();
});

// Timed popups, only on phones
if (isMobile()) {
  setTimeout(() => searchTip.classList.add("show"), 800);
  setTimeout(() => searchTip.classList.remove("show"), 6000);
  setTimeout(() => {
    if (!modal.classList.contains("open")) toast.classList.add("show");
  }, 2500);

  // first visit ever: show the sign-in sheet once, then remember it
  if (!localStorage.getItem("amzn-signin-seen")) {
    localStorage.setItem("amzn-signin-seen", "1");
    setTimeout(() => {
      if (!body.classList.contains("menu-open")) {
        modal.classList.add("open");
        modal.setAttribute("aria-hidden", "false");
        body.classList.add("modal-open");
      }
    }, 7000);
  }
}

// ===== Back to top =====
document.getElementById("back-to-top").addEventListener("click", (e) => {
  e.preventDefault();
  window.scrollTo({ top: 0 });
});

// ===== Spin & win =====
(function () {
  const overlay = document.getElementById("spin-modal");
  if (!overlay) return;

  const sheet = document.getElementById("spin-sheet");
  const area = document.getElementById("wheel-area");
  const spinBtn = document.getElementById("spin-btn");
  const steps = {
    wheel: overlay.querySelector('[data-step="wheel"]'),
    question: overlay.querySelector('[data-step="question"]'),
    winner: overlay.querySelector('[data-step="winner"]'),
  };

  // Five segments, clockwise from 3 o'clock (0deg). The wheel always lands on
  // the first one (iPhone 17 Pro), which sits under the pointer at the right.
  const C = 300;
  const R_SEG = 270;
  const R_CAT = 236;
  const R_LINE = 214;
  const SEGMENTS = [
    { cat: "Lucky Draw", l1: "iPhone 17", l2: "Pro", emoji: "📱", fill: "#e23b3b", ink: "#3a0d0d" },
    { cat: "Guaranteed", l1: "Festive", l2: "Treats", emoji: "💵", fill: "#f4d13f", ink: "#4a3a00" },
    { cat: "Guaranteed", l1: "Festive", l2: "Bonus", emoji: "💳", fill: "#d873d8", ink: "#45124a" },
    { cat: "Lucky Draw", l1: "Festive", l2: "Magic", emoji: "🧧", fill: "#8bc34a", ink: "#1f3d08" },
    { cat: "Lucky Draw", l1: "Festive", l2: "Perks", emoji: "💰", fill: "#ab6ee8", ink: "#2b104a" },
  ];
  const SEG = 360 / SEGMENTS.length;
  // Before spinning, the wheel rests with Festive Treats under the pointer.
  const START = SEGMENTS.findIndex((s) => s.l2 === "Treats");

  const rad = (d) => (d * Math.PI) / 180;
  const pt = (r, a) => [
    (C + r * Math.cos(rad(a))).toFixed(2),
    (C + r * Math.sin(rad(a))).toFixed(2),
  ];

  function buildWheel() {
    let paths = "";
    let cats = "";
    let labels = "";
    let defs = "";

    SEGMENTS.forEach((s, i) => {
      const center = i * SEG;
      const a0 = center - SEG / 2;
      const a1 = center + SEG / 2;
      const [x0, y0] = pt(R_SEG, a0);
      const [x1, y1] = pt(R_SEG, a1);
      paths += `<path d="M${C} ${C} L${x0} ${y0} A${R_SEG} ${R_SEG} 0 0 1 ${x1} ${y1} Z" fill="${s.fill}" stroke="#00000022" stroke-width="1"/>`;

      // curved category text along the outer band
      const [cx0, cy0] = pt(R_CAT, a0 + 7);
      const [cx1, cy1] = pt(R_CAT, a1 - 7);
      defs += `<path id="cat-${i}" d="M${cx0} ${cy0} A${R_CAT} ${R_CAT} 0 0 1 ${cx1} ${cy1}" fill="none"/>`;
      cats += `<text font-size="19" font-weight="600" fill="${s.ink}" opacity="0.85"><textPath href="#cat-${i}" startOffset="50%" text-anchor="middle">${s.cat}</textPath></text>`;

      // prize label, rotated to sit along the spoke and kept upright
      let rot = center;
      if (rot > 90 && rot < 270) rot -= 180;
      if (rot > 180) rot -= 360;
      const [lx, ly] = pt(140, center);
      const y = Number(ly);
      labels +=
        `<g transform="rotate(${rot} ${lx} ${ly})" fill="${s.ink}" text-anchor="middle" dominant-baseline="central" font-weight="800">` +
        `<text x="${lx}" y="${y - 34}" font-size="24">${s.l1}</text>` +
        `<text x="${lx}" y="${y - 6}" font-size="24">${s.l2}</text>` +
        `<text x="${lx}" y="${y + 30}" font-size="24">${s.emoji}</text>` +
        `</g>`;
    });

    area.innerHTML =
      `<svg class="wheel-svg" id="wheel-svg" viewBox="0 0 600 600" aria-hidden="true" style="transform: rotate(${-START * SEG}deg)">` +
      `<defs>${defs}</defs>` +
      `<circle cx="${C}" cy="${C}" r="294" fill="#2b3a4a"/>` +
      `<circle cx="${C}" cy="${C}" r="276" fill="#2b3a4a" stroke="#c7d2db" stroke-width="2"/>` +
      `<g>${paths}</g>` +
      `<circle cx="${C}" cy="${C}" r="${R_LINE}" fill="none" stroke="#00000033" stroke-width="2"/>` +
      `${cats}${labels}` +
      `</svg>` +
      `<div class="wheel-pointer"></div>` +
      `<button class="wheel-hub" id="wheel-hub">SPIN</button>`;
  }

  let spun = false;
  let done = false;
  function doSpin() {
    if (spun) return;
    spun = true;
    spinBtn.disabled = true;
    const svg = document.getElementById("wheel-svg");
    const hub = document.getElementById("wheel-hub");
    hub.disabled = true;
    spinBtn.textContent = "Spinning…";
    // several full turns, landing back with the iPhone under the pointer
    svg.classList.add("spinning");
    // stop near one edge of the iPhone slice rather than dead centre, so it
    // feels like a close call: 22–32deg off centre (the slice is ±36deg wide)
    const edge = (22 + Math.random() * 10) * (Math.random() < 0.5 ? -1 : 1);
    svg.style.transform = `rotate(${3600 + edge}deg)`;

    // once the wheel stops, the button becomes "Next"
    svg.addEventListener(
      "transitionend",
      () => {
        confetti();
        document.getElementById("spin-won").hidden = false;
        spinBtn.textContent = "Next";
        spinBtn.disabled = false;
        done = true;
      },
      { once: true }
    );
  }

  // Full-screen confetti burst, drawn on a temporary canvas above the modal
  function confetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.createElement("canvas");
    canvas.className = "confetti-canvas";
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const colors = ["#e23b3b", "#f4d13f", "#d873d8", "#8bc34a", "#ab6ee8", "#2fa8e0", "#ff9900"];
    const pieces = [];
    // two cannons, bottom-left and bottom-right, firing up and inwards
    [
      [0, H, -60],
      [W, H, -120],
    ].forEach(([x, y, dir]) => {
      for (let i = 0; i < 90; i++) {
        const a = ((dir + (Math.random() - 0.5) * 50) * Math.PI) / 180;
        const v = (Math.random() * 0.5 + 0.6) * Math.max(H, 500) * 0.028;
        pieces.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          w: Math.random() * 6 + 5,
          h: Math.random() * 8 + 6,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.3,
          tilt: Math.random() * Math.PI,
          color: colors[(Math.random() * colors.length) | 0],
        });
      }
    });

    const start = performance.now();
    const DURATION = 3800;
    function frame(now) {
      const t = now - start;
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = t > DURATION - 800 ? Math.max(0, (DURATION - t) / 800) : 1;
      pieces.forEach((p) => {
        p.vy += 0.32; // gravity
        p.vx *= 0.985; // air drag
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.tilt += 0.12;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.tilt)); // flutter
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (t < DURATION) requestAnimationFrame(frame);
      else canvas.remove();
    }
    requestAnimationFrame(frame);
  }

  function showStep(name) {
    Object.entries(steps).forEach(([k, el]) => (el.hidden = k !== name));
    sheet.classList.toggle("wheel-mode", name === "wheel");
    sheet.scrollTop = 0;
  }

  function openSpin() {
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  }
  function closeSpin() {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }

  // wire up
  buildWheel();
  document.getElementById("spin-close").addEventListener("click", closeSpin);
  document.getElementById("win-proceed").addEventListener("click", () => {
    closeSpin();
    window.location.href = "dp/B0FQF5DG3P/";
  });
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeSpin();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay.classList.contains("open")) closeSpin();
  });

  spinBtn.addEventListener("click", () => (done ? showStep("question") : doSpin()));
  area.addEventListener("click", (e) => {
    if (e.target.closest("#wheel-hub")) doSpin();
  });
  document.getElementById("howto-link").addEventListener("click", (e) => e.preventDefault());

  overlay.querySelectorAll(".q-opt").forEach((opt) => {
    opt.addEventListener("click", () => {
      if (opt.dataset.correct) {
        opt.classList.add("correct");
        setTimeout(() => showStep("winner"), 650);
      } else {
        opt.classList.add("wrong");
        setTimeout(() => opt.classList.remove("wrong"), 900);
      }
    });
  });

  // show on load for both mobile and desktop
  setTimeout(openSpin, 1200);
})();
