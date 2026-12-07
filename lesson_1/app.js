(() => {
  "use strict";

  const THEME_STORAGE_KEY = "aws-foundations-color-scheme";
  const REVIEW_STORAGE_KEY = "aws-foundations-reviewed-modules";

  /* ---------------------------------------------------------
     1. Theme Toggle (light-dark + explicit override)
     --------------------------------------------------------- */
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
     2. Reading Progress, Active TOC & Module Reviewed State
     --------------------------------------------------------- */
  const progressBar = document.getElementById("reading-progress-bar");
  const tocLinks = Array.from(document.querySelectorAll(".toc-list a[data-section]"));
  const markBtns = Array.from(document.querySelectorAll(".mark-complete-btn"));
  const moduleMeter = document.getElementById("module-progress-meter");
  const moduleCountEl = document.getElementById("module-progress-count");

  function updateReadingProgress() {
    if (!progressBar) return;
    const scrollTop = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 0;
    progressBar.style.width = `${pct.toFixed(1)}%`;
  }

  window.addEventListener("scroll", updateReadingProgress, { passive: true });
  updateReadingProgress();

  const sections = tocLinks
    .map((link) => document.getElementById(link.dataset.section))
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            tocLinks.forEach((a) => a.classList.toggle("is-current", a.dataset.section === id));
          }
        }
      },
      { rootMargin: "-25% 0px -65% 0px" }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  let reviewedModules = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(REVIEW_STORAGE_KEY) || "[]");
    if (Array.isArray(saved)) reviewedModules = new Set(saved.map(String));
  } catch {
    reviewedModules = new Set();
  }

  function syncReviewedUI() {
    markBtns.forEach((btn) => {
      const id = btn.dataset.markModule;
      const done = reviewedModules.has(id);
      btn.setAttribute("aria-pressed", String(done));
      btn.textContent = done ? "✓ Reviewed" : "Mark Reviewed";
      const parentModule = btn.closest(".module");
      const secId = parentModule?.id;
      if (secId) {
        const tocLink = document.querySelector(`.toc-list a[data-section="${CSS.escape(secId)}"]`);
        tocLink?.classList.toggle("is-reviewed", done);
      }
    });
    const count = reviewedModules.size;
    if (moduleMeter) moduleMeter.value = count;
    if (moduleCountEl) moduleCountEl.textContent = `${count} / 7 reviewed`;
  }

  markBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.markModule;
      if (reviewedModules.has(id)) {
        reviewedModules.delete(id);
      } else {
        reviewedModules.add(id);
      }
      try {
        localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify([...reviewedModules]));
      } catch {
        // Ignore storage restrictions
      }
      syncReviewedUI();
    });
  });

  syncReviewedUI();

  /* ---------------------------------------------------------
     Helper: Keyboard Arrow Navigation for Tablists
     --------------------------------------------------------- */
  function attachTablistKeys(tabs, activateFn) {
    tabs.forEach((tab, idx) => {
      tab.addEventListener("keydown", (e) => {
        let nextIdx = null;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
        if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        if (e.key === "Home") nextIdx = 0;
        if (e.key === "End") nextIdx = tabs.length - 1;
        if (nextIdx !== null) {
          e.preventDefault();
          tabs[nextIdx].focus();
          activateFn(tabs[nextIdx]);
        }
      });
    });
  }

  /* ---------------------------------------------------------
     3. Module 1: AWS Evolution Timeline
     --------------------------------------------------------- */
  const TIMELINE_DATA = {
    "2003": {
      badge: "2003 Milestone",
      title: "Internal Infrastructure Standardization",
      desc: "Amazon recognized that the standardized internal compute, storage, and messaging platforms built to handle massive retail web traffic could revolutionize how every organization on Earth manages technology."
    },
    "2004": {
      badge: "2004 Launch",
      title: "Amazon Simple Queue Service (SQS)",
      desc: "AWS launched its first public infrastructure service—Amazon SQS—marking the first step toward making distributed, decoupled cloud primitives accessible to external developers."
    },
    "2006": {
      badge: "2006 Core Services",
      title: "Amazon S3 & Amazon EC2",
      desc: "AWS introduced Simple Storage Service (S3) and Elastic Compute Cloud (EC2), establishing the foundational paradigm of on-demand IT resources over the internet with pay-as-you-go pricing."
    },
    "today": {
      badge: "Modern Era",
      title: "Global Supercomputing Infrastructure on Demand",
      desc: "AWS powers a massive portion of the global internet, allowing solo developers and global enterprises alike to deploy resilient, secure workloads across Regions and Availability Zones in minutes."
    }
  };

  const timelineTabs = Array.from(document.querySelectorAll(".timeline-node"));
  const timelineBadge = document.getElementById("timeline-badge");
  const timelineTitle = document.getElementById("timeline-title");
  const timelineDesc = document.getElementById("timeline-desc");
  const timelinePanel = document.getElementById("timeline-detail-box");

  function selectTimeline(tab) {
    const key = tab.dataset.milestone;
    const item = TIMELINE_DATA[key];
    if (!item) return;
    timelineTabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
    timelinePanel?.setAttribute("aria-labelledby", tab.id);
    if (timelineBadge) timelineBadge.textContent = item.badge;
    if (timelineTitle) timelineTitle.textContent = item.title;
    if (timelineDesc) timelineDesc.textContent = item.desc;
  }

  timelineTabs.forEach((tab) => tab.addEventListener("click", () => selectTimeline(tab)));
  attachTablistKeys(timelineTabs, selectTimeline);

  /* ---------------------------------------------------------
     4. Module 2: Four Pillars & Deployment Models
     --------------------------------------------------------- */
  const pillarTabs = Array.from(document.querySelectorAll(".pill-tab"));
  const pillarPanels = Array.from(document.querySelectorAll(".pillar-panel"));

  function selectPillar(tab) {
    const key = tab.dataset.pillar;
    pillarTabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
    pillarPanels.forEach((panel) => {
      const match = panel.id === `pillar-panel-${key}`;
      if (match) {
        panel.removeAttribute("hidden");
        panel.setAttribute("tabindex", "0");
      } else {
        panel.hidden = "until-found";
        panel.removeAttribute("tabindex");
      }
    });
  }

  pillarTabs.forEach((tab) => tab.addEventListener("click", () => selectPillar(tab)));
  attachTablistKeys(pillarTabs, selectPillar);

  pillarPanels.forEach((panel) => {
    panel.addEventListener("beforematch", () => {
      const key = panel.id.replace("pillar-panel-", "");
      const tab = pillarTabs.find((t) => t.dataset.pillar === key);
      if (tab) selectPillar(tab);
    });
  });

  const DEPLOY_DATA = {
    cloud: {
      title: "Cloud-Based Deployment",
      summary: "All components of the application run entirely in the AWS Cloud. Applications are either migrated directly from legacy environments or built natively in the cloud to maximize elasticity and pay-as-you-go pricing.",
      infra: "100% AWS Managed Hardware",
      cost: "Variable OpEx (Pay-As-You-Go)",
      use: "Cloud-native apps, rapid scaling, global launches",
      awsActive: true,
      onpremActive: false,
      arrows: { aws: true, onprem: false, bridge: false }
    },
    onprem: {
      title: "On-Premises Deployment (Private Cloud)",
      summary: "Resources are deployed locally in traditional data centers using virtualization tools. While this offers direct hardware control and dedicated low latency, it lacks the elasticity and economic scale of the public cloud.",
      infra: "Customer-Owned Data Centers",
      cost: "Heavy Upfront CapEx & Maintenance",
      use: "Direct hardware control, isolated local environments",
      awsActive: false,
      onpremActive: true,
      arrows: { aws: false, onprem: true, bridge: false }
    },
    hybrid: {
      title: "Hybrid Deployment",
      summary: "Cloud-based resources and on-premises infrastructure work together seamlessly. Ideal for organizations that must retain legacy applications locally due to strict regulatory mandates while using the cloud for analytics and web scale.",
      infra: "Integrated Cloud + Local Data Center",
      cost: "Blended CapEx + Elastic Cloud OpEx",
      use: "Regulated industries, phased cloud migrations",
      awsActive: true,
      onpremActive: true,
      arrows: { aws: true, onprem: true, bridge: true }
    }
  };

  const deployTabs = Array.from(document.querySelectorAll("[data-deploy]"));
  const zoneAws = document.getElementById("svg-zone-aws");
  const zoneOnprem = document.getElementById("svg-zone-onprem");
  const arrowAws = document.getElementById("arrow-user-aws");
  const arrowOnprem = document.getElementById("arrow-user-onprem");
  const arrowBridge = document.getElementById("arrow-hybrid-bridge");

  function selectDeploy(tab) {
    const key = tab.dataset.deploy;
    const data = DEPLOY_DATA[key];
    if (!data) return;

    deployTabs.forEach((t) => {
      const active = t === tab;
      t.setAttribute("aria-selected", String(active));
      t.classList.toggle("is-selected", active);
    });

    document.getElementById("deploy-title").textContent = data.title;
    document.getElementById("deploy-summary").textContent = data.summary;
    document.getElementById("deploy-infra").textContent = data.infra;
    document.getElementById("deploy-cost").textContent = data.cost;
    document.getElementById("deploy-use").textContent = data.use;

    zoneAws?.classList.toggle("is-dimmed", !data.awsActive);
    zoneOnprem?.classList.toggle("is-dimmed", !data.onpremActive);
    arrowAws?.classList.toggle("is-hidden", !data.arrows.aws);
    arrowOnprem?.classList.toggle("is-hidden", !data.arrows.onprem);
    arrowBridge?.classList.toggle("is-hidden", !data.arrows.bridge);
  }

  deployTabs.forEach((tab) => tab.addEventListener("click", () => selectDeploy(tab)));
  attachTablistKeys(deployTabs, selectDeploy);

  /* ---------------------------------------------------------
     5. Module 3: 6 Advantages Filter & Capacity Simulator
     --------------------------------------------------------- */
  const advFilters = Array.from(document.querySelectorAll("[data-adv-filter]"));
  const advCards = Array.from(document.querySelectorAll("#advantages-grid .adv-card"));

  advFilters.forEach((chip) => {
    chip.addEventListener("click", () => {
      const cat = chip.dataset.advFilter;
      advFilters.forEach((c) => {
        const active = c === chip;
        c.setAttribute("aria-pressed", String(active));
        c.classList.toggle("is-selected", active);
      });
      advCards.forEach((card) => {
        card.hidden = cat !== "all" && card.dataset.category !== cat;
      });
    });
  });

  const DEMAND_SCENARIOS = {
    viral: {
      demand: "M 60 198 C 160 194, 240 185, 290 120 C 330 62, 370 42, 415 50 C 470 60, 515 155, 690 165",
      aws: "M 60 192 C 160 188, 238 178, 286 112 C 328 54, 370 35, 418 44 C 475 54, 518 148, 690 158",
      waste: "M 60 125 L 286 125 C 238 185, 160 194, 60 198 Z M 498 125 L 690 125 L 690 165 C 570 158, 520 142, 498 125 Z",
      crash: "M 286 125 C 330 62, 370 42, 415 50 C 455 58, 480 96, 498 125 Z",
      insight: "<strong>Viral Launch Spike:</strong> Fixed on-premises servers pay for idle hardware early on, then <strong>crash</strong> when viral traffic exceeds physical capacity. AWS scales out elastically in minutes and scales back down when traffic subsides."
    },
    seasonal: {
      demand: "M 60 185 Q 130 182, 175 110 T 290 180 Q 370 185, 430 65 T 565 178 Q 625 182, 690 160",
      aws: "M 60 179 Q 130 176, 175 102 T 290 173 Q 370 178, 430 57 T 565 170 Q 625 175, 690 153",
      waste: "M 60 125 L 160 125 Q 115 182, 60 185 Z M 235 125 L 385 125 Q 320 182, 235 125 Z M 505 125 L 690 125 L 690 160 Q 590 180, 505 125 Z",
      crash: "M 160 125 Q 175 96, 200 125 Z M 385 125 Q 430 40, 505 125 Z",
      insight: "<strong>Seasonal Retail Peak:</strong> Holiday and event traffic surges exceed fixed capacity, risking outages during peak sales—while off-peak months leave expensive servers sitting idle."
    },
    steady: {
      demand: "M 60 202 C 190 192, 330 168, 460 132 C 560 104, 625 82, 690 64",
      aws: "M 60 195 C 190 185, 330 160, 460 124 C 560 96, 625 74, 690 56",
      waste: "M 60 125 L 485 125 C 350 165, 200 192, 60 202 Z",
      crash: "M 485 125 C 565 102, 625 82, 690 64 L 690 125 Z",
      insight: "<strong>Gradual Growth:</strong> Even steady growth traps CapEx buyers between over-spending early and scrambling to rack new servers once demand crosses the fixed line."
    }
  };

  const demandBtns = Array.from(document.querySelectorAll("[data-demand]"));
  const demandPath = document.getElementById("chart-demand-path");
  const awsPath = document.getElementById("chart-aws-path");
  const wastePath = document.getElementById("chart-waste-area");
  const crashPath = document.getElementById("chart-crash-area");
  const capInsight = document.getElementById("capacity-insight");

  function renderDemand(key) {
    const s = DEMAND_SCENARIOS[key];
    if (!s) return;
    demandPath?.setAttribute("d", s.demand);
    awsPath?.setAttribute("d", s.aws);
    wastePath?.setAttribute("d", s.waste);
    crashPath?.setAttribute("d", s.crash);
    if (capInsight) capInsight.innerHTML = s.insight;
  }

  demandBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      demandBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-selected", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderDemand(btn.dataset.demand);
    });
  });
  renderDemand("viral");

  /* ---------------------------------------------------------
     6. Module 4: Global Infrastructure Explorer
     --------------------------------------------------------- */
  const INFRA_DATA = {
    region: {
      badge: "Layer 1 of 4",
      title: "AWS Regions",
      desc: "An AWS Region is a physical geographic location in the world containing groups of isolated data centers (such as Paris, Tokyo, São Paulo, Dublin <code>eu-west-1</code>, Singapore <code>ap-southeast-1</code>, and Ohio).",
      bullets: [
        "<strong>Strict Isolation:</strong> AWS does not automatically replicate data across Regions. Data stored in Dublin stays exclusively in Dublin unless you configure replication.",
        "<strong>4 Selection Criteria:</strong> Compliance &amp; data governance (e.g., EU GDPR), proximity to users (latency), service availability, and pricing variations.",
        "<strong>Specialized Regions:</strong> <strong>AWS GovCloud</strong> (isolated US government compliance) and <strong>China Regions</strong> (Beijing &amp; Ningxia requiring dedicated local accounts)."
      ]
    },
    az: {
      badge: "Layer 2 of 4",
      title: "Availability Zones (AZs)",
      desc: "Every AWS Region contains a minimum of <strong>three physically separate Availability Zones</strong>—the most granular geographic level a customer can specify when deploying resources.",
      bullets: [
        "<strong>Physical Separation:</strong> AZs sit several kilometers apart to isolate localized disasters (floods, power grid failures, lightning) while remaining within <strong>100 km (60 miles)</strong> of each other.",
        "<strong>Redundant Utilities:</strong> Each AZ consists of one or more discrete data centers with independent power, networking, and cooling.",
        "<strong>High-Speed Links:</strong> Interconnected by dedicated, high-bandwidth fiber-optic networks for low-latency synchronous replication."
      ]
    },
    dc: {
      badge: "Layer 3 of 4",
      title: "Data Centers & Custom Hardware",
      desc: "Data centers host the actual physical server hardware inside each Availability Zone. Customers deploy into AZs and never select individual data centers.",
      bullets: [
        "<strong>Physical Security:</strong> AWS continuously monitors environmental risks and keeps exact physical data center locations hidden.",
        "<strong>Custom ODM Hardware:</strong> AWS utilizes custom networking equipment sourced directly from Original Device Manufacturers (ODMs) for efficiency and reliability."
      ]
    },
    edge: {
      badge: "Layer 4 of 4",
      title: "Edge Locations & Points of Presence",
      desc: "To lower network latency for end users worldwide, AWS operates 700+ Points of Presence across major metropolitan cities.",
      bullets: [
        "<strong>Amazon CloudFront &amp; Route 53:</strong> CloudFront (CDN) and Route 53 (DNS) automatically route user requests to the nearest Edge Location.",
        "<strong>Regional Edge Caches:</strong> Hold less-frequently requested content that ages out of an Edge Location cache so requests avoid traveling all the way back to origin servers."
      ]
    }
  };

  const infraBtns = Array.from(document.querySelectorAll("[data-infra]"));
  const infraGroups = Array.from(document.querySelectorAll("[data-infra-group]"));

  function selectInfra(btn) {
    const key = btn.dataset.infra;
    const data = INFRA_DATA[key];
    if (!data) return;

    infraBtns.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
    infraGroups.forEach((g) => {
      g.classList.toggle("is-dimmed", g.dataset.infraGroup !== key);
    });

    document.getElementById("infra-badge").textContent = data.badge;
    document.getElementById("infra-title").textContent = data.title;
    document.getElementById("infra-desc").innerHTML = data.desc;
    const list = document.getElementById("infra-bullets");
    if (list) {
      list.innerHTML = data.bullets.map((b) => `<li>${b}</li>`).join("");
    }
  }

  infraBtns.forEach((btn) => btn.addEventListener("click", () => selectInfra(btn)));
  attachTablistKeys(infraBtns, selectInfra);
  selectInfra(infraBtns[0]);

  /* ---------------------------------------------------------
     7. Module 5: High Availability & Fault Tolerance Simulator
     --------------------------------------------------------- */
  let simArch = "multiaz";
  let simFault = "healthy";

  const archBtns = Array.from(document.querySelectorAll("[data-arch]"));
  const faultBtns = Array.from(document.querySelectorAll("[data-fault]"));

  function updateResilienceSim() {
    const az1 = document.getElementById("sim-ie-az1");
    const az2 = document.getElementById("sim-ie-az2");
    const az3 = document.getElementById("sim-ie-az3");
    const sg = document.getElementById("sim-region-sg");
    const flowIe = document.getElementById("sim-flow-ie");
    const flowSg = document.getElementById("sim-flow-sg");

    const az1Status = document.getElementById("sim-az1-status");
    const az2Status = document.getElementById("sim-az2-status");
    const az3Status = document.getElementById("sim-az3-status");
    const sgStatus = document.getElementById("sim-sg-status");

    const badge = document.getElementById("sim-outcome-badge");
    const text = document.getElementById("sim-outcome-text");

    const setNodeState = (group, statusEl, state) => {
      const box = group?.querySelector(".sim-az-node");
      const srv = group?.querySelector(".sim-server");
      box?.classList.remove("is-failed", "is-inactive");
      srv?.classList.remove("is-failed");
      statusEl?.classList.remove("is-failed");

      if (state === "failed") {
        box?.classList.add("is-failed");
        srv?.classList.add("is-failed");
        statusEl?.classList.add("is-failed");
        if (statusEl) statusEl.textContent = "FAILED";
      } else if (state === "inactive") {
        box?.classList.add("is-inactive");
        if (statusEl) statusEl.textContent = "UNUSED";
      } else {
        if (statusEl) statusEl.textContent = state;
      }
    };

    const usesAz23 = simArch !== "single";
    const usesSg = simArch === "multiregion";

    if (simFault === "healthy") {
      setNodeState(az1, az1Status, "ONLINE");
      setNodeState(az2, az2Status, usesAz23 ? "ONLINE" : "inactive");
      setNodeState(az3, az3Status, usesAz23 ? "ONLINE" : "inactive");
      setNodeState(sg, sgStatus, usesSg ? "ACTIVE / SYNC" : "inactive");

      flowIe?.setAttribute("class", "sim-flow sim-flow--active");
      flowIe?.setAttribute("marker-end", "url(#arrowhead-ok)");
      flowSg?.setAttribute("class", usesSg ? "sim-flow sim-flow--active" : "sim-flow sim-flow--idle");

      badge.className = "status-pill status-pill--ok";
      badge.textContent = simArch === "single" ? "RUNNING (NO REDUNDANCY)" : simArch === "multiaz" ? "HIGHLY AVAILABLE" : "GLOBAL FAULT TOLERANT";
      text.innerHTML =
        simArch === "single"
          ? "All servers sit in a single Availability Zone (like a single coffee shop). Healthy right now, but vulnerable to any local outage."
          : simArch === "multiaz"
            ? "Identical servers run across 3 Availability Zones in <code>eu-west-1</code> (Ireland). Ready for automated Multi-AZ failover."
            : "Active across Ireland (<code>eu-west-1</code>) and Singapore (<code>ap-southeast-1</code>)—low latency for Asia plus cross-Region failover.";
    } else if (simFault === "az-outage") {
      setNodeState(az1, az1Status, "failed");
      setNodeState(az2, az2Status, usesAz23 ? "FAILOVER OK" : "inactive");
      setNodeState(az3, az3Status, usesAz23 ? "FAILOVER OK" : "inactive");
      setNodeState(sg, sgStatus, usesSg ? "ACTIVE / SYNC" : "inactive");

      if (simArch === "single") {
        flowIe?.setAttribute("class", "sim-flow sim-flow--idle");
        flowSg?.setAttribute("class", "sim-flow sim-flow--idle");
        badge.className = "status-pill status-pill--err";
        badge.textContent = "TOTAL OUTAGE";
        text.innerHTML = "<strong>Service Down!</strong> Because everything ran in AZ 1a, a localized power failure halted the entire application—just like the single coffee shop losing power.";
      } else {
        flowIe?.setAttribute("class", "sim-flow sim-flow--failover");
        flowIe?.setAttribute("marker-end", "url(#arrowhead-aws)");
        flowSg?.setAttribute("class", usesSg ? "sim-flow sim-flow--active" : "sim-flow sim-flow--idle");
        badge.className = "status-pill status-pill--ok";
        badge.textContent = "ZERO CUSTOMER DISRUPTION";
        text.innerHTML = "<strong>Multi-AZ Failover Succeeded!</strong> AZ 1a went offline, and automated failover instantly routed shoppers to surviving AZ 1b and AZ 1c in <code>eu-west-1</code>.";
      }
    } else if (simFault === "region-outage") {
      setNodeState(az1, az1Status, "failed");
      setNodeState(az2, az2Status, usesAz23 ? "failed" : "inactive");
      setNodeState(az3, az3Status, usesAz23 ? "failed" : "inactive");
      setNodeState(sg, sgStatus, usesSg ? "FAILOVER OK" : "inactive");

      flowIe?.setAttribute("class", "sim-flow sim-flow--idle");
      if (usesSg) {
        flowSg?.setAttribute("class", "sim-flow sim-flow--failover");
        badge.className = "status-pill status-pill--warn";
        badge.textContent = "CROSS-REGION FAILOVER";
        text.innerHTML = "<strong>Multi-Region Resilience!</strong> Even during a rare full-Region outage in Ireland, operations fail over smoothly to Singapore (<code>ap-southeast-1</code>).";
      } else {
        flowSg?.setAttribute("class", "sim-flow sim-flow--idle");
        badge.className = "status-pill status-pill--err";
        badge.textContent = "REGION DOWNTIME";
        text.innerHTML = "<strong>Regional Outage Impact:</strong> Multi-AZ protects against AZ failures, but without a secondary Region like <code>ap-southeast-1</code>, a full Region interruption causes downtime.";
      }
    }
  }

  archBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      simArch = btn.dataset.arch;
      archBtns.forEach((b) => {
        b.classList.toggle("is-selected", b === btn);
        b.setAttribute("aria-pressed", String(b === btn));
      });
      updateResilienceSim();
    });
  });

  faultBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      simFault = btn.dataset.fault;
      faultBtns.forEach((b) => {
        b.classList.toggle("is-selected", b === btn);
        b.setAttribute("aria-pressed", String(b === btn));
      });
      updateResilienceSim();
    });
  });

  updateResilienceSim();

  /* ---------------------------------------------------------
     8. Module 6: Shared Responsibility Stack & Mini Drill
     --------------------------------------------------------- */
  const SEC_LAYERS = {
    data: {
      badge: "Customer Owns (Security IN the Cloud)",
      badgeClass: "badge badge--cust",
      title: "Data Management, Encryption & Compliance",
      desc: "Customers maintain complete ownership over access control policies, enforcing server-side or client-side data encryption, and ensuring regulatory compliance for customer data. AWS has no backdoor access to your encryption keys.",
      analogy: "Home Analogy: Deciding who gets a copy of the front door key and locking valuables inside your personal safe."
    },
    app: {
      badge: "Customer Owns (Security IN the Cloud)",
      badgeClass: "badge badge--cust",
      title: "Applications, APIs & Security Group Firewalls",
      desc: "Securing your application code, configuring network firewall rules (Security Groups), and protecting APIs are customer responsibilities.",
      analogy: "Home Analogy: Shutting and locking the door when you leave and arming your home security alarm."
    },
    os: {
      badge: "Customer Owns (Security IN the Cloud)",
      badgeClass: "badge badge--cust",
      title: "Guest Operating System & Patching",
      desc: "Customers control guest OS installation, user account creation, and security patching on infrastructure services like EC2. AWS has no backdoor access into your operating systems and cannot install OS updates for you.",
      analogy: "Home Analogy: Maintaining the interior appliances and locking interior doors inside your house."
    },
    hypervisor: {
      badge: "AWS Owns (Security OF the Cloud)",
      badgeClass: "badge badge--accent",
      title: "Network & Hypervisor Virtualization Isolation",
      desc: "AWS secures the physical network infrastructure and manages the hypervisor virtualization software that enforces strict isolation between different customer workloads.",
      analogy: "Home Analogy: Soundproof, reinforced party walls separating neighboring residences."
    },
    physical: {
      badge: "AWS Owns (Security OF the Cloud)",
      badgeClass: "badge badge--accent",
      title: "Physical Layer (Facilities, Guards, Hardware)",
      desc: "AWS protects physical data centers through facility access controls, perimeter guards, biometric security, lockboxes, and secure hardware destruction.",
      analogy: "Home Analogy: The builder constructing four strong walls, a solid roof, and the physical front door lock."
    }
  };

  const stackLayers = Array.from(document.querySelectorAll("[data-sec-layer]"));
  stackLayers.forEach((btn) => {
    btn.addEventListener("click", () => {
      const data = SEC_LAYERS[btn.dataset.secLayer];
      if (!data) return;
      stackLayers.forEach((b) => b.classList.toggle("is-selected", b === btn));
      const badge = document.getElementById("sec-owner-badge");
      badge.className = data.badgeClass;
      badge.textContent = data.badge;
      document.getElementById("sec-layer-title").textContent = data.title;
      document.getElementById("sec-layer-desc").textContent = data.desc;
      document.getElementById("sec-layer-analogy").innerHTML = `<strong>${data.analogy.split(":")[0]}:</strong>${data.analogy.split(":")[1]}`;
    });
  });

  const drillRows = Array.from(document.querySelectorAll(".drill-row"));
  const drillScoreEl = document.getElementById("drill-score");

  function updateDrillScore() {
    const answered = drillRows.filter((r) => r.dataset.answered === "true").length;
    const correct = drillRows.filter((r) => r.dataset.isCorrect === "true").length;
    if (drillScoreEl) drillScoreEl.textContent = `${correct} / ${drillRows.length} correct (${answered} answered)`;
  }

  drillRows.forEach((row) => {
    const correctOwner = row.dataset.correct;
    const choices = Array.from(row.querySelectorAll(".drill-choice"));
    const fb = row.querySelector(".drill-feedback");

    choices.forEach((btn) => {
      btn.addEventListener("click", () => {
        const pick = btn.dataset.pick;
        const isRight = pick === correctOwner;
        row.dataset.answered = "true";
        row.dataset.isCorrect = String(isRight);
        choices.forEach((b) => b.classList.remove("is-correct", "is-wrong"));
        btn.classList.add(isRight ? "is-correct" : "is-wrong");
        if (fb) {
          fb.textContent = isRight ? "✓ Correct" : `✗ ${correctOwner.toUpperCase()}`;
          fb.style.color = isRight ? "var(--ok-color)" : "var(--err-color)";
        }
        updateDrillScore();
      });
    });
  });

  /* ---------------------------------------------------------
     9. AWS Cloud Practitioner (CLF-C02) Practice Exam
     --------------------------------------------------------- */
  const QUESTIONS = [
    {
      id: "q1",
      domain: "Cloud Concepts",
      type: "single",
      prompt: "A retail startup wants to launch a new web application without purchasing physical servers or committing to long-term hardware contracts. Which core definition best describes AWS Cloud computing?",
      options: [
        "Purchasing dedicated physical server racks housed in a leased colocation facility",
        "On-demand delivery of IT resources over the internet with pay-as-you-go pricing",
        "Deploying virtualization software exclusively inside an internal corporate data center",
        "Pre-paying for maximum peak server capacity three years in advance"
      ],
      correct: [1],
      explanation: "Cloud computing is defined as the on-demand delivery of IT resources over the internet with pay-as-you-go pricing—eliminating upfront hardware purchases and long-term contracts."
    },
    {
      id: "q2",
      domain: "Cloud Concepts",
      type: "single",
      prompt: "A healthcare company must keep legacy patient-record databases in its own data center due to strict local regulatory mandates, while using AWS for scalable web analytics and public endpoints. Which deployment model should it adopt?",
      options: [
        "Cloud-based deployment",
        "On-premises (private cloud) deployment only",
        "Hybrid deployment",
        "Single-Availability-Zone deployment"
      ],
      correct: [2],
      explanation: "Hybrid deployment connects cloud-based resources with on-premises infrastructure, allowing organizations to keep regulated legacy systems locally while leveraging cloud analytics and scalability."
    },
    {
      id: "q3",
      domain: "Cloud Concepts",
      type: "multi",
      prompt: "Which TWO benefits represent FINANCIAL advantages of moving from traditional on-premises infrastructure to the AWS Cloud? (Select TWO)",
      options: [
        "Trading Capital Expense (CapEx) for Variable Expense (OpEx)",
        "Routing user traffic through Amazon CloudFront Edge Locations",
        "Benefiting from massive economies of scale across hundreds of thousands of customers",
        "Synchronous low-latency replication between Availability Zones",
        "Deploying guest OS patches automatically via AWS hypervisors"
      ],
      correct: [0, 2],
      explanation: "Trading CapEx for Variable Expense (OpEx) and benefiting from AWS's massive economies of scale (along with eliminating data center maintenance spending) are primary financial advantages. Note that AWS never patches your guest OS."
    },
    {
      id: "q4",
      domain: "Cloud Concepts",
      type: "single",
      prompt: "Before migrating to AWS, an engineering team had to wait 8 weeks for new servers to be procured and racked before running experiments. Which AWS advantage directly solves this bottleneck?",
      options: [
        "Increase speed and agility",
        "Strict cross-Region isolation",
        "Regional Edge Caches",
        "Hardware destruction controls"
      ],
      correct: [0],
      explanation: "Increased speed and agility reduces the time to make compute resources available from weeks to minutes—lowering the cost of experimentation so teams innovate faster."
    },
    {
      id: "q5",
      domain: "Global Infrastructure & Resilience",
      type: "single",
      prompt: "A European company stores customer records in the Dublin AWS Region (eu-west-1) to comply with EU data governance laws. Will AWS automatically copy that data to Ohio or Singapore?",
      options: [
        "Yes, AWS automatically replicates all Region data globally for fault tolerance",
        "Yes, data is automatically mirrored to the nearest Regional Edge Cache",
        "No, AWS Regions are strictly isolated and AWS does not automatically replicate data across Regions",
        "Only if the customer deploys resources into three Availability Zones"
      ],
      correct: [2],
      explanation: "AWS Regions are strictly isolated from one another. Data stored in Dublin remains exclusively in Dublin unless the customer intentionally configures cross-Region replication."
    },
    {
      id: "q6",
      domain: "Global Infrastructure & Resilience",
      type: "multi",
      prompt: "Which TWO statements accurately describe AWS Availability Zones (AZs)? (Select TWO)",
      options: [
        "Every AWS Region contains at least three physically separate Availability Zones",
        "Customers can select individual physical data centers inside an Availability Zone",
        "AZs in a Region are separated by several kilometers (within 100 km) and linked via high-bandwidth fiber optics",
        "Availability Zones are synonymous with Amazon CloudFront Edge Locations",
        "Data stored in one AZ is automatically replicated to every other AWS Region"
      ],
      correct: [0, 2],
      explanation: "Every AWS Region has at least 3 AZs separated by several kilometers (but within 100 km of each other) and linked by dedicated high-bandwidth fiber-optic networks. Customers specify AZs, never individual data centers."
    },
    {
      id: "q7",
      domain: "Global Infrastructure & Resilience",
      type: "single",
      prompt: "Which AWS components are part of Points of Presence in major metropolitan cities to lower latency for end users globally, and what happens when infrequently accessed objects age out of an Edge cache?",
      options: [
        "AWS GovCloud and China Regions handle global DNS and CDN caching",
        "Amazon CloudFront and Amazon Route 53 use Edge Locations, backed by Regional Edge Caches",
        "Availability Zones act as Edge Locations and replicate to on-premises racks",
        "Original Device Manufacturers (ODMs) host Regional Edge Caches inside customer offices"
      ],
      correct: [1],
      explanation: "Amazon CloudFront (CDN) and Amazon Route 53 (DNS) route users to the nearest Edge Location. If content is requested infrequently and drops out of an edge cache, Regional Edge Caches hold it to avoid fetching all the way from origin servers."
    },
    {
      id: "q8",
      domain: "Global Infrastructure & Resilience",
      type: "single",
      prompt: "When selecting an AWS Region for a new global workload, which set of four criteria should an architect evaluate?",
      options: [
        "Hypervisor version, ODM vendor, CapEx budget, and barista staffing",
        "Compliance & data governance, user proximity (latency), service availability, and pricing variations",
        "Guest OS patch schedule, Security Group count, SQS queue depth, and fiber cable brand",
        "Number of data centers per AZ, perimeter guard shifts, and local cooling tariffs"
      ],
      correct: [1],
      explanation: "The four Region selection criteria are: (1) compliance and data governance, (2) proximity to users for low latency, (3) availability of required AWS services, and (4) regional pricing variations."
    },
    {
      id: "q9",
      domain: "Global Infrastructure & Resilience",
      type: "single",
      prompt: "A Seattle-based e-commerce company deploys identical virtual servers across three Availability Zones in eu-west-1 (Ireland) and also deploys resources in ap-southeast-1 (Singapore). What is the primary architectural benefit of combining Multi-AZ and Multi-Region strategies?",
      options: [
        "It eliminates the need for the customer to configure Security Groups",
        "Multi-AZ survives localized utility outages within a Region, while Multi-Region serves Asian users with low latency and survives full-Region interruptions",
        "It guarantees AWS will automatically patch the guest operating system on all servers",
        "It converts variable OpEx billing into fixed upfront CapEx contracts"
      ],
      correct: [1],
      explanation: "Multi-AZ deployment protects against single-AZ utility or facility failures via automated failover, while adding a secondary Region like ap-southeast-1 improves regional latency and provides failover during rare full-Region outages."
    },
    {
      id: "q10",
      domain: "Security & Shared Responsibility",
      type: "single",
      prompt: "Under the AWS Shared Responsibility Model, how are security duties divided between AWS and the customer?",
      options: [
        "AWS is responsible for security IN the cloud; the customer is responsible for security OF the cloud",
        "AWS is responsible for security OF the cloud; the customer is responsible for security IN the cloud",
        "AWS manages all security layers including guest OS patching and application code",
        "The customer is responsible for physical perimeter guards and hardware destruction"
      ],
      correct: [1],
      explanation: "AWS is responsible for security OF the cloud (physical facilities, hardware, physical networking, hypervisor), while the customer is responsible for security IN the cloud (guest OS, applications, Security Groups, IAM, data encryption)."
    },
    {
      id: "q11",
      domain: "Security & Shared Responsibility",
      type: "multi",
      prompt: "Which TWO security tasks are strictly the CUSTOMER'S responsibility under the AWS Shared Responsibility Model? (Select TWO)",
      options: [
        "Installing security updates and patches on the guest operating system",
        "Securing the hypervisor virtualization software isolating customer workloads",
        "Managing biometric access and perimeter guards at AWS data centers",
        "Configuring network firewall rules (Security Groups) and encrypting customer data",
        "Replacing failed physical hard drives inside AWS server racks"
      ],
      correct: [0, 3],
      explanation: "Guest OS patching, Security Group firewall configuration, and customer data encryption belong to the customer (security IN the cloud). AWS has no backdoor into your guest OS or keys. Physical security, drive replacement, and the hypervisor belong to AWS."
    },
    {
      id: "q12",
      domain: "Global Infrastructure & Resilience",
      type: "single",
      prompt: "How does Fault Tolerance differ from High Availability when designing cloud architectures?",
      options: [
        "High availability eliminates hardware entirely, whereas fault tolerance requires on-premises servers",
        "High availability keeps an application accessible with minimal downtime via failover, while fault tolerance builds resilience into every layer so it continues without interruption even if multiple components fail",
        "Fault tolerance applies only to Amazon Route 53, while high availability applies only to S3",
        "They are identical terms for deploying inside a single Availability Zone"
      ],
      correct: [1],
      explanation: "High availability ensures minimal downtime when a component fails and another takes over; fault tolerance builds redundancy into every operational layer so the system continues operating with zero interruption even when multiple underlying components fail."
    }
  ];

  let examMode = "study";
  let examSubmitted = false;
  let showIncorrectOnly = false;
  let timerSeconds = 15 * 60;
  let timerInterval = null;
  const userAnswers = {};
  const flaggedQuestions = new Set();

  const questionsContainer = document.getElementById("quiz-questions-container");
  const navContainer = document.getElementById("exam-navigator");
  const quizForm = document.getElementById("aws-quiz-form");
  const modeStudyBtn = document.getElementById("mode-study");
  const modeExamBtn = document.getElementById("mode-exam");
  const timerEl = document.getElementById("exam-timer");
  const answeredCountEl = document.getElementById("exam-answered-count");
  const flaggedCountEl = document.getElementById("exam-flagged-count");
  const examProgressBar = document.getElementById("exam-progress-bar");
  const resultsPanel = document.getElementById("exam-results-panel");
  const reviewIncorrectBtn = document.getElementById("review-incorrect-btn");
  const resetExamBtn = document.getElementById("reset-exam-btn");
  const retakeExamBtn = document.getElementById("retake-exam-btn");

  function arraysEqual(a, b) {
    if (a.length !== b.length) return false;
    const sa = [...a].sort((x, y) => x - y);
    const sb = [...b].sort((x, y) => x - y);
    return sa.every((val, i) => val === sb[i]);
  }

  function renderQuestions() {
    if (!questionsContainer || !navContainer) return;
    questionsContainer.innerHTML = "";
    navContainer.innerHTML = "";

    QUESTIONS.forEach((q, idx) => {
      const qNum = idx + 1;
      const isMulti = q.type === "multi";
      const inputType = isMulti ? "checkbox" : "radio";

      // Navigator pill
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "nav-pill";
      pill.id = `nav-pill-${q.id}`;
      pill.textContent = String(qNum);
      pill.setAttribute("aria-label", `Jump to question ${qNum}`);
      pill.addEventListener("click", () => {
        const card = document.getElementById(`card-${q.id}`);
        if (card) {
          card.hidden = false;
          card.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
      navContainer.appendChild(pill);

      // Question Card
      const card = document.createElement("article");
      card.className = "quiz-question";
      card.id = `card-${q.id}`;

      const head = document.createElement("div");
      head.className = "quiz-question__head";
      head.innerHTML = `
        <div class="quiz-question__meta">
          <span class="q-num-badge">Q${qNum} of ${QUESTIONS.length}</span>
          <span class="q-domain-badge">${q.domain}</span>
          <span class="q-type-badge">${isMulti ? "Select TWO" : "Single Choice"}</span>
        </div>
      `;

      const flagBtn = document.createElement("button");
      flagBtn.type = "button";
      flagBtn.className = "flag-btn";
      flagBtn.setAttribute("aria-pressed", "false");
      flagBtn.textContent = "Flag for Review";
      flagBtn.addEventListener("click", () => {
        if (flaggedQuestions.has(q.id)) {
          flaggedQuestions.delete(q.id);
        } else {
          flaggedQuestions.add(q.id);
        }
        flagBtn.setAttribute("aria-pressed", String(flaggedQuestions.has(q.id)));
        flagBtn.textContent = flaggedQuestions.has(q.id) ? "⚑ Flagged" : "Flag for Review";
        updateExamStatus();
      });
      head.appendChild(flagBtn);
      card.appendChild(head);

      const fieldset = document.createElement("fieldset");
      fieldset.className = "quiz-fieldset";
      const legend = document.createElement("legend");
      legend.className = "quiz-legend";
      legend.textContent = q.prompt;
      fieldset.appendChild(legend);

      const optionsWrap = document.createElement("div");
      optionsWrap.className = "quiz-options";

      q.options.forEach((optText, optIdx) => {
        const inputId = `${q.id}-opt-${optIdx}`;
        const label = document.createElement("label");
        label.className = "quiz-option";
        label.setAttribute("for", inputId);

        const input = document.createElement("input");
        input.type = inputType;
        input.id = inputId;
        input.name = q.id;
        input.value = String(optIdx);

        input.addEventListener("change", () => {
          const checked = Array.from(optionsWrap.querySelectorAll("input:checked")).map((el) => Number(el.value));
          if (isMulti && checked.length > 2) {
            input.checked = false;
            return;
          }
          userAnswers[q.id] = checked;
          updateExamStatus();
        });

        const span = document.createElement("span");
        span.textContent = optText;

        label.appendChild(input);
        label.appendChild(span);
        optionsWrap.appendChild(label);
      });

      fieldset.appendChild(optionsWrap);
      card.appendChild(fieldset);

      // Study Mode Check Button + Explanation Container
      const actions = document.createElement("div");
      actions.className = "quiz-question__actions";

      const checkBtn = document.createElement("button");
      checkBtn.type = "button";
      checkBtn.className = "btn btn--small";
      checkBtn.textContent = "Check Answer";
      checkBtn.hidden = examMode !== "study";
      checkBtn.addEventListener("click", () => revealQuestionFeedback(q, card));
      actions.appendChild(checkBtn);
      card.appendChild(actions);

      const expBox = document.createElement("div");
      expBox.className = "quiz-explanation";
      expBox.id = `exp-${q.id}`;
      expBox.hidden = true;
      expBox.setAttribute("aria-live", "polite");
      card.appendChild(expBox);

      questionsContainer.appendChild(card);
    });

    updateExamStatus();
  }

  function revealQuestionFeedback(q, card) {
    const picked = userAnswers[q.id] || [];
    const isCorrect = arraysEqual(picked, q.correct);
    const expBox = document.getElementById(`exp-${q.id}`);
    const labels = Array.from(card.querySelectorAll(".quiz-option"));

    labels.forEach((lbl, idx) => {
      lbl.classList.remove("is-correct-choice", "is-wrong-choice");
      if (q.correct.includes(idx)) {
        lbl.classList.add("is-correct-choice");
      } else if (picked.includes(idx)) {
        lbl.classList.add("is-wrong-choice");
      }
    });

    if (expBox) {
      expBox.hidden = false;
      expBox.className = `quiz-explanation ${isCorrect ? "quiz-explanation--ok" : "quiz-explanation--err"}`;
      const verdict = picked.length === 0 ? "Not answered." : isCorrect ? "Correct!" : "Incorrect.";
      expBox.innerHTML = `<strong>${verdict}</strong> ${q.explanation}`;
    }

    const pill = document.getElementById(`nav-pill-${q.id}`);
    if (pill) {
      pill.classList.remove("is-correct", "is-incorrect");
      pill.classList.add(isCorrect ? "is-correct" : "is-incorrect");
    }

    return isCorrect;
  }

  function updateExamStatus() {
    let answered = 0;
    QUESTIONS.forEach((q) => {
      const val = userAnswers[q.id] || [];
      const hasAnswer = q.type === "multi" ? val.length === 2 : val.length === 1;
      if (hasAnswer) answered++;
      const pill = document.getElementById(`nav-pill-${q.id}`);
      if (pill && !examSubmitted) {
        pill.classList.toggle("is-answered", val.length > 0);
        pill.classList.toggle("is-flagged", flaggedQuestions.has(q.id));
      }
    });

    if (answeredCountEl) answeredCountEl.textContent = `${answered} of ${QUESTIONS.length} answered`;
    if (flaggedCountEl) flaggedCountEl.textContent = `${flaggedQuestions.size} flagged`;
    if (examProgressBar) {
      examProgressBar.value = answered;
      examProgressBar.textContent = `${answered} of ${QUESTIONS.length}`;
    }
  }

  function startTimer() {
    stopTimer();
    timerSeconds = 15 * 60;
    updateTimerDisplay();
    timerInterval = window.setInterval(() => {
      timerSeconds--;
      updateTimerDisplay();
      if (timerSeconds <= 0) {
        stopTimer();
        gradeExam();
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function updateTimerDisplay() {
    if (!timerEl) return;
    const mins = Math.floor(Math.max(0, timerSeconds) / 60);
    const secs = Math.max(0, timerSeconds) % 60;
    timerEl.textContent = `Time: ${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function setExamMode(mode) {
    examMode = mode;
    modeStudyBtn?.classList.toggle("is-selected", mode === "study");
    modeStudyBtn?.setAttribute("aria-pressed", String(mode === "study"));
    modeExamBtn?.classList.toggle("is-selected", mode === "exam");
    modeExamBtn?.setAttribute("aria-pressed", String(mode === "exam"));

    document.querySelectorAll(".quiz-question__actions .btn").forEach((btn) => {
      btn.hidden = mode !== "study";
    });

    if (mode === "exam" && !examSubmitted) {
      if (timerEl) timerEl.hidden = false;
      startTimer();
    } else {
      if (timerEl) timerEl.hidden = true;
      stopTimer();
    }
  }

  modeStudyBtn?.addEventListener("click", () => setExamMode("study"));
  modeExamBtn?.addEventListener("click", () => setExamMode("exam"));

  function gradeExam() {
    examSubmitted = true;
    stopTimer();
    document.querySelectorAll(".quiz-question__actions .btn").forEach((btn) => {
      btn.hidden = true;
    });

    let correctTotal = 0;
    const domainStats = {};

    QUESTIONS.forEach((q) => {
      const card = document.getElementById(`card-${q.id}`);
      const ok = revealQuestionFeedback(q, card);
      if (ok) correctTotal++;

      if (!domainStats[q.domain]) {
        domainStats[q.domain] = { correct: 0, total: 0 };
      }
      domainStats[q.domain].total++;
      if (ok) domainStats[q.domain].correct++;
    });

    const pct = Math.round((correctTotal / QUESTIONS.length) * 100);
    const scaledScore = Math.round(100 + (correctTotal / QUESTIONS.length) * 900);
    const passed = scaledScore >= 700;

    if (resultsPanel) {
      resultsPanel.hidden = false;
      const passBadge = document.getElementById("results-pass-badge");
      passBadge.textContent = passed ? "PASS (AWS CLF-C02 Standard)" : "NEEDS REVIEW (Target: 700+)";
      passBadge.className = `results-badge ${passed ? "results-badge--pass" : "results-badge--fail"}`;

      document.getElementById("results-scaled-score").textContent = String(scaledScore);
      document.getElementById("results-subtitle").textContent =
        `You answered ${correctTotal} out of ${QUESTIONS.length} questions correctly (${pct}%). Scroll through any question above to inspect explanations.`;

      const breakdownEl = document.getElementById("domain-breakdown");
      breakdownEl.innerHTML = Object.entries(domainStats)
        .map(([domain, st]) => {
          const dPct = Math.round((st.correct / st.total) * 100);
          return `
            <div class="domain-stat">
              <h4>${domain}</h4>
              <p>${st.correct} / ${st.total} correct (${dPct}%)</p>
              <progress value="${st.correct}" max="${st.total}">${dPct}%</progress>
            </div>
          `;
        })
        .join("");

      resultsPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  quizForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    gradeExam();
  });

  reviewIncorrectBtn?.addEventListener("click", () => {
    showIncorrectOnly = !showIncorrectOnly;
    reviewIncorrectBtn.textContent = showIncorrectOnly ? "Show All Questions" : "Filter: Show Incorrect Only";
    QUESTIONS.forEach((q) => {
      const card = document.getElementById(`card-${q.id}`);
      const ok = arraysEqual(userAnswers[q.id] || [], q.correct);
      if (card) card.hidden = showIncorrectOnly && ok;
    });
  });

  function resetExam() {
    examSubmitted = false;
    showIncorrectOnly = false;
    Object.keys(userAnswers).forEach((k) => delete userAnswers[k]);
    flaggedQuestions.clear();
    if (resultsPanel) resultsPanel.hidden = true;
    if (reviewIncorrectBtn) reviewIncorrectBtn.textContent = "Filter: Show Incorrect Only";
    renderQuestions();
    if (examMode === "exam") {
      if (timerEl) timerEl.hidden = false;
      startTimer();
    }
  }

  resetExamBtn?.addEventListener("click", resetExam);
  retakeExamBtn?.addEventListener("click", () => {
    resetExam();
    document.getElementById("exam-quiz")?.scrollIntoView({ behavior: "smooth" });
  });

  renderQuestions();
})();
