/**
 * Varun Grover — portfolio
 * UI layer: navigation, scroll chrome, reveal animations, micro-interactions.
 * No third-party dependencies.
 */
(function () {
  "use strict";

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => [...(ctx || document).querySelectorAll(sel)];

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const canObserve = typeof IntersectionObserver === "function";
  const revealObserver = !reducedMotion && canObserve
    ? new IntersectionObserver((entries, observer) => {
        entries.forEach(({ target, isIntersecting }) => {
          if (isIntersecting) {
            target.classList.add("is-visible");
            observer.unobserve(target);
          } else {
            target.classList.add("reveal-pending");
          }
        });
      })
    : null;

  window.PortfolioUI = {
    reveal(root) {
      if (!revealObserver) return;
      $$("[data-reveal]:not(.is-visible)", root).forEach((el) =>
        revealObserver.observe(el)
      );
    },
  };

  if (!reducedMotion && canObserve) {
    const motionObserver = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) =>
        target.classList.toggle("motion-paused", !isIntersecting)
      );
    });
    $$("#hero, #technologies-used, .footer").forEach((section) =>
      motionObserver.observe(section)
    );
  }

  /* Scroll progress and section highlighting */
  const header = $("#header");
  const progressBar = $("#scroll-bar");
  const backToTop = $("#back-to-top");
  const navLinks = $$(".nav-link");
  const sections = navLinks.map((link) => $(link.hash));
  let sectionTops = [];
  let headerHeight = 0;
  let scrollRange = 0;
  let activeLink = null;
  let scrolled = false;
  let showBackToTop = false;
  let measure = true;
  let frame = 0;

  function updateScroll() {
    frame = 0;
    const y = window.scrollY;
    if (measure) {
      headerHeight = header.offsetHeight;
      scrollRange = document.documentElement.scrollHeight - window.innerHeight;
      sectionTops = sections.map((section) => section.getBoundingClientRect().top + y);
      measure = false;
    }

    const probe = y + headerHeight + 140;
    let current = null;
    for (let i = 0; i < sectionTops.length && sectionTops[i] <= probe; i++) {
      current = navLinks[i];
    }

    if (scrolled !== (y > 24)) {
      scrolled = y > 24;
      header.classList.toggle("scrolled", scrolled);
    }
    if (showBackToTop !== (y > 500)) {
      showBackToTop = y > 500;
      backToTop.classList.toggle("visible", showBackToTop);
    }
    const progress = scrollRange > 0
      ? Math.min(1, Math.max(0, y / scrollRange))
      : 0;
    progressBar.style.transform = "scaleX(" + progress + ")";

    if (activeLink !== current) {
      activeLink?.classList.remove("active");
      activeLink?.removeAttribute("aria-current");
      current?.classList.add("active");
      current?.setAttribute("aria-current", "location");
      activeLink = current;
    }
  }

  function queueScroll() {
    if (!frame) frame = window.requestAnimationFrame(updateScroll);
  }

  function refreshScroll() {
    measure = true;
    queueScroll();
  }

  window.addEventListener("scroll", queueScroll, { passive: true });
  window.addEventListener("resize", refreshScroll, { passive: true });
  const layoutObserver = new ResizeObserver(refreshScroll);
  [document.body, header, $("#hero"), ...sections].forEach((el) =>
    layoutObserver.observe(el)
  );
  queueScroll();

  if (backToTop) {
    backToTop.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    });
  }

  /* ---------------------------------------------------------------
   * Mobile navigation
   * ------------------------------------------------------------- */
  const navToggle = $("#nav-toggle");
  const navScrim = $(".nav-scrim");
  const mobileNav = window.matchMedia("(max-width: 991px)");
  const root = document.documentElement;
  const menuIsOpen = () => root.classList.contains("nav-open");

  function setMenu(open) {
    root.classList.toggle("nav-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    $("i", navToggle).className = open ? "bi bi-x-lg" : "bi bi-list";
  }

  function dismissMenu() {
    setMenu(false);
    navToggle.focus({ preventScroll: true });
  }

  navToggle.addEventListener("click", () => {
    if (menuIsOpen()) {
      dismissMenu();
    } else {
      setMenu(true);
      navLinks[0].focus({ preventScroll: true });
    }
  });
  navScrim.addEventListener("click", dismissMenu);
  navLinks.forEach((link, index) => {
    link.addEventListener("click", () => {
      if (!menuIsOpen()) return;
      setMenu(false);
      sections[index].focus({ preventScroll: true });
    });
  });
  $(".brand", header).addEventListener("click", () => setMenu(false));
  header.addEventListener("focusout", (event) => {
    if (menuIsOpen() && event.relatedTarget && !header.contains(event.relatedTarget)) {
      setMenu(false);
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuIsOpen()) dismissMenu();
  });
  mobileNav.addEventListener("change", ({ matches }) => {
    if (!matches && menuIsOpen()) setMenu(false);
  });

  /* ---------------------------------------------------------------
   * Pointer spotlight on cards (delegated, so it covers rendered content)
   * ------------------------------------------------------------- */
  if (!reducedMotion && window.matchMedia("(hover: hover)").matches) {
    document.addEventListener(
      "pointermove",
      (e) => {
        const card = e.target.closest && e.target.closest(".spotlight");
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", e.clientX - rect.left + "px");
        card.style.setProperty("--my", e.clientY - rect.top + "px");
      },
      { passive: true }
    );
  }

  /* ---------------------------------------------------------------
   * Hero typewriter
   * ------------------------------------------------------------- */
  const typeTarget = $("#typewriter-text");
  if (typeTarget) {
    const words = ["developer", "designer", "problem solver", "project manager"];

    let wordIndex = 0;
    let charIndex = words[0].length;
    let deleting = true;
    let timer;

    const tick = () => {
      if (reducedMotion) {
        wordIndex = (wordIndex + 1) % words.length;
        typeTarget.textContent = words[wordIndex];
        timer = window.setTimeout(tick, 2600);
        return;
      }

      const word = words[wordIndex];
      charIndex += deleting ? -1 : 1;
      typeTarget.textContent = word.slice(0, charIndex);
      let delay = deleting ? 45 : 95;

      if (!deleting && charIndex === word.length) {
        delay = 1800;
        deleting = true;
      } else if (deleting && charIndex === 0) {
        deleting = false;
        wordIndex = (wordIndex + 1) % words.length;
        delay = 320;
      }

      timer = window.setTimeout(tick, delay);
    };

    if (canObserve) {
      const observer = new IntersectionObserver(([entry]) => {
        window.clearTimeout(timer);
        if (entry.isIntersecting) timer = window.setTimeout(tick, 1800);
      });
      observer.observe(typeTarget.parentElement);
    }
  }

  /* ---------------------------------------------------------------
   * Toast + copy-to-clipboard
   * ------------------------------------------------------------- */
  const toast = $("#toast");
  let toastTimer;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(
      () => toast.classList.remove("visible"),
      2200
    );
  }

  const copyBtn = $("#copy-email");
  if (copyBtn && navigator.clipboard) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(copyBtn.dataset.email);
        copyBtn.innerHTML =
          '<i class="bi bi-clipboard-check"></i><span>Copied</span>';
        showToast("Email address copied to clipboard");
        window.setTimeout(() => {
          copyBtn.innerHTML =
            '<i class="bi bi-clipboard"></i><span>Copy address</span>';
        }, 2200);
      } catch (err) {
        showToast("Could not copy — grover82vinni@gmail.com");
      }
    });
  } else if (copyBtn) {
    copyBtn.remove();
  }

  /* ---------------------------------------------------------------
   * Kick off reveals for the static markup
   * ------------------------------------------------------------- */
  window.PortfolioUI.reveal(document);
})();
