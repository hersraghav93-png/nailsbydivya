/**
 * ==========================================================================
 * NAILS BY DIVYA — PRODUCT ARCHITECTURE & INTERACTION ENGINE (FINAL POLISH)
 * Architecture: Bifurcated Products vs. Services | Decoupled Checkout Config
 * ==========================================================================
 */

/**
 * ==============================================================================
 * PRIVACY-FIRST LIGHTWEIGHT ANALYTICS EVENT BUS (`window.NBD_Analytics`)
 * Nails by Divya Platform — Phase 5.2
 *
 * Implements a local, client-side event bus for conversion & funnel tracking:
 * - product_view, add_to_cart, checkout_start, order_submission,
 *   booking_submission, whatsapp_click
 * - Strictly strips all customer PII (names, phones, emails, addresses, notes)
 * - Zero external paid trackers or third-party cookies
 * ==============================================================================
 */
window.NBD_Analytics = (function () {
  const subscribers = [];
  const eventHistory = [];

  function sanitize(data) {
    if (!data || typeof data !== "object") return {};
    const clean = { ...data };
    const piiKeys = [
      "customer", "name", "customerName", "phone", "customerPhone",
      "email", "customerEmail", "address", "shippingAddress", "serviceAddress",
      "notes", "customerNotes", "token", "password", "idToken",
      "addressLine1", "address_line1", "address_line2"
    ];
    piiKeys.forEach((k) => delete clean[k]);
    return clean;
  }

  function track(eventName, payload = {}) {
    if (window.NBD_PUBLICATION?.mode === "evergreen" && !window.NBD_SHOPPING_STARTED) return;
    const properties = sanitize(payload);
    if(evergreenMode()&&window.NBD_ATTRIBUTION)Object.assign(properties,{source_host:window.NBD_ATTRIBUTION.source_host,landing_path:window.NBD_ATTRIBUTION.landing_path});
    const eventRecord = {
      event: eventName,
      timestamp: new Date().toISOString(),
      properties,
    };

    eventHistory.push(eventRecord);
    if (eventHistory.length > 50) eventHistory.shift();

    const host = (typeof window !== "undefined" && window.location ? window.location.hostname : "") || "";
    if (host === "localhost" || host === "127.0.0.1") {
      console.log(`[NBD Analytics] ${eventName}:`, properties);
    }

    try {
      if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
        window.dispatchEvent(new CustomEvent("nbd_analytics", { detail: eventRecord }));
      }
    } catch {}

    // Asynchronous privacy-safe persistence to backend
    try {
      const apiUrl = window.NailsApi.getBaseUrl();
      const endpoint = `${apiUrl}/api/analytics/events`;
      const body = JSON.stringify({
        event: eventName,
        timestamp: eventRecord.timestamp,
        properties,
      });

      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        const blob = new Blob([body], { type: "application/json" });
        navigator.sendBeacon(endpoint, blob);
      } else if (typeof fetch === "function") {
        fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    } catch {}

    subscribers.forEach((fn) => {
      try {
        fn(eventRecord);
      } catch (err) {
        console.warn("[Analytics Subscriber Error]:", err);
      }
    });

    return eventRecord;
  }

  function subscribe(fn) {
    if (typeof fn === "function") subscribers.push(fn);
  }

  function getHistory() {
    return [...eventHistory];
  }

  return {
    track,
    subscribe,
    getHistory,
  };
})();

// Global delegated listener for WhatsApp interaction analytics
if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => {
    const waTarget = e.target.closest('a[href*="wa.me"], button.whatsapp-button, .whatsapp-floating-btn, #floating-whatsapp-btn');
    if (waTarget && window.NBD_Analytics) {
      const href = waTarget.getAttribute("href") || "";
      const source = waTarget.id || waTarget.className || "whatsapp_link";
      const context = waTarget.getAttribute("data-wa-context") || (href.includes("text=") ? "custom_inquiry" : "general_inquiry");
      window.NBD_Analytics.track("whatsapp_click", {
        source,
        context,
      });
    }
  });
}

// ---------------------------------------------------------------------------
// 01. SINGLE SOURCE OF TRUTH — PRODUCT PRICING & SKU REGISTRY
// ---------------------------------------------------------------------------
const catalogPrices = new Map();
const catalogDetailRequests = new Map();
const catalogCards = "article[data-product-sku], aside[data-product-sku], .carousel-card[data-product-sku]";
let catalogPriceRequest;
let catalogPriceReadFailed = false;
let productPricingView = 0;
let productPageSku;
let productOpener;
const productFitDrafts = new Map();
const modalOpeners = new WeakMap();

function formatCatalogPrice(price) {
  return "₹" + price.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function evergreenMode() { return window.NBD_PUBLICATION?.mode === "evergreen"; }
document.addEventListener('click',()=>{if(evergreenMode())window.NBD_SHOPPING_STARTED=true;},{capture:true});

window.addEventListener?.('nbd-commercial-expired',event=>{
  const sku=event.detail.sku;catalogPrices.delete(sku);
  document.querySelectorAll(`[data-product-sku="${sku}"] .product-price`).forEach(n=>{n.textContent='Check the current price in set details';});
  const modal=document.getElementById('product-modal');
  if(modal?.dataset.activeSku===sku){
    modal.querySelectorAll('#product-modal-add-bag,#product-modal-checkout-btn').forEach(n=>n.disabled=true);
    const price=modal.querySelector('#product-modal-price');if(price)price.textContent='Please check the current price again.';
    window.DivvCurrentProductContext=`${modal.querySelector('#product-modal-title')?.textContent||'Press-on set'} [SKU: ${sku}]`;
  }
});

function cataloguePublicationFresh(sku) {
  if (evergreenMode()) return sku ? Boolean(window.NBD_Commerce?.canBuy(sku)) : true;
  return !window.NBD_PUBLICATION || (!window.NBD_PUBLICATION.expired && Date.now() < Date.parse(window.NBD_PUBLICATION.expiresAt));
}

function expireCataloguePublication() {
  if(!window.NBD_PUBLICATION)return;
  window.NBD_PUBLICATION.expired=true;
  catalogPrices.clear();
  document.querySelectorAll('.product-price,.divv-product-price').forEach(node=>{node.textContent='Price being refreshed — please ask Divya.';});
  document.querySelectorAll('#product-modal-add-bag,#product-modal-checkout-btn').forEach(node=>{node.disabled=true;});
  document.querySelectorAll('script[type="application/ld+json"]').forEach(node=>{
    try {const schema=JSON.parse(node.textContent);if(schema['@type']==='Product'){delete schema.offers;node.textContent=JSON.stringify(schema);}} catch {}
  });
  const offer=document.getElementById('verified-presson-offer');if(offer)offer.textContent='Current offers are being refreshed. Please ask Divya.';
}

async function checkCommercialPermission(sku) {
  if (evergreenMode()) {
    try { const product=await window.NBD_Commerce.verify(sku,{force:true});catalogPrices.set(sku,product);return window.NBD_Commerce.canBuy(sku); }
    catch {catalogPrices.delete(sku);return false;}
  }
  const publication=window.NBD_PUBLICATION;
  if(!publication?.requireCommercialCheck)return cataloguePublicationFresh();
  try {
    const response=await fetch('/commercial-status?nonce='+crypto.randomUUID(),{cache:'no-store',signal:AbortSignal.timeout(2000)});
    const status=await response.json();
    const expires=Date.parse(status.expiresAt),checked=Date.parse(status.checkedAt);
    if(!response.ok||Number(response.headers.get('Age')||0)!==0||!response.headers.get('Cache-Control')?.includes('no-store')||status.eligible!==true||status.state!=='verified'||!Number.isFinite(expires)||!Number.isFinite(checked)||expires<=Date.now()||Math.abs(Date.now()-checked)>5000||status.artifactId!==publication.artifactId||status.revision!==publication.revision||status.epoch!==publication.epoch)throw Error('Commercial state changed');
    return cataloguePublicationFresh();
  } catch {
    expireCataloguePublication();
    return false;
  }
}

function renderCatalogPrice(element, price, emptyLabel = catalogPriceReadFailed ? "Couldn’t load the price" : "Enquire with Divya for pricing") {
  if (!element) return;
  if (evergreenMode() && (!price || !window.NBD_Commerce?.canBuy(price.sku))) {
    element.textContent=price?.isAvailable===false?"This set is currently unavailable":['Loading price…','Enquire with Divya for pricing'].includes(emptyLabel)?"Check current price in set details":emptyLabel;
    return;
  }
  if (!cataloguePublicationFresh()) { element.textContent = "Price being refreshed — please ask Divya."; return; }
  const promo = price?.isPromoApplied && price.basePrice > price.effectivePrice;
  element.classList.toggle("festive-pricing", Boolean(promo));
  if (!price) {
    element.textContent = emptyLabel;
    return;
  }

  const effectivePrice = formatCatalogPrice(price.effectivePrice);
  element.innerHTML = promo
    ? `<span class="product-price-row">
        <del class="product-price-original" aria-label="Original price ${formatCatalogPrice(price.basePrice)}">${formatCatalogPrice(price.basePrice)}</del>
        <strong class="product-price-promo">${effectivePrice}</strong>
        <span class="festive-offer-label">Offer price</span>
      </span>`
    : `<span class="product-price-row"><strong class="product-price-regular">${effectivePrice}</strong></span>`;
}

function validCatalogProduct(product) {
  return typeof product?.sku === "string" && product.sku.length > 0 &&
    (product.isAvailable === false ||
      (Number.isFinite(product.basePrice) && product.basePrice >= 0 &&
       Number.isFinite(product.effectivePrice) && product.effectivePrice >= 0 &&
       typeof product.isPromoApplied === "boolean"));
}

function getCatalogDetail(sku) {
  if (!catalogDetailRequests.has(sku)) {
    const request = window.NailsApi.getProductBySku(sku).then(({ product }) => {
      if (!validCatalogProduct(product) || product.sku !== sku) {
        throw new TypeError("Invalid catalogue detail response");
      }
      return product;
    }).finally(() => catalogDetailRequests.delete(sku));
    catalogDetailRequests.set(sku, request);
  }
  return catalogDetailRequests.get(sku);
}

function getCatalogPrices() {
  if (evergreenMode()) return Promise.resolve();
  if (window.NBD_PUBLICATION) {
    for (const product of window.NBD_PUBLICATION.products || []) if (product.isAvailable && cataloguePublicationFresh()) catalogPrices.set(product.sku, product);
    return Promise.resolve();
  }
  if (catalogPriceRequest) return catalogPriceRequest;

  async function loadPage(offset) {
    const read = async () => {
      const result = await window.NailsApi.listProducts({ limit: 100, offset });
      if (!Array.isArray(result?.products) || !result.products.every(validCatalogProduct) ||
          new Set(result.products.map(({ sku }) => sku)).size !== result.products.length ||
          (result.total != null && (!Number.isSafeInteger(result.total) || result.total < offset + result.products.length))) {
        throw new TypeError("Invalid catalogue list response");
      }
      return result;
    };
    try {
      return await read();
    } catch (error) {
      if (error.status && ![408, 429].includes(error.status) && error.status < 500) throw error;
      await new Promise((resolve) => setTimeout(resolve, 400));
      return read();
    }
  }

  catalogPriceRequest = (async () => {
    const response = await loadPage(0);
    const products = [...response.products];
    const listed = new Set(products.map(({ sku }) => sku));
    while (products.length < response.total) {
      const next = await loadPage(products.length);
      if (!next.products.length || next.products.some(({ sku }) => listed.has(sku))) {
        throw new TypeError("Catalogue pagination did not advance");
      }
      for (const product of next.products) {
        listed.add(product.sku);
        products.push(product);
      }
    }

    const skus = new Set([...document.querySelectorAll(catalogCards)].map((card) => card.dataset.productSku));
    const missing = [...skus].filter((sku) => !listed.has(sku));
    const details = await Promise.allSettled(missing.map(getCatalogDetail));
    catalogPriceReadFailed = details.some((result) => result.status === "rejected" && result.reason?.status !== 404);
    for (const result of details) {
      if (result.status === "fulfilled") products.push(result.value);
    }
    for (const product of products) {
      if (product.isAvailable === false) catalogPrices.delete(product.sku);
      else catalogPrices.set(product.sku, product);
    }
    if (catalogPriceReadFailed) catalogPriceRequest = null;
  })().catch(() => {
    catalogPriceReadFailed = true;
    catalogPriceRequest = null;
  });
  return catalogPriceRequest;
}

// ---------------------------------------------------------------------------
// 01B. CHECKOUT & COMMERCE CONFIGURATION (FUTURE-PROOF ABSTRACTION)
// ---------------------------------------------------------------------------
const CHECKOUT_CONFIG = {
  activeMethod: "whatsapp", // Options: "whatsapp" | "shopify_redirect"
  whatsappNumber: (typeof window !== "undefined" && window.NAILS_CONFIG && window.NAILS_CONFIG.business && window.NAILS_CONFIG.business.phoneRaw) || "918447391310",
  brandName: "Nails by Divya",

  /**
   * Generates a checkout action URL based on current active architecture.
   */
  getCheckoutUrl(productName, category, price = null, sku = null, customNote = "") {
    if (this.activeMethod === "whatsapp") {
      const skuStr = sku ? ` [SKU: ${sku}]` : "";
      const priceStr = price ? ` • Price: *${price}*` : "";
      const noteStr = customNote ? `\n• ${customNote}` : "";
      const text = `Hi Divya! I would like help choosing the handmade press-on nail set: *${productName}*${skuStr} (${category})${priceStr}.${noteStr}\n\nPlease let me know how to share my nail measurements and confirm delivery across India.`;
      const encodedText = encodeURIComponent(text);
      return `https://wa.me/${this.whatsappNumber}?text=${encodedText}`;
    }
    // Future-proofing for Shopify or E-commerce platform
    return `/checkout?sku=${encodeURIComponent(sku || "")}&product=${encodeURIComponent(productName)}`;
  },

  /**
   * Generates a service appointment consultation URL.
   */
  getServiceBookingUrl(serviceTitle, locationNote = "Delhi NCR") {
    const text = `Hi Divya! I would like to inquire about *${serviceTitle}* (${locationNote}).\n\nCould you share a quote and let me know what you need to estimate it?`;
    const encodedText = encodeURIComponent(text);
    return `https://wa.me/${this.whatsappNumber}?text=${encodedText}`;
  }
};

// ---------------------------------------------------------------------------
// 02. DOM READY INITIALIZATION
// ---------------------------------------------------------------------------
// Start public pricing while the Firebase SDK is still downloading.
initProductPrices();

document.addEventListener("DOMContentLoaded", () => {
  initStudioPhotography();
  initCheckoutPhoneValidation();
  initHeaderScroll();
  initMobileNav();
  initLuxuryCarousels();
  initShopFilters();
  initModals();
  if (document.querySelector("[data-studio-hours]") && !evergreenMode()) getLiveServiceCatalog();
  initScrollAnimations();
  initTrustFaq();
  initMomentCarousel();
  initProductPage();
  if (window.NBD_PUBLICATION && !evergreenMode()) {
    const remaining=Date.parse(window.NBD_PUBLICATION.expiresAt)-Date.now();
    if(remaining<=0)expireCataloguePublication();else setTimeout(expireCataloguePublication,remaining);
  }
  initDivvStylist();
  initDiwaliCards();
});

/**
 * Enables subtle firework visual feedback on mobile touch/tap for Diwali offer cards.
 * Uses a passive event listener so WhatsApp navigation is never blocked or delayed.
 */
function initDiwaliCards() {
  document.querySelectorAll(".diwali-offer-card").forEach((card) => {
    let startY = 0;
    let timer = null;

    card.addEventListener("pointerdown", (e) => {
      startY = e.clientY;
      card.classList.add("firework-active");
      clearTimeout(timer);
      timer = setTimeout(() => {
        card.classList.remove("firework-active");
      }, 900);
    }, { passive: true });

    card.addEventListener("pointermove", (e) => {
      // If user drags/scrolls > 10px, dismiss firework state immediately
      if (Math.abs(e.clientY - startY) > 10) {
        card.classList.remove("firework-active");
      }
    }, { passive: true });

    card.addEventListener("pointercancel", () => {
      card.classList.remove("firework-active");
    }, { passive: true });
  });
}

async function initProductPrices() {
  const cards = document.querySelectorAll(catalogCards);
  if (!cards.length) return;
  if (window.NailsApi) await getCatalogPrices();
  else catalogPriceReadFailed = true;
  for (const card of cards) {
    const priceNode = card.querySelector(".product-price");
    const price = catalogPrices.get(card.dataset.productSku);
    renderCatalogPrice(priceNode, price);
    if (!price && catalogPriceReadFailed && priceNode) {
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "studio-price-retry studio-text-link";
      retry.textContent = "Try again";
      retry.addEventListener("click", (event) => {
        event.stopPropagation();
        retry.disabled = true;
        initProductPrices();
      });
      priceNode.append(" ", retry);
    }
  }
  const offer = document.getElementById("verified-presson-offer");
  if (offer) {
    const promoted = [...catalogPrices.values()].filter((product) =>
      product.isPromoApplied && product.basePrice > product.effectivePrice);
    offer.replaceChildren();
    if (promoted.length) {
      const heading = document.createElement("h3");
      heading.textContent = promoted.every((product) => product.effectivePrice === promoted[0].effectivePrice)
        ? `Hand-painted sets at ${formatCatalogPrice(promoted[0].effectivePrice)}`
        : "Explore the current press-on offers";
      const copy = document.createElement("p");
      copy.textContent = "Current catalogue offers are shown on each eligible set, alongside its original price. Choose a design to see its price and sizing.";
      const link = document.createElement("a");
      link.className = "button primary-button";
      link.href = "#shop";
      link.textContent = "Shop eligible sets →";
      offer.append(heading, copy, link);
    } else {
      offer.innerHTML = '<h3>Your next hand-painted set</h3><p>Explore the collection for current prices and available offers.</p><a class="button primary-button" href="#shop">Explore press-ons →</a>';
    }
  }
}

function initStudioPhotography() {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  if (!("IntersectionObserver" in window)) return;
  document.querySelectorAll("[data-studio-rotation]").forEach((frame) => {
    const slides = [...frame.querySelectorAll("img")];
    const control = frame.querySelector(".studio-photo-control");
    let current = 0;
    let timer;
    let paused = false;
    let visible = false;
    let advancing = false;
    const failed = new Set();

    const schedule = () => {
      clearTimeout(timer);
      const stopped = paused || reducedMotion.matches;
      control.hidden = reducedMotion.matches;
      control.dataset.paused = String(paused);
      control.setAttribute("aria-label", paused ? "Resume photo transitions" : "Pause photo transitions");
      if (!stopped && visible && !document.hidden) timer = setTimeout(advance, 8000);
    };
    const advance = async () => {
      const next = slides.findIndex((_, index) => index > current && !failed.has(index));
      const first = slides.findIndex((_, index) => !failed.has(index));
      const target = next < 0 ? first : next;
      if (advancing || target < 0 || target === current) return;
      advancing = true;
      try {
        const image = slides[target];
        if (image.dataset.src) {
          image.src = image.dataset.src;
          delete image.dataset.src;
        }
        await image.decode();
        if (visible && !paused && !document.hidden && !reducedMotion.matches) {
          slides[current].classList.remove("is-active");
          slides[current].setAttribute("aria-hidden", "true");
          image.classList.add("is-active");
          image.removeAttribute("aria-hidden");
          current = target;
        }
      } catch {
        failed.add(target);
      } finally {
        advancing = false;
        schedule();
      }
    };
    control.addEventListener("click", () => {
      paused = !paused;
      schedule();
    });
    reducedMotion.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(frame);
    schedule();
  });
}

// ---------------------------------------------------------------------------
// 03. HEADER SCROLL & MOBILE NAVIGATION
// ---------------------------------------------------------------------------
function initHeaderScroll() {
  const header = document.getElementById("site-header");
  if (!header) return;

  const onScroll = () => {
    if (window.scrollY > 30) {
      header.classList.add("is-scrolled");
    } else {
      header.classList.remove("is-scrolled");
    }
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function initMobileNav() {
  const navToggle = document.querySelector(".nav-toggle");
  const navLinks = document.getElementById("nav-links");
  if (!navToggle || !navLinks) return;

  let backdrop = document.getElementById("mobile-nav-backdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "mobile-nav-backdrop";
    backdrop.className = "mobile-nav-backdrop";
    backdrop.setAttribute("aria-hidden", "true");
    document.body.appendChild(backdrop);
  }

  const toggleMenu = (open) => {
    const isExpanded = open !== undefined ? open : !navLinks.classList.contains("is-open");
    navToggle.setAttribute("aria-expanded", isExpanded ? "true" : "false");
    navToggle.classList.toggle("is-active", isExpanded);
    navLinks.classList.toggle("is-open", isExpanded);
    backdrop.classList.toggle("is-open", isExpanded);

    // Prevent background scrolling while open, restore cleanly when closed
    if (isExpanded) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    }
  };

  navToggle.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleMenu();
  });

  // Close button inside mobile drawer
  const closeBtn = document.getElementById("mobile-drawer-close");
  if (closeBtn) {
    closeBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleMenu(false);
    });
  }

  // Quick Cart trigger on mobile header
  const mobileCartBtn = document.getElementById("mobile-nav-cart-btn");
  if (mobileCartBtn) {
    mobileCartBtn.addEventListener("click", (e) => {
      toggleMenu(false);
      const overlay = document.getElementById("cart-drawer-overlay");
      if (overlay) {
        e.preventDefault();
        if (typeof openCartDrawer === "function") openCartDrawer();
      } else {
        window.location.href = "index.html#shop";
      }
    });
  }

  // Shopping Bag action inside mobile drawer
  const drawerCartBtn = document.getElementById("mobile-drawer-cart-btn");
  if (drawerCartBtn) {
    drawerCartBtn.addEventListener("click", (e) => {
      toggleMenu(false);
      const overlay = document.getElementById("cart-drawer-overlay");
      if (overlay) {
        e.preventDefault();
        if (typeof openCartDrawer === "function") openCartDrawer();
      } else {
        window.location.href = "index.html#shop";
      }
    });
  }

  // Dismiss on backdrop click or touch
  const onBackdropDismiss = (e) => {
    if (e) {
      if (typeof e.preventDefault === "function") e.preventDefault();
      if (typeof e.stopPropagation === "function") e.stopPropagation();
    }
    toggleMenu(false);
  };
  backdrop.addEventListener("click", onBackdropDismiss);
  backdrop.addEventListener("touchstart", onBackdropDismiss, { passive: true });

  // Auto-close menu when tapping navigation links
  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => toggleMenu(false));
  });

  // Escape-key closing
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && navLinks.classList.contains("is-open")) {
      toggleMenu(false);
    }
  });

  // Responsive guard on resize
  window.addEventListener("resize", () => {
    if (window.innerWidth > 980 && navLinks.classList.contains("is-open")) {
      toggleMenu(false);
    }
  }, { passive: true });
}

// ---------------------------------------------------------------------------
// 05. LUXURY HORIZONTAL CAROUSELS (TRUE INFINITE SEAMLESS LOOP & AUTO-SCROLL)
// ---------------------------------------------------------------------------
function initLuxuryCarousels() {
  const carousels = document.querySelectorAll(".luxury-carousel-wrapper");

  carousels.forEach((wrapper) => {
    const track = wrapper.querySelector(".luxury-carousel-track");
    const prevBtn = wrapper.querySelector(".carousel-prev");
    const nextBtn = wrapper.querySelector(".carousel-next");
    const progressBar = wrapper.querySelector(".carousel-progress-bar");
    const targetId = wrapper.dataset.carousel;

    if (!track) return;

    // Clone all children once to create a true, zero-jump infinite loop
    const originalChildren = Array.from(track.children);
    if (originalChildren.length > 0) {
      originalChildren.forEach((child) => {
        const clone = child.cloneNode(true);
        clone.classList.add("is-clone");
        clone.setAttribute("aria-hidden", "true");
        track.appendChild(clone);
      });
    }

    const getHalfScrollWidth = () => {
      if (track.children.length > originalChildren.length) {
        const firstClone = track.children[originalChildren.length];
        return firstClone.offsetLeft - track.children[0].offsetLeft;
      }
      return track.scrollWidth / 2;
    };

    const checkInfiniteLoop = () => {
      const halfWidth = getHalfScrollWidth();
      if (halfWidth <= 0) return;

      if (track.scrollLeft >= halfWidth) {
        track.scrollLeft -= halfWidth;
        if (isDown && typeof scrollLeftStart !== "undefined") scrollLeftStart -= halfWidth;
      } else if (track.scrollLeft <= 1) {
        // When user scrolls backwards past start, wrap to second half
        if ((isDown && typeof scrollLeftStart !== "undefined") || touchMoved) {
          track.scrollLeft += halfWidth;
          if (typeof scrollLeftStart !== "undefined") scrollLeftStart += halfWidth;
        }
      }
    };

    // Scroll progress bar logic (based on position inside single loop half)
    const updateProgress = () => {
      if (!progressBar) return;
      const scrollLeft = track.scrollLeft;
      const halfWidth = getHalfScrollWidth();
      if (halfWidth <= 0) {
        progressBar.style.width = "100%";
        return;
      }

      const loopPosition = scrollLeft % halfWidth;
      const progressRatio = Math.min(1, Math.max(0.12, (loopPosition / halfWidth) * 0.88 + 0.12));
      progressBar.style.width = `${progressRatio * 100}%`;

      const progressContainer = wrapper.querySelector(".carousel-progress");
      if (progressContainer) {
        const maxVal = parseInt(progressContainer.getAttribute("aria-valuemax"), 10) || 60;
        const currentVal = Math.min(maxVal, Math.max(1, Math.round(progressRatio * maxVal)));
        progressContainer.setAttribute("aria-valuenow", String(currentVal));
      }

      if (prevBtn) prevBtn.disabled = false;
      if (nextBtn) nextBtn.disabled = false;
    };

    track.addEventListener("scroll", () => {
      updateProgress();
      checkInfiniteLoop();
    }, { passive: true });

    window.addEventListener("resize", updateProgress, { passive: true });
    updateProgress();

    // Arrow navigation
    const scrollAmount = () => Math.min(600, track.clientWidth * 0.75);

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        pauseAutoScroll(8000);
        if (track.scrollLeft <= scrollAmount()) {
          track.scrollLeft += getHalfScrollWidth();
        }
        track.scrollBy({ left: -scrollAmount(), behavior: "smooth" });
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        pauseAutoScroll(8000);
        checkInfiniteLoop();
        track.scrollBy({ left: scrollAmount(), behavior: "smooth" });
      });
    }

    // Mouse & Touch drag support
    let isDown = false;
    let startX;
    let scrollLeftStart;
    let hasDragged = false;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchMoved = false;

    track.addEventListener("mousedown", (e) => {
      isDown = true;
      hasDragged = false;
      track.dataset.hasDragged = "false";
      pauseAutoScroll(10000);
      track.classList.add("is-dragging");
      startX = e.pageX - track.offsetLeft;
      scrollLeftStart = track.scrollLeft;
    });

    track.addEventListener("mouseleave", () => {
      if (isDown) {
        isDown = false;
        track.classList.remove("is-dragging");
      }
    });

    track.addEventListener("mouseup", () => {
      isDown = false;
      track.classList.remove("is-dragging");
      track.dataset.hasDragged = hasDragged ? "true" : "false";
    });

    track.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - track.offsetLeft;
      const walk = (x - startX) * 1.5;
      if (Math.abs(walk) > 6) {
        hasDragged = true;
      }
      track.scrollLeft = scrollLeftStart - walk;
      checkInfiniteLoop();
    });

    track.dataset.hasDragged = "false";

    // -----------------------------------------------------------------------
    // TRUE INFINITE SEAMLESS HORIZONTAL AUTO-SCROLL (ZERO JUMP OR RESET)
    // -----------------------------------------------------------------------
    let autoScrollInterval = null;
    let isInteracting = false;
    let pauseTimeout = null;

    // Slower, museum-grade calm movement on mobile viewports while preserving exact desktop timing
    const getStepInterval = () => {
      const isMobile = window.innerWidth <= 768;
      if (targetId === "portfolio") {
        return isMobile ? 54 : 36;
      }
      return isMobile ? 42 : 24;
    };

    const startAutoScroll = () => {
      if (autoScrollInterval || isInteracting) return;
      track.classList.add("is-auto-scrolling");
      autoScrollInterval = setInterval(() => {
        if (isInteracting || isDown) return;
        const scrollWidth = track.scrollWidth - track.clientWidth;
        if (scrollWidth <= 0) return;

        checkInfiniteLoop();
        track.scrollLeft += 1;
      }, getStepInterval());
    };

    const stopAutoScroll = () => {
      if (autoScrollInterval) {
        clearInterval(autoScrollInterval);
        autoScrollInterval = null;
      }
      track.classList.remove("is-auto-scrolling");
    };

    const pauseAutoScroll = (resumeDelay = 6000) => {
      isInteracting = true;
      stopAutoScroll();
      if (pauseTimeout) clearTimeout(pauseTimeout);
      pauseTimeout = setTimeout(() => {
        isInteracting = false;
        startAutoScroll();
      }, resumeDelay);
    };

    track.addEventListener("mouseenter", () => pauseAutoScroll(6000));
    track.addEventListener("wheel", () => pauseAutoScroll(6000), { passive: true });

    track.addEventListener("touchstart", (e) => {
      if (e.touches && e.touches.length > 0) {
        touchStartX = e.touches[0].pageX;
        touchStartY = e.touches[0].pageY;
        touchMoved = false;
      }
      pauseAutoScroll(8000);
    }, { passive: true });

    track.addEventListener("touchmove", (e) => {
      if (e.touches && e.touches.length > 0) {
        const dx = e.touches[0].pageX - touchStartX;
        const dy = e.touches[0].pageY - touchStartY;
        if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
          touchMoved = true;
          track.dataset.hasDragged = "true";
        }
      }
      pauseAutoScroll(8000);
    }, { passive: true });

    track.addEventListener("touchend", () => {
      pauseAutoScroll(6000);
      if (touchMoved) {
        setTimeout(() => {
          track.dataset.hasDragged = "false";
          touchMoved = false;
        }, 150);
      } else {
        track.dataset.hasDragged = "false";
      }
    }, { passive: true });

    window.addEventListener("resize", () => {
      if (autoScrollInterval) {
        stopAutoScroll();
        startAutoScroll();
      }
    }, { passive: true });

    // Start auto-scroll smoothly after initial gentle delay
    setTimeout(startAutoScroll, 2000);
  });
}

// ---------------------------------------------------------------------------
// 06. PRESS-ON COLLECTION & LOOKBOOK CATEGORY FILTERS
// ---------------------------------------------------------------------------
/**
 * Progressive Disclosure for Mobile Press-On Collection
 * Initially collapses product grid to first 3 designs on mobile,
 * revealing the full collection smoothly upon tapping the floating CTA or any filter.
 */
/**
 * Progressive Disclosure for Mobile Press-On Collection
 * - Initially collapses product grid to first 3 designs on mobile with "Explore Our Entire Collection ↓"
 * - Expands to reveal full 22-item collection upon tapping the floating CTA or any filter
 * - Displays "↑ Show Featured Designs" at the very end of the expanded collection
 * - Tapping collapse returns visitor smoothly to the beginning of the Press-On collection and collapses back to 3
 * - Ensures expand and collapse controls never appear simultaneously
 */
function initShopCollection() {
  const grid = document.getElementById("product-grid");
  const expandWrap = document.getElementById("shop-mobile-expand-wrap");
  const expandBtn = document.getElementById("shop-mobile-expand-btn");
  const collapseWrap = document.getElementById("shop-mobile-collapse-wrap");
  const collapseBtn = document.getElementById("shop-mobile-collapse-btn");
  if (!grid || !expandBtn) return;

  function setExpanded(expanded) {
    grid.classList.toggle("is-collapsed-mobile", !expanded);
    expandWrap.style.display = expanded ? "none" : "flex";
    collapseWrap.style.display = expanded ? "flex" : "none";
    expandBtn.setAttribute("aria-expanded", String(expanded));
  }

  expandBtn.addEventListener("click", () => {
    const firstNewCard = grid.querySelector(matchMedia("(max-width: 800px)").matches
      ? ".product-card:nth-child(5)"
      : ".product-card:nth-child(7)");
    setExpanded(true);
    firstNewCard?.querySelector("[data-action='details']")?.focus({ preventScroll: true });
    firstNewCard?.scrollIntoView({ block: "center" });
  });

  collapseBtn.addEventListener("click", () => {
    const allSets = document.querySelector(".shop-category-nav [data-filter='all']");
    allSets?.click();
    setExpanded(false);
    expandBtn.focus({ preventScroll: true });
    expandBtn.scrollIntoView({ block: "center" });
  });

  document.querySelectorAll(".shop-category-nav .category-tab").forEach((tab) => {
    tab.addEventListener("click", () => setExpanded(true));
  });
}

function initShopFilters() {
  initShopCollection();
  // Shop Category Tabs
  const shopTabs = document.querySelectorAll(".shop-category-nav .category-tab, [data-shop-filter]");
  const productCards = document.querySelectorAll(".product-card, .carousel-card");
  const track = document.getElementById("shop-carousel-track");

  if (shopTabs.length && productCards.length) {
    shopTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        shopTabs.forEach((t) => {
          t.classList.remove("is-active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("is-active");
        tab.setAttribute("aria-selected", "true");

        const filter = tab.getAttribute("data-filter") || tab.getAttribute("data-shop-filter") || "all";

        productCards.forEach((card) => {
          const cat = card.getAttribute("data-category");
          if (filter === "all" || cat === filter) {
            card.classList.add("is-active");
            card.style.display = "flex";
          } else {
            card.classList.remove("is-active");
            card.style.display = "none";
          }
        });

        if (track) {
          track.scrollTo({ left: 0, behavior: "smooth" });
          track.dispatchEvent(new Event("scroll"));
        }
      });
    });
  }

  // Lookbook Gallery Filter Tabs
  const galleryTabs = document.querySelectorAll(".gallery-filter-tabs .filter-tab");
  const lookbookCards = document.querySelectorAll(".lookbook-card, .portfolio-card");

  if (galleryTabs.length && lookbookCards.length) {
    galleryTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        galleryTabs.forEach((t) => {
          t.classList.remove("is-active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("is-active");
        tab.setAttribute("aria-selected", "true");

        const filter = tab.getAttribute("data-filter") || "all";

        lookbookCards.forEach((card) => {
          const cat = card.getAttribute("data-category");
          if (filter === "all" || cat === filter) {
            card.style.display = "block";
          } else {
            card.style.display = "none";
          }
        });
      });
    });
  }
}

// ---------------------------------------------------------------------------
// 08. BIFURCATED MODAL ARCHITECTURE (STRICT PRODUCT VS SERVICE SEPARATION)
// ---------------------------------------------------------------------------
function initModals() {
  const productModal = document.getElementById("product-modal");
  const serviceModal = document.getElementById("service-modal");
  const checkoutModal = document.getElementById("checkout-modal");
  const cartDrawerOverlay = document.getElementById("cart-drawer-overlay");

  const productClose = document.getElementById("product-modal-close");
  const serviceClose = document.getElementById("service-modal-close");
  const checkoutClose = document.getElementById("checkout-modal-close");
  const cartDrawerClose = document.getElementById("cart-drawer-close");

  // Close triggers
  if (productClose) productClose.addEventListener("click", closeAllModals);
  if (serviceClose) serviceClose.addEventListener("click", closeAllModals);
  if (checkoutClose) checkoutClose.addEventListener("click", closeAllModals);
  if (cartDrawerClose) cartDrawerClose.addEventListener("click", closeCartDrawer);

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (cartDrawerOverlay?.classList.contains("is-open")) closeCartDrawer();
      else closeAllModals();
    }
  });

  window.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || event.defaultPrevented ||
        document.querySelector(".divv-widget-modal.is-open, dialog[open]")) return;
    const modal = [cartDrawerOverlay, checkoutModal, serviceModal, productModal]
      .find((candidate) => candidate?.classList.contains("is-open"));
    if (!modal) return;
    const controls = [...modal.querySelectorAll("a[href], button, summary, input, select, textarea")]
      .filter((element) => element.tabIndex >= 0 && !element.matches(":disabled") &&
        element.getClientRects().length && getComputedStyle(element).visibility === "visible");
    const first = controls[0];
    const last = controls.at(-1);
    if (!modal.contains(document.activeElement)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  });

  if (productModal) {
    productModal.addEventListener("click", (e) => {
      if (e.target === productModal) closeAllModals();
    });
  }

  if (serviceModal) {
    serviceModal.addEventListener("click", (e) => {
      if (e.target === serviceModal) closeAllModals();
    });
  }

  if (checkoutModal) {
    checkoutModal.addEventListener("click", (e) => {
      if (e.target === checkoutModal) closeAllModals();
    });
  }

  if (cartDrawerOverlay) {
    cartDrawerOverlay.addEventListener("click", (e) => {
      if (e.target === cartDrawerOverlay) closeCartDrawer();
    });
  }

  // Navigation Cart Button
  const navCartBtn = document.getElementById("nav-cart-btn");
  if (navCartBtn) {
    navCartBtn.addEventListener("click", (e) => {
      const overlay = document.getElementById("cart-drawer-overlay");
      if (overlay) {
        e.preventDefault();
        openCartDrawer();
      }
    });
  }

  // Cart Drawer Checkout CTA
  const cartCheckoutCta = document.getElementById("cart-checkout-cta");
  if (cartCheckoutCta) {
    cartCheckoutCta.addEventListener("click", () => {
      openCheckoutModal();
    });
  }

  document.getElementById("cart-check-receipt")?.addEventListener("click", openCheckoutModal);
  let lastBuyer = window.NailsApi?.getBuyerId?.() || null;
  document.addEventListener("nails:auth-changed", () => {
    const buyer = window.NailsApi?.getBuyerId?.() || null;
    if (buyer !== lastBuyer) {
      lastBuyer = buyer;
      productFitDrafts.clear();
      if (pendingCheckout && pendingCheckout.buyer !== buyer) saveCheckout(null);
      closeAllModals();
      checkoutSubmitting = null;
      const place = document.getElementById("checkout-place-order-btn");
      if (place) place.disabled = false;
      document.getElementById("checkout-order-form")?.reset();
      document.getElementById("checkout-confirmation-order-number")?.replaceChildren();
      document.getElementById("checkout-confirmation-whatsapp-btn")?.removeAttribute("href");
      document.getElementById("cart-drawer-items")?.replaceChildren();
    }
    // Resolving the cart atomically claims an eligible guest bag on sign-in.
    refreshCartBadge();
  });

  // Cart Empty Shop CTA
  const cartEmptyShopBtn = document.getElementById("cart-empty-shop-btn");
  if (cartEmptyShopBtn) {
    cartEmptyShopBtn.addEventListener("click", (e) => {
      if (productPageSku) return;
      e.preventDefault();
      closeCartDrawer();
      const shopSec = document.getElementById("shop");
      if (shopSec) shopSec.scrollIntoView({ behavior: "smooth" });
    });
  }

  // Refresh cart badge on load and on custom cart updates
  refreshCartBadge();
  window.addEventListener("nbd_cart_updated", refreshCartBadge);

  // 08A. PRODUCT CARD CLICK HANDLING (`.carousel-card, .product-card`) -> PRODUCT MODAL ONLY
  document.querySelectorAll(".carousel-card, .product-card").forEach((card) => {
    card.addEventListener("click", (e) => {
      const track = card.closest(".luxury-carousel-track");
      if (track && track.dataset.hasDragged === "true") return;

      // Product title links keep their normal, crawlable page navigation.
      if (e.target.closest("a[href], button[data-action='order']")) return;

      openProductModalFromCard(card);
    });

    const detailsBtn = card.querySelector("button[data-action='details']");
    if (detailsBtn) {
      detailsBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openProductModalFromCard(card);
      });
    }
  });

  // WhatsApp assistance for a specific product
  document.querySelectorAll("button[data-action='order']").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const title = btn.getAttribute("data-product-title") || "Press-On Set";
      const category = btn.getAttribute("data-product-category") || "Handmade Collection";
      const cardEl = btn.closest(".carousel-card, article");
      const sku = btn.getAttribute("data-product-sku") || (cardEl ? cardEl.getAttribute("data-product-sku") : null);
      const price = catalogPrices.get(sku);
      const effectivePrice = price ? formatCatalogPrice(price.effectivePrice) : null;
      window.open(CHECKOUT_CONFIG.getCheckoutUrl(title, category, effectivePrice, sku), "_blank", "noopener,noreferrer");
    });
  });

  // 08B. PORTFOLIO CARD CLICK HANDLING -> Managed centrally via bindCardFilters() in initLookbookEngine()

  // 08C. SERVICE PILLAR CTA BUTTONS (`data-action="service-book"`) -> SERVICE MODAL ONLY
  document.querySelectorAll("button[data-action='service-book']").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const title = btn.getAttribute("data-service-title") || "At-Home Appointment";
      const card = btn.closest(".service-card");
      const cardDesc = card ? card.querySelector("p") : null;
      const desc = cardDesc ? cardDesc.textContent.trim() : "Relax in the privacy and comfort of your home across Delhi NCR while we bring salon-grade equipment directly to your doorstep.";
      openServiceModal(title, desc);
    });
  });

  // 08D. EVENTS & COLLABORATIONS CTA BUTTON (`data-action="service-events"`)
  document.querySelectorAll("button[data-action='service-events']").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const title = btn.getAttribute("data-service-title") || "Events & Collaborations Inquiry";
      openServiceModal(title, "Divya is available for tailored on-location nail services, brand activations, store pop-ups, and bridal sangeet stations across Delhi NCR. Elevate your event with bespoke nail artistry.");
    });
  });
}

function productPageUrl(sku, fromDivv = false) {
  const published = window.NBD_PUBLICATION?.routes?.[sku];
  if (published) return published + (fromDivv ? "?from=divv" : "");
  return `./?set=${encodeURIComponent(sku)}${fromDivv ? "&from=divv" : ""}`;
}

function initProductPage() {
  const published = window.NBD_PUBLICATION?.product;
  if (published) {
    productPageSku = published.sku;
    const card = document.querySelector(`#shop article[data-product-sku="${published.sku}"]`);
    openProductModal({title:published.name,description:published.description,category:published.categoryName,
      sku:published.sku,imageSrc:"/"+published.images[0].imageUrl,imageAlt:published.images[0].altText,
      designReference:card?.dataset.designReference,portrait:card?.hasAttribute('data-photo-portrait'),
      fromDivv:new URLSearchParams(location.search).get("from")==="divv"});
    return;
  }
  const params = new URLSearchParams(location.search);
  if (!params.has("set")) return;
  const sku = params.get("set").toUpperCase();
  const card = [...document.querySelectorAll("#shop article[data-product-sku]")]
    .find((item) => item.dataset.productSku === sku);
  if (!card) {
    window.NailsSeo?.markUnavailable();
    location.replace("./#shop");
    return;
  }

  const modal = document.getElementById("product-modal");
  productPageSku = sku;
  window.NailsSeo?.updateProduct({
    sku,
    name: card.querySelector("h3, h4").textContent.trim(),
    description: card.querySelector(".product-description")?.textContent || "",
    primaryImageUrl: card.querySelector("img").getAttribute("src"),
  });
  modal.classList.replace("modal-overlay", "studio-product-page");
  modal.removeAttribute("role");
  modal.removeAttribute("aria-modal");
  const dialogTitle = modal.querySelector("#product-modal-title");
  const pageTitle = document.createElement("h1");
  pageTitle.id = dialogTitle.id;
  pageTitle.className = dialogTitle.className;
  pageTitle.tabIndex = -1;
  dialogTitle.replaceWith(pageTitle);
  document.getElementById("main-content").append(modal);
  document.querySelectorAll('header a[href^="#"], footer a[href^="#"], #cart-empty-shop-btn').forEach((link) => {
    if (link.hash !== "#divv") link.setAttribute("href", "./" + link.hash);
  });
  openProductModalFromCard(card, { fromDivv: params.get("from") === "divv" });
}

function openProductModalFromCard(card, { fromDivv = false } = {}) {
  if (evergreenMode()) window.NBD_SHOPPING_STARTED=true;
  const titleElem = card.querySelector("h3, h4");
  const descElem = card.querySelector(".product-description");
  const imgElem = card.querySelector("img");
  const category = card.querySelector("[data-product-category]")?.dataset.productCategory;
  const sku = card.dataset.productSku;

  if (!titleElem || !imgElem) return;

  openProductModal({
    title: titleElem.textContent.trim(),
    category: category ? `${category} press-ons` : "Handmade press-ons",
    imageSrc: imgElem.currentSrc || imgElem.src || imgElem.dataset.src,
    imageAlt: imgElem.alt || titleElem.textContent.trim(),
    description: descElem?.textContent.trim() || "",
    designReference: card.dataset.designReference,
    portrait: card.hasAttribute("data-photo-portrait"),
    sku,
    fromDivv,
    verifyPrice: true,
  });
}

function initProductGallery(modal, { title, imageSrc, imageAlt, designReference, portrait }) {
  const image = modal.querySelector("#product-modal-image");
  const frame = image.parentElement;
  frame.dataset.portrait = String(Boolean(portrait));
  const controls = modal.querySelector("#product-detail-gallery");
  const initial = { src: imageSrc, alt: imageAlt, label: "On-hand photo" };
  let images;
  let current = 0;
  let touchStart;

  function select(index) {
    current = index;
    const selected = images[index];
    image.alt = selected.alt;
    if (selected.src) {
      image.removeAttribute('srcset');
      if(window.NbdImage)window.NbdImage(image,selected.src);else image.src = selected.src;
    }
    else image.removeAttribute("src");
    for (const [i, button] of [...controls.children].entries()) {
      button.setAttribute("aria-pressed", String(i === current));
    }
  }

  const render = (photos = []) => {
    const sources = new Set();
    images = photos.map((photo) => ({ src: photo.imageUrl, alt: photo.altText || title }))
      .concat(initial)
      .filter((photo) => {
        if (!photo.src) return false;
        const url = new URL(photo.src, document.baseURI).href;
        if (sources.has(url)) return false;
        sources.add(url);
        return true;
      })
      .map((photo, i, all) => ({
        ...photo, label: all.length > 1 ? `Photo ${i + 1}` : initial.label
      }));
    if (!images.length) images.push(initial);
    if (designReference) images.push({ src: designReference, alt: `${title} illustrated set reference`, label: "Design card" });
    const previouslySelected = image.getAttribute("src");
    const selected = images.findIndex((photo) => photo.src && previouslySelected &&
      new URL(photo.src, document.baseURI).href === new URL(previouslySelected, document.baseURI).href);
    controls.replaceChildren(...images.map((photo, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = photo.label;
      button.addEventListener("click", () => select(i));
      return button;
    }));
    controls.hidden = images.length < 2;
    select(selected >= 0 ? selected : 0);
  };

  frame.ontouchstart = (event) => {
    const touch = event.changedTouches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  };
  frame.ontouchend = (event) => {
    if (!touchStart || images.length < 2) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      select(Math.max(0, Math.min(images.length - 1, current + (dx < 0 ? 1 : -1))));
    }
  };
  image.onerror = () => {
    const fallback = initial.src && new URL(initial.src, document.baseURI).href;
    if (fallback && image.src !== fallback) {
      const index = images.findIndex(({ src }) => new URL(src, document.baseURI).href === fallback);
      select(index);
    } else {
      image.removeAttribute("src");
      image.alt = `Image unavailable for ${title}`;
    }
  };
  image.removeAttribute("src");
  render();
  return render;
}

function shortProductDescription(description) {
  return description.trim().split(/(?<=[.!?])\s+/)[0];
}

function openProductModal({ title, category, imageSrc, imageAlt, description, sku, designReference, portrait, fromDivv = false, verifyPrice = false }) {
  const modal = document.getElementById("product-modal");
  if (!modal) return;

  const titleEl = modal.querySelector("#product-modal-title");
  const pageLink = modal.querySelector("#product-page-link");
  const fitTitle = modal.querySelector("#product-fit-title");
  const descEl = modal.querySelector("#product-modal-desc");
  const priceEl = modal.querySelector("#product-modal-price");
  const addBagBtn = modal.querySelector("#product-modal-add-bag");
  const addBagLabel = modal.querySelector("#product-modal-add-label");
  const checkoutBtn = modal.querySelector("#product-modal-checkout-btn");
  const actionBtn = modal.querySelector("#product-modal-action-btn");
  const feedbackEl = modal.querySelector("#product-modal-feedback");
  const sizingGuideText = modal.querySelector("#modal-sizing-guide-text");
  const customBox = modal.querySelector("#modal-custom-measurements");
  const sizeChips = [...modal.querySelectorAll(".size-chip")];
  const shapePills = [...modal.querySelectorAll("[data-shape]")];
  const lengthPills = [...modal.querySelectorAll("[data-length]")];
  const measurements = [...customBox.querySelectorAll("input")];

  const priceView = ++productPricingView;
  modal.dataset.activeSku=sku||"";
  const isPage = Boolean(productPageSku);
  const draft = productFitDrafts.get(sku);
  let activeShape = draft?.shape || "Almond";
  let activeLength = draft?.length || "Medium";
  let activeSize = draft?.size || "M";
  let variants = [];
  let effectivePrice;
  let adding = false;
  let checkingCommercial = false;

  titleEl.textContent = title || "Bespoke nail art";
  modal.querySelector("#product-modal-category").textContent = category || "Bespoke portfolio";
  const publishedPage = window.NBD_PUBLICATION?.product?.sku === sku;
  descEl.textContent = sku && !publishedPage ? shortProductDescription(description || "") : description || "";
  modal.querySelector("#product-return-divv").hidden = !fromDivv;
  modal.querySelector(".product-collection-link").hidden = fromDivv;
  pageLink.hidden = isPage || !sku;
  if (sku) pageLink.href = productPageUrl(sku, fromDivv);
  else pageLink.removeAttribute("href");
  modal.querySelector("#product-kit").hidden = !sku;
  modal.querySelector("#product-kit").open = false;
  modal.querySelector("#product-measure-guide").open = false;
  modal.querySelector("#product-fit-note").hidden = !sku;
  modal.querySelector("#product-choose-fit").onclick = () => {
    fitTitle.focus({ preventScroll: true });
    fitTitle.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  feedbackEl.hidden = true;
  feedbackEl.textContent = "";
  actionBtn.hidden = !sku;
  checkoutBtn.firstElementChild.textContent = sku ? "Go to checkout" : "Book an appointment";
  measurements.forEach((input, i) => { input.value = draft?.measurements[i] || ""; });

  const renderGallery = initProductGallery(modal, { title, imageSrc, imageAlt, designReference, portrait });
  if(evergreenMode()&&window.NBD_PUBLICATION.product?.sku===sku)renderGallery(window.NBD_PUBLICATION.product.images);
  const sizingInfo = {
    XS: [14, 11, 12, 10, 8],
    S: [15, 12, 13, 11, 8],
    M: [16, 12, 13, 11, 9],
    L: [17, 13, 14, 12, 10],
  };

  function saveFit() {
    if (sku && priceView === productPricingView) productFitDrafts.set(sku, {
      shape: activeShape,
      length: activeLength,
      size: activeSize,
      measurements: measurements.map((input) => input.value),
    });
  }

  function syncFit() {
    const availableShapes = variants.length ? variants.map((variant) => variant.shape) : shapePills.map((button) => button.dataset.shape);
    if (!availableShapes.includes(activeShape)) activeShape = availableShapes[0];
    const availableLengths = variants.length ? variants.filter(({ shape }) => shape === activeShape).map(({ length }) => length) : lengthPills.map((button) => button.dataset.length);
    if (!availableLengths.includes(activeLength)) activeLength = availableLengths[0];
    for (const button of shapePills) {
      button.hidden = !availableShapes.includes(button.dataset.shape);
      button.classList.toggle("is-active", button.dataset.shape === activeShape);
      button.setAttribute("aria-pressed", String(button.dataset.shape === activeShape));
    }
    for (const button of lengthPills) {
      button.hidden = !availableLengths.includes(button.dataset.length);
      button.classList.toggle("is-active", button.dataset.length === activeLength);
      button.setAttribute("aria-pressed", String(button.dataset.length === activeLength));
    }
    for (const button of sizeChips) {
      button.classList.toggle("is-active", button.dataset.size === activeSize);
      button.setAttribute("aria-pressed", String(button.dataset.size === activeSize));
    }
    customBox.hidden = activeSize !== "Custom";
    if (activeSize === "Custom") {
      sizingGuideText.textContent = "Use Custom when your measurements fall between presets.";
    } else {
      const chart = document.createElement("dl");
      chart.className = "product-preset-chart";
      chart.setAttribute("aria-label", `Size ${activeSize} in millimetres`);
      for (const [i, width] of sizingInfo[activeSize].entries()) {
        const finger = document.createElement("div");
        const label = document.createElement("dt");
        const value = document.createElement("dd");
        label.textContent = measurements[i].labels[0].firstElementChild.textContent;
        value.textContent = `${width} mm`;
        finger.append(label, value);
        chart.append(finger);
      }
      sizingGuideText.replaceChildren(chart);
    }
    saveFit();
  }

  shapePills.forEach((button) => { button.onclick = () => { activeShape = button.dataset.shape; syncFit(); }; });
  lengthPills.forEach((button) => { button.onclick = () => { activeLength = button.dataset.length; syncFit(); }; });
  sizeChips.forEach((button) => { button.onclick = () => { activeSize = button.dataset.size; syncFit(); }; });
  measurements.forEach((input) => { input.oninput = saveFit; });
  syncFit();

  function updatePurchaseControls() {
    addBagBtn.disabled = checkoutBtn.disabled = adding || checkingCommercial || Boolean(sku && !effectivePrice) || !cataloguePublicationFresh(sku);
  }

  function applyPrice(product, fallback) {
    const verified = validCatalogProduct(product) && product.isAvailable !== false && (!evergreenMode() || window.NBD_Commerce?.canBuy(sku));
    effectivePrice = verified ? formatCatalogPrice(product.effectivePrice) : null;
    priceEl.hidden = !sku;
    renderCatalogPrice(priceEl, verified ? product : null, product?.isAvailable === false || product?.isArchived ? "This set is currently unavailable" : fallback);
    addBagLabel.textContent = sku
      ? (effectivePrice ? `Add to bag · ${effectivePrice}` : "Add to bag")
      : "Ask about this design";
    updatePurchaseControls();
    window.DivvCurrentProductContext = `${title}${sku ? ` [SKU: ${sku}]` : ""}${effectivePrice ? ` (${effectivePrice})` : ""}`;
    window.updateDivvProductBanner?.();
  }

  const price = catalogPrices.get(sku);
  applyPrice(price, sku && !price && window.NailsApi ? "Loading price…" : undefined);
  const checkPriceButton=modal.querySelector('#product-check-price');
  if(checkPriceButton)checkPriceButton.disabled=false;
  async function checkEvergreenPrice({force=true}={}){
    if(!sku||!window.NailsApi||checkPriceButton?.disabled)return;
    window.NBD_SHOPPING_STARTED=true;
    if(checkPriceButton)checkPriceButton.disabled=true;
    priceEl.textContent="Checking current price and availability…";
    effectivePrice=null;updatePurchaseControls();
    try {
      const product=await window.NBD_Commerce.verify(sku,{force});
      if(priceView!==productPricingView)return;
      catalogPrices.set(sku,product);applyPrice(product);
      window.NBD_Analytics?.track('product_view',{sku,category,price:effectivePrice||'Unavailable'});
      variants=(product.variants||[]).filter(v=>shapePills.some(b=>b.dataset.shape===v.shape)&&lengthPills.some(b=>b.dataset.length===v.length));syncFit();
    } catch(error){if(priceView===productPricingView)applyPrice(null,error.status===404?"This set is currently unavailable":"Couldn’t check the current price. Try again or ask Divya.");}
    finally {if(priceView===productPricingView&&checkPriceButton){checkPriceButton.disabled=false;checkPriceButton.textContent="Check current price";}}
  }
  if(evergreenMode()&&checkPriceButton){checkPriceButton.onclick=checkEvergreenPrice;if(verifyPrice)checkEvergreenPrice({force:false});}
  if (sku && window.NailsApi && !evergreenMode()) {
    getCatalogDetail(sku).then((product) => {
      if (priceView !== productPricingView) return;
      applyPrice(product);
      titleEl.textContent = product.name;
      descEl.textContent = publishedPage ? product.description || description || "" : shortProductDescription(product.description || description || "");
      if (isPage) window.NailsSeo?.updateProduct(product, true);
      if (product.images?.length) renderGallery(product.images);
      variants = (product.variants || []).filter(({ shape, length }) =>
        shapePills.some((button) => button.dataset.shape === shape) &&
        lengthPills.some((button) => button.dataset.length === length));
      syncFit();
    }).catch((error) => {
      if (priceView !== productPricingView) return;
      if (error.status === 404) {
        applyPrice(null, "This set is currently unavailable");
        if (isPage) window.NailsSeo?.markUnavailable();
      }
      else if (!effectivePrice) {
        initProductPrices().then(() => {
          if (priceView === productPricingView) applyPrice(catalogPrices.get(sku));
        });
      }
    });
  }

  window.NBD_Analytics?.track("product_view", {
    sku: sku || "LOOKBOOK", title, category, price: effectivePrice || (sku ? "Unavailable" : "Custom Quotation"),
  });

  actionBtn.onclick = () => {
    const fit = `${activeSize === "Custom" ? "Custom sizing" : `Size ${activeSize}`} (${activeShape}, ${activeLength})`;
    window.open(CHECKOUT_CONFIG.getCheckoutUrl(title, category, cataloguePublicationFresh(sku)?effectivePrice:null, sku, fit), "_blank", "noopener,noreferrer");
  };

  function showFeedback(message) {
    if (priceView !== productPricingView) return;
    feedbackEl.textContent = message;
    feedbackEl.hidden = false;
  }

  async function addProduct(continueToCheckout) {
    if (adding || checkingCommercial || !effectivePrice || !window.NailsApi || !cataloguePublicationFresh(sku)) return;
    checkingCommercial=true;updatePurchaseControls();
    if(evergreenMode())showFeedback("Confirming the current price and availability…");
    const before=effectivePrice;
    const permission=await checkCommercialPermission(sku);checkingCommercial=false;
    if(priceView!==productPricingView)return;
    if(evergreenMode()){
      applyPrice(window.NBD_Commerce.peek(sku));
      if(permission&&before!==effectivePrice){showFeedback("The price has changed. Review the current price, then add the set again.");return;}
    }
    updatePurchaseControls();if(!permission){if(evergreenMode())showFeedback("We couldn’t confirm the current price. Check it again or ask Divya.");return;}
    if(evergreenMode())feedbackEl.hidden=true;
    const custom = {};
    if (activeSize === "Custom") {
      for (const input of measurements) {
        if (!input.reportValidity()) return;
        if (input.value) custom[input.id.replace("modal-measure-", "")] = input.valueAsNumber;
      }
    }
    const custom_measurements = Object.keys(custom).length ? custom : null;
    adding = true;
    updatePurchaseControls();
    feedbackEl.hidden = true;
    try {
      await window.NailsApi.addToCart({
        sku, shape: activeShape, length: activeLength, sizing_preset: activeSize,
        custom_measurements, quantity: 1,
      });
      if (priceView !== productPricingView) return;
      if (continueToCheckout) {
        closeAllModals();
        await openCheckoutModal();
      } else {
        window.NBD_Analytics?.track("add_to_cart", {
          sku, title, shape: activeShape, length: activeLength, size: activeSize,
          hasCustomMeasurements: !!custom_measurements, quantity: 1,
        });
        showFeedback(`${title} was added to your bag.`);
        await openCartDrawer();
      }
    } catch (error) {
      if (priceView !== productPricingView) return;
      if (error.code === "NETWORK_ERROR" || error.status >= 500) {
        showFeedback("We couldn’t confirm the bag update. Check your bag before trying again.");
        await openCartDrawer();
      } else {
        const message = error.message;
        showFeedback(message && !message.includes("<") && !message.toLowerCase().startsWith("cannot ")
          ? message : "We couldn’t update your bag. Try again or ask Divya on WhatsApp.");
      }
    } finally {
      adding = false;
      if (priceView === productPricingView) updatePurchaseControls();
    }
  }

  addBagBtn.onclick = () => {
    if (sku) return addProduct(false);
    const fit = `${activeSize === "Custom" ? "Custom sizing" : `Size ${activeSize}`} (${activeShape}, ${activeLength})`;
    window.open(CHECKOUT_CONFIG.getCheckoutUrl(title, category, null, null, fit), "_blank", "noopener,noreferrer");
  };
  checkoutBtn.onclick = async () => {
    if (sku && currentCheckout()) {
      closeAllModals();
      await openCheckoutModal();
      return;
    }
    if (sku) return addProduct(true);
    closeAllModals();
    openServiceModal(title, description);
  };

  modal.setAttribute("aria-hidden", "false");
  if (!isPage) {
    productOpener = document.activeElement;
    modal.classList.add("is-open");
    modal.querySelector(".product-detail").scrollTop = 0;
    titleEl.focus({ preventScroll: true });
    document.body.style.overflow = "hidden";
  }
}

// ---------------------------------------------------------------------------
// 08B. AT-HOME SERVICE APPOINTMENT MODAL & BOOKING REQUEST
// ---------------------------------------------------------------------------

const CANONICAL_SERVICES_MAP = {
  "nail extensions": { id: "gel_extensions", name: "Nail Extensions", price: "From ₹999", isCustomQuote: false },
  "bespoke gel extensions": { id: "gel_extensions", name: "Nail Extensions", price: "From ₹999", isCustomQuote: false },
  "natural nail overlay": { id: "natural_overlay", name: "Natural Nail Overlay", price: "From ₹999", isCustomQuote: false },
  "natural nail overlay & strengthening": { id: "natural_overlay", name: "Natural Nail Overlay", price: "From ₹999", isCustomQuote: false },
  "power polish / shellac": { id: "power_polish", name: "Power Polish / Shellac", price: "From ₹499", isCustomQuote: false },
  "power polish": { id: "power_polish", name: "Power Polish / Shellac", price: "From ₹499", isCustomQuote: false },
  "signature manicure & power polish": { id: "power_polish", name: "Power Polish / Shellac", price: "From ₹499", isCustomQuote: false },
  "3d & custom nail art": { id: "custom_3d_art", name: "3D & Custom Nail Art", price: "Custom Quote", isCustomQuote: true },
  "3d, chrome & custom artistry": { id: "custom_3d_art", name: "3D & Custom Nail Art", price: "Custom Quote", isCustomQuote: true },
  "french nails": { id: "gel_extensions", name: "French Nails (Design Add-On)", price: "Add-on · custom quote", isCustomQuote: true },
  "safe extension removal": { id: "extension_removal", name: "Safe Extension Removal", price: "Custom Quote", isCustomQuote: true },
  "extension removal": { id: "extension_removal", name: "Safe Extension Removal", price: "Custom Quote", isCustomQuote: true },
  "nail extension removal": { id: "extension_removal", name: "Safe Extension Removal", price: "Custom Quote", isCustomQuote: true },
};

let cachedServiceCatalog = null;
let pendingServiceCatalog = null;
let serviceBookingView = 0;

function renderStudioSchedule(schedule) {
  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const days = schedule.openWeekdays.map((day) => weekdays[day]);
  const displayClock = (value) => {
    const [hours, minutes] = value.split(":");
    return (Number(hours) % 12 || 12) + ":" + minutes + (Number(hours) >= 12 ? " PM" : " AM");
  };
  const label = days[0] + "–" + days.at(-1) + ", " +
    displayClock(schedule.opensAt) + "–" + displayClock(schedule.closesAt) + " IST";
  document.querySelectorAll("[data-studio-hours]").forEach((node) => { node.textContent = label; });
  document.querySelectorAll("[data-studio-notice]").forEach((node) => {
    node.textContent = "at least " + schedule.minNoticeDays + " calendar days";
  });
  document.querySelectorAll("script[data-studio-schedule]").forEach((schemaNode) => {
    const schema = JSON.parse(schemaNode.textContent);
    const hours = {
      "@type": "OpeningHoursSpecification", dayOfWeek: days, opens: schedule.opensAt, closes: schedule.closesAt,
    };
    for (const entity of schema["@graph"] || [schema]) {
      if (entity.contactPoint) entity.contactPoint.hoursAvailable = hours;
      if (entity["@type"] === "Service") entity.hoursAvailable = hours;
    }
    schemaNode.textContent = JSON.stringify(schema);
  });
}

async function getLiveServiceCatalog() {
  if (cachedServiceCatalog) {
    const { schedule } = cachedServiceCatalog;
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: schedule.timeZone }).format(new Date());
    if (today === schedule.today) return cachedServiceCatalog;
  }
  if (!pendingServiceCatalog && window.NailsApi?.listServices) {
    pendingServiceCatalog = window.NailsApi.listServices().then((res) => {
      const schedule = res?.schedule;
      if (!Array.isArray(res?.services) || !schedule?.timeZone ||
          !schedule.earliestDate || !schedule.latestDate || !schedule.openWeekdays?.length ||
          !schedule.requestWindows?.length) return null;
      renderStudioSchedule(schedule);
      cachedServiceCatalog = res;
      return res;
    }).catch(() => null).finally(() => { pendingServiceCatalog = null; });
  }
  return pendingServiceCatalog;
}

function escapeBookingHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Opens the Editorial Service Modal (`#service-modal`) with interactive booking request.
 */
async function openServiceModal(title, description) {
  const modal = document.getElementById("service-modal");
  if (!modal) return;
  if (!modal.classList.contains("is-open")) modalOpeners.set(modal, document.activeElement);

  const view = ++serviceBookingView;
  const isCurrent = () => view === serviceBookingView && modal.getAttribute("aria-hidden") === "false";
  const titleEl = document.getElementById("service-modal-title");
  const descEl = document.getElementById("service-modal-desc");
  const priceValEl = document.getElementById("service-price-value");
  const formEl = document.getElementById("service-booking-form");
  const quoteIntro = document.getElementById("service-quote-intro");
  const quoteLink = document.getElementById("service-quote-whatsapp");
  const quoteContinue = document.getElementById("service-quote-continue");
  const confirmationView = document.getElementById("service-confirmation-view");
  const errorEl = document.getElementById("service-booking-error");
  const dateInput = document.getElementById("service-requested-date");
  const addonsWrapper = document.getElementById("service-addons-wrapper");
  const addonsContainer = document.getElementById("service-addons-container");

  if (titleEl) titleEl.textContent = title;
  if (descEl) descEl.textContent = description;
  formEl.reset();
  const submitBtn = document.getElementById("service-submit-btn");
  const submitLabel = submitBtn.querySelector("span");
  const defaultLabel = submitBtn.dataset.defaultLabel ||= submitLabel.textContent;
  submitBtn.disabled = true;
  submitLabel.textContent = defaultLabel;
  if (confirmationView) confirmationView.style.display = "none";
  if (errorEl) { errorEl.textContent = ""; errorEl.style.display = "none"; }

  // Resolve service mapping
  const normalizedKey = title.toLowerCase().trim();
  const matchedService = CANONICAL_SERVICES_MAP[normalizedKey] || {
    id: "gel_extensions",
    name: title,
    price: "From ₹999",
    isCustomQuote: false,
  };

  if (priceValEl) priceValEl.textContent = matchedService.price;

  quoteIntro.hidden = !matchedService.isCustomQuote;
  quoteLink.href = CHECKOUT_CONFIG.getServiceBookingUrl(title);
  formEl.style.display = matchedService.isCustomQuote ? "none" : "flex";
  quoteContinue.onclick = () => {
    quoteIntro.hidden = true;
    formEl.style.display = "flex";
    document.getElementById("service-customer-name").focus();
  };

  const scheduleNote = document.getElementById("service-schedule-note");
  const slotsContainer = document.getElementById("service-slot-pills");
  dateInput.value = "";
  dateInput.disabled = true;
  dateInput.oninput = null;
  dateInput.setCustomValidity("");
  slotsContainer.replaceChildren();
  scheduleNote.textContent = "Loading Delhi appointment windows…";

  // Clear addons immediately while live database add-ons load
  if (addonsWrapper && addonsContainer) {
    addonsWrapper.style.display = "none";
    addonsContainer.innerHTML = "";
  }

  let activeSlot = "";

  // Handle appointment submission
  if (formEl) {
    formEl.onsubmit = async (e) => {
      e.preventDefault();
      if (!window.NailsApi || !isCurrent() || formEl.style.display === "none" || submitBtn.disabled || !activeSlot || !dateInput.reportValidity()) return;
      const name = document.getElementById("service-customer-name")?.value.trim();
      const rawPhone = document.getElementById("service-customer-phone")?.value.trim();
      const email = document.getElementById("service-customer-email")?.value.trim();
      const line1 = document.getElementById("service-addr-line1")?.value.trim();
      const landmark = document.getElementById("service-addr-landmark")?.value.trim();
      const city = document.getElementById("service-addr-city")?.value.trim() || "Delhi NCR";
      const pin = document.getElementById("service-addr-pin")?.value.trim();
      const reqDate = document.getElementById("service-requested-date")?.value;
      const notes = document.getElementById("service-customer-notes")?.value.trim();

      // Check selected addons (populated directly from live /api/services UUIDs)
      const selectedAddons = [];
      formEl.querySelectorAll('input[name="service_addon"]:checked').forEach((cb) => {
        if (cb.value) selectedAddons.push(cb.value);
      });

      const showBookingError = (msg) => {
        if (errorEl) {
          errorEl.textContent = msg;
          errorEl.style.display = "block";
        }
      };

      if (!name || !rawPhone || !line1 || !pin || !reqDate) {
        showBookingError("Please fill in all required fields (Name, Phone, Address, PIN, Date).");
        return;
      }

      if (name.length < 2) {
        showBookingError("Please enter your full name (at least 2 characters).");
        return;
      }

      const phoneDigits = rawPhone.replace(/\D/g, "");
      const tenDigitPhone = phoneDigits.length === 12 && phoneDigits.startsWith("91")
        ? phoneDigits.slice(2)
        : (phoneDigits.length === 11 && phoneDigits.startsWith("0") ? phoneDigits.slice(1) : phoneDigits);
      if (!/^[6-9]\d{9}$/.test(tenDigitPhone)) {
        showBookingError("Please provide a valid 10-digit Indian mobile number.");
        return;
      }
      const normalizedPhone = `+91${tenDigitPhone}`;

      if (line1.length < 5) {
        showBookingError("Please enter a complete street/flat address (at least 5 characters).");
        return;
      }

      if (!/^[1-9][0-9]{5}$/.test(pin)) {
        showBookingError("Please provide a valid 6-digit Indian PIN code.");
        return;
      }

      try {
        submitBtn.disabled = true;
        submitLabel.textContent = "Sending request…";
        if (errorEl) errorEl.style.display = "none";

        const bookingPayload = {
          serviceId: matchedService.id,
          service_id: matchedService.id,
          addonIds: selectedAddons,
          addon_ids: selectedAddons,
          customer: {
            name,
            phone: normalizedPhone,
            email: email || null,
          },
          serviceAddress: {
            address_line1: line1,
            landmark: landmark || null,
            city,
            state: "Delhi",
            postal_code: pin,
          },
          service_address: {
            address_line1: line1,
            landmark: landmark || null,
            city,
            state: "Delhi",
            postal_code: pin,
          },
          requestedDate: reqDate,
          requested_date: reqDate,
          requestedTimeSlot: activeSlot,
          requested_time_slot: activeSlot,
          customerNotes: notes || null,
          customer_notes: notes || null,
        };

        const result = await window.NailsApi.createBooking(bookingPayload);
        if (!isCurrent()) return;
        const bookingNum = result.booking?.bookingNumber || "NBD-BKG-REQUESTED";

        // Privacy-first booking submission analytics (strictly zero customer PII)
        if (window.NBD_Analytics) {
          window.NBD_Analytics.track("booking_submission", {
            bookingNumber: bookingNum,
            serviceId: matchedService.id,
            serviceTitle: title,
            requestedDate: reqDate,
            requestedTimeSlot: activeSlot,
            addonCount: selectedAddons.length,
          });
        }

        formEl.style.display = "none";
        if (confirmationView) {
          confirmationView.style.display = "flex";
          const bkgNumEl = document.getElementById("service-confirmation-booking-number");
          if (bkgNumEl) bkgNumEl.textContent = bookingNum;

          const waBtn = document.getElementById("service-confirmation-whatsapp-btn");
          if (waBtn) {
            const waText = encodeURIComponent(`Hi Divya! I have submitted appointment request *${bookingNum}* for *${title}* on ${reqDate} (${activeSlot}) in Delhi NCR. Please confirm your availability.`);
            waBtn.href = `https://wa.me/${CHECKOUT_CONFIG.whatsappNumber}?text=${waText}`;
          }

          const closeBtn = document.getElementById("service-confirmation-close-btn");
          if (closeBtn) closeBtn.onclick = closeAllModals;
        }
      } catch (err) {
        if (!isCurrent()) return;
        let msg = err.message || "We're having trouble connecting. Please try again or contact Divya on WhatsApp.";
        if (msg.includes("<") || msg.toLowerCase().startsWith("cannot ")) {
          msg = "We're having trouble connecting. Please try again or contact Divya on WhatsApp.";
        }
        showBookingError(msg);
      } finally {
        if (view === serviceBookingView) {
          submitBtn.disabled = false;
          submitLabel.textContent = defaultLabel;
        }
      }
    };
  }

  // Open modal immediately without blocking on background API calls
  modal.setAttribute("aria-hidden", "false");
  modal.classList.add("is-open");
  document.body.style.overflow = "hidden";
  modal.querySelector(".modal-card").scrollTop = 0;
  focusModalClose(modal);

  // Populate live service add-ons from backend catalog so UUIDs always match production DB
  getLiveServiceCatalog().then((catalog) => {
    if (!isCurrent()) return;
    if (!catalog) {
      scheduleNote.textContent = "Appointment windows could not be loaded. Reopen to try again or contact Divya on WhatsApp.";
      return;
    }
    const { schedule, services } = catalog;
    const openOn = (value) => schedule.openWeekdays.includes(new Date(value + "T00:00:00Z").getUTCDay());
    const firstOpen = new Date(schedule.earliestDate + "T00:00:00Z");
    while (!schedule.openWeekdays.includes(firstOpen.getUTCDay())) firstOpen.setUTCDate(firstOpen.getUTCDate() + 1);
    dateInput.min = schedule.earliestDate;
    dateInput.max = schedule.latestDate;
    dateInput.value = firstOpen.toISOString().slice(0, 10);
    dateInput.disabled = false;
    dateInput.oninput = () => {
      dateInput.setCustomValidity(dateInput.value && !openOn(dateInput.value)
        ? "The studio is closed on Mondays. Please choose Tuesday through Sunday." : "");
      if (dateInput.validity.customError) dateInput.reportValidity();
    };
    scheduleNote.textContent = "Choose a preferred window. Divya will confirm the exact appointment time.";
    const buttons = schedule.requestWindows.map((slot) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "slot-pill";
      button.dataset.slot = slot;
      button.textContent = slot.replace(" - ", "–");
      button.onclick = () => {
        activeSlot = slot;
        buttons.forEach((item) => {
          const selected = item === button;
          item.classList.toggle("is-active", selected);
          item.setAttribute("aria-pressed", String(selected));
        });
      };
      return button;
    });
    slotsContainer.replaceChildren(...buttons);
    buttons[0].click();
    submitBtn.disabled = false;

    const liveSvc = services.find((s) => s.id === matchedService.id);
    if (liveSvc && priceValEl && liveSvc.pricingDisplay && !matchedService.isCustomQuote) {
      priceValEl.textContent = liveSvc.pricingDisplay;
    }
    const addons = liveSvc && Array.isArray(liveSvc.addons) ? liveSvc.addons : [];
    if (addons.length > 0) {
      addonsWrapper.style.display = "block";
      addonsContainer.innerHTML = addons
        .map(
          (addon) => `
        <label class="addon-checkbox-card">
          <div class="addon-checkbox-left">
            <input type="checkbox" name="service_addon" value="${escapeBookingHtml(addon.id)}" />
            <span>${escapeBookingHtml(addon.name)}</span>
          </div>
          <span class="addon-checkbox-price">${escapeBookingHtml(addon.priceDisplay || "Custom Quote")}</span>
        </label>
      `
        )
        .join("");
    } else {
      addonsWrapper.style.display = "none";
      addonsContainer.innerHTML = "";
    }
  });

  // Pre-fill customer details only when an authenticated client session is active
  if (window.NailsApi && window.NailsAuth && typeof window.NailsAuth.isAuthenticated === "function" && window.NailsAuth.isAuthenticated()) {
    (async () => {
      try {
        const userRes = await window.NailsApi.getCurrentUser().catch(() => null);
        if (isCurrent() && userRes && userRes.user) {
          const u = userRes.user;
          const nameInput = document.getElementById("service-customer-name");
          const phoneInput = document.getElementById("service-customer-phone");
          const emailInput = document.getElementById("service-customer-email");
          if (nameInput && !nameInput.value) {
            const rawName = (u.profile && u.profile.full_name) || "";
            const isSynthetic = !rawName || rawName.trim().toLowerCase() === "customer" || rawName.trim().toLowerCase() === "bespoke client";
            nameInput.value = isSynthetic ? "" : rawName.trim();
          }
          if (phoneInput && !phoneInput.value) phoneInput.value = (u.phone || "").replace(/^\+91/, "");
          if (emailInput && !emailInput.value) emailInput.value = u.email || "";

          const addrRes = await window.NailsApi.getCustomerAddresses().catch(() => null);
          if (isCurrent() && addrRes && addrRes.addresses && addrRes.addresses.length) {
            const srvAddr = addrRes.addresses.find((a) => a.isDefaultService || a.is_default_service) || addrRes.addresses[0];
            if (srvAddr) {
              const l1 = document.getElementById("service-addr-line1");
              const lm = document.getElementById("service-addr-landmark");
              const city = document.getElementById("service-addr-city");
              const pin = document.getElementById("service-addr-pin");
              if (l1 && !l1.value) l1.value = srvAddr.addressLine1 || srvAddr.address_line1 || "";
              if (lm && !lm.value) lm.value = srvAddr.landmark || "";
              if (city && !city.value) city.value = srvAddr.city || "Delhi NCR";
              if (pin && !pin.value) pin.value = srvAddr.postalCode || srvAddr.postal_code || "";
            }
          }
        }
      } catch {}
    })();
  }
}

// ---------------------------------------------------------------------------
// 08C. COMMERCE CART DRAWER MANAGEMENT
// ---------------------------------------------------------------------------

const inFlightCartItemIds = new Set();

function lockCartCardControls(cardEl, locked) {
  if (!cardEl) return;
  cardEl.style.opacity = locked ? "0.6" : "";
  cardEl.querySelectorAll("button").forEach((b) => {
    b.disabled = locked;
  });
}

let cartOpener;

async function openCartDrawer() {
  const overlay = document.getElementById("cart-drawer-overlay");
  if (!overlay) return;

  if (!overlay.classList.contains("is-open")) cartOpener = document.activeElement;
  overlay.setAttribute("aria-hidden", "false");
  overlay.classList.add("is-open");
  document.body.style.overflow = "hidden";
  focusModalClose(overlay);

  const receiptButton = document.getElementById("cart-check-receipt");
  if (receiptButton) receiptButton.style.display = currentCheckout() ? "inline-flex" : "none";
  await refreshCartView();
}

function closeCartDrawer() {
  const overlay = document.getElementById("cart-drawer-overlay");
  if (overlay?.classList.contains("is-open")) {
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    if (cartOpener?.getClientRects().length && !cartOpener.disabled) cartOpener.focus({ preventScroll: true });
    cartOpener = null;
  }
  document.body.style.overflow = document.querySelector(".modal-overlay.is-open, .divv-widget-modal.is-open") ? "hidden" : "";
}

async function refreshCartBadge() {
  if(evergreenMode()&&!window.NBD_SHOPPING_STARTED&&!window.NailsApi?.getCartSessionToken?.()&&!window.NailsApi?.getBuyerId?.())return;
  if (!window.NailsApi) return;
  try {
    const res = await window.NailsApi.getCart();
    const count = (res.items || []).reduce((acc, it) => acc + (it.quantity || 1), 0);
    const badges = document.querySelectorAll("#nav-cart-count, #cart-drawer-count, #mobile-cart-count");
    badges.forEach((b) => {
      b.textContent = count;
      b.style.display = count > 0 ? "inline-block" : "none";
    });
  } catch {}
}

async function refreshCartView() {
  if (!window.NailsApi) return;
  const itemsContainer = document.getElementById("cart-drawer-items");
  const footer = document.getElementById("cart-drawer-footer");
  const emptyState = document.getElementById("cart-empty-state");

  try {
    const res = await window.NailsApi.getCart();
    const items = res.items || [];
    const totals = res.totals || {};

    refreshCartBadge();

    if (items.length === 0) {
      if (emptyState) emptyState.style.display = "flex";
      if (footer) footer.style.display = "none";
      if (itemsContainer) itemsContainer.innerHTML = "";
      if (itemsContainer && emptyState) itemsContainer.appendChild(emptyState);
      return;
    }

    if (emptyState) emptyState.style.display = "none";
    if (footer) footer.style.display = "flex";

    // Update totals
    const subtotalEl = document.getElementById("cart-subtotal-val");
    const discountRow = document.getElementById("cart-discount-row");
    const discountVal = document.getElementById("cart-discount-val");
    const totalEl = document.getElementById("cart-total-val");

    if (subtotalEl) subtotalEl.textContent = `₹${totals.subtotal || 0}`;
    if (totals.discountAmount > 0) {
      if (discountRow) discountRow.style.display = "flex";
      if (discountVal) discountVal.textContent = `-₹${totals.discountAmount}`;
    } else {
      if (discountRow) discountRow.style.display = "none";
    }
    if (totalEl) totalEl.textContent = `₹${totals.totalAmount || 0}`;

    // Render items list
    if (itemsContainer) {
      itemsContainer.innerHTML = items.map((it) => {
        const specParts = [it.shape, it.length, `Size ${it.sizingPreset}`];
        if (it.sizingPreset === "Custom" && it.customMeasurements) {
          const m = it.customMeasurements;
          specParts.push(`Custom (${m.thumb || 0}/${m.index || 0}/${m.middle || 0}/${m.ring || 0}/${m.pinky || 0}mm)`);
        }

        return `
          <div class="cart-item-card" data-item-id="${it.id}">
            <img src="${it.heroImageUrl || "assets/optimized/brand-mark-192.webp"}" alt="${escapeHtml(it.productName)}" class="cart-item-img" onerror="this.src='assets/optimized/brand-mark-192.webp'" />
            <div class="cart-item-details">
              <h4 class="cart-item-title">${escapeHtml(it.productName)}</h4>
              <span class="cart-item-spec">${escapeHtml(specParts.join(" • "))}</span>
              <div class="cart-item-price-row">
                <span class="cart-item-price">₹${it.unitPrice}</span>
                ${it.isPromoApplied ? `<span class="cart-item-original">₹${it.basePrice}</span><span class="cart-item-promo-tag">${escapeHtml(it.promoName || "Offer")}</span>` : ""}
              </div>
            </div>
            <div class="cart-item-controls">
              <button type="button" class="cart-remove-btn" data-action="remove-item" data-id="${it.id}" aria-label="Remove item">&times;</button>
              <div class="qty-stepper">
                <button type="button" class="qty-btn" data-action="qty-minus" data-id="${it.id}" data-qty="${it.quantity}">-</button>
                <span class="qty-val">${it.quantity}</span>
                <button type="button" class="qty-btn" data-action="qty-plus" data-id="${it.id}" data-qty="${it.quantity}">+</button>
              </div>
            </div>
          </div>
        `;
      }).join("");
      if (emptyState) itemsContainer.appendChild(emptyState);

      // Wire controls with rapid-click lock per item ID to prevent duplicate 404 requests
      itemsContainer.querySelectorAll('button[data-action="qty-minus"]').forEach((btn) => {
        btn.onclick = async () => {
          const id = btn.getAttribute("data-id");
          if (!id || inFlightCartItemIds.has(id)) return;
          inFlightCartItemIds.add(id);
          lockCartCardControls(btn.closest(".cart-item-card"), true);
          try {
            const currentQty = parseInt(btn.getAttribute("data-qty"), 10) || 1;
            if (currentQty <= 1) {
              await window.NailsApi.removeCartItem(id);
            } else {
              await window.NailsApi.updateCartItem(id, { quantity: currentQty - 1 });
            }
            await refreshCartView();
          } catch (err) {
            if (err && err.status === 404) {
              await refreshCartView();
            } else {
              console.warn("Could not update cart item quantity:", err && err.message ? err.message : err);
            }
          } finally {
            inFlightCartItemIds.delete(id);
            lockCartCardControls(btn.closest(".cart-item-card"), false);
          }
        };
      });

      itemsContainer.querySelectorAll('button[data-action="qty-plus"]').forEach((btn) => {
        btn.onclick = async () => {
          const id = btn.getAttribute("data-id");
          if (!id || inFlightCartItemIds.has(id)) return;
          const currentQty = parseInt(btn.getAttribute("data-qty"), 10) || 1;
          if (currentQty >= 20) return;
          inFlightCartItemIds.add(id);
          lockCartCardControls(btn.closest(".cart-item-card"), true);
          try {
            await window.NailsApi.updateCartItem(id, { quantity: currentQty + 1 });
            await refreshCartView();
          } catch (err) {
            console.warn("Could not increment cart item quantity:", err && err.message ? err.message : err);
          } finally {
            inFlightCartItemIds.delete(id);
            lockCartCardControls(btn.closest(".cart-item-card"), false);
          }
        };
      });

      itemsContainer.querySelectorAll('button[data-action="remove-item"]').forEach((btn) => {
        btn.onclick = async () => {
          const id = btn.getAttribute("data-id");
          if (!id || inFlightCartItemIds.has(id)) return;
          inFlightCartItemIds.add(id);
          lockCartCardControls(btn.closest(".cart-item-card"), true);
          try {
            await window.NailsApi.removeCartItem(id);
            await refreshCartView();
          } catch (err) {
            if (err && err.status === 404) {
              await refreshCartView();
            } else {
              console.warn("Could not remove cart item:", err && err.message ? err.message : err);
            }
          } finally {
            inFlightCartItemIds.delete(id);
            lockCartCardControls(btn.closest(".cart-item-card"), false);
          }
        };
      });
    }
  } catch (err) {
    console.warn("Could not refresh cart:", err);
  }
}

// ---------------------------------------------------------------------------
// 08D. CHECKOUT MODAL & ORDER CREATION
// ---------------------------------------------------------------------------

const CHECKOUT_PHONE_MESSAGE = "Enter a valid 10-digit Indian mobile number, with or without +91.";
const CHECKOUT_MOBILE_PATTERN = /^(?:(?:\+91|0091|91|0)[ \u00a0\u202f-]?)?[6-9](?:[ \u00a0\u202f-]?\d){9}$/;

function updateCheckoutPhoneValidity(input) {
  const invalid = Boolean(input.value && !CHECKOUT_MOBILE_PATTERN.test(input.value.trim()));
  input.setCustomValidity(invalid ? CHECKOUT_PHONE_MESSAGE : "");
  input.setAttribute("aria-invalid", String(invalid));
  const error = document.getElementById("checkout-phone-error");
  if (error) error.hidden = !invalid;
  return !invalid;
}

function initCheckoutPhoneValidation() {
  const input = document.getElementById("checkout-phone");
  if (!input) return;
  input.addEventListener("input", () => updateCheckoutPhoneValidity(input));
  input.addEventListener("change", () => updateCheckoutPhoneValidity(input));
}

const CHECKOUT_STORAGE_KEY = "nbd_pending_checkout";
let pendingCheckout;
try { pendingCheckout = JSON.parse(sessionStorage.getItem(CHECKOUT_STORAGE_KEY)); } catch {}
let checkoutSubmitting = null;
let checkoutView = 0;

function currentCheckout() {
  return pendingCheckout && pendingCheckout.buyer === window.NailsApi?.getBuyerId?.() ? pendingCheckout : null;
}

function saveCheckout(attempt) {
  pendingCheckout = attempt;
  try {
    if (attempt) sessionStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(attempt));
    else sessionStorage.removeItem(CHECKOUT_STORAGE_KEY);
  } catch {} // The in-memory attempt still covers retries while this tab is open.
}

function showCheckoutReceipt(result) {
  if (!result?.order?.id || !result.order.orderNumber) {
    throw new Error("Confirmation was interrupted. Check your previous checkout in your bag.");
  }
  const order = result.order;
  const number = document.getElementById("checkout-confirmation-order-number");
  if (number) number.textContent = order.orderNumber;
  document.getElementById("checkout-confirmation-status").textContent = order.orderStatus;
  document.getElementById("checkout-confirmation-payment").textContent = order.paymentStatus;
  const wa = document.getElementById("checkout-confirmation-whatsapp-btn");
  if (wa) {
    const text = `Hi Divya! I have placed order *${order.orderNumber}* for ₹${order.totalAmount} with delivery to ${order.shippingAddress?.city || "my address"}. Please verify my nail measurements and share studio UPI payment details.`;
    wa.href = `https://wa.me/${CHECKOUT_CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`;
  }
  document.getElementById("checkout-form-view").style.display = "none";
  document.getElementById("checkout-confirmation-view").style.display = "flex";
  saveCheckout(null);
  refreshCartBadge();
}

async function openCheckoutModal() {
  if (checkoutSubmitting) return;
  closeCartDrawer();
  const modal = document.getElementById("checkout-modal");
  if (!modal) return;
  if (!modal.classList.contains("is-open")) modalOpeners.set(modal, document.activeElement);

  const formView = document.getElementById("checkout-form-view");
  const confirmationView = document.getElementById("checkout-confirmation-view");
  const errorEl = document.getElementById("checkout-error-feedback");
  const itemsListEl = document.getElementById("checkout-summary-items-list");
  const subtotalEl = document.getElementById("checkout-subtotal-val");
  const discountLine = document.getElementById("checkout-discount-line");
  const discountVal = document.getElementById("checkout-discount-val");
  const totalEl = document.getElementById("checkout-total-val");

  if (formView) formView.style.display = "block";
  if (confirmationView) confirmationView.style.display = "none";
  if (errorEl) { errorEl.textContent = ""; errorEl.style.display = "none"; }

  const api = window.NailsApi;
  const buyer = api.getBuyerId();
  const view = ++checkoutView;
  const isCurrent = () => view === checkoutView && buyer === api.getBuyerId();
  const showModal = () => {
    modal.setAttribute("aria-hidden", "false");
    modal.classList.add("is-open");
    document.body.style.overflow = "hidden";
    focusModalClose(modal);
  };
  let attempt = currentCheckout();
  if (attempt) {
    try {
      const receipt = await api.createOrder({
        cart_id: attempt.cartId, idempotency_key: attempt.key, retry_only: true,
      }, attempt);
      if (!isCurrent()) return;
      showCheckoutReceipt(receipt);
      showModal();
      return;
    } catch (err) {
      if (!isCurrent()) return;
      if (err.code !== "CHECKOUT_ATTEMPT_NOT_FOUND") {
        if (err.code === "FORBIDDEN_ORDER_ACCESS") saveCheckout(null);
        alert(err.message || "Could not confirm your checkout. Please check again from your bag.");
        await openCartDrawer();
        return;
      }
    }
  }
  let cartData;
  try {
    cartData = await api.getCart();
  } catch (err) {
    if (isCurrent()) alert(err.message || "Could not load your bag. Please try again.");
    return;
  }
  if (!isCurrent()) return;
  if (attempt && attempt.cartId !== cartData.cart.id) {
    saveCheckout(null);
    attempt = null;
  }
  const items = cartData.items || [];
  if (items.length === 0) {
    alert("Your bag is empty. Please add a handcrafted press-on set before checking out.");
    openCartDrawer();
    return;
  }

  const totals = cartData.totals || {};

  // Track checkout initiation analytics
  if (window.NBD_Analytics) {
    window.NBD_Analytics.track("checkout_start", {
      itemCount: items.length,
      subtotalAmount: totals.subtotal || 0,
      totalAmount: totals.totalAmount || 0,
    });
  }

  // Render items snippet
  if (itemsListEl) {
    itemsListEl.innerHTML = items.map((it) => `
      <div class="checkout-summary-item" style="padding: 0.25rem 0;">
        <span>${escapeHtml(it.productName)} (${escapeHtml(it.shape)}, ${escapeHtml(it.length)}, Size ${escapeHtml(it.sizingPreset)}) × ${it.quantity}</span>
        <strong>₹${it.itemTotal}</strong>
      </div>
    `).join("");
  }

  if (subtotalEl) subtotalEl.textContent = `₹${totals.subtotal || 0}`;
  if (totals.discountAmount > 0) {
    if (discountLine) discountLine.style.display = "flex";
    if (discountVal) discountVal.textContent = `-₹${totals.discountAmount}`;
  } else {
    if (discountLine) discountLine.style.display = "none";
  }
  if (totalEl) totalEl.textContent = `₹${totals.totalAmount || 0}`;

  // Pre-fill customer details from authentication / addresses
  try {
    if (buyer) {
      const context = { buyer, sessionToken: null };
      const userRes = await api.getCurrentUser(context).catch(() => null);
      if (!isCurrent()) return;
      if (userRes && userRes.user) {
        const u = userRes.user;
        const nameInput = document.getElementById("checkout-name");
        const phoneInput = document.getElementById("checkout-phone");
        const emailInput = document.getElementById("checkout-email");
        if (nameInput && !nameInput.value) {
          const rawName = (u.profile && u.profile.full_name) || "";
          const isSynthetic = !rawName || rawName.trim().toLowerCase() === "customer" || rawName.trim().toLowerCase() === "bespoke client";
          nameInput.value = isSynthetic ? "" : rawName.trim();
        }
        if (phoneInput && !phoneInput.value) phoneInput.value = (u.phone || "").replace(/^\+91/, "");
        if (emailInput && !emailInput.value) emailInput.value = u.email || "";

        const addrRes = await api.getCustomerAddresses(context).catch(() => null);
        if (!isCurrent()) return;
        if (addrRes && addrRes.addresses && addrRes.addresses.length) {
          const shipAddr = addrRes.addresses.find((a) => a.isDefaultShipping || a.is_default_shipping) || addrRes.addresses[0];
          if (shipAddr) {
            const l1 = document.getElementById("checkout-addr-line1");
            const l2 = document.getElementById("checkout-addr-line2");
            const city = document.getElementById("checkout-addr-city");
            const state = document.getElementById("checkout-addr-state");
            const pin = document.getElementById("checkout-addr-pin");
            if (l1 && !l1.value) l1.value = shipAddr.addressLine1 || shipAddr.address_line1 || "";
            if (l2 && !l2.value) l2.value = shipAddr.addressLine2 || shipAddr.address_line2 || shipAddr.landmark || "";
            if (city && !city.value) city.value = shipAddr.city || "";
            if (state && !state.value) state.value = shipAddr.state || "";
            if (pin && !pin.value) pin.value = shipAddr.postalCode || shipAddr.postal_code || "";
          }
        }
      }
    }
  } catch {}

  if (!isCurrent()) return;
  let confirmed = false;
  // Handle order submission
  const checkoutForm = document.getElementById("checkout-order-form");
  if (checkoutForm) {
    const phoneInput = document.getElementById("checkout-phone");
    updateCheckoutPhoneValidity(phoneInput);
    checkoutForm.onsubmit = async (e) => {
      e.preventDefault();
      if (!isCurrent() || confirmed || checkoutSubmitting) return;
      const placeBtn = document.getElementById("checkout-place-order-btn");
      const name = document.getElementById("checkout-name")?.value.trim();
      const phone = phoneInput.value.trim();
      const email = document.getElementById("checkout-email")?.value.trim();
      const line1 = document.getElementById("checkout-addr-line1")?.value.trim();
      const line2 = document.getElementById("checkout-addr-line2")?.value.trim();
      const city = document.getElementById("checkout-addr-city")?.value.trim();
      const state = document.getElementById("checkout-addr-state")?.value.trim();
      const pin = document.getElementById("checkout-addr-pin")?.value.trim();
      const notes = document.getElementById("checkout-notes")?.value.trim();

      if (!name || !phone || !line1 || !city || !state || !pin) {
        if (errorEl) {
          errorEl.textContent = "Please fill in all required customer and delivery address fields.";
          errorEl.style.display = "block";
        }
        return;
      }

      if (!updateCheckoutPhoneValidity(phoneInput)) {
        phoneInput.reportValidity();
        return;
      }

      if (!/^[1-9][0-9]{5}$/.test(pin)) {
        if (errorEl) {
          errorEl.textContent = "Please enter a valid 6-digit Indian PIN code.";
          errorEl.style.display = "block";
        }
        return;
      }

      const submission = Symbol();
      checkoutSubmitting = submission;
      try {
        if (placeBtn) placeBtn.disabled = true;
        if (errorEl) errorEl.style.display = "none";

        if (!attempt) {
          attempt = {
            key: crypto.randomUUID(), cartId: cartData.cart.id, buyer,
            sessionToken: buyer ? null : cartData.cart.sessionToken,
          };
          saveCheckout(attempt);
        }
        const orderPayload = {
          cart_id: attempt.cartId,
          idempotency_key: attempt.key,
          customer: {
            name,
            phone,
            email: email || null,
          },
          shipping_address: {
            recipient_name: name,
            phone,
            address_line1: line1,
            address_line2: line2 || null,
            city,
            state,
            postal_code: pin,
          },
          customer_notes: notes || null,
        };

        const result = await api.createOrder(orderPayload, attempt);
        if (!isCurrent()) return;
        showCheckoutReceipt(result);
        confirmed = true;
        if (window.NBD_Analytics && !result.isDuplicate) {
          window.NBD_Analytics.track("order_submission", {
            orderNumber: result.order.orderNumber,
            totalAmount: result.order.totalAmount,
            itemCount: result.items?.length || items.length,
            hasDiscount: (totals.discountAmount || 0) > 0,
          });
        }
      } catch (err) {
        if (!isCurrent()) return;
        if (errorEl) {
          let msg = err.message || "Could not send the order request. Please try again.";
          if (msg.includes("<") || msg.toLowerCase().startsWith("cannot ")) {
            msg = "We're having trouble connecting. Please try again or contact Divya on WhatsApp.";
          }
          errorEl.textContent = msg;
          errorEl.style.display = "block";
        }
      } finally {
        if (checkoutSubmitting === submission) {
          checkoutSubmitting = null;
          if (placeBtn) placeBtn.disabled = false;
        }
      }
    };
  }

  showModal();
}

function focusModalClose(modal) {
  const focus = () => {
    if (modal.classList.contains("is-open") && !modal.contains(document.activeElement)) {
      modal.querySelector(".modal-close, .cart-drawer-close")?.focus({ preventScroll: true });
    }
  };
  requestAnimationFrame(() => requestAnimationFrame(focus));
  // Visibility can still be transitioning after the first paint.
  setTimeout(focus, 300);
}

function closeAllModals() {
  const productWasOpen = document.getElementById("product-modal")?.classList.contains("is-open");
  const openDialog = document.querySelector("#checkout-modal.is-open, #service-modal.is-open");
  const opener = productWasOpen ? productOpener : modalOpeners.get(openDialog);
  checkoutView++;
  document.querySelectorAll(".modal-overlay").forEach((modal) => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  });
  closeCartDrawer();
  document.body.style.overflow = "";
  if (opener?.getClientRects().length) opener.focus({ preventScroll: true });
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// ---------------------------------------------------------------------------
// 09. VIEWPORT REVEAL ANIMATIONS (`IntersectionObserver`)
// ---------------------------------------------------------------------------
function initScrollAnimations() {
  const elements = document.querySelectorAll(".fade-up, .studio-home .studio-section-intro, .studio-home .studio-care-layout, .studio-home .studio-custom-layout, .studio-home .studio-offer-layout");
  if (!elements.length) return;

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
              entry.target.animate([{ opacity: .7, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }],
                { duration: 650, easing: "cubic-bezier(.16,1,.3,1)" });
            }
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );

    elements.forEach((el) => observer.observe(el));
  } else {
    elements.forEach((el) => el.classList.add("is-visible"));
  }
}

// ---------------------------------------------------------------------------
// 10. WHY CHOOSE OUR SERVICE - FAQ ACCORDION (`#trust-faq-card`)
// ---------------------------------------------------------------------------
function initTrustFaq() {
  const faqCard = document.getElementById("trust-faq-card");
  const faqTrigger = document.getElementById("trust-faq-trigger");
  const faqAccordion = document.getElementById("trust-faq-accordion");
  if (!faqCard || !faqTrigger || !faqAccordion) return;

  const indicatorText = faqTrigger.querySelector(".indicator-text");
  let isExpanded = false;
  let expandTimeout = null;

  const updateCardMaxHeight = () => {
    if (!isExpanded) return;
    if (faqAccordion.style.maxHeight === "none") return;
    faqAccordion.style.maxHeight = faqAccordion.scrollHeight + "px";
  };

  const toggleCard = (open) => {
    const targetState = open !== undefined ? open : !isExpanded;
    if (targetState === isExpanded) return;

    isExpanded = targetState;
    faqTrigger.setAttribute("aria-expanded", isExpanded ? "true" : "false");
    faqAccordion.setAttribute("aria-hidden", isExpanded ? "false" : "true");
    faqCard.classList.toggle("is-expanded", isExpanded);

    if (indicatorText) {
      indicatorText.textContent = isExpanded ? "Close Questions" : "Explore Questions";
    }

    if (expandTimeout) clearTimeout(expandTimeout);

    if (isExpanded) {
      faqAccordion.style.maxHeight = faqAccordion.scrollHeight + "px";
      expandTimeout = setTimeout(() => {
        if (isExpanded) {
          faqAccordion.style.maxHeight = "none";
        }
      }, 580);
    } else {
      if (faqAccordion.style.maxHeight === "none") {
        faqAccordion.style.maxHeight = faqAccordion.scrollHeight + "px";
        // Force reflow before collapsing
        faqAccordion.offsetHeight;
      }
      requestAnimationFrame(() => {
        faqAccordion.style.maxHeight = "0px";
      });
    }
  };

  faqTrigger.addEventListener("click", () => {
    toggleCard();
  });

  faqTrigger.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleCard();
    }
  });

  // Exclusive Accordion Logic for Inner Questions
  const faqItems = faqCard.querySelectorAll(".faq-item");
  faqItems.forEach((item) => {
    const btn = item.querySelector(".faq-item-button");
    const answer = item.querySelector(".faq-item-answer");
    if (!btn || !answer) return;

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isActive = item.classList.contains("is-active");

      // Close all other currently active questions (exclusive accordion)
      faqItems.forEach((otherItem) => {
        if (otherItem !== item && otherItem.classList.contains("is-active")) {
          const otherBtn = otherItem.querySelector(".faq-item-button");
          const otherAnswer = otherItem.querySelector(".faq-item-answer");
          otherItem.classList.remove("is-active");
          if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
          if (otherAnswer) {
            otherAnswer.style.maxHeight = otherAnswer.scrollHeight + "px";
            otherAnswer.offsetHeight; // reflow
            requestAnimationFrame(() => {
              otherAnswer.style.maxHeight = "0px";
            });
          }
        }
      });

      // Toggle current question
      if (isActive) {
        item.classList.remove("is-active");
        btn.setAttribute("aria-expanded", "false");
        answer.style.maxHeight = answer.scrollHeight + "px";
        answer.offsetHeight; // reflow
        requestAnimationFrame(() => {
          answer.style.maxHeight = "0px";
          if (faqAccordion.style.maxHeight !== "none") updateCardMaxHeight();
        });
      } else {
        item.classList.add("is-active");
        btn.setAttribute("aria-expanded", "true");
        answer.style.maxHeight = answer.scrollHeight + "px";
        if (faqAccordion.style.maxHeight !== "none") {
          setTimeout(updateCardMaxHeight, 20);
        }
      }
    });
  });

  window.addEventListener("resize", () => {
    if (isExpanded && faqAccordion.style.maxHeight !== "none") {
      updateCardMaxHeight();
    }
  }, { passive: true });
}

// ---------------------------------------------------------------------------
// 10B. THE MOMENT EDIT — CLIENT STORY CAROUSEL (`#moment-carousel`)
// ---------------------------------------------------------------------------
// Native scroll-snap does the swiping; this only wires the minimal controls and
// keeps them in sync. Slides are authored in index.html — add one <article
// class="moment-slide"> and everything below adapts on its own.
function initMomentCarousel() {
  const carousel = document.getElementById("moment-carousel");
  const track = document.getElementById("moment-track");
  const dotsWrap = document.getElementById("moment-dots");
  if (!carousel || !track) return;

  const slides = Array.from(track.querySelectorAll(".moment-slide"));
  if (slides.length < 2) return; // a single story needs no controls or peek

  carousel.classList.add("is-multi");

  const prevBtn = carousel.querySelector(".moment-prev");
  const nextBtn = carousel.querySelector(".moment-next");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const stepSize = () => slides[1].offsetLeft - slides[0].offsetLeft || track.clientWidth;
  const currentIndex = () =>
    Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / stepSize())));

  const goTo = (index) => {
    const target = Math.max(0, Math.min(slides.length - 1, index));
    track.scrollTo({
      left: slides[target].offsetLeft - slides[0].offsetLeft,
      behavior: reduceMotion ? "auto" : "smooth"
    });
  };

  const dots = slides.map((slide, i) => {
    const title = slide.querySelector("h3");
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "moment-dot";
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-label", title ? title.textContent.trim() : "Story " + (i + 1));
    dot.addEventListener("click", () => goTo(i));
    if (dotsWrap) dotsWrap.appendChild(dot);
    return dot;
  });

  const sync = () => {
    const i = currentIndex();
    dots.forEach((dot, n) => {
      dot.classList.toggle("is-active", n === i);
      dot.setAttribute("aria-selected", n === i ? "true" : "false");
    });
    if (prevBtn) prevBtn.disabled = i === 0;
    if (nextBtn) nextBtn.disabled = i === slides.length - 1;
  };

  let ticking = false;
  track.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      sync();
      ticking = false;
    });
  }, { passive: true });

  window.addEventListener("resize", sync, { passive: true });
  if (prevBtn) prevBtn.addEventListener("click", () => goTo(currentIndex() - 1));
  if (nextBtn) nextBtn.addEventListener("click", () => goTo(currentIndex() + 1));

  sync();
}

// ---------------------------------------------------------------------------
// 11. DIVV — THE OFFICIAL AI NAIL STYLIST (FLAGSHIP LUXURY WIDGET)
// ---------------------------------------------------------------------------
function initDivvStylist() {
  const triggerBtn = document.getElementById("divv-floating-trigger");
  const modal = document.getElementById("divv-widget-modal");
  const overlay = document.getElementById("divv-widget-overlay");
  const closeBtn = document.getElementById("divv-close-btn");
  const resetBtn = document.getElementById("divv-reset-btn");
  const bodyEl = document.getElementById("divv-widget-body");
  const formEl = document.getElementById("divv-input-form");
  const inputEl = document.getElementById("divv-input-field");
  const triggers = [triggerBtn, document.getElementById("mobile-divv-trigger")].filter(Boolean);
  const unreadBadges = [document.getElementById("divv-unread-badge"), document.getElementById("mobile-divv-unread-badge")].filter(Boolean);
  const updateUnread = () => unreadBadges.forEach((badge) => {
    badge.textContent = unreadCount;
    badge.style.display = unreadCount ? "grid" : "none";
  });
  const sendBtn = document.getElementById("divv-send-btn");
  const liveStatus = document.getElementById("divv-live-status");
  const bannerEl = document.getElementById("divv-product-banner");
  const bannerText = document.getElementById("divv-banner-text");
  const bannerClear = document.getElementById("divv-banner-clear");

  if (!triggerBtn || !modal || !bodyEl || !formEl) return;

  let isOpen = false;
  let activeRequest = null;
  let returnFocus = null;
  let unreadCount = 0;
  let sessionHistory = [];
  let shoppingTranscript;

  // Load session from storage if present
  try {
    const saved = sessionStorage.getItem("DIVV_SESSION_HISTORY");
    const history = saved ? JSON.parse(saved) : [];
    if (Array.isArray(history)) sessionHistory = history.filter((turn) => turn && typeof turn.content === "string");
  } catch (e) {
    console.warn("Could not load Divv session history:", e);
  }

  const saveSession = () => {
    try {
      sessionStorage.setItem("DIVV_SESSION_HISTORY", JSON.stringify(sessionHistory));
    } catch (e) {}
  };

  const getTimestamp = () => {
    const now = new Date();
    return now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const formatDivvMarkdown = (text) => {
    if (!text) return "";

    // 1. Strict HTML Entity Escaping (Prevents XSS / script injection)
    let safe = String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

    // 2. Inline Code: `code`
    safe = safe.replace(/`([^`\n]+)`/g, "<code>$1</code>");

    // 3. Bold: **text** or __text__
    safe = safe.replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>");
    safe = safe.replace(/__([^_]+?)__/g, "<strong>$1</strong>");

    // 4. Italic: *text* or _text_ (excluding previously processed <strong> tags)
    safe = safe.replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, "$1<em>$2</em>");
    safe = safe.replace(/(^|[^_])_([^_ \n]+?)_(?!_)/g, "$1<em>$2</em>");

    // 5. Line-by-line formatting for lists and breaks
    const lines = safe.split("\n");
    const formattedLines = lines.map((line) => {
      const trimmed = line.trim();
      // Bullet list: * item or - item or • item
      const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
      if (bulletMatch) {
        return `• ${bulletMatch[1]}`;
      }
      // Numbered list: 1. item
      const numMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
      if (numMatch) {
        return `${numMatch[1]}. ${numMatch[2]}`;
      }
      return line;
    });

    // 6. Paragraphs and line breaks
    return formattedLines
      .join("\n")
      .replace(/\n\n+/g, "<br><br>")
      .replace(/\n/g, "<br>");
  };

  const updateProductBanner = () => {
    if (window.DivvCurrentProductContext && bannerEl && bannerText) {
      bannerText.textContent = `Discussing ${window.DivvCurrentProductContext.replace(/ \[SKU:[^\]]+\]/, "")}`;
      bannerEl.style.display = "flex";
    } else if (bannerEl) {
      bannerEl.style.display = "none";
    }
  };
  window.updateDivvProductBanner = updateProductBanner;

  if (bannerClear) {
    bannerClear.addEventListener("click", () => {
      window.DivvCurrentProductContext = null;
      updateProductBanner();
    });
  }

  const fitMobileViewport = () => {
    const viewport = window.visualViewport;
    if (!isOpen || !viewport || Math.abs(viewport.scale - 1) > .01 ||
        viewport.height >= document.documentElement.clientHeight - 1 ||
        !matchMedia("(max-width: 560px)").matches) {
      modal.style.removeProperty("--divv-viewport-height");
      modal.style.removeProperty("--divv-viewport-top");
      return;
    }
    modal.style.setProperty("--divv-viewport-height", `${viewport.height}px`);
    modal.style.setProperty("--divv-viewport-top", `${Math.max(0, viewport.offsetTop)}px`);
  };

  const openDivv = (event) => {
    if (isOpen) return;
    const source = event?.currentTarget;
    const productModal = document.getElementById("product-modal");
    const fromProduct = productModal?.contains(source);
    returnFocus = source?.closest("#nav-links") ? document.querySelector(".nav-toggle") : source || triggers.find((button) => button.getClientRects().length) || triggerBtn;
    if (!fromProduct) closeAllModals();

    isOpen = true;
    modal.classList.add("is-open");
    overlay.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    triggers.forEach((button) => button.setAttribute("aria-expanded", "true"));
    document.body.style.overflow = "hidden";
    fitMobileViewport();

    unreadCount = 0;
    updateUnread();
    updateProductBanner();
    if (sessionHistory.length === 0) {
      renderWelcomeScreen();
    } else {
      renderMessages();
      if (activeRequest) showTyping();
      if (shoppingTranscript?.turns === sessionHistory.length) bodyEl.scrollTop = shoppingTranscript.scrollTop;
      shoppingTranscript = null;
    }
    closeBtn.focus({ preventScroll: true });
  };

  const closeDivv = () => {
    isOpen = false;
    if (returnFocus?.getClientRects().length) returnFocus.focus({ preventScroll: true });
    modal.classList.remove("is-open");
    overlay.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    triggers.forEach((button) => button.setAttribute("aria-expanded", "false"));
    if (!document.querySelector(".modal-overlay.is-open")) document.body.style.overflow = "";
    fitMobileViewport();
  };

  triggers.forEach((button) => button.addEventListener("click", openDivv));
  document.getElementById("product-return-divv")?.addEventListener("click", () => {
    closeAllModals();
    openDivv();
  });
  document.getElementById("shop-divv-help")?.addEventListener("click", openDivv);
  document.querySelectorAll('a[href="#divv"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      openDivv(event);
    });
  });
  closeBtn.addEventListener("click", () => closeDivv());
  overlay?.addEventListener("click", () => closeDivv());
  window.visualViewport?.addEventListener("resize", fitMobileViewport);
  window.visualViewport?.addEventListener("scroll", fitMobileViewport);
  window.addEventListener("resize", fitMobileViewport);

  modal.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      closeDivv();
    }
    if (event.key !== "Tab") return;
    const controls = [...modal.querySelectorAll("a[href], button:not(:disabled), input")].filter((element) => element.getClientRects().length);
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  resetBtn?.addEventListener("click", () => {
    activeRequest?.abort();
    activeRequest = null;
    sendBtn.disabled = false;
    sessionHistory = [];
    saveSession();
    window.DivvCurrentProductContext = null;
    updateProductBanner();
    renderWelcomeScreen();
    liveStatus.textContent = "New consultation started.";
  });

  const nailMoods = [
    { id: "minimal", label: "Minimal", terms: /\b(?:minimal(?:ist)?|understated)\b/i, matches: (product) => ["office", "work"].includes(product.category) },
    { id: "bridal", label: "Bridal", terms: /\b(?:bridal|wedding)\b/i, matches: (product) => product.category === "wedding" },
    { id: "soft-glam", label: "Soft glam", terms: /\bsoft glam\b/i, matches: (product) => /soft blush|champagne|pearl shimmer/i.test(product.description) },
    { id: "bold", label: "Bold", terms: /\b(?:bold|statement)\b/i, matches: (product) => product.category === "party" || /\b(?:bold|statement)\b/i.test(product.description) }
  ];
  const moodSwatch = (id) => `<span class="divv-swatch" data-mood="${id}" aria-hidden="true"></span>`;
  const preferenceFor = (turn) => {
    if (!turn || turn.role !== "user") return null;
    if (turn.mood) return nailMoods.find((mood) => mood.id === turn.mood);
    if (/\b(?:no|not|avoid|without|instead)\b/i.test(turn.content)) return null;
    const moods = nailMoods.filter((mood) => mood.terms.test(turn.content));
    return moods.length === 1 ? moods[0] : null;
  };

  const renderWelcomeScreen = () => {
    bodyEl.innerHTML = `
      <div class="divv-welcome-screen">
        <div class="divv-welcome-plate">
          <div class="divv-welcome-copy">
            <h3 class="divv-welcome-title">What feels like you?</h3>
            <p class="divv-welcome-text">I’m Divv. Tell me what you’re getting dressed for, or let’s start with shape, colour or fit.</p>
          </div>
          <img src="assets/studio/consultation-480.webp" width="480" height="860" alt="Lavender and pearl nail art from Divya’s lookbook">
        </div>
        <p class="divv-prompts-title">Start with a question</p>
        <div class="divv-prompt-list">
          <button type="button" class="divv-chip" data-chip="Help me choose a nail shape. Ask me one question about my routine to get started.">Help me choose a shape</button>
          <button type="button" class="divv-chip" data-chip="Help me find a design for my outfit. Ask what I’m wearing before suggesting a set.">Find a design for my outfit</button>
          <button type="button" class="divv-chip" data-chip="Walk me through measuring for press-on nails and choosing a size.">Help me find my press-on size</button>
        </div>
        <div class="divv-mood-picker">
          <h3>Pick a nail mood</h3>
          <div class="divv-mood-options">
            ${nailMoods.map(({ id, label }) => `
              <button type="button" class="divv-mood-option" data-divv-mood="${id}">
                ${moodSwatch(id)}${label}
              </button>`).join("")}
          </div>
        </div>
        <div class="divv-welcome-links">
          <a class="studio-text-link" href="#sizing-guide">Sizing guide</a>
          <a class="studio-text-link" href="#services">At-home menu</a>
        </div>
      </div>
    `;
    bodyEl.scrollTop = 0;
  };

  const products = [...document.querySelectorAll(".product-card[data-product-sku]")].map((card) => ({
    card,
    sku: card.dataset.productSku,
    title: card.querySelector("h3, h4").textContent.trim(),
    image: card.querySelector("img").getAttribute("src"),
    category: card.dataset.category,
    description: card.querySelector(".product-description")?.textContent.trim() || ""
  }));

  const getProductDetails = (product) => {
    const catalog = catalogPrices.get(product.sku);
    return {
      title: catalog?.name || product.title,
      description: catalog?.description?.trim() || product.description,
      category: catalog?.categoryId || product.category
    };
  };

  const serviceButtons = [...document.querySelectorAll(".service-card [data-action='service-book']")];
  const serviceNames = [
    ["Nail Extensions", /\b(?:bespoke gel extensions|nail extensions|soft gel extensions)\b/i],
    ["Natural Nail Overlay", /\b(?:natural nail overlay|structured gel overlay)\b/i],
    ["Power Polish / Shellac", /\b(?:power polish|shellac)\b/i],
    ["3D & Custom Nail Art", /\b(?:3D (?:chrome and |custom )?nail art|custom nail art)\b/i],
    ["Safe Extension Removal", /\b(?:extension removal|professional soak-off)\b/i]
  ];
  const linkArrow = '<svg class="studio-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 12h17m-6-6 6 6-6 6"/></svg>';

  const plainDivvText = (content) => content.replace(/\*\*|__|\x60/g, "");

  const matchingProducts = (content) => {
    const text = plainDivvText(content).toLowerCase();
    return products.map((product) => {
      const name = getProductDetails(product).title.toLowerCase();
      const position = text.indexOf(name);
      return { ...product, position: position < 0 ? text.indexOf(product.title.toLowerCase()) : position };
    }).filter((product) => product.position >= 0)
      .sort((first, second) => first.position - second.position)
      .slice(0, 4);
  };

  const catalogPriceText = (sku) => {
    const product = catalogPrices.get(sku);
    return product ? formatCatalogPrice(product.effectivePrice) : "Price unavailable";
  };

  const refreshRecommendationPrices = () => {
    const prices = bodyEl.querySelectorAll("[data-divv-price]");
    if (!prices.length) return;
    const ready=evergreenMode()?Promise.allSettled([...new Set([...prices].map(n=>n.dataset.divvPrice))].map(sku=>window.NBD_Commerce.verify(sku).then(p=>catalogPrices.set(sku,p)))):getCatalogPrices();
    ready.then(() => {
      prices.forEach((price) => {
        renderCatalogPrice(price, catalogPrices.get(price.dataset.divvPrice));
      });
    });
  };

  const renderDesignCard = (product, mood) => {
    const { sku, image } = product;
    const details = getProductDetails(product);
    const shortDescription = shortProductDescription(details.description);
    const matchesMood = mood?.matches(details);
    const price = catalogPrices.has(sku) ? catalogPriceText(sku) : "Checking price…";
    const name = escapeHtml(details.title);

    return `<a class="divv-design-link" href="${productPageUrl(sku, true)}" data-divv-product="${escapeHtml(sku)}" aria-label="View set &amp; sizes for ${name}">
      <img src="${escapeHtml(image)}" alt="" loading="lazy">
      <div class="divv-design-copy">
        ${matchesMood ? `<span class="divv-design-match">${moodSwatch(mood.id)}${mood.label} match</span>` : ""}
        <h4 class="divv-design-name">${name}</h4>
        <span class="divv-design-price" data-divv-price="${escapeHtml(sku)}">${price}</span>
        ${shortDescription ? `<p class="divv-design-description">${escapeHtml(shortDescription)}</p>` : ""}
        <span class="divv-design-action">View set &amp; sizes ${linkArrow}</span>
      </div>
    </a>`;
  };

  const renderRecommendations = (content, matches, mood) => {
    const services = serviceNames.filter(([, pattern]) => pattern.test(content)).slice(0, 2);
    if (!matches.length && !services.length) return "";
    return `<div class="divv-recommendations">
      ${matches.length ? `<h3 class="divv-recommendation-title">Divv’s picks</h3>
        <div class="divv-design-grid">${matches.map((product) => renderDesignCard(product, mood)).join("")}</div>` : ""}
      ${services.map(([title]) => `<a class="studio-text-link divv-service-link" href="#services" data-divv-service="${escapeHtml(title)}">View ${escapeHtml(title)} ${linkArrow}</a>`).join("")}
    </div>`;
  };

  const compactRecommendation = (content, matches) => {
    if (!matches.length || (content.length < 200 && !/₹\s*\d/.test(content))) return null;
    const prose = plainDivvText(content);
    const opening = prose.slice(0, matches[0].position).match(/^[^\n.!?]{12,150}[.!?](?=\s|$)/)?.[0].trim() || "";
    const question = prose.match(/(?:^|[.!\n])\s*([^.!?\n]{12,150}\?)\s*$/)?.[1] || "";
    return {
      opening: /₹|\b(?:prices?|shipping|delivery)\b/i.test(opening) ? "" : opening,
      question
    };
  };

  const openLinkedProduct = (sku, fromDivv = false) => {
    const match = products.find((product) => product.sku === sku);
    if (!match) return;
    if (productPageSku && productPageSku !== sku) {
      location.assign(productPageUrl(sku, fromDivv));
      return;
    }
    openProductModalFromCard(match.card, { fromDivv });
  };

  bodyEl.addEventListener("click", (event) => {
    const retry = event.target.closest("[data-divv-retry]");
    if (retry && !activeRequest) {
      const turn = sessionHistory[sessionHistory.length - 2];
      closeBtn.focus({ preventScroll: true });
      sendUserMessage(turn.content, turn.mood, true);
      return;
    }
    const chip = event.target.closest("[data-chip], [data-divv-mood]");
    const link = event.target.closest("a[data-divv-product], a[href^='#']");
    if (chip) {
      const mood = nailMoods.find(({ id }) => id === chip.dataset.divvMood);
      const message = mood ? `Help me find a few ${mood.label.toLowerCase()} press-on sets.` : chip.dataset.chip;
      sendUserMessage(message, mood?.id);
      if (matchMedia("(max-width: 560px)").matches) closeBtn.focus({ preventScroll: true });
      else inputEl.focus({ preventScroll: true });
    }
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.dataset.divvProduct) {
      event.preventDefault();
      shoppingTranscript = { scrollTop: bodyEl.scrollTop, turns: sessionHistory.length };
      closeDivv();
      closeAllModals();
      openLinkedProduct(link.dataset.divvProduct, true);
    } else if (link.dataset.divvService) {
      const button = serviceButtons.find((candidate) => candidate.dataset.serviceTitle === link.dataset.divvService);
      if (!button) {
        closeDivv();
        return;
      }
      event.preventDefault();
      closeDivv();
      closeAllModals();
      button.click();
    } else {
      closeDivv();
    }
  });

  const renderMessages = (revealReply = false) => {
    bodyEl.innerHTML = sessionHistory.map((turn, index) => {
      const isUser = turn.role === "user";
      const matches = isUser || turn.failed ? [] : matchingProducts(turn.content);
      const mood = preferenceFor(isUser ? turn : sessionHistory[index - 1]);
      const compact = compactRecommendation(turn.content, matches);
      const formattedContent = formatDivvMarkdown(compact ? compact.opening : turn.content);
      const handoffKeywordRegex = /(chat directly with divya|please chat directly|chat with the artist|personal guidance|divya will personally assist)/i;
      const mentionsArtistContact = /\bDivya\b/i.test(turn.content) && /\bWhatsApp\b/i.test(turn.content);
      const showHandoff = !isUser && (turn.hasHandoff || mentionsArtistContact || handoffKeywordRegex.test(turn.content));

      let handoffMarkup = "";
      if (showHandoff) {
        handoffMarkup = `
          <a href="https://wa.me/${CHECKOUT_CONFIG.whatsappNumber}?text=Hi%20Divya!%20I%20was%20chatting%20with%20Divv%20and%20I'd%20love%20some%20help%20with%20my%20nails." target="_blank" rel="noopener noreferrer" class="studio-text-link divv-handoff-btn">
            <span>Consult Divya on WhatsApp &rarr;</span>
          </a>
        `;
      }

      return `
        <div class="divv-message ${isUser ? "is-user" : "is-ai"}">
          <span class="divv-message-byline">${isUser ? (mood ? `${moodSwatch(mood.id)}You` : "You") : '<span class="divv-mark" aria-hidden="true">d</span>Divv'}</span>
          ${formattedContent || handoffMarkup ? `<div class="divv-bubble">
            <div>${formattedContent}</div>
            ${turn.failed && index === sessionHistory.length - 1 && sessionHistory[index - 1]?.role === "user" && location.protocol !== "file:"
              ? '<button type="button" class="studio-text-link divv-retry" data-divv-retry>Try again</button>' : ""}
            ${handoffMarkup}
          </div>` : ""}
          ${isUser ? "" : renderRecommendations(turn.content, matches, mood)}
          ${compact?.question ? `<p class="divv-follow-up">${escapeHtml(compact.question)}</p>` : ""}
          ${compact ? `<details class="divv-full-reply">
            <summary>Read Divv’s full reply</summary>
            <div>${formatDivvMarkdown(turn.content)}</div>
          </details>` : ""}
        </div>
      `;
    }).join("");
    refreshRecommendationPrices();

    if (revealReply) {
      const reply = bodyEl.lastElementChild.getBoundingClientRect();
      const transcript = bodyEl.getBoundingClientRect();
      bodyEl.scrollTop += reply.top - transcript.top - 12;
    } else {
      bodyEl.scrollTop = bodyEl.scrollHeight;
    }
  };

  const showTyping = () => {
    if (document.getElementById("divv-typing-indicator")) return;
    const typingDiv = document.createElement("div");
    typingDiv.id = "divv-typing-indicator";
    typingDiv.className = "divv-typing";
    typingDiv.textContent = "Divv is thinking…";
    bodyEl.appendChild(typingDiv);
    bodyEl.scrollTop = bodyEl.scrollHeight;
  };

  const moodRequest = (text, moodId) => {
    const mood = nailMoods.find(({ id }) => id === moodId);
    if (!mood) return text;
    const candidates = products.filter((product) => !catalogPrices.size || catalogPrices.has(product.sku))
      .map(getProductDetails)
      .filter(mood.matches)
      .map(({ title }) => title);
    if (!candidates.length) return text;
    return `${text} Suggest up to three of these exact catalogue sets and ask one short follow-up question: ${candidates.join(", ")}. Leave the prices and descriptions to the product cards.`;
  };

  const sendUserMessage = async (text, mood, retry = false) => {
    if (!text || activeRequest) return;

    const history = (retry ? sessionHistory.slice(0, -2) : sessionHistory)
      .filter((turn) => !turn.failed)
      .slice(-8)
      .map(({ role, content }) => ({ role, content }));
    const productContext = retry
      ? sessionHistory[sessionHistory.length - 2].productContext ?? null
      : window.DivvCurrentProductContext || null;
    if (retry) {
      sessionHistory.pop();
    } else {
      sessionHistory.push({ role: "user", content: text, timestamp: getTimestamp(), mood, productContext });
    }
    saveSession();
    renderMessages();
    if (!retry) inputEl.value = "";
    sendBtn.disabled = true;
    showTyping();
    liveStatus.textContent = "Divv is thinking.";

    const request = new AbortController();
    activeRequest = request;
    const timeoutId = setTimeout(() => request.abort(), 45000);
    let assistantTurn;
    try {
      if (location.protocol === "file:") throw new Error("Divv requires the hosted storefront");
      const response = await fetch(`${window.NailsApi.getBaseUrl()}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: moodRequest(text, mood),
          productContext,
          history
        }),
        signal: request.signal
      });
      if (!response.ok) throw new Error(`Divv returned HTTP ${response.status}`);
      const data = await response.json();
      if (typeof data.reply !== "string" || !data.reply.trim()) throw new Error("Divv returned an empty reply");
      assistantTurn = {
        role: "assistant",
        content: data.reply.trim(),
        timestamp: getTimestamp()
      };
    } catch {
      if (activeRequest !== request) return;
      assistantTurn = {
        role: "assistant",
        content: location.protocol === "file:"
          ? "Open the hosted storefront to chat with Divv. You can also reach Divya on WhatsApp."
          : "I couldn’t get a reply just now. I’ve kept your message so you can try again.",
        timestamp: getTimestamp(),
        failed: true,
        hasHandoff: true
      };
    } finally {
      clearTimeout(timeoutId);
    }

    if (activeRequest !== request) return;
    activeRequest = null;
    sendBtn.disabled = false;
    sessionHistory.push(assistantTurn);
    saveSession();
    renderMessages(isOpen);
    if (isOpen) {
      liveStatus.textContent = assistantTurn.content;
    } else {
      unreadCount += 1;
      updateUnread();
    }
  };

  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = inputEl ? inputEl.value.trim() : "";
    if (text) sendUserMessage(text);
  });

  const openFromHash = () => {
    const hash = window.location.hash;
    if (hash === "#divv") openDivv();
    if (hash.startsWith("#set-")) openLinkedProduct(hash.slice(5));
  };
  window.addEventListener("hashchange", openFromHash);
  openFromHash();
}

// ---------------------------------------------------------------------------
// 12. GENUINE REVIEWS & COMMUNITY FEEDBACK CONTROLLER (PHASE 5.1B)
// ---------------------------------------------------------------------------
function initReviewsEngine() {
  const reviewsContainer = document.getElementById("reviews-container");
  const openModalBtn = document.getElementById("btn-open-review-modal");
  const modal = document.getElementById("review-modal");
  const closeBtn = document.getElementById("review-modal-close");
  const form = document.getElementById("client-review-form");
  const formView = document.getElementById("review-form-view");
  const successView = document.getElementById("review-success-view");
  const submitBtn = document.getElementById("btn-submit-review");
  const statusEl = document.getElementById("rev-submit-status");
  const starBtns = document.querySelectorAll("#rev-star-rating-selector .star-btn");
  const ratingInput = document.getElementById("rev-selected-rating");
  const closeSuccessBtn = document.getElementById("btn-close-review-success");

  // Star selector interaction
  starBtns.forEach((star) => {
    star.addEventListener("click", () => {
      const val = parseInt(star.getAttribute("data-rating"), 10) || 5;
      if (ratingInput) ratingInput.value = val;
      starBtns.forEach((s) => {
        const sVal = parseInt(s.getAttribute("data-rating"), 10) || 1;
        s.style.opacity = sVal <= val ? "1" : "0.3";
      });
    });
  });

  // Modal open / close
  const openModal = () => {
    if (modal) {
      modal.setAttribute("aria-hidden", "false");
      modal.classList.add("is-visible");
      document.body.style.overflow = "hidden";
      if (formView) formView.style.display = "block";
      if (successView) successView.style.display = "none";
      if (statusEl) statusEl.style.display = "none";
    }
  };

  const closeModal = () => {
    if (modal) {
      modal.setAttribute("aria-hidden", "true");
      modal.classList.remove("is-visible");
      document.body.style.overflow = "";
    }
  };

  if (openModalBtn) {
    openModalBtn.addEventListener("click", (e) => {
      // Direct review link opens Divya's verified Google Business Profile review experience
      const googleReviewUrl = "https://search.google.com/local/writereview?placeid=ChIJk6z6ECgBDTkRZBHT8jwkMRU";
      if (!openModalBtn.getAttribute("href")) {
        e.preventDefault();
        window.open(googleReviewUrl, "_blank", "noopener,noreferrer");
      }
    });
  }
  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  if (closeSuccessBtn) closeSuccessBtn.addEventListener("click", closeModal);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }

  // Submit genuine review
  if (submitBtn) {
    submitBtn.addEventListener("click", async () => {
      const name = document.getElementById("rev-customer-name")?.value.trim();
      const phone = document.getElementById("rev-customer-phone")?.value.trim();
      const tag = document.getElementById("rev-service-tag")?.value;
      const rating = parseInt(ratingInput?.value, 10) || 5;
      const text = document.getElementById("rev-review-text")?.value.trim();

      const orderIdVal = document.getElementById("rev-order-id")?.value.trim();

      if (!name || name.length < 2) {
        showStatus("Please enter your name (minimum 2 characters).", true);
        return;
      }
      if (!text || text.length < 10) {
        showStatus("Please enter your feedback (minimum 10 characters).", true);
        return;
      }

      submitBtn.disabled = true;
      submitBtn.innerHTML = "<span>Submitting...</span>";

      try {
        const baseUrl = window.NailsApi.getBaseUrl();
        const payload = {
          customer_name: name,
          customer_phone: phone || undefined,
          service_or_product_tag: tag,
          rating,
          review_text: text,
        };
        if (orderIdVal) {
          payload.order_id = orderIdVal;
        }

        const res = await fetch(`${baseUrl}/api/reviews`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to submit review.");
        }

        if (formView) formView.style.display = "none";
        if (successView) successView.style.display = "block";
        if (form) form.reset();
      } catch (err) {
        showStatus(err.message || "Failed to submit review. Please try again.", true);
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = "<span>Submit Feedback for Verification &rarr;</span>";
      }
    });
  }

  function showStatus(msg, isError) {
    if (!statusEl) return;
    statusEl.style.display = "block";
    statusEl.style.background = isError ? "rgba(220, 53, 69, 0.1)" : "rgba(40, 167, 69, 0.1)";
    statusEl.style.color = isError ? "#c82333" : "#218838";
    statusEl.style.border = isError ? "1px solid rgba(220, 53, 69, 0.3)" : "1px solid rgba(40, 167, 69, 0.3)";
    statusEl.textContent = msg;
  }

  // Load genuine approved reviews from API
  async function loadApprovedReviews() {
    if (!reviewsContainer) return;
    try {
      const baseUrl = window.NailsApi.getBaseUrl();
      const res = await fetch(`${baseUrl}/api/reviews?limit=6`);
      if (!res.ok) return;
      const data = await res.json();
      const reviews = data.reviews || [];

      if (!reviews.length) return;
      const title = document.getElementById("reviews-title");
      if (title) title.hidden = false;
      reviewsContainer.innerHTML = reviews.map((r) => {
        const rating = Number(r.rating);
        const stars = Number.isInteger(rating) && rating >= 1 && rating <= 5 ? "★".repeat(rating) : "";
        const author = escapeHtml(r.customer_name ? r.customer_name.replace(/(\w+)\s+(.)\w*/, "$1 $2.") : "Client");
        const metaTag = escapeHtml(r.service_or_product_tag || "Studio Service");
        const cleanText = escapeHtml(r.review_text);
        const verifiedTag = r.is_verified_purchase
          ? '<span style="display:inline-block; margin-left: 6px; font-size: 0.72rem; color: #D4AF37; font-weight: 600; letter-spacing: 0.04em;">✓ Verified Purchase</span>'
          : "";

        return `
          <div class="review-card">
            ${stars ? `<div class="review-stars" aria-label="${rating} out of 5 stars">${stars}</div>` : ""}
            <p class="review-quote">&ldquo;${cleanText}&rdquo;</p>
            <div class="review-author">
              <span class="author-client">${author}${verifiedTag}</span>
              <span class="author-location">${metaTag}</span>
            </div>
          </div>
        `;
      }).join("");
    } catch (err) {
      console.warn("Could not fetch reviews:", err.message);
    }
  }

  loadApprovedReviews();
}

// ---------------------------------------------------------------------------
// 13. DYNAMIC LOOKBOOK & PORTFOLIO ENGINE (PHASE 5.1B.1)
// ---------------------------------------------------------------------------
function initLookbookEngine() {
  const grid = document.getElementById("lookbook-grid");
  const galleryTabs = document.querySelectorAll(".gallery-filter-tabs .filter-tab");
  if (!grid) return;

  function bindCardFilters() {
    const cards = grid.querySelectorAll(".lookbook-card, .portfolio-card");
    galleryTabs.forEach((tab) => {
      tab.onclick = () => {
        galleryTabs.forEach((t) => {
          t.classList.remove("is-active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("is-active");
        tab.setAttribute("aria-selected", "true");

        const filter = (tab.getAttribute("data-filter") || "all").toLowerCase().trim();

        cards.forEach((card) => {
          const cat = (card.getAttribute("data-category") || "").toLowerCase().trim();
          const match =
            filter === "all" ||
            cat === filter ||
            (filter === "chrome" && (cat === "chrome" || cat === "3d")) ||
            (filter === "nude" && (cat === "nude" || cat === "french")) ||
            (filter === "bridal" && (cat === "bridal" || cat === "wedding")) ||
            (filter === "art" && (cat === "art" || cat === "floral"));

          card.style.display = match ? "block" : "none";
        });

        if (typeof window.__updateLookbookPagination === "function") {
          window.__updateLookbookPagination();
        }
      };
    });

    cards.forEach((card) => {
      const openCardModal = () => {
        const track = card.closest(".luxury-carousel-track");
        if (track && track.dataset.hasDragged === "true") return;

        const img = card.querySelector("img");
        const titleEl = card.querySelector(".lookbook-caption .lookbook-title") || card.querySelector("h4");
        const tagEl = card.querySelector(".lookbook-caption .lookbook-tag") || card.querySelector(".lookbook-category");
        const title = titleEl ? titleEl.textContent.trim() : "Bespoke Nail Artistry";
        const category = tagEl ? `${tagEl.textContent.trim()} • Bespoke Portfolio` : "Bespoke Portfolio";
        const imgSrc = img ? (img.currentSrc || img.src || img.getAttribute("src") || img.getAttribute("data-src") || "") : "";
        const imgAlt = (img && img.alt) || title;
        const description = `This custom hand-painted design (${title}) can be crafted as a reusable luxury press-on set delivered anywhere across India, or sculpted as custom gel extensions during an at-home appointment in Delhi NCR.`;

        if (typeof openProductModal === "function") {
          openProductModal({
            title,
            category,
            imageSrc: imgSrc,
            imageAlt: imgAlt,
            description,
            sku: card.getAttribute("data-product-sku") || null,
          });
        }
      };

      card.onclick = openCardModal;
      card.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openCardModal();
        }
      };
    });
  }

  async function loadPortfolioDesigns() {
    try {
      const baseUrl = window.NailsApi.getBaseUrl();
      const res = await fetch(`${baseUrl}/api/portfolio?limit=60`);
      if (!res.ok) return;
      const data = await res.json();
      const artworks = data.artworks || [];
      if (!Array.isArray(artworks) || artworks.length === 0) return;

      // Preserve verified 60 local client portfolio artworks from index.html if already loaded
      if (grid.querySelectorAll(".lookbook-card").length >= 60) {
        return;
      }

      grid.innerHTML = artworks.map((art) => {
        const cat = art.category_id || "chrome";
        const catName = art.category_name || cat;
        const cleanName = (art.name || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        const cleanAlt = (art.alt_text || art.name || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");

        return `
          <div class="lookbook-card portfolio-card" data-category="${cat}" tabindex="0">
            <img src="${art.image_url}" alt="${cleanAlt}" loading="lazy">
            <div class="lookbook-caption">
              <span class="lookbook-tag">${catName}</span>
              <span class="lookbook-title">${cleanName}</span>
            </div>
          </div>
        `;
      }).join("");

      bindCardFilters();
    } catch (err) {
      console.warn("Could not load dynamic lookbook, using static gallery:", err.message);
    }
  }

  // Bind initial static fallback cards first
  bindCardFilters();
  document.querySelectorAll("[data-look]").forEach((button) => {
    button.addEventListener("click", () => document.getElementById(button.dataset.look)?.click());
  });
  // Initialize mobile lookbook carousel & auto-sliding engine
  initMobileLookbookCarousel();
  grid.closest("details")?.addEventListener("toggle", () => window.__updateLookbookPagination?.());
  // Fetch live lookbook designs from backend
  loadPortfolioDesigns();
}

/**
 * Mobile Lookbook Carousel & Auto-Sliding Engine
 * - Smooth horizontal swipeable carousel with scroll snap on mobile (<= 768px)
 * - Auto-advances every 3.8s with smooth transition
 * - Pauses immediately on touch/pointer interaction and resumes after delay
 * - Dynamic pagination indicator (e.g. ✦ 1 / 60 • Swipe to explore)
 * - Respects prefers-reduced-motion
 * - Leaves desktop multi-column grid untouched
 */
function initMobileLookbookCarousel() {
  const grid = document.getElementById("lookbook-grid");
  const currentIdxEl = document.getElementById("lookbook-current-idx");
  const totalCountEl = document.getElementById("lookbook-total-count");

  if (!grid) return;

  let autoSlideTimer = null;
  let resumeTimer = null;
  let isInteracting = false;
  const SLIDE_INTERVAL = 3800; // 3.8s intervals
  const RESUME_DELAY = 2800; // 2.8s after touch/drag ends

  function isMobile() {
    return window.innerWidth <= 768;
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function getVisibleCards() {
    return Array.from(grid.querySelectorAll(".lookbook-card")).filter(
      (c) => c.style.display !== "none" && !c.hasAttribute("hidden")
    );
  }

  function updatePagination() {
    const cards = getVisibleCards();
    if (!cards.length) return;

    if (totalCountEl) {
      totalCountEl.textContent = cards.length;
    }

    const gridCenter = grid.scrollLeft + grid.clientWidth / 2;
    let closestIndex = 0;
    let minDistance = Infinity;

    cards.forEach((card, idx) => {
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const distance = Math.abs(cardCenter - gridCenter);
      if (distance < minDistance) {
        minDistance = distance;
        closestIndex = idx;
      }
    });

    if (currentIdxEl) {
      currentIdxEl.textContent = closestIndex + 1;
    }
  }

  function advanceSlide() {
    if (!isMobile() || prefersReducedMotion() || isInteracting) return;

    const cards = getVisibleCards();
    if (cards.length <= 1) return;

    const maxScrollLeft = grid.scrollWidth - grid.clientWidth;
    if (grid.scrollLeft >= maxScrollLeft - 15) {
      grid.scrollTo({ left: 0, behavior: "smooth" });
    } else {
      const gridCenter = grid.scrollLeft + grid.clientWidth / 2;
      let currentIndex = 0;
      let minDistance = Infinity;

      cards.forEach((card, idx) => {
        const cardCenter = card.offsetLeft + card.offsetWidth / 2;
        const distance = Math.abs(cardCenter - gridCenter);
        if (distance < minDistance) {
          minDistance = distance;
          currentIndex = idx;
        }
      });

      const nextIndex = (currentIndex + 1) % cards.length;
      const targetCard = cards[nextIndex];
      if (targetCard) {
        const targetScroll = targetCard.offsetLeft - (grid.clientWidth - targetCard.offsetWidth) / 2;
        grid.scrollTo({ left: Math.max(0, targetScroll), behavior: "smooth" });
      }
    }
  }

  function startAutoSlide() {
    stopAutoSlide();
    if (!isMobile() || prefersReducedMotion()) return;
    autoSlideTimer = setInterval(advanceSlide, SLIDE_INTERVAL);
  }

  function stopAutoSlide() {
    if (autoSlideTimer) {
      clearInterval(autoSlideTimer);
      autoSlideTimer = null;
    }
  }

  function handleInteractionStart() {
    isInteracting = true;
    stopAutoSlide();
    if (resumeTimer) {
      clearTimeout(resumeTimer);
      resumeTimer = null;
    }
  }

  function handleInteractionEnd() {
    isInteracting = false;
    if (resumeTimer) clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      startAutoSlide();
    }, RESUME_DELAY);
  }

  grid.addEventListener("touchstart", handleInteractionStart, { passive: true });
  grid.addEventListener("touchend", handleInteractionEnd, { passive: true });
  grid.addEventListener("touchcancel", handleInteractionEnd, { passive: true });
  grid.addEventListener("pointerdown", handleInteractionStart, { passive: true });
  grid.addEventListener("pointerup", handleInteractionEnd, { passive: true });
  grid.addEventListener("pointercancel", handleInteractionEnd, { passive: true });

  grid.addEventListener("mouseenter", handleInteractionStart);
  grid.addEventListener("mouseleave", handleInteractionEnd);

  let ticking = false;
  grid.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          updatePagination();
          ticking = false;
        });
        ticking = true;
      }
    },
    { passive: true }
  );

  if (window.matchMedia) {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.addEventListener) {
      motionQuery.addEventListener("change", () => {
        if (prefersReducedMotion()) {
          stopAutoSlide();
        } else {
          startAutoSlide();
        }
      });
    }
  }

  window.addEventListener("resize", () => {
    if (isMobile()) {
      startAutoSlide();
    } else {
      stopAutoSlide();
    }
    updatePagination();
  });

  window.__updateLookbookPagination = () => {
    grid.scrollTo({ left: 0, behavior: "smooth" });
    updatePagination();
  };

  updatePagination();
  if (isMobile() && !prefersReducedMotion()) {
    startAutoSlide();
  }
}


function initPublicContentEngines(){
  if(!evergreenMode()){initReviewsEngine();initLookbookEngine();return;}
  let started=false;
  document.addEventListener('click',event=>{
    if(started||!event.target.closest('#portfolio,#reviews,a[href*="#reviews"],a[href*="#portfolio"]'))return;
    started=true;document.getElementById('load-studio-reviews')?.setAttribute('hidden','');
    initReviewsEngine();initLookbookEngine();
  },{capture:true});
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    initPublicContentEngines();
  });
} else {
  initPublicContentEngines();
}

