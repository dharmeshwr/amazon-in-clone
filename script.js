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
