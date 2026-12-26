/**
 * Varun Grover — portfolio
 * Content layer: theme switching and JSON-driven sections.
 */
(function () {
  "use strict";

  const root = document.documentElement;
  const reveal = (node) =>
    window.PortfolioUI && window.PortfolioUI.reveal(node || document);

  /* ---------------------------------------------------------------
   * Theme
   * ------------------------------------------------------------- */
  const favicon = document.getElementById("favicon");
  const themeToggleBtn = document.getElementById("theme-toggle");

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (favicon) {
      favicon.href =
        theme === "dark"
          ? "assets/img/logos/vg-dark-mode.svg"
          : "assets/img/logos/vg-light-mode.svg";
    }
    if (themeToggleBtn) {
      themeToggleBtn.innerHTML =
        theme === "dark"
          ? '<i class="bi bi-sun-fill"></i>'
          : '<i class="bi bi-moon-stars-fill"></i>';
      themeToggleBtn.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
      );
    }
  }

  // The inline head script already picked the theme; sync the rest of the UI.
  applyTheme(root.getAttribute("data-theme") || "light");

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener("click", () => {
      const next =
        root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("theme", next);
      } catch (e) {}
      applyTheme(next);
    });
  }

  // Follow the system when the visitor has not chosen explicitly.
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", (e) => {
      let stored = null;
      try {
        stored = localStorage.getItem("theme");
      } catch (err) {}
      if (!stored) applyTheme(e.matches ? "dark" : "light");
    });

  /* ---------------------------------------------------------------
   * Footer year
   * ------------------------------------------------------------- */
  const yearEl = document.getElementById("current-year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------------------------------------------------------------
   * Helpers
   * ------------------------------------------------------------- */
  const esc = (value) =>
    String(value == null ? "" : value).replace(
      /[&<>"']/g,
      (ch) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[ch])
    );

  // "Mar 2025 - PRESENT" -> { label: "Mar 2025 — Present", current: true }
  function formatDuration(raw) {
    const text = String(raw || "").trim();
    const parts = text.split(/\s*[-–—]\s*/);
    const current = /present|current|now/i.test(parts[parts.length - 1] || "");

    const label = parts
      .map((part) =>
        /^(present|current|now)$/i.test(part)
          ? "Present"
          : part
      )
      .join(" — ");

    return { label: label || text, current };
  }

  function timelineItem(item) {
    const date = formatDuration(item.date);
    const org = item.orgUrl
      ? `<a class="tl-org" href="${esc(item.orgUrl)}" target="_blank" rel="noopener">${esc(
          item.org
        )}<i class="bi bi-arrow-up-right"></i></a>`
      : `<span class="tl-org">${esc(item.org)}</span>`;

    const meta = (item.meta || [])
      .filter(Boolean)
      .map((entry) => `<li>${esc(entry)}</li>`)
      .join("");

    return `
      <li class="tl-item" data-reveal>
        <div class="tl-node">
          <img src="${esc(item.image)}" alt="${esc(item.org)}" loading="lazy" />
        </div>
        <article class="tl-card spotlight">
          <span class="tl-date${date.current ? " is-current" : ""}">
            <span class="dot"></span>${esc(date.label)}
          </span>
          <h3 class="tl-title">${esc(item.title)}</h3>
          ${org}
          ${meta ? `<ul class="tl-meta">${meta}</ul>` : ""}
        </article>
      </li>`;
  }

  function renderTimeline(selector, items) {
    const container = document.querySelector(selector);
    if (!container) return;
    container.innerHTML = items.map(timelineItem).join("");
    reveal(container);
  }

  const getJSON = (url) =>
    fetch(url).then((response) => {
      if (!response.ok) throw new Error(`${url}: ${response.status}`);
      return response.json();
    });

  /* ---------------------------------------------------------------
   * Sections
   * ------------------------------------------------------------- */
  function renderWorks(data) {
    const grid = document.getElementById("works-grid");
    if (!grid) return;

    grid.innerHTML = data
      .map((work, index) => {
        const tags = (work.tags || [])
          .map((tag) => `<li>${esc(tag)}</li>`)
          .join("");

        return `
        <a class="work-card spotlight"
           href="${esc(work.project_link)}"
           target="_blank"
           rel="noopener"
           data-reveal
           style="--d: ${index * 90}ms">
          <div class="work-media">
            <img src="${esc(work.image_address)}" alt="" loading="lazy" decoding="async" />
            ${work.video_address ? `<video muted playsinline loop preload="none" aria-hidden="true"
                   data-src="${esc(work.video_address)}"></video>` : ""}
          </div>
          <div class="work-body">
            <div class="work-head">
              <h3 class="work-title">${esc(work.name)}</h3>
              <span class="work-arrow"><i class="bi bi-arrow-up-right"></i></span>
            </div>
            <p class="work-desc">${esc(work.description)}</p>
            ${tags ? `<ul class="work-tags">${tags}</ul>` : ""}
          </div>
        </a>`;
      })
      .join("");

    reveal(grid);

    if (typeof IntersectionObserver !== "function") return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const visible = new Set();
    const play = (video) => {
      if (motion.matches || !video.canPlayType('video/webm; codecs="vp9"')) return;
      if (!video.src) video.src = video.dataset.src;
      video.play().catch(() => {});
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, intersectionRatio }) => {
        if (intersectionRatio >= 0.25) {
          visible.add(target);
          play(target);
        } else {
          visible.delete(target);
          target.pause();
        }
      });
    }, { threshold: 0.25 });

    grid.querySelectorAll("video").forEach((video) => {
      video.addEventListener("playing", () => video.classList.add("is-playing"));
      video.addEventListener("pause", () => video.classList.remove("is-playing"));
      observer.observe(video);
    });

    motion.addEventListener("change", () => {
      visible.forEach((video) => motion.matches ? video.pause() : play(video));
    });
  }

  function renderTechnologies(data) {
    const trackA = document.getElementById("tech-track-1");
    const trackB = document.getElementById("tech-track-2");
    if (!trackA || !trackB) return;

    const chip = (tech) => `
      <span class="tech-chip">
        <span class="tech-chip-inner">
          ${tech.image_address ? `<img src="${esc(tech.image_address)}" alt="" loading="lazy" />` : ""}
          <span class="tech-chip-name">${esc(tech.name)}</span>
        </span>
      </span>`;

    const split = Math.ceil(data.length / 2);
    const rows = [data.slice(0, split), data.slice(split)];

    [trackA, trackB].forEach((track, index) => {
      const row = rows[index].length ? rows[index] : data;
      const markup = row.map(chip).join("");
      track.innerHTML = markup + '<span class="tech-chip-repeats" aria-hidden="true"></span>';
      const repeats = track.lastElementChild;
      const first = track.firstElementChild;
      const last = repeats.previousElementSibling;
      if (!last) return;
      let copies = 0;

      const fill = () => {
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        const pass = last.offsetLeft + last.offsetWidth - first.offsetLeft + gap;
        const needed = Math.max(1, Math.ceil(track.parentElement.clientWidth / pass));
        if (!Number.isFinite(needed) || needed === copies) return;
        copies = needed;
        repeats.innerHTML = markup.repeat(copies * 2 - 1);
      };

      const observer = new ResizeObserver(fill);
      observer.observe(track.parentElement);
      document.fonts?.ready.then(fill);
      fill();
    });
  }

  function renderHeroStats(counts) {
    const list = document.getElementById("hero-stats");
    if (!list) return;

    const stats = [
      { value: counts.roles, label: "Roles held" },
      { value: counts.projects, label: "Projects built" },
      { value: counts.technologies, label: "Technical skills" },
    ];

    list.innerHTML = stats
      .map(
        (stat) => `
        <li>
          <span class="stat-value">${stat.value}</span>
          <span class="stat-label">${stat.label}</span>
        </li>`
      )
      .join("");
  }

  /* ---------------------------------------------------------------
   * Load everything
   * ------------------------------------------------------------- */
  Promise.all([
    getJSON("./assets/js/worksData.json"),
    getJSON("./assets/js/experienceData.json"),
    getJSON("./assets/js/educationData.json"),
    getJSON("./assets/js/certificationsData.json"),
    getJSON("./assets/js/technologiesData.json"),
  ])
    .then(([works, experience, education, certifications, technologies]) => {
      renderWorks(works);

      renderTimeline(
        "#experience-timeline",
        experience.map((job) => ({
          title: job.position,
          org: job.company_name,
          orgUrl: job.company_website,
          date: job.job_duration,
          image: job.image_address,
          meta: [job.job_type, job.company_location],
        }))
      );

      renderTimeline(
        "#education-timeline",
        education.map((course) => ({
          title: course.course_name,
          org: course.institution_name,
          orgUrl: course.institution_website,
          date: course.duration,
          image: course.image_address,
          meta: [course.location],
        }))
      );

      renderTimeline(
        "#certifications-timeline",
        certifications.map((cert) => ({
          title: cert.course_name,
          org: cert.certificate_issuer,
          orgUrl: cert.issuer_website,
          date: cert.completion_date,
          image: cert.image_address,
          meta: [],
        }))
      );

      renderTechnologies(technologies);

      renderHeroStats({
        roles: experience.length,
        projects: works.length,
        technologies: technologies.length,
      });

      reveal(document);
    })
    .catch((error) => console.error("Error loading portfolio data:", error));
})();
