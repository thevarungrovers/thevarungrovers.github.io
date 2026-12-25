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

  /* ---------------------------------------------------------------
   * Reveal on scroll.
   *
   * Deliberately plain: a geometry check driven by the scroll handler,
   * rather than IntersectionObserver. The hidden state is opt-in via the
   * .js-reveal class below, so a script failure can never leave the page
   * blank, and the check runs on any browser.
   * ------------------------------------------------------------- */
  let pending = [];

  function revealInView() {
    if (!pending.length) return;
    const limit = window.innerHeight * 0.92;
    pending = pending.filter((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < limit && rect.bottom > 0) {
        el.classList.add("is-visible");
        return false;
      }
      return true;
    });
  }

  function registerReveals(root) {
    if (reducedMotion) {
      $$("[data-reveal]:not(.is-visible)", root).forEach((el) =>
        el.classList.add("is-visible")
      );
      return;
    }
    pending = pending.concat($$("[data-reveal]:not(.is-visible)", root));
    revealInView();
  }

  if (!reducedMotion) {
    document.documentElement.classList.add("js-reveal");
  }

  window.PortfolioUI = { reveal: registerReveals };

  /* ---------------------------------------------------------------
   * Preloader
   * ------------------------------------------------------------- */
  const preloader = $("#preloader");
  if (preloader) {
    const hide = () => {
      preloader.classList.add("done");
      window.setTimeout(() => preloader.remove(), 600);
    };
    window.addEventListener("load", hide);
    // Safety net: never trap the page behind a stalled asset.
    window.setTimeout(hide, 3500);
  }

  /* ---------------------------------------------------------------
   * Scroll chrome: header state, progress bar, back-to-top, active link
   * ------------------------------------------------------------- */
  const header = $("#header");
  const progressBar = $("#scroll-bar");
  const backToTop = $("#back-to-top");
  const navLinks = $$(".nav-link");
  const sections = navLinks
    .map((link) => $(link.getAttribute("href")))
    .filter(Boolean);

  let ticking = false;

  function onScroll() {
    ticking = false;

    const y = window.scrollY;

    if (header) header.classList.toggle("scrolled", y > 24);
    if (backToTop) backToTop.classList.toggle("visible", y > 500);

    if (progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    }

    // Highlight the section currently under the header.
    const probe = y + (header ? header.offsetHeight : 0) + 140;
    let current = null;
    sections.forEach((section) => {
      if (section.offsetTop <= probe) current = section.id;
    });
    navLinks.forEach((link) => {
      link.classList.toggle(
        "active",
        current !== null && link.getAttribute("href") === "#" + current
      );
    });

    revealInView();
  }

  function queueScroll() {
    if (ticking) return;
    ticking = true;
    window.setTimeout(onScroll, 16);
  }

  window.addEventListener("scroll", queueScroll, { passive: true });
  window.addEventListener("resize", queueScroll, { passive: true });
  window.addEventListener("load", onScroll);
  onScroll();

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

    if (reducedMotion) {
      // Still cycle the role, but swap whole words instead of animating
      // characters — the motion is what gets reduced, not the content.
      let wordIndex = 0;
      typeTarget.textContent = words[0];
      window.setInterval(() => {
        wordIndex = (wordIndex + 1) % words.length;
        typeTarget.textContent = words[wordIndex];
      }, 2600);
    } else {
      let wordIndex = 0;
      let charIndex = 0;
      let deleting = false;

      const tick = () => {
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

        window.setTimeout(tick, delay);
      };

      window.setTimeout(tick, 600);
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
  registerReveals(document);
})();
