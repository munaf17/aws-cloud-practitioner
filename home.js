(() => {
  "use strict";

  const THEME_STORAGE_KEY = "aws-foundations-color-scheme";
  const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
  const themeToggleBtn = document.getElementById("theme-toggle");

  function getSystemScheme() {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function getRenderedScheme() {
    const content = metaColorScheme?.getAttribute("content") || "light dark";
    if (content === "light" || content === "dark") return content;
    return getSystemScheme();
  }

  function applyStoredScheme(value) {
    if (!metaColorScheme) return;
    metaColorScheme.setAttribute("content", value === "light" || value === "dark" ? value : "light dark");
  }

  themeToggleBtn?.addEventListener("click", () => {
    const target = getRenderedScheme() === "dark" ? "light" : "dark";
    const system = getSystemScheme();
    try {
      if (target === system) {
        localStorage.removeItem(THEME_STORAGE_KEY);
        applyStoredScheme("light dark");
      } else {
        localStorage.setItem(THEME_STORAGE_KEY, target);
        applyStoredScheme(target);
      }
    } catch {
      applyStoredScheme(target === system ? "light dark" : target);
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key === THEME_STORAGE_KEY) {
      applyStoredScheme(event.newValue);
    }
  });

  /* ---------------------------------------------------------
     Render Lessons from lessons.js
     --------------------------------------------------------- */
  const lessons = Array.isArray(window.AWS_LESSONS) ? window.AWS_LESSONS : [];
  const domains = Array.isArray(window.CLF_C02_DOMAINS) ? window.CLF_C02_DOMAINS : [];

  const lessonsGrid = document.getElementById("lessons-grid");
  const searchInput = document.getElementById("lesson-search-input");
  const filterBtns = Array.from(document.querySelectorAll("[data-domain-filter]"));
  const publishedBadge = document.getElementById("published-count-badge");
  const summaryText = document.getElementById("lessons-summary-text");

  let activeDomain = "all";
  let searchQuery = "";

  function getLessonProgress(lesson) {
    if (!lesson.progressStorageKey || !lesson.totalModules) return null;
    try {
      const saved = JSON.parse(localStorage.getItem(lesson.progressStorageKey) || "[]");
      const count = Array.isArray(saved) ? Math.min(saved.length, lesson.totalModules) : 0;
      return { count, total: lesson.totalModules };
    } catch {
      return { count: 0, total: lesson.totalModules };
    }
  }

  function renderLessons() {
    if (!lessonsGrid) return;

    const publishedCount = lessons.filter((l) => l.status === "published").length;
    if (publishedBadge) {
      publishedBadge.textContent = `${publishedCount} Published ${publishedCount === 1 ? "Lesson" : "Lessons"}`;
    }
    if (summaryText) {
      summaryText.innerHTML = `Showing <strong>${publishedCount}</strong> active lesson`;
    }

    const filtered = lessons.filter((lesson) => {
      const domainMatch = activeDomain === "all" || (lesson.domainKeys || []).includes(activeDomain);
      if (!domainMatch) return false;
      if (!searchQuery) return true;
      const haystack = [
        lesson.title,
        lesson.subtitle,
        lesson.folder,
        ...(lesson.domains || []),
        ...(lesson.topics || [])
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(searchQuery);
    });

    lessonsGrid.innerHTML = "";

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-lessons";
      empty.innerHTML = "<p>No lessons match that filter or search query yet. Clear filters or add a new lesson folder in <code>lessons.js</code>.</p>";
      lessonsGrid.appendChild(empty);
      return;
    }

    filtered.forEach((lesson) => {
      const card = document.createElement("article");
      card.className = "lesson-card";

      const isPublished = lesson.status === "published";
      const progress = getLessonProgress(lesson);

      const domainsHtml = (lesson.domains || [])
        .map((d) => `<span class="domain-pill">${d}</span>`)
        .join("");

      const topicsHtml = (lesson.topics || [])
        .map((t) => `<li>${t}</li>`)
        .join("");

      const progressHtml = progress
        ? `
          <div class="lesson-progress">
            <div class="lesson-progress__row">
              <span>Lesson Progress</span>
              <span>${progress.count} / ${progress.total} modules reviewed</span>
            </div>
            <progress value="${progress.count}" max="${progress.total}">${progress.count} of ${progress.total}</progress>
          </div>
        `
        : "";

      card.innerHTML = `
        <div>
          <div class="lesson-card__top">
            <span class="lesson-num">Lesson ${lesson.number} • <code>${lesson.folder}/</code></span>
            <span class="badge ${isPublished ? "badge--ok" : ""}">${isPublished ? "Published" : "Coming Soon"}</span>
          </div>
          <h3>${lesson.title}</h3>
          <p class="lesson-card__desc">${lesson.subtitle}</p>
          <div class="lesson-domains">${domainsHtml}</div>
          <ul class="lesson-topics">${topicsHtml}</ul>
          ${progressHtml}
        </div>
        <div class="lesson-card__footer">
          <span class="lesson-meta-text">${lesson.interactiveCount || lesson.duration || ""}</span>
          ${isPublished
          ? `<a href="${lesson.href}" class="btn btn--primary">Open Lesson ${lesson.number} →</a>`
          : `<span class="badge">Folder Pending</span>`
        }
        </div>
      `;

      lessonsGrid.appendChild(card);
    });

    // Always show an "Add Next Lesson" guide slot when unfiltered
    if (activeDomain === "all" && !searchQuery) {
      const nextNum = String(lessons.length + 1).padStart(2, "0");
      const slot = document.createElement("article");
      slot.className = "lesson-card lesson-card--add-slot";
      slot.innerHTML = `
        <div>
          <div class="lesson-card__top">
            <span class="lesson-num">Next Slot • <code>lesson_${lessons.length + 1}/</code></span>
            <span class="badge">Ready to Add</span>
          </div>
          <h3>Lesson ${nextNum}: Upcoming CLF-C02 Module</h3>
          <p class="lesson-card__desc">
            Suggested next topics from the official CLF-C02 blueprint: <strong>IAM, Compute (EC2/Lambda), Storage (S3/EBS/EFS), Databases (RDS/DynamoDB), or Billing &amp; Pricing</strong>.
          </p>

          </div>
        <div class="lesson-card__footer">
          <span class="lesson-meta-text">Modular folder architecture</span>
          <a href="#exam-domains" class="btn btn--small">See Uncovered Domains</a>
        </div>
      `;
      lessonsGrid.appendChild(slot);
    }
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeDomain = btn.dataset.domainFilter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.setAttribute("aria-pressed", String(active));
        b.classList.toggle("is-selected", active);
      });
      renderLessons();
    });
  });

  searchInput?.addEventListener("input", () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    renderLessons();
  });

  renderLessons();

  /* ---------------------------------------------------------
     Interactive CLF-C02 Domain Weighting Chart & Cards
     --------------------------------------------------------- */
  const svgSegmentsGroup = document.getElementById("domain-svg-segments");
  const domainCardsGrid = document.getElementById("domain-cards-grid");
  let selectedDomainKey = "d1";

  function renderDomains() {
    if (!svgSegmentsGroup || !domainCardsGrid || domains.length === 0) return;

    svgSegmentsGroup.innerHTML = "";
    domainCardsGrid.innerHTML = "";

    const totalWidth = 776;
    let currentX = 12;

    domains.forEach((dom) => {
      const segWidth = (dom.weight / 100) * totalWidth;
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("class", `domain-seg ${dom.key === selectedDomainKey ? "" : "is-dimmed"}`);
      g.dataset.domainKey = dom.key;

      const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      rect.setAttribute("x", String(currentX));
      rect.setAttribute("y", "14");
      rect.setAttribute("width", String(Math.max(0, segWidth - 4)));
      rect.setAttribute("height", "44");
      rect.setAttribute("rx", "6");
      rect.setAttribute("fill", dom.colorVar);

      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", String(currentX + (segWidth - 4) / 2));
      label.setAttribute("y", "41");
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("fill", "#ffffff");
      label.setAttribute("font-size", "13");
      label.setAttribute("font-weight", "800");
      label.textContent = `${dom.code}: ${dom.weight}%`;

      const subLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
      subLabel.setAttribute("x", String(currentX + (segWidth - 4) / 2));
      subLabel.setAttribute("y", "76");
      subLabel.setAttribute("text-anchor", "middle");
      subLabel.setAttribute("fill", "var(--text-secondary)");
      subLabel.setAttribute("font-size", "11");
      subLabel.setAttribute("font-weight", "700");
      subLabel.textContent = dom.name;

      g.appendChild(rect);
      g.appendChild(label);
      g.appendChild(subLabel);
      g.addEventListener("click", () => {
        selectedDomainKey = dom.key;
        renderDomains();
      });
      svgSegmentsGroup.appendChild(g);

      currentX += segWidth;

      // Domain Card
      const matchingLessons = lessons.filter((l) => (l.domainKeys || []).includes(dom.key));
      const coverageLabel =
        matchingLessons.length > 0
          ? `Covered in: ${matchingLessons.map((l) => `Lesson ${l.number}`).join(", ")}`
          : "Not covered yet — ready for a future lesson";

      const card = document.createElement("button");
      card.type = "button";
      card.className = `domain-card ${dom.key === selectedDomainKey ? "is-selected" : ""}`;
      card.setAttribute("aria-pressed", String(dom.key === selectedDomainKey));
      card.innerHTML = `
        <div class="domain-card__head">
          <span class="domain-card__code">${dom.code}</span>
          <span class="domain-card__weight">${dom.weight}%</span>
        </div>
        <h3>${dom.name}</h3>
        <p>${dom.summary}</p>
        <div class="domain-services">
          ${dom.services.map((s) => `<span class="service-tag">${s}</span>`).join("")}
        </div>
        <span class="lesson-meta-text">${coverageLabel}</span>
      `;
      card.addEventListener("click", () => {
        selectedDomainKey = dom.key;
        renderDomains();
      });
      domainCardsGrid.appendChild(card);
    });
  }

  renderDomains();
})();
