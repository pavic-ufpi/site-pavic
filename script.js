/* ---------- Início: abrir sempre no topo ---------- */
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
if (document.querySelector(".hero") && location.hash && location.hash !== "#conteudo") {
  history.replaceState(null, "", location.pathname + location.search);
  window.scrollTo(0, 0);
}

const header = document.querySelector(".site-header");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelectorAll(".site-nav a");
const currentYear = document.querySelector("#current-year");
const revealTargets = document.querySelectorAll(".reveal");

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

if (navToggle && header) {
  navToggle.addEventListener("click", () => {
    const isOpen = header.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      header.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  },
  {
    threshold: 0.18,
  },
);

revealTargets.forEach((target) => observer.observe(target));


/* ---------- Projetos: slider ---------- */
const projetos = document.querySelector(".projetos");

if (projetos) {
  const slider = projetos.querySelector(".slider");
  const track = projetos.querySelector(".slider-track");
  const slides = [...projetos.querySelectorAll(".slide")];
  const bars = [...projetos.querySelectorAll(".slider-bar")];
  const current = projetos.querySelector(".slider-current");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DURATION = 7000;
  let index = 0;
  let timer = null;
  let visible = false;

  projetos.style.setProperty("--slide-time", `${DURATION}ms`);

  const go = (i) => {
    index = (i + slides.length) % slides.length;
    track.style.transform = `translateX(${-index * 100}%)`;
    slides.forEach((slide, k) => {
      const on = k === index;
      slide.classList.toggle("is-active", on);
      if (on) slide.removeAttribute("aria-hidden");
      else slide.setAttribute("aria-hidden", "true");
    });
    bars.forEach((bar, k) => {
      bar.classList.toggle("is-done", k < index);
      bar.classList.remove("is-active");
      bar.setAttribute("aria-selected", String(k === index));
    });
    const active = bars[index];
    if (active) {
      void active.offsetWidth;
      active.classList.add("is-active");
    }
    if (current) current.textContent = String(index + 1).padStart(2, "0");
    restart();
  };

  function restart() {
    clearTimeout(timer);
    if (reduceMotion || !visible) return;
    timer = setTimeout(() => {
      if (projetos.classList.contains("is-paused")) {
        restart();
      } else {
        go(index + 1);
      }
    }, DURATION);
  }

  bars.forEach((bar, k) => bar.addEventListener("click", () => go(k)));

  projetos.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") go(index + 1);
    if (event.key === "ArrowLeft") go(index - 1);
  });

  slider.addEventListener("mouseenter", () => projetos.classList.add("is-paused"));
  slider.addEventListener("mouseleave", () => projetos.classList.remove("is-paused"));

  let startX = 0;
  let deltaX = 0;
  let dragging = false;

  let hintCount = 0;
  let interacted = false;
  let hintTimer = null;
  const hideHint = () => slider.classList.remove("show-hint");
  const showHint = () => {
    if (interacted || reduceMotion || hintCount >= 3) return;
    hintCount += 1;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => {
      slider.classList.remove("show-hint");
      void slider.offsetWidth;
      slider.classList.add("show-hint");
      hintTimer = setTimeout(hideHint, 3400);
    }, 600);
  };

  slider.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    dragging = true;
    slider.setPointerCapture(event.pointerId);
    startX = event.clientX;
    deltaX = 0;
    slider.classList.add("is-dragging");
  });

  slider.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    deltaX = event.clientX - startX;
    if (Math.abs(deltaX) > 12 && !interacted) {
      interacted = true;
      clearTimeout(hintTimer);
      hideHint();
    }
    track.style.transform = `translateX(calc(${-index * 100}% + ${deltaX}px))`;
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    slider.classList.remove("is-dragging");
    if (Math.abs(deltaX) > 60) go(deltaX < 0 ? index + 1 : index - 1);
    else go(index);
  };

  slider.addEventListener("pointerup", endDrag);
  slider.addEventListener("pointercancel", endDrag);

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible) showHint();
    if (visible) restart();
    else clearTimeout(timer);
  }, { threshold: 0.3 }).observe(slider);

  go(0);
}

/* ---------- Trajetória: ano sorteado ---------- */
const trajSection = document.querySelector(".trajetoria");

if (trajSection) {
  const aside = trajSection.querySelector(".traj-aside");
  const yearEl = trajSection.querySelector(".traj-year");
  const yearBtn = trajSection.querySelector(".traj-year-btn");
  const steps = [...trajSection.querySelectorAll(".traj-step")];
  const ticks = [...trajSection.querySelectorAll(".traj-tick")];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let current = 0;
  let shownText = "";
  let rolling = null;

  const label = (year) => year.replace("-", "–");

  const scramble = (target, full) => {
    cancelAnimationFrame(rolling);
    const text = label(target);
    const chars = [...text];
    const prev = [...shownText];
    yearEl.classList.toggle("is-range", target.includes("-"));
    shownText = text;
    if (reduce) {
      yearEl.textContent = text;
      return;
    }
    const stopAt = {};
    let order = 0;
    chars.forEach((ch, i) => {
      if (/\d/.test(ch) && (full || prev.length !== chars.length || prev[i] !== ch)) {
        stopAt[i] = 260 + order * 90;
        order += 1;
      }
    });
    const start = performance.now();
    const frame = (now) => {
      const elapsed = now - start;
      let done = true;
      yearEl.innerHTML = chars
        .map((ch, i) => {
          if (!(i in stopAt) || elapsed >= stopAt[i]) return ch;
          done = false;
          return `<span class="is-rolling">${Math.floor(Math.random() * 10)}</span>`;
        })
        .join("");
      if (!done) rolling = requestAnimationFrame(frame);
    };
    rolling = requestAnimationFrame(frame);
  };

  const show = (index, full = false) => {
    current = (index + steps.length) % steps.length;
    steps.forEach((step, i) => {
      const on = i === current;
      step.classList.toggle("is-active", on);
      step.hidden = !on;
    });
    ticks.forEach((tick, i) => {
      tick.classList.toggle("is-active", i === current);
      tick.classList.toggle("is-past", i < current);
    });
    scramble(steps[current].dataset.year, full);
  };

  let clicked = false;
  let hintCount = 0;
  let hintTimer = null;
  const hideHint = () => aside.classList.remove("show-hint");
  const showHint = () => {
    if (clicked || reduce || hintCount >= 3) return;
    hintCount += 1;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => {
      aside.classList.add("show-hint");
      hintTimer = setTimeout(hideHint, 3200);
    }, 900);
  };
  const markClicked = () => {
    clicked = true;
    clearTimeout(hintTimer);
    hideHint();
  };

  yearBtn.addEventListener("click", () => {
    markClicked();
    show(current + 1);
  });
  ticks.forEach((tick, i) =>
    tick.addEventListener("click", () => {
      markClicked();
      show(i);
    }),
  );

  shownText = label(steps[0].dataset.year);
  yearEl.textContent = shownText;

  let firstTime = true;
  new IntersectionObserver(
    (entries) => {
      if (!entries[0].isIntersecting) return;
      if (firstTime) {
        firstTime = false;
        show(0, true);
      }
      showHint();
    },
    { threshold: 0.5 },
  ).observe(yearBtn);
}

/* ---------- Equipe: retratos ---------- */
const portraits = [...document.querySelectorAll(".portrait")];

if (portraits.length) {
  const details = portraits.map((p) => document.getElementById(p.getAttribute("aria-controls")));
  let active = 0;

  const select = (index) => {
    if (index === active) return;
    active = index;
    portraits.forEach((el, i) => {
      const on = i === index;
      el.classList.toggle("is-active", on);
      el.setAttribute("aria-pressed", String(on));
      details[i].hidden = !on;
      details[i].classList.toggle("is-active", on);
    });
  };

  const canHover = window.matchMedia("(hover: hover)").matches;
  portraits.forEach((p, i) => {
    p.addEventListener("click", () => select(i));
    p.addEventListener("focus", () => select(i));
    if (canHover) p.addEventListener("mouseenter", () => select(i));
  });
}

/* ---------- Galeria: ampliar foto ---------- */
const lightbox = document.querySelector(".lightbox");

if (lightbox && typeof lightbox.showModal === "function") {
  const lbImg = lightbox.querySelector("img");
  const lbCaption = lightbox.querySelector(".lightbox-caption");

  document.querySelectorAll(".gal-open").forEach((btn) => {
    btn.addEventListener("click", () => {
      const img = btn.querySelector("img");
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt;
      lbCaption.textContent = btn.closest("figure").querySelector("figcaption").textContent;
      lightbox.showModal();
    });
  });

  lightbox.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });
}

/* ---------- Infraestrutura: números contando ---------- */
const counters = document.querySelectorAll("[data-count]");

if (counters.length) {
  const reduceCount = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const countObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        countObserver.unobserve(entry.target);
        const el = entry.target;
        const target = Number(el.dataset.count);
        if (reduceCount) return;
        const start = performance.now();
        const duration = 1400;
        const tick = (now) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - (1 - t) ** 3;
          el.textContent = String(Math.round(eased * target));
          if (t < 1) requestAnimationFrame(tick);
        };
        el.textContent = "0";
        requestAnimationFrame(tick);
      });
    },
    { threshold: 0.6 },
  );
  counters.forEach((el) => countObserver.observe(el));
}

/* ---------- Base institucional: zoom do mapa até a UFPI ---------- */
const mapSvg = document.querySelector(".base-map-svg");

if (mapSvg) {
  const mapBox = mapSvg.parentElement;
  const pin = mapBox.querySelector(".base-pin");
  const picos = mapSvg.querySelector(".picos");
  const [tx, ty] = mapSvg.dataset.target.split(" ").map(Number);
  const FULL = mapSvg.getAttribute("viewBox").split(" ").map(Number);
  const reduceMap = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let progress = 0;
  let started = false;

  const targetBox = () => {
    const w = mapBox.clientWidth;
    const h = mapBox.clientHeight;
    const vw = FULL[2] * (w < 600 ? 0.36 : 0.5);
    const vh = vw * (h / w);
    return [tx - vw * (w < 600 ? 0.42 : 0.4), ty - vh * 0.42, vw, vh];
  };

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

  const render = () => {
    const end = targetBox();
    const k = ease(progress);
    const box = FULL.map((v, i) => v + (end[i] - v) * k);
    mapSvg.setAttribute("viewBox", box.map((v) => v.toFixed(2)).join(" "));
    const unitsPerPx = Math.max(box[2] / mapBox.clientWidth, box[3] / mapBox.clientHeight);
    picos.setAttribute("transform", `translate(${tx} ${ty}) scale(${(unitsPerPx * 1.6).toFixed(4)})`);
    const pt = mapSvg.createSVGPoint();
    pt.x = tx;
    pt.y = ty;
    const screen = pt.matrixTransform(mapSvg.getScreenCTM());
    const rect = mapBox.getBoundingClientRect();
    pin.style.setProperty("--pin-x", `${screen.x - rect.left}px`);
    pin.style.setProperty("--pin-y", `${screen.y - rect.top}px`);
  };

  const animate = (from, to, ms) =>
    new Promise((resolve) => {
      const start = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - start) / ms);
        progress = from + (to - from) * t;
        render();
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const loop = async () => {
    await wait(300);
    for (;;) {
      await animate(0, 1, 2400);
      pin.classList.add("is-visible");
      await wait(15000);
      pin.classList.remove("is-visible");
      await animate(1, 0, 1800);
      await wait(700);
    }
  };

  const zoomIn = () => {
    if (started) return;
    started = true;
    if (reduceMap) {
      progress = 1;
      render();
      pin.classList.add("is-visible");
      return;
    }
    loop();
  };

  render();
  window.addEventListener("resize", render);
  new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) zoomIn();
    },
    { threshold: 0.45 },
  ).observe(mapBox);
}

/* ---------- Topo: nome do laboratório na largura da logo ---------- */
const heroFloor = document.querySelector(".hero-floor");

if (heroFloor) {
  const visual = document.querySelector(".hero-word-visual");
  const fit = () => {
    heroFloor.style.letterSpacing = "";
    if (window.innerWidth <= 900) return;
    const range = document.createRange();
    range.selectNodeContents(heroFloor);
    const textW = range.getBoundingClientRect().width;
    const chars = heroFloor.textContent.length;
    const extra = (visual.getBoundingClientRect().width - textW) / chars;
    const base = parseFloat(getComputedStyle(heroFloor).letterSpacing) || 0;
    heroFloor.style.letterSpacing = `${base + extra}px`;
  };
  fit();
  window.addEventListener("resize", fit);
  if (document.fonts) document.fonts.ready.then(fit);
}

/* ---------- Cabeçalho: pixels em movimento ---------- */
const pixelCanvas = document.querySelector(".hero-pixels");

if (pixelCanvas) {
  const ctx = pixelCanvas.getContext("2d");
  const CELL = 24;
  const COLORS = ["154, 209, 206", "84, 187, 191", "0, 141, 144"];
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cols = 0;
  let rows = 0;
  let glows = [];
  let walkers = [];

  const rand = (n) => Math.floor(Math.random() * n);

  const newWalker = () => {
    const horizontal = Math.random() < 0.6;
    return {
      x: horizontal ? -1 : rand(cols),
      y: horizontal ? rand(rows) : rows,
      dx: horizontal ? 1 : 0,
      dy: horizontal ? 0 : -1,
      color: COLORS[rand(COLORS.length)],
      trail: [],
      wait: rand(40),
    };
  };

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    const { width, height } = pixelCanvas.getBoundingClientRect();
    pixelCanvas.width = width * dpr;
    pixelCanvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(width / CELL);
    rows = Math.ceil(height / CELL);
    glows = [];
    walkers = Array.from({ length: Math.max(4, Math.round(cols / 8)) }, newWalker);
  };

  const draw = () => {
    ctx.clearRect(0, 0, pixelCanvas.width, pixelCanvas.height);
    glows.forEach((g) => {
      ctx.fillStyle = `rgba(${g.color}, ${(Math.sin((g.t / g.life) * Math.PI) * g.max).toFixed(3)})`;
      ctx.fillRect(g.x * CELL + 1, g.y * CELL + 1, CELL - 2, CELL - 2);
    });
    walkers.forEach((w) => {
      w.trail.forEach((p, i) => {
        ctx.fillStyle = `rgba(${w.color}, ${(((i + 1) / w.trail.length) * 0.38).toFixed(3)})`;
        ctx.fillRect(p[0] * CELL + 1, p[1] * CELL + 1, CELL - 2, CELL - 2);
      });
    });
  };

  let tick = 0;
  const step = () => {
    tick += 1;
    if (Math.random() < 0.5) {
      glows.push({ x: rand(cols), y: rand(rows), t: 0, life: 60 + rand(90), max: 0.12 + Math.random() * 0.22, color: COLORS[rand(COLORS.length)] });
    }
    glows.forEach((g) => (g.t += 1));
    glows = glows.filter((g) => g.t < g.life);
    if (tick % 4 === 0) {
      walkers = walkers.map((w) => {
        if (w.wait > 0) {
          w.wait -= 1;
          return w;
        }
        w.x += w.dx;
        w.y += w.dy;
        if (Math.random() < 0.08) {
          [w.dx, w.dy] = w.dx ? [0, Math.random() < 0.5 ? 1 : -1] : [1, 0];
        }
        w.trail.push([w.x, w.y]);
        if (w.trail.length > 6) w.trail.shift();
        const out = w.x > cols + 6 || w.y < -6 || w.y > rows + 6;
        return out ? newWalker() : w;
      });
    }
    draw();
  };

  let running = false;
  const loop = () => {
    if (!running) return;
    step();
    requestAnimationFrame(loop);
  };

  resize();
  window.addEventListener("resize", resize);
  if (still) {
    for (let i = 0; i < 120; i += 1) step();
  } else {
    new IntersectionObserver((entries) => {
      running = entries[0].isIntersecting;
      if (running) loop();
    }).observe(pixelCanvas);
  }
}

/* Filtro de artigos por ano (página Pesquisa) */
(function () {
  const buttons = document.querySelectorAll(".year-btn");
  const groups = document.querySelectorAll(".articles-group");
  if (!buttons.length || !groups.length) return;
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const year = btn.dataset.year;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      groups.forEach((g) => {
        g.hidden = year !== "all" && g.dataset.year !== year;
        if (!g.hidden) g.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
      });
    });
  });
})();

/* ---------- Memórias: faixa de fotos + foto ampliada ---------- */
(() => {
  const strip = document.querySelector(".mem-strip");
  if (!strip) return;
  const cards = [...strip.querySelectorAll(".mem-card")];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let zoomed = null;
  let timer = null;

  /* passa uma foto a cada 4,5 s e volta ao início no fim */
  const step = () => {
    const li = strip.firstElementChild;
    const w = li.getBoundingClientRect().width + parseFloat(getComputedStyle(strip).columnGap || 0);
    const end = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4;
    strip.scrollTo({ left: end ? 0 : strip.scrollLeft + w, behavior: reduce ? "auto" : "smooth" });
  };
  const play = () => { clearInterval(timer); if (!reduce && !zoomed) timer = setInterval(step, 4500); };
  const pause = () => clearInterval(timer);
  strip.addEventListener("mouseenter", pause);
  strip.addEventListener("mouseleave", play);
  strip.addEventListener("focusin", pause);
  strip.addEventListener("touchstart", pause, { passive: true });

  /* arrastar com o mouse */
  let drag = null;
  strip.addEventListener("pointerdown", (ev) => {
    if (ev.pointerType !== "mouse") return;
    drag = { x: ev.clientX, left: strip.scrollLeft, moved: false };
  });
  window.addEventListener("pointermove", (ev) => {
    if (!drag) return;
    const dx = ev.clientX - drag.x;
    if (Math.abs(dx) > 5) { drag.moved = true; strip.classList.add("is-drag"); }
    if (drag.moved) strip.scrollLeft = drag.left - dx;
  });
  window.addEventListener("pointerup", () => {
    if (!drag) return;
    const moved = drag.moved;
    strip.classList.remove("is-drag");
    setTimeout(() => { drag = null; }, 0);
    if (moved) strip.dataset.moved = "1";
  });

  /* foto ampliada flutuando sobre a faixa */
  const layer = document.createElement("div");
  layer.className = "cf-zoom";
  layer.hidden = true;
  layer.innerHTML = '<img alt=""><p class="cf-zoom-cap"></p>';
  document.body.appendChild(layer);
  const zImg = layer.querySelector("img");
  const zCap = layer.querySelector(".cf-zoom-cap");

  const open = (src) => {
    const r = src.getBoundingClientRect();
    zImg.src = src.currentSrc || src.src;
    zImg.alt = src.alt;
    zCap.textContent = src.alt;
    const nw = src.naturalWidth || 4, nh = src.naturalHeight || 3;
    const k = Math.min(innerWidth * 0.9 / nw, innerHeight * 0.82 / nh);
    const w = nw * k, h = nh * k;
    const x = (innerWidth - w) / 2, y = (innerHeight - h) / 2 - 16;
    Object.assign(zImg.style, { width: `${w}px`, height: `${h}px`, left: `${x}px`, top: `${y}px`, transition: "none", transformOrigin: "0 0",
      transform: `translate(${r.left - x}px, ${r.top - y}px) scale(${r.width / w}, ${r.height / h})` });
    zCap.style.top = `${y + h + 12}px`;
    layer.hidden = false;
    zoomed = { src, x, y, w, h };
    pause();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      zImg.style.transition = reduce ? "none" : "transform .55s cubic-bezier(.22,.8,.26,1)";
      zImg.style.transform = "none";
      layer.classList.add("is-open");
    }));
  };
  const close = () => {
    if (!zoomed) return;
    const { src, x, y, w, h } = zoomed;
    const r = src.getBoundingClientRect();
    zImg.style.transform = `translate(${r.left - x}px, ${r.top - y}px) scale(${r.width / w}, ${r.height / h})`;
    layer.classList.remove("is-open");
    zoomed = null;
    setTimeout(() => { layer.hidden = true; }, reduce ? 0 : 550);
  };
  layer.addEventListener("click", close);
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") close(); });
  window.addEventListener("scroll", () => { if (zoomed) close(); }, { passive: true });

  cards.forEach((card) => card.addEventListener("click", (ev) => {
    if (strip.dataset.moved) { delete strip.dataset.moved; ev.preventDefault(); return; }
    open(card.querySelector("img"));
  }));

  new IntersectionObserver(([en]) => { if (en.isIntersecting) play(); else pause(); }, { threshold: 0.3 }).observe(strip);
})();
