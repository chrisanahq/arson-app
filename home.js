import { BOX, HEAD, NOSE, blink, byNose, follow, glance, guide, look, meet, nod, sober, stand, strain, swing, trot, wink } from "./reg.js";
import { clamp, inOut, mix, out, part, soft } from "./tween.js";

// The answer another assistant might give. Made up, and long on purpose.
const ANSWER = `Great question! Let’s take a comprehensive look at everything that’s on your plate today. I’ve reviewed your inbox, your calendar and your task list, and I’ve organized my findings into several categories so that they’re easier to digest. Let’s dive in! Overall, it looks like you have a moderately busy day ahead, with a healthy mix of personal and professional commitments. It’s important to note that priorities can vary, so feel free to adjust the following to suit your needs. Here’s a high-level overview before we get into the details. You currently have 47 unread emails, several calendar events and a number of open tasks, some of which may be time-sensitive. Section one: your inbox. Email can be overwhelming, but breaking it down into manageable pieces is a proven way to stay on top of things. Of your 47 unread emails, roughly 18 appear to be newsletters or promotional messages. While these may not need immediate action, you might want to review them at your convenience, as some contain limited-time offers. There’s a shipping notification about a parcel that is on its way. There’s also a statement from your water provider, which you may want to download for your records. Additionally, a clothing store is offering 40% off everything, today only. Would you like me to compare prices? Several messages are part of longer threads, and I recommend reading each thread in full for complete context. Your school’s weekly newsletter has arrived too, and it covers a wide range of topics, including the winter concert, the lost property box and a reminder about indoor shoes. Section two: your calendar. Time management is key to a productive day. You have a few events coming up, and I’ve listed them in no particular order. It’s worth considering travel time between locations, which can vary with traffic, weather and other factors. Some of your events may overlap, so I’d suggest double-checking the start and end times of each one. If you find a conflict, there are a few strategies you could consider. One: reschedule one of the events. Two: ask whether one of them can be shortened. Three: ask somebody else to go in your place. Each approach has its own advantages and disadvantages, and the right choice depends on your situation. Section three: your tasks. A well-maintained task list is the foundation of good organization. You have a mix of short-term and long-term items, and I’d encourage you to think about which ones are urgent, which are important, and which are both. A popular framework for this is the priority matrix, which sorts tasks into four quadrants. Would you like me to draw one for you? Some tasks don’t have a due date, which can make them easy to forget. You may want to set aside some time to review them. The roof has come up in two separate conversations, and it might be worth gathering a few quotes before making a decision. When comparing quotes, remember to look at materials, warranty, timeline and reviews, not only the price. Section four: other considerations. Staying hydrated and taking regular breaks can have a positive effect on focus and wellbeing. You might also want to prepare for tomorrow by laying out what you need the night before. Please note that I may have missed something, so I recommend going through your inbox, your calendar and your task list yourself to verify this information. Section five: suggested schedule. Morning: review the 47 emails described above. Late morning: look into the overlapping events. Midday: lunch, and possibly a short walk. Early afternoon: attend your events. Late afternoon: revisit the task list and the priority matrix. Evening: reflect on what went well, and carry over anything that’s unfinished. In summary, today offers a valuable opportunity to make progress on several fronts. By approaching your inbox, calendar and tasks step by step, you can create a sense of control and momentum. To recap the key points: check your email, check your calendar, check your tasks, and keep an eye on anything that looks important. I hope this overview helps! If you’d like, I can turn it into a table, expand on any section, write a more detailed version, or create a checklist that you can keep up to date yourself. Just let me know which of these you’d prefer, and we can take it from there. I can also provide a shorter summary of this summary. Before you go, here are ten general tips for managing a busy day. First, start with the hardest thing. Second, start with the easiest thing. Third, group similar things together. Fourth, avoid doing several things at once. Fifth, turn off notifications. Sixth, make sure you don’t miss any notifications. Seventh, write everything down. Eighth, keep it simple. Ninth, review your progress often. Tenth, don’t forget to rest.`;

// What was in it. Each one grows into a part of the day.
const FOUND = [
  { to: "landlord", at: 0.14, color: [255, 145, 102], text: "Your landlord is waiting for an answer." },
  { to: "gym", at: 0.33, color: [168, 216, 255], text: "The gym clashes with pickup." },
  { to: "calendar", at: 0.52, color: [168, 216, 255], text: "You’re free until 2:00." },
  { to: "tasks", at: 0.7, color: [216, 198, 255], text: "Nothing is due today." },
  { to: "inbox", at: 0.88, color: [255, 145, 102], text: "Twelve emails need nothing from you." },
];
const INK = [50, 26, 17];

const $ = (selector, from = document) => from.querySelector(selector);
const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];

/* The day is played, not shown: two answers and it is clear. */
const title = $(".head h2");
const spoken = $(".head [role=status]");
const needs = $$(".need");
const clear = $(".clear");
const calendar = $(".cal");
const morning = calendar.innerHTML;
let timers = [];
function say(aloud) {
  const left = needs.filter((need) => !need.hidden).length;
  title.textContent = ["Nothing needs you now.", "One thing needs you.", "Two things need you."][left];
  if (aloud) spoken.textContent = title.textContent;
  clear.hidden = left > 0;
  $(".try").hidden = left < needs.length;
}
function open(need, yes) {
  need.classList.toggle("open", yes);
  $("[data-open]", need).setAttribute("aria-expanded", yes);
  $("[data-open]", need).hidden = yes;
  glance();
}
function startOver() {
  timers.forEach(clearTimeout);
  timers = [];
  calendar.innerHTML = morning;
  for (const need of needs) {
    need.hidden = false;
    need.classList.remove("gone");
    open(need, false);
  }
  say();
}
for (const need of needs) {
  need.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    // Only a keyboard needs the focus carried along. A click has no detail there.
    const follow = (next) => event.detail === 0 && next.focus({ preventScroll: true });
    if (button.matches("[data-open]")) {
      needs.forEach((other) => open(other, other === need));
      follow($("[data-done]", need));
    } else if (button.matches("[data-close]")) {
      open(need, false);
      follow($("[data-open]", need));
    } else {
      need.classList.add("gone");
      timers.push(setTimeout(() => {
        need.hidden = true;
        if (need.dataset.to === "gym") {
          $(".says", calendar).textContent = "Nothing until 2:30";
          $(".rest", calendar).textContent = "Then school pickup.";
          const [gym, pickup] = $$("li", calendar);
          $("span", gym).textContent = "4:00";
          pickup.after(gym);
        }
        say(true);
        if (needs.every((other) => other.hidden)) nod();
        glance();
        const next = needs.find((other) => !other.hidden);
        follow(next ? $("[data-open]", next) : $("a", clear));
      }, 320));
    }
  });
}
$("[data-again]").addEventListener("click", (event) => {
  startOver();
  if (event.detail === 0) $("[data-open]").focus({ preventScroll: true });
});
$(".date").textContent = new Date().toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" });

/* Dana's question, further down. The visitor answers it, and only then is there a reply. */
{
  const card = $(".pile .keep");
  const reply = $(".reply", card);
  const label = $("strong", reply);
  const spoken = $("[role=status]", card);
  const send = $("[data-send]", reply);
  label.textContent = "Reply ready";
  let pressed = -1e4;
  card.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    // Send comes up where Yes was. A second press this soon was still meant for Yes.
    if (!button || event.detail > 1 || event.timeStamp - pressed < 400) return;
    pressed = event.timeStamp;
    const { say } = button.dataset;
    const said = say ?? reply.dataset.said;
    const sent = button === send;
    reply.toggleAttribute("data-sent", sent);
    if (say || sent) {
      reply.dataset.said = said;
      label.textContent = sent ? "Email sent" : "Reply ready";
      send.setAttribute("aria-describedby", `says-${said}`);
    } else delete reply.dataset.said;
    spoken.textContent = say || sent ? label.textContent : "";
    if (event.detail === 0) $(say ? "[data-send]" : sent ? "[data-anew]" : `[data-say=${said}]`, reply).focus({ preventScroll: true });
  });
}

const base = ANSWER.split(/\s+/);
$(".count").textContent = base.length + FOUND.flatMap(({ text }) => text.split(" ")).length;

const live = document.documentElement.classList.contains("live");
document.documentElement.classList.add("drawn");
const day = $(".day");
const stage = $(".stage");
const canvas = $(".wall");
const ctx = canvas.getContext("2d");
const pitch = $(".pitch");
const today = $(".today");
const reg = $(".reg");
const walk = $(".walk");
const button = $(".nav .btn");

/** How far Reg reaches in each row of his drawing, so that the text can run along his outline. */
const edge = (() => {
  const by = 4;
  const c = document.createElement("canvas");
  c.width = BOX.w / by;
  c.height = Math.ceil(BOX.h / by);
  const g = c.getContext("2d", { willReadFrequently: true });
  g.scale(1 / by, 1 / by);
  g.translate(-BOX.x - 34, -BOX.y + 70);
  g.scale(0.765, 0.765);
  g.lineWidth = 116;
  g.lineJoin = "round";
  const bust = new Path2D($("#bust").getAttribute("d"));
  g.fill(bust);
  g.stroke(bust);
  const { data, width, height } = g.getImageData(0, 0, c.width, c.height);
  const rows = [];
  for (let y = 0; y < height; y++) {
    let from = -1;
    let to = -1;
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 60) {
        if (from < 0) from = x;
        to = x;
      }
    }
    rows.push(from < 0 ? null : [from * by + BOX.x, to * by + BOX.x]);
  }
  return (y) => rows[Math.floor((y - BOX.y) / by)] ?? null;
})();

let W, H, L, size, wide, space, words, blocks, targets, rest, end, pad, top, noseY, steep;
const font = (px = size) => `400 ${px}px system-ui, sans-serif`;
const boxOf = (element) => {
  const frame = stage.getBoundingClientRect();
  const r = element.getBoundingClientRect();
  return { x0: r.left - frame.left, x1: r.right - frame.left, y0: r.top - frame.top, y1: r.bottom - frame.top };
};

/** Where each part of the day is now. A card that was answered has no place. */
function aim() {
  targets = {};
  for (const element of $$("[data-to]")) {
    if (element.hidden) continue;
    const b = boxOf(element);
    const style = getComputedStyle(element);
    const found = FOUND.find(({ to }) => to === element.dataset.to);
    targets[found.to] = {
      element,
      x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0,
      radii: [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius].map(parseFloat),
      color: element.classList.contains("need") ? INK : found.color,
    };
  }
}

function measure() {
  for (const { element } of blocks ?? []) element.style.transform = "";
  W = stage.getBoundingClientRect().width;
  H = live ? stage.getBoundingClientRect().height : canvas.getBoundingClientRect().height;
  wide = W >= 900;
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  size = clamp(W / 92, 12.5, 24);
  L = Math.round(size * 1.42);
  pad = parseFloat(getComputedStyle($(".nav")).paddingLeft);
  top = $(".nav").offsetHeight;
  ctx.font = font();
  ctx.textBaseline = "alphabetic";
  space = ctx.measureText(" ").width;

  const gap = size * 1.1;
  blocks = [...$$("h1 span"), ...$$(".offer > *"), ...$$(".asked span")].map((element) => {
    const b = boxOf(element);
    const mid = (b.y0 + b.y1) / 2;
    // A line of the headline takes the room its letters take, not its whole box.
    const tall = element.closest("h1") ? parseFloat(getComputedStyle(element).fontSize) * 0.47 : (b.y1 - b.y0) / 2 + gap * 0.6;
    return { element, x0: b.x0 - gap, x1: b.x1 + gap, y0: mid - tall, y1: mid + tall, mid };
  });

  const under = Math.max(...$$("h1 span").map((line) => boxOf(line).y1));
  const scale = wide
    ? Math.min((H * 0.6) / BOX.h, (H - under) / (BOX.h - 60), (W * 0.4) / HEAD)
    : Math.min((W * 0.72) / HEAD, (H * (H < 740 ? 0.29 : 0.38)) / BOX.h);
  rest = { s: scale, nose: W * 0.025 + HEAD * scale };
  noseY = H - BOX.h * scale + (NOSE.y - BOX.y) * scale;
  // The edge he pushes with starts steep enough to touch nothing yet.
  steep = Math.max(0.6, ...blocks.filter((b) => b.x0 < rest.nose).map((b) => (rest.nose - b.x0) / Math.max(12, Math.abs(b.mid - noseY))));
  aim();
  if (wide) {
    const column = $(".head").getBoundingClientRect().width;
    end = { s: Math.min((column * 0.9) / HEAD, (H * 0.5) / BOX.h), nose: column * 0.94, column };
  } else {
    const cards = boxOf($(".needs")).y0;
    const s = Math.min(clamp(W / 390, 1, 1.7) * 0.2, (cards - top + 6) / BOX.h);
    end = { s, nose: W - HEAD * s + 26, bottom: cards + 14 };
  }

  // Put what matters where it shows on this screen, at the start of a sentence.
  const word = (text) => ({ text, w: ctx.measureText(text).width });
  const plain = base.map(word);
  words = plain;
  const spots = wide ? FOUND.map(({ at }) => at) : [0.05, 0.22, 0.36, 0.5, 0.64];
  const room = Math.min(lay({ nose: rest.nose }).used, base.length);
  for (let fit = 1; fit > 0; fit -= 0.08) {
    words = [];
    let next = 0;
    base.forEach((text, i) => {
      const starts = i > 0 && /[.!?]$/.test(base[i - 1]);
      if (next < FOUND.length && starts && i >= room * spots[next] * fit) {
        const { w } = word(FOUND[next].text);
        words.push({ text: FOUND[next].text, w: w + size, found: FOUND[next] });
        next++;
      }
      words.push(plain[i]);
    });
    for (const found of FOUND) {
      found.from = null;
      found.wide = ctx.measureText(found.text).width;
      found.spot ??= () => {
        const frame = canvas.getBoundingClientRect();
        const { x, y, w } = found.from ?? { x: W / 2, y: H / 2, w: 0 };
        return { x: frame.left + x + w / 2, y: frame.top + y };
      };
    }
    lay({ nose: rest.nose, each: (w, x, y) => { if (w.found) w.found.from = { x, y: y - 1, w: w.w }; } });
    if (FOUND.every(({ from }) => from && from.y < H - L * 1.5)) break;
  }
}

/** Sets the words line by line in the room that Reg, his push and everything in `around` leave. */
function lay({ nose, push, count = 1e5, around = blocks, marks = true, each }) {
  let i = 0;
  // A mark never breaks over two lines. One that doesn't fit waits for the next sentence that has room.
  const held = [];
  let ended = false;
  const head = H - BOX.h * rest.s;
  const left = nose - (NOSE.x - BOX.x) * rest.s;
  for (let y = top; y < H + L; y += L) {
    const taken = around.filter((b) => b.y0 < y + L * 0.9 && b.y1 > y + L * 0.1).map((b) => [b.x0, b.x1]);
    let from = Infinity;
    let to = -Infinity;
    for (let step = 0; step <= 4; step++) {
      const row = edge((y + (L * step) / 4 - head) / rest.s + BOX.y);
      if (row) {
        from = Math.min(from, row[0]);
        to = Math.max(to, row[1]);
      }
    }
    if (to > from) taken.push([left + (from - BOX.x) * rest.s - size, left + (to - BOX.x) * rest.s + size]);
    if (push) taken.push([-1e4, push(y + L / 2)]);
    taken.sort((a, b) => a[0] - b[0]);
    let x = pad;
    for (const [a, b] of [...taken, [W - pad, W]]) {
      const width = Math.min(a, W - pad) - x;
      if (width > size * 9) {
        const line = [];
        let used = 0;
        const add = (w) => {
          line.push(w);
          used += w.w + space;
          ended = /[.!?]$/.test(w.text);
        };
        while (i < count) {
          if (held.length > 0 && ended) {
            if (used + held[0].w <= width) {
              add(held.shift());
              continue;
            }
            if (line.length > 0 && held[0].w <= width) break;
          }
          const w = words[i % words.length];
          if (w.found) {
            if (marks && i < words.length) held.push(w);
            ended = true;
            i++;
            continue;
          }
          if (used + w.w > width) break;
          add(w);
          i++;
        }
        const spare = width - used + space;
        const extra = line.length > 1 && spare < line.length * space * 1.8 ? spare / (line.length - 1) : 0;
        let at = x;
        for (const w of line) {
          each?.(w, at, y);
          at += w.w + space + extra;
        }
      }
      x = Math.max(x, b);
    }
    if (i >= count) break;
  }
  return { used: i };
}

const rgb = (c, a = 1) => `rgb(${c[0]} ${c[1]} ${c[2]} / ${a})`;
const WALL = "rgb(50 26 17 / 58%)";

/** At work in the opening, facing right. `up` is how high a step lifts him. */
function placeReg(nose, { lean = 0, up = 0, bob = 0 } = {}) {
  const { s } = rest;
  walk.style.zIndex = 3;
  walk.style.clipPath = "";
  stand(reg, stage, { x: byNose(nose, s), y: H - (BOX.h + up) * s, s, lean, bob, raise: 0.25 });
}

/* What he does once the day lies there. It runs by the clock, so that he never freezes halfway.
   He left on the right, so he comes by behind the blocks, going left, looks up at the news, goes
   on, and then comes in from the left. On a phone he comes back from the right and stays. */
const COMES = { peek: 150, stays: 850, goes: 1700, gone: 2300, back: 2450, there: 3250 };
let came = null;
let went = null;
let leaves = 0;
let act = "";
let acting = false;
function perform(now, set, skip) {
  const away = stage.getBoundingClientRect().bottom <= 0;
  const { s, nose, column } = end;
  const off = wide ? -720 * s : W + 720 * s;
  const y = (wide ? H : end.bottom) - BOX.h * s;
  walk.style.zIndex = wide ? 3 : 1;
  walk.style.clipPath = wide ? `inset(0 ${W - column}px 0 0)` : "";
  const cue = (name, run) => {
    if (act === name) return;
    act = name;
    if (!away) run();
  };
  let x;
  let face;
  let step = {};
  if (set) {
    came = skip || away ? -1e9 : (came ?? now);
    went = null;
    const t = now - came;
    acting = t < (wide ? COMES.there : COMES.stays);
    if (!wide) {
      cue("back", () => look(null));
      face = -1;
      x = byNose(mix(W + 60 * s, nose, out(part(t, COMES.peek, COMES.stays))), s, -1);
    } else if (t < COMES.goes) {
      const peek = part(t, COMES.peek, COMES.stays);
      if (t < COMES.stays - 150) cue("peek", () => look(null));
      else cue("news", () => look(title));
      face = -1;
      step = trot(peek, 2);
      x = byNose(mix(column + 60 * s, column * 0.2, out(peek)), s, -1);
    } else if (t < COMES.gone) {
      const go = part(t, COMES.goes, COMES.gone);
      cue("goes", () => look(null));
      face = -1;
      step = trot(go, 2);
      x = mix(byNose(column * 0.2, s, -1), off, go * go);
    } else {
      const back = part(t, COMES.back, COMES.there);
      face = 1;
      step = trot(back, 2);
      x = byNose(mix(-60 * s, nose, out(back)), s);
    }
    if (!acting) cue("there", glance);
    leaves = x;
  } else {
    // The visitor scrolls back up: off he goes, the way he came.
    if (came !== null) went = now;
    came = null;
    act = "";
    const t = went === null ? 1 : part(now - went, 0, 260);
    acting = t < 1;
    face = wide ? -1 : 1;
    x = mix(leaves, off, went === null ? 1 : t * t);
  }
  const { lean = 0, up = 0, bob = 0 } = step;
  stand(reg, stage, { x, y: y - up * s, s, face, lean, bob, cut: !wide });
}

function mark(found, x, y, w, share) {
  if (share > 0) {
    ctx.fillStyle = rgb(found.color);
    ctx.beginPath();
    ctx.roundRect(x, y, w * share, L, size * 0.4);
    ctx.fill();
  }
  ctx.fillStyle = `rgb(50 26 17 / ${mix(58, 100, share)}%)`;
  ctx.fillText(found.text, x + size * 0.5, y + 1 + L * 0.74);
}

const START = 0.02;
/** From here on he is off the screen, on the right. */
const GONE = 0.58;

/** The opening: the wall runs in, Reg pushes in, and he marks what matters. `t` is in seconds. */
function drawOpening(t) {
  const nose = mix(-60, rest.nose, out(part(t, 0.35, 1.5)));
  ctx.font = font();
  lay({
    nose,
    count: Math.round(words.length * 3 * out(part(t, 0, 2.4))),
    each: (w, x, y) => {
      if (w.found) {
        const i = FOUND.indexOf(w.found);
        mark(w.found, x, y - 1, w.w, out(part(t, 1.3 + i * 0.16, 1.9 + i * 0.16)));
      } else {
        ctx.fillStyle = WALL;
        ctx.fillText(w.text, x, y + L * 0.74);
      }
    },
  });
  placeReg(nose);
  // He reads along while he marks.
  if (t > 1.2 && t < INTRO) look(FOUND[clamp(Math.floor((t - 1.2) / 0.2), 0, FOUND.length - 1)].spot);
}

/** From the wall to the day. `p` is how far the visitor scrolled in it, from 0 to 1. */
function drawSweep(p) {
  const sweep = soft(part(p, START, 0.57));
  const nose = mix(rest.nose, W + H * 0.4, sweep);
  const slant = mix(steep, 0.35, out(part(sweep, 0, 0.6)));
  const push = (y) => nose - Math.abs(y - noseY) * slant;

  // He pushes the headline and the button along, whole, until they are gone.
  const fade = 1 - part(p, 0.1, 0.27);
  const around = [];
  for (const b of blocks) {
    const by = Math.max(0, push(b.mid) - b.x0);
    b.element.style.transform = `translateX(${by}px)`;
    if (fade > 0) around.push({ ...b, x0: b.x0 + by, x1: b.x1 + by });
  }
  pitch.style.opacity = fade;

  // The marks lift off, grow into the day, and take their room from the wall.
  // Each flies to its place first and unfolds there, so that none runs into another.
  const boxes = FOUND.flatMap((found, i) => {
    const target = targets[found.to];
    if (!target) return [];
    const fly = inOut(part(p, 0.06 + i * 0.02, 0.31 + i * 0.025));
    const go = inOut(part(p, 0.25 + i * 0.03, 0.5 + i * 0.035));
    const big = mix(1, wide ? 1.75 : 1.55, fly);
    const own = found.wide + size;
    const from = found.from ?? { x: W * 0.2, y: H + L, w: own };
    const inset = size * (1 - go);
    return [{
      found, target, go, big,
      x: mix(from.x, target.x + inset, fly), y: mix(from.y, target.y + inset, fly),
      w: mix(Math.min(own * big, target.w - inset * 2), target.w, go), h: mix(L * big, target.h, go),
    }];
  });
  if (sweep < 1) {
    const gap = size * 0.7;
    for (const b of boxes) around.push({ x0: b.x - gap, x1: b.x + b.w + gap, y0: b.y - gap * 0.3, y1: b.y + b.h + gap * 0.3 });
    ctx.font = font();
    ctx.fillStyle = WALL;
    lay({ nose, push, around, marks: false, each: (w, x, y) => ctx.fillText(w.text, x, y + L * 0.74) });
  }
  // The cards with buttons lie on top.
  for (const { found, target, go, big, x, y, w, h } of [...boxes].sort((a, b) => needs.includes(a.target.element) - needs.includes(b.target.element))) {
    const color = found.color.map((c, k) => mix(c, target.color[k], part(go, 0.87, 0.97)));
    ctx.fillStyle = rgb(color);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, target.radii.map((r) => mix(size * 0.4, r, go)));
    ctx.fill();
    const ink = 1 - part(go, 0.72, 0.88);
    if (ink > 0) {
      const side = size * mix(0.6, 1.4, go);
      const letters = Math.min(size * big, (size * (w - side * 2)) / found.wide);
      ctx.font = font(letters);
      ctx.fillStyle = rgb(INK, ink);
      ctx.fillText(found.text, x + side, y + Math.min(h / 2, size * 2.6) + letters * 0.34);
    }
    target.element.style.setProperty("--in", part(go, needs.includes(target.element) ? 0.95 : 0.8, 0.98));
  }
  $(".head").style.setProperty("--in", part(p, 0.46, 0.58));

  if (p < GONE) {
    strain();
    placeReg(nose + (HEAD + 620) * rest.s * part(sweep, 0.45, 1), trot(part(p, START, 0.57)));
  }
  // The cards answer as soon as they have landed, whatever else still moves.
  return { ready: boxes.every(({ target, go }) => go >= 1 || !needs.includes(target.element)), set: boxes.every(({ go }) => go >= 1) };
}

function draw(t, p, now, skip) {
  ctx.clearRect(0, 0, W, H);
  const moving = p > START;
  let ready = false;
  let set = false;
  if (moving) ({ ready, set } = drawSweep(p));
  else {
    for (const { element } of blocks) element.style.transform = "";
    pitch.style.opacity = 1;
    drawOpening(t);
  }
  if (!live) return;
  if (p >= GONE) perform(now, set, skip);
  else {
    came = went = null;
    act = "";
    acting = false;
  }
  pitch.style.visibility = p > 0.27 ? "hidden" : "visible";
  button.style.opacity = part(p, 0.27, 0.36);
  button.style.visibility = p > 0.27 ? "visible" : "hidden";
  today.inert = !ready;
  if (set) ctx.clearRect(0, 0, W, H);
  if (set !== today.classList.contains("set")) {
    today.classList.toggle("set", set);
    // Leaving the day, it folds up from where its parts are now, answered or not.
    if (!set) {
      needs.forEach((need) => open(need, false));
      aim();
    }
  }
  // Back at the top, the day begins again.
  if (!moving && needs.some((need) => need.hidden)) {
    startOver();
    aim();
  }
}

/** What Reg looks at while nothing else happens: what the visitor should see next comes first. */
const ending = { there: false, met: false };
function worth() {
  if (stage.getBoundingClientRect().bottom < innerHeight * 0.4) return ending.met ? [$(".close .btn"), $(".close h2"), $(".close .btn"), null] : [];
  if (shown <= START) return began !== null && performance.now() - began > INTRO * 1000 ? [$(".offer .btn"), FOUND[0].spot, $(".show"), null, FOUND[2].spot] : [];
  if (acting || !today.classList.contains("set")) return [];
  const opened = needs.find((need) => !need.hidden && need.classList.contains("open"));
  if (opened) return [$("[data-done]", opened), $(".draft", opened)];
  const left = needs.filter((need) => !need.hidden);
  return left.length > 0 ? [...left.map((need) => $("[data-open]", need)), null] : [$("a", clear), title, null];
}

/* Draws only while something moves. */
let began = null;
let shown = 0;
let last = 0;
let queued = false;
let drawn = "";
/** The page opened further down, so he is there already. */
let jumped = false;
const INTRO = 2.7;
const RUN = 0.66;
const wanted = () => (live ? clamp((scrollY - day.offsetTop) / ((day.offsetHeight - H) * RUN)) : 0);
function tick(now) {
  queued = false;
  began ??= now;
  const goal = wanted();
  const step = Math.min(64, now - last || 16);
  last = now;
  shown += (goal - shown) * (1 - Math.exp(-step / 70));
  if (Math.abs(goal - shown) < 0.0004) shown = goal;
  const t = live ? Math.min(INTRO, (now - began) / 1000) : INTRO;
  const key = `${t} ${shown}`;
  if (key !== drawn || acting) draw(t, shown, now, jumped);
  drawn = key;
  jumped = false;
  if (shown !== goal || t < INTRO || acting) ask();
}
function ask() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(tick);
}
function again() {
  measure();
  drawn = "";
  ask();
}

measure();
if (live && wanted() > START) {
  shown = wanted();
  jumped = true;
  began = performance.now() - INTRO * 1000;
}
ask();
document.fonts.load("800 100px Gabarito").then(again, () => {});
new ResizeObserver(again).observe(stage);
if (live) {
  addEventListener("scroll", ask, { passive: true });
  addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse" && worth().length > 0) follow(event.clientX, event.clientY);
  }, { passive: true });
  // Plays the whole scene, for whoever would rather press than scroll.
  $(".show").addEventListener("click", (event) => {
    event.preventDefault();
    const from = scrollY;
    const to = day.offsetTop + (day.offsetHeight - H) * (RUN + 0.08);
    let start;
    let stopped = false;
    const stop = () => { stopped = true; };
    for (const kind of ["wheel", "touchstart", "keydown"]) addEventListener(kind, stop, { once: true, passive: true });
    const run = (now) => {
      start ??= now;
      const t = part(now - start, 0, 3200);
      if (stopped) return;
      scrollTo({ top: mix(from, to, soft(t)), behavior: "instant" });
      if (t < 1) requestAnimationFrame(run);
      else setTimeout(() => title.focus({ preventScroll: true }), 250);
    };
    requestAnimationFrame(run);
  });
}

/* The parts below the email. Each holds the screen and gets `p`, how far the visitor is through it.
   Without movement, each is drawn once as it ends. */
const scenes = [];
function scene(name, run, fit) {
  const section = $(name);
  const it = { section, hold: $(".hold", section), run, fit, p: 0, drawn: null };
  scenes.push(it);
  return it;
}
// Whoever moves with the Tab key gets every part as it ends, with all its buttons there to reach.
let tabbing = false;
let turning = false;
let turned = 0;
function turn(now) {
  turning = false;
  const step = Math.min(64, now - turned || 16);
  turned = now;
  let more = false;
  for (const it of scenes) {
    const box = it.section.getBoundingClientRect();
    if (box.bottom < -50 || box.top > innerHeight + 50) continue;
    const tall = it.hold.offsetHeight;
    // It starts as the part slides in, so nobody meets a page that stands still, and is done a
    // little before the part lets go, so that the end can be read.
    const lead = tall * 0.45;
    const goal = tabbing ? 1 : clamp((lead - box.top) / ((box.height - tall) * 0.85 + lead));
    it.p += (goal - it.p) * (1 - Math.exp(-step / 70));
    if (Math.abs(goal - it.p) < 0.0005) it.p = goal;
    else more = true;
    if (it.p !== it.drawn) it.run(it.p);
    it.drawn = it.p;
  }
  if (more) nudge();
}
function nudge() {
  if (turning) return;
  turning = true;
  requestAnimationFrame(turn);
}

/* Lists: five jobs run side by side. One stops to ask, and the others go on past it. */
{
  const work = $(".work");
  const says = $(".says", work);
  const spoken = $("[role=status]", work);
  const rows = $$("li", work);
  const labels = { done: "Done", working: "Working", next: "Next", needs: "Needs you" };
  // Two at a time, as the app does it.
  const jobs = [
    { from: 0.12, to: 0.36, doing: "Looking for the payment", done: "Already paid on Monday" },
    { from: 0.12, to: 0.3, doing: "Reading the contract", done: "" },
    { from: 0.3, to: 0.6, doing: "Checking it against the order", done: "Matches the order" },
    { from: 0.36, to: 0.76, doing: "Adding up the receipts", done: "Receipts added up" },
    { from: 0.6, to: 0.92, doing: "Comparing it with last month", done: "Same as last month" },
  ];
  const put = (row, state, detail, share) => {
    row.style.setProperty("--done", share);
    if (row.dataset.state !== state) {
      row.dataset.state = state;
      $("i span", row).textContent = labels[state];
    }
    if ($("p", row).textContent !== detail) $("p", row).textContent = detail;
  };
  let answer = null;
  let after = 0;
  let last = 1;
  const show = (p) => {
    last = p;
    let open = 0;
    jobs.forEach((job, i) => {
      const share = part(p, job.from, job.to);
      if (i === 1) {
        if (answer) put(rows[i], after < 1 ? "working" : "done", after < 1 ? "Getting it ready" : `Ready to pay from ${answer}`, mix(0.45, 1, after));
        else if (share >= 1) put(rows[i], "needs", "Which account pays it?", 0);
        else put(rows[i], share > 0 ? "working" : "next", job.doing, share * 0.45);
      } else put(rows[i], share >= 1 ? "done" : share > 0 ? "working" : "next", share >= 1 ? job.done : job.doing, share);
      if (rows[i].dataset.state !== "done") open++;
    });
    const text = rows[1].dataset.state === "needs" ? "Bookkeeping needs you." : open > 0 ? "Bookkeeping is working." : "Bookkeeping is done.";
    if (says.textContent !== text) says.textContent = text;
  };
  $(".answers").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    answer = button.textContent;
    const begin = performance.now();
    const run = (now) => {
      after = live ? inOut(part(now - begin, 0, 1300)) : 1;
      show(last);
      if (after < 1) requestAnimationFrame(run);
      else spoken.textContent = `Insurance renewal: ready to pay from ${answer}`;
    };
    requestAnimationFrame(run);
  });
  scene(".lists", show);
}

/* Mornings: the night ends, the clock runs to seven, and the summary is there. */
{
  const section = $(".mornings");
  const clock = $(".clock");
  const sun = $(".sun");
  const stars = $(".stars");
  const dawn = $(".dawn");
  const note = $(".note", section);
  const lines = $$("li", note);
  scene(".mornings", (p) => {
    const light = part(p, 0.12, 0.56);
    section.style.setProperty("--day", `${soft(light) * 100}%`);
    // The letters change over at once, where the sky passes from too dark to light enough.
    section.style.setProperty("--ink-in", light < 0.42 ? "0%" : "100%");
    stars.style.opacity = 1 - part(light, 0, 0.45);
    dawn.style.opacity = Math.sin(Math.PI * part(light, 0.04, 1)) ** 1.3;
    const minutes = Math.round(mix(372, 420, part(p, 0.05, 0.54)));
    clock.textContent = `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
    const up = soft(part(p, 0.08, 0.66));
    sun.style.transform = `translate(${mix(-38, 0, up)}vw, ${mix(112, 0, up)}svh)`;
    const come = out(part(p, 0.46, 0.7));
    note.style.transform = `translateY(${mix(90, 0, come)}svh)`;
    lines.forEach((line, i) => {
      const t = out(part(p, 0.6 + i * 0.07, 0.74 + i * 0.07));
      line.style.opacity = t;
      line.style.transform = `translateY(${mix(24, 0, t)}px)`;
    });
  });
}

/* Memory: the chatter around the one thing worth keeping fades, and the note is left. No line ever
   wraps anew and every row keeps its height, so nothing jumps: the note glides to its place at most. */
{
  const section = $(".memory");
  const says = $(".says", section);
  const spoken = $("[role=status]", section);
  const split = (text) => text.split(" ").map((word, i, all) => {
    const span = document.createElement("span");
    span.className = "word";
    // The space belongs to the word, so that the marker runs through.
    span.textContent = i < all.length - 1 ? `${word} ` : word;
    return span;
  });
  const chatter = (text, name) => {
    const span = document.createElement("span");
    span.className = `loose ${name}`;
    span.ariaHidden = "true";
    span.append(...split(text));
    return span;
  };
  const notes = $$("li", section).map((row) => {
    const text = $("p", row);
    const kept = $(".kept", row);
    const words = split(kept.textContent);
    kept.replaceChildren(...words);
    const note = { row, text, kept, words, loose: [], extras: [$("small", row), $("button", row)], gone: false, written: true };
    if (!live) return note;
    const before = chatter(text.dataset.before, "before");
    const after = chatter(text.dataset.after, "after");
    text.prepend(before);
    text.append(" ", after);
    // The far ends go first and drift towards the note.
    const far = (list, drift) => list.map((word, i) => ({ word, drift, start: (i / list.length) * 0.55 }));
    note.before = before;
    note.last = after.lastChild;
    note.loose = [...far([...before.children], 0.3), ...far([...after.children].reverse(), -0.3)];
    return note;
  });
  const count = () => {
    const left = notes.filter(({ gone, written }) => written && !gone).length;
    const none = notes.some(({ written }) => written) ? "Nothing remembered" : "Nothing saved yet";
    const text = left === 0 ? none : left === 1 ? "1 thing remembered" : `${left} things remembered`;
    if (says.textContent !== text) says.textContent = text;
  };
  section.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const note = notes.find(({ row }) => row === button.closest("li"));
    note.gone = !note.gone;
    button.textContent = note.gone ? "Bring back" : "Forget";
    note.words.forEach((word, i) => {
      word.style.transitionDelay = `${(note.gone ? note.words.length - i : i) * 28}ms`;
      word.style.opacity = note.gone ? 0 : 1;
    });
    note.kept.ariaHidden = String(note.gone);
    button.setAttribute("aria-describedby", $(note.gone ? "small" : ".kept", note.row).id);
    count();
    spoken.textContent = `${note.gone ? "Forgotten" : "Brought back"}. ${says.textContent}`;
  });
  const show = (p) => {
    if (!live) return;
    notes.forEach((note, i) => {
      const from = 0.22 + i * 0.2;
      const mark = soft(part(p, from, from + 0.12));
      const go = part(p, from + 0.1, from + 0.26);
      const clear = soft(part(p, from + 0.27, from + 0.33));
      for (const { word, drift, start } of note.loose) {
        const t = soft(part(go, start, start + 0.45));
        word.style.opacity = 1 - t;
        word.style.transform = `translateY(${drift * t}em)`;
      }
      note.words.forEach((word, k) => word.classList.toggle("lit", clear === 0 && k < mark * note.words.length));
      note.kept.style.setProperty("--up", `${note.rise * soft(part(p, from + 0.17, from + 0.32))}px`);
      for (const extra of note.extras) {
        extra.style.opacity = clear;
        extra.style.visibility = clear > 0 ? "visible" : "hidden";
      }
      note.written = clear > 0;
    });
    count();
  };
  const fit = () => {
    if (!live) return;
    const sizes = notes.map((note) => {
      const top = note.before.offsetTop;
      const [first] = note.words;
      const last = note.words.at(-1);
      const style = getComputedStyle(note.row);
      return {
        whole: note.last.offsetTop + note.last.offsetHeight - top,
        lead: first.offsetTop - top,
        tall: last.offsetTop + last.offsetHeight - first.offsetTop,
        meta: note.extras[1].offsetHeight + parseFloat(style.rowGap),
        edge: parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.borderTopWidth),
      };
    });
    // Room for the longest chat, and for a note with its date and button.
    const room = Math.max(...sizes.map(({ whole, tall, meta }) => Math.max(whole, tall + meta)));
    notes.forEach((note, i) => {
      const { lead, tall, meta, edge } = sizes[i];
      const above = (room - tall - meta) / 2;
      note.rise = above - lead;
      note.text.style.height = `${above + tall}px`;
      note.row.style.height = `${room + edge}px`;
    });
  };
  scene(".memory", show, fit);
}

/* The ending: he pushes the chores off the page, and one line is left. */
{
  const section = $(".close");
  const lines = $$(".chores span", section);
  const heading = $("h2", section);
  const offer = $(".offer", section);
  const drawing = $(".reg", section);
  let place;
  let was = 0;
  let face = 1;
  let facing = 1;
  let hop = 0;
  let winked = false;
  let waits;
  /** One wink for each visit to the ending, once he stands there and is in sight. */
  const greet = () => {
    if (!ending.there || winked) return;
    const box = offer.getBoundingClientRect();
    if (face === 1 && box.top < innerHeight && box.bottom > 0) {
      winked = ending.met = true;
      wink();
    } else waits = setTimeout(greet, 120);
  };
  /** He turns around: his eye first, then the rest of him, with a small hop. */
  const turn = (to, atOnce) => {
    if (to === facing) return;
    facing = to;
    if (atOnce) {
      face = to;
      hop = 0;
      return;
    }
    const from = face;
    const start = performance.now();
    // Towards us he only half closes his eye, so that the wink is the first thing it does.
    if (to > 0 && ending.there) meet();
    blink(to > 0 ? 0.45 : 1);
    const run = (now) => {
      if (facing !== to) return;
      const t = part(now - start, 70, 350);
      face = mix(from, to, soft(t));
      hop = Math.sin(Math.PI * t) * 46;
      show(was);
      if (t < 1) requestAnimationFrame(run);
      else {
        swing(50);
        if (ending.there && !winked) greet();
        else glance();
      }
    };
    requestAnimationFrame(run);
  };
  const fit = () => {
    for (const element of [...lines, heading]) element.style.transform = "";
    const hold = $(".hold", section);
    const frame = hold.getBoundingClientRect();
    const spot = (element) => {
      const r = element.getBoundingClientRect();
      return { element, x0: r.left - frame.left, x1: r.right - frame.left, mid: (r.top + r.bottom) / 2 - frame.top };
    };
    const w = frame.width;
    const h = frame.height;
    const big = w >= 900;
    const s = big ? Math.min((h * 0.6) / BOX.h, (w * 0.42) / HEAD) : Math.min((w * 0.92) / 1040, (h * 0.47) / BOX.h);
    place = {
      w, h, s, big, hold, lines: lines.map(spot), heading: spot(heading),
      // Room for his nose on both sides, because he turns around here.
      x: big ? w * 0.03 + 525 * s : w / 2, level: h - BOX.h * s + (NOSE.y - BOX.y) * s,
    };
  };
  const show = (p) => {
    if (!live) return;
    const { w, h, s, level } = place;
    const sweep = soft(part(p, 0.13, 0.47));
    const nose = mix(w * 0.05, w + h * 0.45, sweep);
    const push = (y) => nose - Math.abs(y - level) * mix(0.55, 0.35, sweep);
    for (const line of place.lines) line.element.style.transform = `translateX(${Math.max(0, push(line.mid) - line.x0 + w * 0.02)}px)`;
    // What stays comes in right behind him.
    heading.style.transform = `translateX(${Math.min(0, push(place.heading.mid) - place.heading.x1 - w * mix(0.24, 0.06, part(sweep, 0.1, 0.5)))}px)`;
    // Off on the right. Then he walks back from there, facing left, and turns around in his place.
    if (p < 0.48) {
      turn(1, true);
      strain();
      const { lean, up, bob } = trot(part(p, 0.08, 0.47));
      const at = nose + (HEAD + 620) * s * part(sweep, 0.45, 1);
      stand(drawing, place.hold, { x: byNose(at, s), y: h - (BOX.h + up) * s, s, lean, bob });
    } else {
      // Scrolling back up he walks to the right again, so he faces that way.
      ending.there = p >= 0.79;
      if (ending.there) turn(1, was < 0.48);
      else if (Math.abs(p - was) > 0.0008) turn(p > was ? -1 : 1, was < 0.48 || p < 0.52);
      const back = part(p, 0.49, 0.78);
      const { lean, up, bob } = trot(back, 5);
      if (back < 1) look(back > 0.45 ? heading : null);
      stand(drawing, place.hold, { x: mix(byNose(w + 60 * s, s, -1), place.x, Math.sin((back * Math.PI) / 2)), y: h - (BOX.h + up + hop) * s, s, face, lean, bob });
    }
    if (p < 0.79) {
      ending.there = ending.met = winked = false;
      clearTimeout(waits);
      sober();
    } else {
      // He looks at us as he comes out of the turn. This is for when he had none to make.
      if (was < 0.79) waits = setTimeout(greet, 420);
    }
    was = p;
    const come = out(part(p, 0.8, 0.95));
    offer.style.opacity = come;
    offer.style.visibility = come > 0 ? "visible" : "hidden";
    offer.style.transform = `translateY(${mix(30, 0, come)}px)`;
  };
  scene(".close", show, fit);
}

function refit() {
  for (const it of scenes) {
    it.fit?.();
    it.drawn = null;
    if (live) it.run(it.p);
  }
  nudge();
}
if (live) {
  refit();
  document.fonts.load("800 100px Gabarito").then(refit, () => {});
  // A phone's address bar changes the height all the time. Only a new width or type size moves the words.
  const shape = () => `${innerWidth} ${getComputedStyle($(".memory li p")).fontSize}`;
  let was = shape();
  addEventListener("scroll", nudge, { passive: true });
  addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || tabbing) return;
    tabbing = true;
    for (const it of scenes) {
      it.p = 1;
      it.run(1);
      it.drawn = 1;
    }
  });
  for (const kind of ["wheel", "touchmove"]) {
    addEventListener(kind, () => {
      tabbing = false;
      nudge();
    }, { passive: true });
  }
  addEventListener("resize", () => {
    if (shape() !== was) refit();
    was = shape();
    nudge();
  });
}

/* The email pile moves by itself in CSS. Browsers that can't do that yet get it from here. */
if (live && !CSS.supports("animation-timeline: view()")) {
  const mail = $(".mail");
  const close = () => {
    const box = mail.getBoundingClientRect();
    mail.style.setProperty("--shut", part((innerHeight - box.top) / (innerHeight + box.height), 0.39, 0.54));
  };
  close();
  addEventListener("scroll", close, { passive: true });
  addEventListener("resize", close);
}

if (live) guide(worth);
