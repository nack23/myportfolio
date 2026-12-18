document.documentElement.classList.add("js");

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const mobileLayout = matchMedia("(max-width: 775px)");
const nav = document.querySelector("#site-nav");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = [...nav.querySelectorAll("a")];
const navSections = navLinks.map(link => document.querySelector(link.hash));
const progress = document.querySelector(".reading-progress");
const pageHeader = document.querySelector(".site-header");

function setMenu(open) {
  nav.classList.toggle("is-open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.lastElementChild.textContent = open ? "−" : "+";
}

navToggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
nav.addEventListener("click", event => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("is-open")) {
    setMenu(false);
    navToggle.focus();
  }
});
document.addEventListener("click", event => {
  if (nav.classList.contains("is-open") && !pageHeader.contains(event.target)) setMenu(false);
});
mobileLayout.addEventListener("change", () => setMenu(false));

let scrollFrame = 0;

function updateScrollPosition() {
  scrollFrame = 0;
  const scrollRange = document.documentElement.scrollHeight - innerHeight;
  const fraction = scrollRange > 0 ? Math.min(1, Math.max(0, scrollY / scrollRange)) : 0;
  progress.style.transform = "scaleX(" + fraction + ")";

  const marker = pageHeader.offsetHeight + Math.min(140, innerHeight * 0.25);
  const activeSection = navSections.findLast(section => section.getBoundingClientRect().top <= marker);
  const activeLink = fraction > 0.985 ? navLinks.at(-1) : navLinks[navSections.indexOf(activeSection)];
  navLinks.forEach(link => {
    if (link === activeLink) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function scheduleScrollUpdate() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollPosition);
}

addEventListener("scroll", scheduleScrollUpdate, { passive: true });
addEventListener("resize", scheduleScrollUpdate);
addEventListener("pageshow", scheduleScrollUpdate);
scheduleScrollUpdate();

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-revealed");
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: 0.07 });

  document.querySelectorAll("[data-reveal]").forEach(element => {
    if (element.getBoundingClientRect().top < innerHeight) return;
    const siblings = element.parentElement.children;
    const position = [...siblings].indexOf(element);
    element.style.setProperty("--reveal-delay", Math.min(3, position % 3) * 48 + "ms");
    element.classList.add("will-reveal");
    revealObserver.observe(element);
  });
}

const projects = [...document.querySelectorAll(".project-grid > .project")];
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const showProjects = document.querySelector("#show-projects");
const projectCount = document.querySelector("#project-count");
const additionalDemo = document.querySelector("#additional-demo");
const workHeading = document.querySelector("#work-title");
const defaultProjectLimit = 8;
let activeFilter = "all";
let expanded = false;

function renderProjects() {
  const matching = projects.filter(project => activeFilter === "all" || activeFilter === project.dataset.category);
  const visible = activeFilter === "all" && !expanded ? matching.slice(0, defaultProjectLimit) : matching;
  projects.forEach(project => {
    project.hidden = !visible.includes(project);
  });
  filterButtons.forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.filter === activeFilter));
  });
  projectCount.textContent = visible.length + " of " + matching.length + " projects";
  showProjects.hidden = activeFilter !== "all" || matching.length <= defaultProjectLimit;
  showProjects.setAttribute("aria-expanded", String(expanded));
  showProjects.firstChild.textContent = expanded ? "Show fewer projects " : "Show all " + matching.length + " projects ";
  showProjects.lastElementChild.textContent = expanded ? "−" : "+";
  additionalDemo.hidden = activeFilter !== "all";
  scheduleScrollUpdate();
}

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    expanded = false;
    renderProjects();
  });
});

showProjects.addEventListener("click", () => {
  expanded = !expanded;
  renderProjects();

  if (expanded) {
    const nextProject = projects[defaultProjectLimit];
    const nextTarget = nextProject.querySelector("a, button") || nextProject.querySelector("h3");
    if (nextTarget.tagName === "H3") nextTarget.tabIndex = -1;
    nextTarget.focus({ preventScroll: true });
    nextProject.scrollIntoView({ block: "nearest" });
  } else if (showProjects.getBoundingClientRect().top < pageHeader.offsetHeight) {
    workHeading.scrollIntoView({ block: "start" });
  }
});
renderProjects();

const auroraPreview = document.querySelector("#aurora-preview");
const auroraReplay = document.querySelector("#aurora-replay");

function playAuroraPreview() {
  if (reducedMotion.matches) return;
  auroraPreview.classList.remove("is-playing");
  auroraPreview.getBoundingClientRect();
  auroraPreview.classList.add("is-playing");
}

auroraReplay.addEventListener("click", playAuroraPreview);

if ("IntersectionObserver" in window) {
  const auroraObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    playAuroraPreview();
    auroraObserver.disconnect();
  }, { threshold: 0.4 });
  auroraObserver.observe(auroraPreview);
} else {
  playAuroraPreview();
}

const sampleBid = document.querySelector("#rank-bid");
const sampleOutput = document.querySelector("#rank-bid-value");
const sampleListing = document.querySelector("#rank-example");
const rankFeedback = document.querySelector("#rank-feedback");
const rankList = sampleListing.parentElement;
const rankEntries = [...rankList.children];
let sampleRank = 2;

sampleBid.addEventListener("input", () => {
  sampleListing.dataset.bid = sampleBid.value;
  sampleListing.lastElementChild.textContent = sampleBid.value;
  sampleOutput.value = sampleBid.value;

  const ranked = [...rankEntries].sort((a, b) => Number(b.dataset.bid) - Number(a.dataset.bid));
  const nextRank = ranked.indexOf(sampleListing) + 1;
  if (nextRank === sampleRank) return;

  const previousPositions = ranked.map(entry => entry.getBoundingClientRect().top);
  ranked.forEach(entry => entry.getAnimations().forEach(animation => animation.cancel()));
  rankList.append(...ranked);
  ranked.forEach((entry, index) => {
    entry.firstElementChild.textContent = String(index + 1).padStart(2, "0");
  });

  if (!reducedMotion.matches) {
    const distances = ranked.map((entry, index) => previousPositions[index] - entry.getBoundingClientRect().top);
    ranked.forEach((entry, index) => {
      if (!distances[index]) return;
      entry.animate(
        [{ transform: "translateY(" + distances[index] + "px)" }, { transform: "translateY(0)" }],
        { duration: 320, easing: "cubic-bezier(.22,.75,.22,1)" }
      );
    });
  }

  sampleRank = nextRank;
  rankFeedback.textContent = "Your sample listing is now number " + sampleRank + ".";
});

document.querySelectorAll("[data-dialog]").forEach(button => {
  const dialog = document.getElementById(button.dataset.dialog);
  if (typeof dialog.showModal !== "function") {
    button.hidden = true;
    return;
  }

  button.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => button.focus());
});

const copyEmail = document.querySelector("#copy-email");
const copyStatus = document.querySelector("#copy-status");
const emailLink = document.querySelector(".email-link");
let copyTimer;

copyEmail.addEventListener("click", async () => {
  clearTimeout(copyTimer);

  try {
    await navigator.clipboard.writeText(emailLink.getAttribute("href").slice("mailto:".length));
    copyEmail.textContent = "Email copied";
    copyStatus.textContent = "Email address copied to clipboard.";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(emailLink.firstChild);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyEmail.textContent = "Press Ctrl/Cmd+C";
    copyStatus.textContent = "Email address selected. Use your copy shortcut.";
  }

  copyTimer = setTimeout(() => {
    copyEmail.textContent = "Copy email";
    copyStatus.textContent = "";
  }, 3000);
});

function animateCanvas({ canvas, context, control, label, resize, paint }) {
  let playing = !reducedMotion.matches;
  let visible = !("IntersectionObserver" in window);
  let elapsed = 0;
  let lastFrame = null;
  let frame = 0;
  let width = 0;
  let height = 0;

  function draw() {
    context.clearRect(0, 0, width, height);
    paint(width, height, elapsed);
  }

  function measure() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    resize?.();
    draw();
  }

  function advance(timestamp) {
    const delta = lastFrame === null ? 0 : timestamp - lastFrame;
    if (lastFrame === null || delta >= 25) {
      elapsed += Math.min(delta, 85) / 1000;
      lastFrame = timestamp;
      draw();
    }
    frame = requestAnimationFrame(advance);
  }

  function sync() {
    control.textContent = playing ? "Ⅱ" : "▶";
    control.setAttribute("aria-label", (playing ? "Pause " : "Play ") + label);

    if (playing && visible && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(advance);
    } else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = null;
    }
  }

  control.addEventListener("click", () => {
    playing = !playing;
    sync();
  });
  reducedMotion.addEventListener("change", event => {
    playing = !event.matches;
    sync();
  });
  document.addEventListener("visibilitychange", sync);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(canvas);
  }

  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(canvas);
  else addEventListener("resize", measure);

  measure();
  sync();
  return measure;
}

const architecture = document.querySelector("#architecture");
const architectureView = document.querySelector("#architecture-view");
const architectureNodes = [...architecture.querySelectorAll(".diagram-node")];
const architectureButtons = [...architecture.querySelectorAll("[data-architecture]")];
const architectureDescription = document.querySelector("#architecture-description");
const architectureContext = document.querySelector("#architecture-context");
const architectureLink = document.querySelector("#architecture-link");
const architectureMotion = document.querySelector("#architecture-motion");
const architectureCanvas = document.querySelector("#architecture-canvas");
const architectureDrawing = architectureCanvas.getContext("2d");

const architectureModes = {
  cloud: {
    context: "Microsoft · Manufacturing",
    description: "From factory telemetry to a queryable manufacturing knowledge graph.",
    link: "#manufacturing",
    linkLabel: "Read about the manufacturing data platform",
    color: "#9cf1c7",
    steps: [
      ["≋", "Source", "IoT events"],
      ["⇅", "Process", "Data ingestion"],
      ["◇", "Storage", "Knowledge graph"],
      ["↗", "Access", "Multi-hop API"]
    ]
  },
  copilot: {
    context: "Microsoft · Manufacturing Agent",
    description: "Incoming metadata feeds a retrieval index that grounds answers in manufacturing data.",
    link: "#copilot",
    linkLabel: "Read about the AI Copilot and Manufacturing Agent",
    color: "#c9bafd",
    steps: [
      ["≋", "Source", "Metadata events"],
      ["✳", "Embed", "Vectorization"],
      ["⌗", "Retrieve", "Retrieval index"],
      ["↗", "Respond", "Manufacturing Agent"]
    ]
  },
  research: {
    context: "IIT Delhi · Master’s thesis",
    description: "CFD reference fields inform the surrogate and provide a baseline for evaluating it.",
    link: "#scientific-ml",
    linkLabel: "Read the scientific machine learning thesis case study",
    color: "#ffc699",
    steps: [
      ["≋", "Reference", "CFD fields"],
      ["∇", "Physics", "Conservation laws"],
      ["◇", "Learn", "PyTorch surrogate"],
      ["↗", "Evaluate", "Benchmarks"]
    ]
  }
};

let activeArchitecture = "cloud";
let diagramRoutes = [];
let refreshArchitecture;

function setArchitecture(mode) {
  if (mode === activeArchitecture) return;
  activeArchitecture = mode;
  const details = architectureModes[mode];
  architecture.dataset.active = mode;

  architectureButtons.forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.architecture === mode));
  });
  architectureNodes.forEach((node, index) => {
    const [symbol, label, title] = details.steps[index];
    node.querySelector(".diagram-symbol").textContent = symbol;
    node.querySelector("small").textContent = label;
    node.querySelector("strong").textContent = title;
  });

  architectureContext.textContent = details.context;
  architectureDescription.textContent = details.description;
  architectureLink.setAttribute("href", details.link);
  architectureLink.setAttribute("aria-label", details.linkLabel);
  refreshArchitecture?.();

  architectureView.classList.remove("is-switching");
  architectureView.getBoundingClientRect();
  architectureView.classList.add("is-switching");
}

architectureButtons.forEach(button => {
  button.addEventListener("click", () => setArchitecture(button.dataset.architecture));
});

function measureDiagram() {
  diagramRoutes = architectureNodes.slice(0, -1).map((source, index) => {
    const target = architectureNodes[index + 1];
    const horizontal = Math.abs(target.offsetLeft - source.offsetLeft) > 2;
    const direction = horizontal ? Math.sign(target.offsetLeft - source.offsetLeft) : Math.sign(target.offsetTop - source.offsetTop);
    const start = [
      source.offsetLeft + (horizontal ? source.offsetWidth * direction / 2 : 0),
      source.offsetTop + (horizontal ? 0 : source.offsetHeight * direction / 2)
    ];
    const end = [
      target.offsetLeft - (horizontal ? target.offsetWidth * direction / 2 : 0),
      target.offsetTop - (horizontal ? 0 : target.offsetHeight * direction / 2)
    ];
    const axis = horizontal ? 0 : 1;
    const handle = direction * Math.max(10, Math.abs(end[axis] - start[axis]) * 0.55);
    const firstCurve = [...start];
    const secondCurve = [...end];
    firstCurve[axis] += handle;
    secondCurve[axis] -= handle;
    return [start, firstCurve, secondCurve, end];
  });
}

function pointOnRoute(route, progress) {
  const remaining = 1 - progress;
  return [0, 1].map(axis =>
    route[0][axis] * remaining ** 3 +
    3 * route[1][axis] * remaining ** 2 * progress +
    3 * route[2][axis] * remaining * progress ** 2 +
    route[3][axis] * progress ** 3
  );
}

if (architectureDrawing) {
  refreshArchitecture = animateCanvas({
    canvas: architectureCanvas,
    context: architectureDrawing,
    control: architectureMotion,
    label: "architecture animation",
    resize: measureDiagram,
    paint(width, height, time) {
      const color = architectureModes[activeArchitecture].color;
      for (const [index, route] of diagramRoutes.entries()) {
        architectureDrawing.beginPath();
        architectureDrawing.moveTo(...route[0]);
        architectureDrawing.bezierCurveTo(...route[1], ...route[2], ...route[3]);
        architectureDrawing.lineWidth = 1.4;
        architectureDrawing.strokeStyle = color + "83";
        architectureDrawing.stroke();

        const head = (time * 0.52 + index * 0.31 + 0.18) % 1;
        const tail = Math.max(0, head - 0.2);
        const tip = pointOnRoute(route, head);
        architectureDrawing.beginPath();
        architectureDrawing.moveTo(...pointOnRoute(route, tail));
        for (let point = 1; point <= 10; point += 1) {
          architectureDrawing.lineTo(...pointOnRoute(route, tail + (head - tail) * point / 10));
        }
        architectureDrawing.lineWidth = 2;
        architectureDrawing.strokeStyle = color;
        architectureDrawing.shadowColor = color;
        architectureDrawing.shadowBlur = 11;
        architectureDrawing.stroke();
        architectureDrawing.beginPath();
        architectureDrawing.arc(...tip, 2.5, 0, Math.PI * 2);
        architectureDrawing.fillStyle = "#f4fffb";
        architectureDrawing.fill();
        architectureDrawing.shadowBlur = 0;
      }
    }
  });
} else {
  architectureMotion.hidden = true;
}

const flowCanvas = document.querySelector("#flow-field");
const flowControl = document.querySelector("#flow-motion");
const flowDrawing = flowCanvas.getContext("2d");

function streamY(x, band, phase, height) {
  const envelope = Math.sin(Math.PI * x) ** 1.65;
  const distance = band - 0.5;
  const core = Math.exp(-5.5 * distance * distance);
  const primaryWave = Math.sin(8.4 * x - band * 4.9 - phase);
  const secondaryWave = Math.cos(16 * x + band * 7 - phase * 0.6);
  const bend = envelope * (primaryWave * 0.14 * core + secondaryWave * 0.035);
  return height * (0.11 + band * 0.78 + bend);
}

if (flowDrawing) {
  animateCanvas({
    canvas: flowCanvas,
    context: flowDrawing,
    control: flowControl,
    label: "flow animation",
    paint(width, height, time) {
      if (!width || !height) return;
      const streamCount = 43;
      const sampleCount = 58;
      const phase = time * 0.48;
      const gradient = flowDrawing.createLinearGradient(0, height * 0.8, width, height * 0.17);
      gradient.addColorStop(0, "#75abff88");
      gradient.addColorStop(0.42, "#b991f7b8");
      gradient.addColorStop(0.73, "#e9aff3bd");
      gradient.addColorStop(1, "#ffc896af");
      flowDrawing.strokeStyle = gradient;
      flowDrawing.lineWidth = 0.78;

      for (let row = 0; row < streamCount; row += 1) {
        const band = row / (streamCount - 1);
        flowDrawing.beginPath();
        flowDrawing.moveTo(0, streamY(0, band, phase, height));
        for (let point = 1; point <= sampleCount; point += 1) {
          const x = point / sampleCount;
          flowDrawing.lineTo(x * width, streamY(x, band, phase, height));
        }
        flowDrawing.stroke();
      }

      flowDrawing.fillStyle = "#f4edff";
      for (let index = 0; index < 98; index += 1) {
        const band = ((index * 11) % streamCount) / (streamCount - 1);
        const speed = 0.061 + (index % 7) * 0.007;
        const x = (index * 0.618034 + time * speed) % 1;
        flowDrawing.globalAlpha = 0.3 + (index % 5) * 0.13;
        flowDrawing.beginPath();
        flowDrawing.arc(x * width, streamY(x, band, phase, height), index % 6 === 0 ? 1.6 : 0.85, 0, Math.PI * 2);
        flowDrawing.fill();
      }
      flowDrawing.globalAlpha = 1;
    }
  });
} else {
  flowControl.hidden = true;
}
