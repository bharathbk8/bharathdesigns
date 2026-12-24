// Three small playful moments. Each one is optional: the page reads the same without them.
//   1. Drag "big." in the headline to make it bigger.
//   2. Drag across a page to go from structure to finished design.
//   3. Drag a dot along a full Ironman course.
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/** Call draw(0..1) over some milliseconds. Returns a function that stops it. */
function tween(ms, draw) {
  let frame;
  const start = performance.now();
  const tick = (now) => {
    const t = clamp((now - start) / ms, 0, 1);
    draw(t);
    if (t < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

/** Run once, when most of the element is on screen. */
function whenSeen(element, run) {
  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    run();
  }, { threshold: 0.6 });
  observer.observe(element);
}

/**
 * Let a pointer drag anywhere on an area to set a range input. Arrow keys work through the
 * input itself. A vertical swipe still scrolls the page (touch-action: pan-y in play.css).
 */
function scrub(area, input, onStart) {
  const set = (event) => {
    const box = area.getBoundingClientRect();
    const share = clamp((event.clientX - box.left) / box.width, 0, 1);
    input.value = String(Number(input.min) + share * (input.max - input.min));
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  // A touch may turn out to be a scroll, so it only counts once it moves sideways.
  let touch = null;
  area.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    area.setPointerCapture(event.pointerId);
    onStart?.();
    touch = event.pointerType === "mouse" ? null : { x: event.clientX, y: event.clientY };
    if (!touch) {
      event.preventDefault();
      set(event);
    }
  });
  area.addEventListener("pointermove", (event) => {
    if (!area.hasPointerCapture(event.pointerId)) return;
    if (touch) {
      const across = Math.abs(event.clientX - touch.x);
      if (across < 6 || across < Math.abs(event.clientY - touch.y)) return;
      touch = null;
    }
    set(event);
  });
  area.addEventListener("click", set);
}

function stretchyWord(root) {
  const text = root.textContent;
  root.innerHTML = '<span class="stretch-word"><span class="stretch-box" aria-hidden="true"></span>'
    + '<span class="stretch-size" aria-hidden="true"></span><span class="stretch-grip" aria-hidden="true"></span></span>';
  const word = root.firstElementChild;
  const [, size, grip] = word.children;
  word.prepend(text);
  const heading = root.closest("h1");
  root.classList.add("on");

  let scale = 1;
  let drag = null;
  let stop = () => {};

  const draw = (next) => {
    scale = next;
    word.style.fontSize = `${next}em`;
  };
  const rest = () => {
    draw(1);
    root.style.width = "";
    heading.style.marginTop = "";
    size.textContent = "";
  };
  // Holding the original width keeps the headline's line breaks still while the word grows.
  let height = 0;
  const hold = () => {
    stop();
    rest();
    root.style.width = `${root.getBoundingClientRect().width}px`;
    height = heading.getBoundingClientRect().height;
  };
  // The headline grows upwards, so nothing below it moves.
  const resize = (next) => {
    draw(next);
    heading.style.marginTop = `${height - heading.getBoundingClientRect().height}px`;
  };
  const release = () => {
    if (calm.matches) {
      resize(1);
      rest();
      return;
    }
    const from = scale - 1;
    stop = tween(900, (t) => {
      resize(1 + from * Math.exp(-6 * t) * Math.cos(16 * t) * (1 - t));
      if (t === 1) rest();
    });
  };

  root.addEventListener("pointerdown", (event) => {
    // On touch only the corner grip drags, so a swipe over the headline still scrolls.
    if (event.button !== 0 || (event.pointerType !== "mouse" && event.target !== grip)) return;
    event.preventDefault();
    hold();
    const box = root.getBoundingClientRect();
    const portrait = document.querySelector(".hero .portrait").getBoundingClientRect();
    const beside = portrait.left > box.right;
    const room = (beside ? portrait.left : document.documentElement.clientWidth) - box.left - (beside ? 24 : 36);
    drag = {
      x: event.clientX,
      y: event.clientY,
      width: box.width,
      font: parseFloat(getComputedStyle(root).fontSize),
      max: clamp(room / box.width, 1.15, 2.6),
    };
    root.setPointerCapture(event.pointerId);
    root.classList.add("held");
    size.textContent = `${Math.round(drag.font)} px`;
  });
  root.addEventListener("pointermove", (event) => {
    if (!drag) return;
    const pull = (event.clientX - drag.x + (event.clientY - drag.y)) / drag.width;
    resize(clamp(1 + pull, 0.5, drag.max));
    size.textContent = scale === drag.max ? "Now that's big" : `${Math.round(drag.font * scale)} px`;
  });
  const end = () => {
    if (!drag) return;
    drag = null;
    root.classList.remove("held");
    release();
  };
  root.addEventListener("pointerup", end);
  root.addEventListener("pointercancel", end);

  // One small stretch after the page settles, to show that the word can move.
  if (!calm.matches) {
    setTimeout(() => {
      if (drag || window.scrollY > 200) return;
      hold();
      root.classList.add("show");
      stop = tween(1100, (t) => {
        resize(1 + 0.12 * Math.sin(Math.PI * t));
        if (t === 1) rest();
      });
      setTimeout(() => root.classList.remove("show"), 1500);
    }, 1400);
  }
}

function structureToDesign(root) {
  const frame = root.querySelector(".reveal-frame");
  const input = root.querySelector("input");
  let stop = () => {};
  const draw = () => {
    const value = Number(input.value);
    root.style.setProperty("--at", `${value}%`);
    root.dataset.side = value < 14 ? "design" : value > 86 ? "structure" : "both";
    input.setAttribute("aria-valuetext", `${Math.round(value)}% structure, ${Math.round(100 - value)}% design`);
  };
  input.addEventListener("input", draw);
  input.addEventListener("keydown", () => stop());
  scrub(frame, input, () => stop());
  draw();
  if (calm.matches) return;
  input.value = "100";
  draw();
  whenSeen(frame, () => {
    if (input.value !== "100") return;
    stop = tween(1400, (t) => {
      input.value = String(100 - 50 * (1 - (1 - t) ** 3));
      draw();
    });
  });
}

function ironmanCourse(root) {
  // Each leg's share of the drawing is chosen for looks. The distances are the real ones.
  const legs = [
    { name: "Swim", verb: "Swimming", miles: 2.4, from: 12, to: 108, y: (x) => 52 + 6 * Math.sin((x - 12) / 7.64) },
    { name: "Bike", verb: "Riding", miles: 112, from: 108, to: 396, y: (x) => 52 - 15 * (1 - Math.cos((x - 108) / 22.92)) * (0.6 + 0.4 * Math.sin(x / 60)) },
    { name: "Run", verb: "Running", miles: 26.2, from: 396, to: 584, y: () => 52 },
  ];
  const first = legs[0].from;
  const last = legs[2].to;
  const track = root.querySelector(".race-track");
  const input = root.querySelector("input");
  const dot = root.querySelector(".race-dot");
  const miles = root.querySelector("#race-miles");
  const leg = root.querySelector("#race-leg");
  const labels = root.querySelectorAll(".race-legs span");
  const path = (part, end) => {
    if (end <= part.from) return "";
    let d = `M${part.from} ${part.y(part.from).toFixed(1)}`;
    for (let x = part.from + 2; x < end; x += 2) d += `L${x} ${part.y(x).toFixed(1)}`;
    return `${d}L${end.toFixed(1)} ${part.y(end).toFixed(1)}`;
  };
  const add = (group, part) => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
    line.setAttribute("class", part.name.toLowerCase());
    root.querySelector(group).append(line);
    return line;
  };
  for (const part of legs) {
    add(".road", part).setAttribute("d", path(part, part.to));
    part.done = add(".done", part);
  }
  const draw = () => {
    // The input covers the whole 0-600 drawing, so the dot stays under the pointer.
    const x = clamp(Number(input.value) * 6, first, last);
    const now = legs.findIndex((part) => x <= part.to);
    const part = legs[now];
    const here = ((x - part.from) / (part.to - part.from)) * part.miles;
    const total = legs.slice(0, now).reduce((sum, item) => sum + item.miles, here);
    const finished = x === last;
    for (const item of legs) item.done.setAttribute("d", path(item, Math.min(x, item.to)));
    dot.style.left = `${x / 6}%`;
    dot.style.top = `${(part.y(x) / 84) * 100}%`;
    miles.textContent = total.toFixed(1);
    root.classList.toggle("finished", finished);
    labels.forEach((label, index) => label.classList.toggle("now", index === now && x > first));
    if (finished) leg.textContent = "miles. Finished, and training for the next one.";
    else if (x > first) leg.textContent = `miles. ${part.verb}, ${here.toFixed(1)} of ${part.miles}`;
    else leg.textContent = "Drag the dot to cover a full Ironman";
    input.setAttribute("aria-valuetext", x > first ? `${total.toFixed(1)} ${leg.textContent}` : "Start line");
  };
  input.addEventListener("input", draw);
  scrub(track, input);
  root.hidden = false;
  draw();
}

const parts = [["#stretch", stretchyWord], ["#reveal", structureToDesign], ["#race-line", ironmanCourse]];
for (const [selector, start] of parts) {
  const element = document.querySelector(selector);
  if (element) start(element);
}
