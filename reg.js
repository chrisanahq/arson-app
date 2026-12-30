// Reg himself: his eye, his head and his ear. The page says where he stands and what is worth a look.
// Both drawings of him on the page show the same parts, so whatever moves here moves in both.
import { clamp, mix, part, soft } from "./tween.js";

const live = document.documentElement.classList.contains("live");
const root = document.querySelector("#reg-drawn");
const $ = (selector) => root.querySelector(selector);

/* His drawing is 1400 by 930 and starts at (-420, 100). */
export const BOX = { x: -420, y: 100, w: 1400, h: 930 };
export const NOSE = { x: 960, y: 322 };
export const HEAD = 860;
/** The middle of his head. He turns around here, and this is where `x` puts him. */
const AXIS = 480;
const EYE = { x: 553, y: 295 };
const NECK = [470, 800];
const EAR_ROOT = [560, 250];
const RAD = Math.PI / 180;

/** Where his middle is when his nose is at `nose`. */
export const byNose = (nose, s, face = 1) => nose - face * (NOSE.x - AXIS) * s;

const spin = ([cx, cy], x, y, degrees) => {
  const cos = Math.cos(degrees * RAD);
  const sin = Math.sin(degrees * RAD);
  return [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos];
};

/** Bends an outline about a point. `share` says how much of the angle each height takes, `smile` which points a smile pulls. */
function bend(element, around, share, smile = {}) {
  const tokens = element.getAttribute("d").match(/[a-z]|-?[\d.]+/gi);
  const shape = [];
  for (let i = 0; i < tokens.length; i++) {
    if (/[a-z]/i.test(tokens[i])) shape.push(tokens[i]);
    else {
      const point = [+tokens[i], +tokens[++i]];
      shape.push([...point, ...(smile[point] ?? [0, 0])]);
    }
  }
  return (degrees, happy = 0) => element.setAttribute("d", shape.map((step) => {
    if (typeof step === "string") return step;
    const [x, y] = spin(around, step[0] + step[2] * happy, step[1] + step[3] * happy, degrees * share(step[1]));
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" "));
}

/* The head turns whole, the neck gives way, and the chest stays where it is. */
const neck = (y) => soft(part(1080 - y, 0, 520));
/* The corner of his mouth goes back and up. */
const SMILE = { "758,430": [-44, -36], "913,525": [-10, 12], "806,519": [-38, -14] };
const body = [$("#bust"), $(".fur"), $(".collar")].map((element) => bend(element, NECK, neck, SMILE));
const earDrawing = $(".ear");
const bendEar = bend(earDrawing, EAR_ROOT, (y) => mix(0.55, 1.35, part(y, 250, 1000)));
const eyeDrawing = $(".eye");
const eyePlace = eyeDrawing.getAttribute("transform");
const white = $(".white");
const opening = $("#in-eye path");
const pupil = $(".pupil");
const glint = $(".glint");

/**
 * The eye between its lids. `open` is 0 as in the logo, 1 wide open and -1 shut. In a `wink`
 * both lids meet in the middle, and the cheek pushes the line up to a small arc. `under` lets the pupil reach a little under the lid.
 */
function eyeShape(open, squint, wink, under = 0) {
  const lid = open > 0
    ? [[mix(683, 640, open), mix(266.7, 178, open)], [mix(762, 806, open), mix(272.3, 192, open)]]
    : [[mix(683, 607, -open), mix(266.7, 417, -open)], [mix(762, 825, -open), mix(272.3, 429, -open)]];
  const low = squint * 58;
  // Shut, both lids meet and leave a thin line.
  const top = (open < 0 ? low * open : 0) - under;
  const to = (x, y, wx, wy) => `${mix(x, wx, wink).toFixed(1)} ${mix(y, wy, wink).toFixed(1)}`;
  return [
    `M${to(604, 261 - under, 611, 322)}`,
    `C${to(lid[0][0], lid[0][1] + top, 658, 264)} ${to(lid[1][0], lid[1][1] + top, 790, 273)} ${to(841, 278 - under, 836, 337)}`,
    `C${to(825, 429 - low, 786, 303)} ${to(607, 417 - low, 662, 294)} ${to(604, 261, 611, 322)}Z`,
  ].join("");
}

const eye = { x: 0, y: 0, open: 0, squint: 0, smile: 0 };
const head = { at: 0, speed: 0 };
const ear = { at: 0, speed: 0 };
let extra = 0;
let gait = 0;
let shut = 0;
let closed = 0;

function pose() {
  const degrees = head.at + gait;
  for (const turn of body) turn(degrees, eye.smile);
  const [x, y] = spin(NECK, ...EAR_ROOT, degrees);
  bendEar(ear.at + degrees * 0.4);
  earDrawing.setAttribute("transform", `translate(${(x - EAR_ROOT[0]).toFixed(1)} ${(y - EAR_ROOT[1]).toFixed(1)})`);
  eyeDrawing.setAttribute("transform", `rotate(${degrees.toFixed(2)} ${NECK}) ${eyePlace}`);
  const open = mix(eye.open, -0.93, shut);
  white.setAttribute("d", eyeShape(open, eye.squint, closed));
  // The pupil reaches a little under the lid, so that no light shows between them.
  opening.setAttribute("d", eyeShape(open, eye.squint, closed, 5 * (1 - closed)));
  // It keeps its size until the lids have nearly met.
  pupil.setAttribute("r", (48 * (1 - part(closed, 0.82, 0.97))).toFixed(1));
  const cx = 756.4 + eye.x;
  const cy = 286.9 + eye.y;
  pupil.setAttribute("cx", cx.toFixed(1));
  pupil.setAttribute("cy", cy.toFixed(1));
  // The light in it shows only when the lid is up, so that at rest he is the logo.
  glint.setAttribute("cx", (cx + 17).toFixed(1));
  glint.setAttribute("cy", (cy - 17).toFixed(1));
  glint.setAttribute("r", (clamp(eye.open * 2.2) * 13).toFixed(1));
}

/* ---------- where he stands */

/** Where each drawing of him stands. Only the one in sight decides how he holds himself. */
const stands = new Map();
const inSight = ({ frame }) => {
  const box = frame.getBoundingClientRect();
  return box.top < innerHeight && box.bottom > 0;
};
const present = () => [...stands.values()].find(inSight);
/** `face` is 1 to the right and -1 to the left, and goes through 0 while he turns. */
export function stand(drawing, frame, { x, y, s, face = 1, lean = 0, bob = 0, raise = 1, cut = false }) {
  const way = face < 0 ? -1 : 1;
  const wide = way * Math.max(0.07, Math.abs(face)) * s;
  const before = stands.get(drawing);
  const now = { frame, x, y, s, way, raise };
  stands.set(drawing, now);
  if (inSight(now)) {
    if (before) swing(((x - before.x) / s) * way);
    gait = bob;
  }
  // He leans about his nose, so that it stays where the text ends.
  const at = `${NOSE.x - BOX.x}px, ${NOSE.y - BOX.y}px`;
  const tilt = lean ? ` translate(${at}) rotate(${lean}deg) translate(-${at.replace(", ", ", -")})` : "";
  drawing.style.transform = `translate(${x - (AXIS - BOX.x) * wide}px, ${y}px) scale(${wide}, ${s})${tilt}`;
  // His back goes on below the edge of the drawing, for when he leans. Without movement he never does.
  drawing.style.overflow = cut || !live ? "hidden" : "visible";
  drawing.style.visibility = "visible";
  wake();
}

/** How he trots: a lean into the way he goes, and a small bob with every step. `t` goes from 0 to 1. */
export function trot(t, steps = 6) {
  const push = Math.sin(Math.PI * t);
  const phase = t * steps * Math.PI;
  return { lean: push * (2 + Math.sin(phase * 2) * 0.9), up: push * Math.abs(Math.sin(phase)) * 14, bob: push * Math.sin(phase * 2 - 0.9) * 2 };
}

/** His ear trails behind him and swings out when he stops. */
export function swing(moved) {
  if (Math.abs(moved) < 0.5 || Math.abs(moved) > 700) return;
  ear.speed += clamp(moved * 1.8, -144, 144);
  wake();
}

/* ---------- what he looks at */

/** The visitor, on this side of the glass. */
const US = {};
let target = null;
let pushing = false;
let looked = 0;
let jitter = [0, 0];
let jitterTimer;

function aim() {
  if (pushing) return { x: 14, y: 12, up: 0 };
  if (target === US) return { x: -32, y: 12, up: 2, open: 0.35 };
  const actor = present();
  if (!target || !actor) return { x: 0, y: 0, up: 0 };
  let to = typeof target === "function" ? target() : target;
  if (to instanceof Element) {
    const box = to.getBoundingClientRect();
    to = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
  }
  const frame = actor.frame.getBoundingClientRect();
  const dx = (to.x - frame.left - actor.x) * actor.way - (EYE.x - AXIS) * actor.s;
  const dy = to.y - frame.top - actor.y - (EYE.y - BOX.y) * actor.s;
  const far = Math.hypot(dx, dy) || 1;
  const x = dx / far;
  const y = dy / far;
  return {
    x: x * (x > 0 ? 40 : 76) + jitter[0],
    y: y * (y > 0 ? 42 : 24) + jitter[1],
    up: clamp((Math.atan2(-dy, Math.abs(dx)) / RAD) * 0.17, -4, 8) * actor.raise,
  };
}

/** His eye darts there at once, and his nose follows. Takes an element, a point, a function that gives one, or null. */
export function look(at) {
  if (!live || (at === target && !pushing)) return;
  const before = aim();
  target = at;
  pushing = false;
  jitter = [0, 0];
  looked = performance.now();
  const after = aim();
  // A blink covers a large change.
  if (Math.hypot(after.x - before.x, after.y - before.y) > 55 && looked - blinked > 1100) blink(0.75);
  clearTimeout(jitterTimer);
  if (at) {
    jitterTimer = setTimeout(() => {
      jitter = [Math.random() * 12 - 6, Math.random() * 6 - 3];
      wake();
    }, 380 + Math.random() * 300);
  }
  wake();
}

/** Eyes ahead and narrowed, while he works. */
export function strain() {
  if (pushing) return;
  pushing = true;
  target = null;
  smiling = 0;
  wake();
}

const pointer = { x: 0, y: 0 };
let pointed = -1e9;
export function follow(x, y) {
  if (performance.now() - winked < WINK.done) return;
  pointer.x = x;
  pointer.y = y;
  pointed = performance.now();
  look(pointer);
  wake();
}

let worth = () => [];
let stop = 0;
let tourTimer;
function tour() {
  clearTimeout(tourTimer);
  const list = document.hidden || performance.now() - pointed < 1300 ? [] : worth();
  if (list.length === 0) {
    tourTimer = setTimeout(tour, 400);
    return;
  }
  const at = list[stop % list.length];
  look(at);
  tourTimer = setTimeout(tour, (at ? 1000 : 700) + Math.random() * 800 + Math.min(stop, 8) * 160);
  stop++;
}
/** Starts his round again, for when something new is worth a look. */
export function glance() {
  if (!live) return;
  if (performance.now() - winked < WINK.done) return;
  stop = 0;
  pointed = -1e9;
  tour();
}
/** `list` gives what is worth a look now, most important first. Null is the visitor. */
export function guide(list) {
  worth = list;
  tour();
  blinkLater();
}

/* ---------- blinks and nods */

let blinked = -1e9;
let depth = 1;
export function blink(deep = 1) {
  blinked = performance.now();
  depth = deep;
  wake();
}
function blinkLater() {
  setTimeout(() => {
    if (performance.now() - winked > WINK.done && target !== US && !document.hidden && present()) {
      blink();
      if (Math.random() < 0.2) setTimeout(blink, 270);
    }
    blinkLater();
  }, 2200 + Math.random() * 3400);
}

/** He looks out at the visitor. */
export const meet = () => look(US);
/** He winks, and keeps a little of the smile. */
const WINK = { from: 190, shut: 275, held: 430, open: 640, done: 1500 };
let winked = -1e9;
let smiling = 0;
export function wink() {
  if (!live) return;
  look(US);
  winked = performance.now();
  // His head dips into it and comes up again with the smile, and some of that stays.
  for (const [after, degrees, smile] of [[90, 7, 0.6], [WINK.shut + 40, -6, 1], [WINK.open, 0, 0.55]]) {
    setTimeout(() => {
      extra = degrees;
      if (!pushing) smiling = smile;
      wake();
    }, after);
  }
  clearTimeout(tourTimer);
  tourTimer = setTimeout(tour, WINK.done);
  wake();
}
/** The smile goes when the ending does. */
export function sober() {
  if (!smiling) return;
  smiling = 0;
  wake();
}

export function nod() {
  if (!live) return;
  for (const [after, degrees] of [[0, 8], [170, -2], [340, 6], [500, 0]]) {
    setTimeout(() => {
      extra = degrees;
      wake();
    }, after);
  }
  setTimeout(blink, 120);
}

/* ---------- he moves only while something is on its way */

let awake = false;
let last = 0;
function wake() {
  if (!live || awake) return;
  awake = true;
  last = performance.now();
  requestAnimationFrame(step);
}
const spring = (it, goal, stiff, damp, time) => {
  it.speed += ((goal - it.at) * stiff - it.speed * damp) * time;
  it.at += it.speed * time;
};
let headGoal = 0;
function step(now) {
  const time = clamp(now - last, 1, 50);
  last = now;
  const to = aim();
  const near = (within) => 1 - Math.exp(-time / within);
  eye.x += (to.x - eye.x) * near(20);
  eye.y += (to.y - eye.y) * near(20);
  // The lids go with the eye: up when he looks up, down when he looks down.
  const open = to.open !== undefined ? to.open : pushing ? -0.1 : to.y < 0 ? (-to.y / 24) * 0.6 : (-to.y / 42) * 0.1;
  // A smile lifts his cheek under the eye.
  const squint = pushing ? 0.45 : smiling * 0.4;
  eye.open += (open - eye.open) * near(38);
  eye.squint += (squint - eye.squint) * near(90);
  eye.smile += (smiling - eye.smile) * near(110);
  // The eye leads and the head comes after.
  if (now - looked > 90) headGoal = -to.up;
  for (let left = time; left > 0; left -= 8) {
    const slice = Math.min(8, left) / 1000;
    spring(head, headGoal + extra, 120, 15, slice);
    spring(ear, 0, 250, 8, slice);
  }
  ear.at = clamp(ear.at, -8, 9);
  const t = now - blinked;
  shut = depth * (t < 60 ? clamp(t / 60) : 1 - soft(part(t, 90, 240)));
  const w = now - winked;
  // Quick to close, slower to open.
  closed = w < WINK.held ? part(w, WINK.from, WINK.shut) ** 1.6 : 1 - soft(part(w, WINK.held, WINK.open));
  pose();
  const quiet = Math.abs(to.x - eye.x) + Math.abs(to.y - eye.y) < 0.4 && Math.abs(open - eye.open) + Math.abs(squint - eye.squint) < 0.01
    && Math.abs(smiling - eye.smile) < 0.01 && w > WINK.open && now - looked > 120 && t > 240 && Math.abs(headGoal + extra - head.at) + Math.abs(ear.at) < 0.05 && Math.abs(head.speed) + Math.abs(ear.speed) < 0.6;
  if (quiet) awake = false;
  else requestAnimationFrame(step);
}
