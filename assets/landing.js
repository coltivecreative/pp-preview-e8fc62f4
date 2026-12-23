// Professional Projects Painting: estimate landing page. The text is in the HTML; this adds the steps, the live summary and the motion.
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const LP = window.LP || { svc: [], ba: [] };
const NAME = Object.fromEntries(LP.svc.map(s => [s.id, s.name]));
const ORDER = LP.svc.map(s => s.id);
const go = el => el.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
const clean = () => { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* sandboxed frames may refuse */ } };
const jumpTop = () => { const r = document.documentElement, b = r.style.scrollBehavior; r.style.scrollBehavior = "auto"; scrollTo(0, 0); r.style.scrollBehavior = b; };

/* every visit opens at the top. A link ending in a service name (#kitchens and so on) picks that service for the visitor. */
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
const askedFor = location.hash.slice(1);
if (location.hash) clean();
jumpTop();
addEventListener("load", jumpTop);

/* header turns solid once the page moves */
const top = $(".top");
const solid = () => top.classList.toggle("on", scrollY > 30);
addEventListener("scroll", solid, { passive: true });
solid();

/* the photo reel: steady speed, paused when out of view */
const tracks = $$(".reel .track");
if (tracks.length) {
  const speed = () => tracks.forEach(t => { const w = t.scrollWidth / 2; if (w > 0) t.style.animationDuration = (w / 26).toFixed(1) + "s"; });
  speed();
  addEventListener("load", speed);
  const reelWatch = new IntersectionObserver(([e]) => tracks.forEach(t => t.classList.toggle("off", !e.isIntersecting)));
  reelWatch.observe($(".hero"));
}

/* ---------- the estimate builder ---------- */
const bld = $("#bld"), steps = $$(".step", bld), bstep = $("#bstep"), prog = $$(".prog i", bld);
const back = $("#back"), next = $("#next"), err = $("#err");
const F = { town: $("#l-town"), notes: $("#l-notes"), name: $("#l-name"), phone: $("#l-phone") };
const fresh = () => ({ step: 1, svc: [], items: {}, size: "", when: "", town: "", notes: "", day: "", time: "", name: "", phone: "", how: "", lang: "", out: "", sent: 0 });
let st = fresh();
/* steps: 1 work, 2 details, 3 size and timing, 4 town, 5 the visit day, 6 contact, 7 thank you */
const DAYSTEP = 5, CONTACT = 6, DONE = 7;

/* the visit calendar (Sir, 2026-12-22): the visitor picks a day and a time of day for Luis's visit.
   Luis's hours: Monday to Friday 8 am to 5 pm, Saturday 8 am to 1 pm, closed on Sunday and the big holidays.
   Days run from tomorrow to 8 weeks out, counted in New Jersey time. It is a request: Luis calls to confirm.
   Once the site is live this can be joined to Luis's own calendar, so taken times drop off (LAUNCH-LIST.md). */
const D = s => new Date(s + "T12:00:00Z");
const iso = d => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const nyToday = () => {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}`;
  } catch (e) { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
};
const TODAY = nyToday(), FIRST = addDays(TODAY, 1), LASTDAY = addDays(FIRST, 7 * 8 - 1);
/* New Year's Day, Memorial Day, July 4, Labor Day, Thanksgiving, Christmas */
function holiday(s) {
  const d = D(s), m = d.getUTCMonth() + 1, n = d.getUTCDate(), w = d.getUTCDay();
  return (m === 1 && n === 1) || (m === 7 && n === 4) || (m === 12 && n === 25) ||
    (m === 5 && w === 1 && n > 24) || (m === 9 && w === 1 && n < 8) || (m === 11 && w === 4 && n > 21 && n < 29);
}
const isDay = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(D(s)) && iso(D(s)) === s;
const openDay = s => isDay(s) && s >= FIRST && s <= LASTDAY && D(s).getUTCDay() !== 0 && !holiday(s);
/* time of day: [key, word, hours]. Saturday is mornings only. */
const TIMES = s => isDay(s) && D(s).getUTCDay() === 6 ? [["am", "Morning", "8 am to 1 pm"]] : [["am", "Morning", "8 am to 12 pm"], ["pm", "Afternoon", "12 to 5 pm"], ["any", "Any time", ""]];
const fmt = (s, o) => D(s).toLocaleDateString("en-US", Object.assign({ timeZone: "UTC" }, o));
const dayLong = s => s === "any" ? "Any day" : fmt(s, { weekday: "long", month: "long", day: "numeric" });
const dayShort = s => s === "any" ? "Any day" : fmt(s, { weekday: "short", month: "short", day: "numeric" });
const pickedTime = () => TIMES(st.day).find(t => t[0] === st.time);
const visitShort = () => { if (!st.day) return ""; const t = pickedTime(); return dayShort(st.day) + (t ? ", " + t[1].toLowerCase() : ""); };
const visitLong = () => { if (!st.day) return ""; const t = pickedTime(); return dayLong(st.day) + (t ? ", " + t[1].toLowerCase() + (t[2] ? ` (${t[2]})` : "") : ""); };

const sorted = () => ORDER.filter(id => st.svc.includes(id));
const workText = () => sorted().map(id => NAME[id]).join(", ");
const detailText = () => sorted().flatMap(id => st.items[id] || []).join(", ");
const digits = s => s.replace(/\D/g, "");

/* the visitor's answers are saved on their own device as they go (the same draft the home page form fills),
   so nothing is lost if they leave and come back. Nothing leaves the device until "Send my request".
   Drafts older than 30 days are dropped. */
const KEY = "ppp-estimate", KEEP = 30 * 864e5;
const keep = $("#keep"), clr = $("#clr");
const VALID = {};
$$(".chips button", bld).forEach(b => (VALID[b.dataset.svc] ||= []).push(b.dataset.item));
$$(".opts button", bld).forEach(b => (VALID["opt:" + b.dataset.k] ||= []).push(b.dataset.v));
function loadDraft() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { /* storage can be off */ }
  if (!raw && window.name.startsWith(KEY + ":")) raw = window.name.slice(KEY.length + 1);
  try { const d = JSON.parse(raw); if (d && d.v === 1 && Date.now() - (d.t || 0) < KEEP) return d; } catch (e) { /* nothing saved yet */ }
  return null;
}
const text = (s, n) => typeof s === "string" ? s.slice(0, n) : "";
function tidy(d) {
  const s = fresh();
  if (!d || typeof d !== "object") return s;
  s.svc = Array.isArray(d.svc) ? [...new Set(d.svc.filter(id => NAME[id]))] : [];
  s.svc.forEach(id => { const l = d.items && d.items[id]; if (Array.isArray(l)) s.items[id] = [...new Set(l.filter(t => (VALID[id] || []).includes(t)))]; });
  ["size", "when", "how", "lang"].forEach(k => { if ((VALID["opt:" + k] || []).includes(d[k])) s[k] = d[k]; });
  s.town = text(d.town, 120); s.notes = text(d.notes, 2000); s.name = text(d.name, 120); s.phone = text(d.phone, 40);
  s.step = Math.min(DONE, Math.max(1, Math.floor(+d.step) || 1));
  s.day = d.day === "any" || (s.step === DONE ? isDay(d.day) : openDay(d.day)) ? d.day : "";
  s.time = s.day && TIMES(s.day).some(t => t[0] === d.time) ? d.time : "";
  s.out = d.out === "sent" || d.out === "wa" ? d.out : "";
  s.sent = +d.sent > 0 ? +d.sent : 0;
  if (!s.svc.length) s.step = 1;
  if (s.step === DONE && (!s.name.trim() || digits(s.phone).length < 10)) s.step = CONTACT;
  if (s.step > DAYSTEP && s.step < DONE && !(s.day && s.time)) s.step = DAYSTEP;
  return s;
}
const filled = () => !!(st.svc.length || st.size || st.when || st.day || st.how || st.lang || [st.town, st.notes, st.name, st.phone].some(v => v.trim()));
function persist() {
  const has = filled(), txt = JSON.stringify(Object.assign({}, st, { v: 1, t: Date.now() }));
  let ok = true;
  try { if (has) localStorage.setItem(KEY, txt); else localStorage.removeItem(KEY); }
  catch (e) { ok = false; window.name = has ? KEY + ":" + txt : ""; /* keeps it in this tab only */ }
  keep.hidden = !has;
  $(".sv", keep).hidden = !ok;
}

/* your project, on the left: fills in as the visitor taps */
const sum = $("#sum"), m0 = $("#m0");
let last = {};
function summary() {
  const rows = [["Work", workText()], ["Details", detailText()], ["Size", st.size], ["Start", st.when], ["Town", st.town.trim()], ["Visit", visitShort()]].filter(r => r[1]);
  m0.hidden = rows.length > 0;
  const now = {};
  sum.replaceChildren(...rows.map(([k, v]) => {
    const d = document.createElement("div"), t = document.createElement("dt"), x = document.createElement("dd");
    t.textContent = k; x.textContent = v; now[k] = v;
    if (last[k] !== v && !RM) x.classList.add("pop");
    d.append(t, x);
    return d;
  }));
  last = now;
}

const cal = { d: $("#cal-d"), m: $("#cal-m"), prev: $("#cal-prev"), next: $("#cal-next"), t: $("#cal-t"), tw: $("#q-time-w"), any: $("#anyday"), hint: $("#cal-hint") };
const CAL_HINT = cal.hint ? cal.hint.textContent : "";
const monthOf = s => s.slice(0, 7);
const moveMonth = (m, k) => { const d = D(m + "-01"); d.setUTCMonth(d.getUTCMonth() + k); return iso(d).slice(0, 7); };
let calMonth = monthOf(FIRST), drawnMonth = "", drawnTimes = null;
function drawCal() {
  if (!cal.d) return;
  if (calMonth !== drawnMonth) {
    const first = calMonth + "-01", f = D(first);
    const days = new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth() + 1, 0)).getUTCDate();
    cal.m.textContent = fmt(first, { month: "long", year: "numeric" });
    const cells = [];
    for (let i = 0; i < f.getUTCDay(); i++) cells.push(document.createElement("span"));
    for (let n = 1; n <= days; n++) {
      const s = `${calMonth}-${String(n).padStart(2, "0")}`, b = document.createElement("button"), ok = openDay(s);
      b.type = "button"; b.textContent = n; b.dataset.day = s; b.disabled = !ok;
      b.setAttribute("aria-label", dayLong(s) + (ok ? "" : ", not open"));
      if (s === TODAY) b.classList.add("today");
      cells.push(b);
    }
    cal.d.replaceChildren(...cells);
    cal.prev.disabled = calMonth <= monthOf(FIRST);
    cal.next.disabled = calMonth >= monthOf(LASTDAY);
    drawnMonth = calMonth;
  }
  $$("button", cal.d).forEach(b => b.setAttribute("aria-pressed", st.day === b.dataset.day));
  cal.any.setAttribute("aria-pressed", st.day === "any");
  /* time of day, once a day is picked. Saturday has one choice, so it is picked for them. */
  const list = st.day ? TIMES(st.day) : [];
  if (list.length === 1) st.time = list[0][0];
  else if (st.time && !list.some(t => t[0] === st.time)) st.time = "";
  cal.tw.hidden = !list.length;
  const sig = list.map(t => t[0] + t[2]).join();
  if (sig !== drawnTimes) {
    cal.t.replaceChildren(...list.map(([k, w, h]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.k = "time"; b.dataset.v = k; b.textContent = h ? `${w}, ${h}` : w; return b; }));
    drawnTimes = sig;
  }
}

function render(dir = 0) {
  steps.forEach(s => {
    const on = +s.dataset.s === st.step;
    if (s.hidden !== on) return;
    s.hidden = !on;
    if (on && dir && !RM) { s.classList.remove("enter", "back"); void s.offsetWidth; s.classList.add("enter"); if (dir < 0) s.classList.add("back"); }
  });
  drawCal();
  bld.classList.toggle("ended", st.step === DONE);
  bstep.textContent = st.step < DONE ? `Step ${st.step} of ${CONTACT}` : "All set";
  prog.forEach((p, i) => p.classList.toggle("on", i < st.step));
  back.hidden = st.step === 1 || st.step === DONE;
  if (!sending) next.textContent = st.step === CONTACT ? "Send my request" : "Next";
  next.classList.toggle("dim", (st.step === 1 && !st.svc.length) || (st.step === DAYSTEP && !(st.day && st.time)));
  $$("[data-svc].tile").forEach(b => b.setAttribute("aria-pressed", st.svc.includes(b.dataset.svc)));
  $$(".card[data-add]").forEach(b => b.setAttribute("aria-pressed", st.svc.includes(b.dataset.add)));
  $$(".grp", bld).forEach(g => { g.hidden = !st.svc.includes(g.dataset.g); });
  $$(".chips button", bld).forEach(b => b.setAttribute("aria-pressed", (st.items[b.dataset.svc] || []).includes(b.dataset.item)));
  $$(".opts button", bld).forEach(b => b.setAttribute("aria-pressed", st[b.dataset.k] === b.dataset.v));
  summary();
  persist();
}

function toggleSvc(id) {
  if (st.svc.includes(id)) { st.svc = st.svc.filter(x => x !== id); delete st.items[id]; }
  else st.svc.push(id);
  if (st.step === 1 && st.svc.length) $(".step[data-s='1'] .hint").textContent = "Pick as many as you like.";
}

bld.addEventListener("click", e => {
  const day = e.target.closest(".cald button");
  if (day) {
    /* Saturday's morning was picked for them: moving to a weekday asks again */
    if (st.day && TIMES(st.day).length === 1 && TIMES(day.dataset.day).length > 1) st.time = "";
    st.day = day.dataset.day;
    if (cal.hint) cal.hint.textContent = CAL_HINT;
    render();
    /* on a phone, bring the time question into view */
    if (!cal.tw.hidden && cal.tw.getBoundingClientRect().bottom > innerHeight - 90) cal.tw.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "center" });
    return;
  }
  if (e.target.closest("#anyday")) { st.day = st.day === "any" ? "" : "any"; if (cal.hint) cal.hint.textContent = CAL_HINT; render(); return; }
  const nav = e.target.closest(".calnav");
  if (nav) { if (!nav.disabled) { calMonth = moveMonth(calMonth, nav.id === "cal-next" ? 1 : -1); drawCal(); } return; }
  const t = e.target.closest(".tile");
  if (t) { toggleSvc(t.dataset.svc); render(); return; }
  const c = e.target.closest(".chips button");
  if (c) {
    const l = st.items[c.dataset.svc] || (st.items[c.dataset.svc] = []);
    const k = l.indexOf(c.dataset.item);
    if (k > -1) l.splice(k, 1); else l.push(c.dataset.item);
    render();
    return;
  }
  const o = e.target.closest(".opts button");
  if (o) { st[o.dataset.k] = st[o.dataset.k] === o.dataset.v ? "" : o.dataset.v; render(); }
});
/* the phone box: numbers only, shown as (973) 555-1234 while you type (Sir, 2026-12-18).
   A leading 1 (country code) is dropped. Backspace over a bracket, space or dash takes out the number next to it. */
const phoneDigits = s => { let d = String(s || "").replace(/\D/g, ""); if (d[0] === "1") d = d.slice(1); return d.slice(0, 10); };
const phoneShow = d => d.length < 4 ? d : d.length < 7 ? "(" + d.slice(0, 3) + ") " + d.slice(3) : "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
function phoneBox(el) {
  if (!el) return;
  let last = phoneDigits(el.value);
  el.addEventListener("focus", () => { last = phoneDigits(el.value); });
  /* capture: runs before the code that saves what was typed */
  el.addEventListener("input", e => {
    const v = el.value, at = el.selectionStart == null ? v.length : el.selectionStart;
    let d = v.replace(/\D/g, ""), keep = v.slice(0, at).replace(/\D/g, "").length;
    if (d === last && e.inputType === "deleteContentBackward" && keep > 0) { d = d.slice(0, keep - 1) + d.slice(keep); keep--; }
    else if (d === last && e.inputType === "deleteContentForward") d = d.slice(0, keep) + d.slice(keep + 1);
    if (d[0] === "1") { d = d.slice(1); keep = Math.max(0, keep - 1); }
    d = d.slice(0, 10); keep = Math.min(keep, d.length);
    const out = phoneShow(d);
    el.value = out; last = d;
    let pos = 0;
    for (let seen = 0; pos < out.length && seen < keep; pos++) if (/\d/.test(out[pos])) seen++;
    if (document.activeElement === el) { try { el.setSelectionRange(pos, pos); } catch (err) { /* some inputs refuse */ } }
  }, true);
}
phoneBox(F.phone);
Object.entries(F).forEach(([k, el]) => el.addEventListener("input", () => {
  st[k] = el.value;
  if (el.getAttribute("aria-invalid") === "true" && el.value.trim()) el.setAttribute("aria-invalid", "false");
  summary();
  persist();
}));

/* move between steps; keep the step's top in view on small screens */
function show(n, dir) {
  st.step = n;
  render(dir);
  const r = bld.getBoundingClientRect();
  if (r.top < 70 || r.top > innerHeight * 0.6) scrollTo({ top: scrollY + r.top - 84, behavior: RM ? "auto" : "smooth" });
  const h = $(`.step[data-s="${n}"] h2`, bld);
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}

function recap() {
  const rows = [
    ["Work", sorted().map(id => NAME[id] + ((st.items[id] || []).length ? ` (${st.items[id].join(", ")})` : "")).join("; ")],
    ["Size", st.size], ["Start", st.when], ["Town", st.town.trim()], ["Visit day", visitLong()], ["About the job", st.notes.trim()],
    ["Name", st.name.trim()], ["Phone", st.phone.trim()], ["Reach me by", st.how], ["Language", st.lang],
  ].filter(r => r[1]);
  $("#recap").replaceChildren(...rows.map(([k, v]) => {
    const d = document.createElement("div"), t = document.createElement("dt"), x = document.createElement("dd");
    t.textContent = k; x.textContent = v; d.append(t, x);
    return d;
  }));
  $("#d-name").textContent = st.name.trim().split(/\s+/)[0];
  const msg = ["Hi, I would like to book a visit for an estimate.", ...rows.map(([k, v]) => `${k}: ${v}`)];
  if (st.lang === "Español") msg.push("Prefiero hablar en español.");
  $("#wa").href = "https://wa.me/18622971213?text=" + encodeURIComponent(msg.join("\n"));
  $("#wap").href = "https://wa.me/18622971213?text=" + encodeURIComponent(`Hi, this is ${st.name.trim()}. I just sent a visit request on your website. Here are some photos of the job.`);
  /* sent: the thank-you for a request that went through. wa: it did not, so the WhatsApp button carries it */
  const out = st.out || "wa";
  $$("[data-v]", $("#done")).forEach(el => { el.hidden = el.dataset.v !== out; });
  return { first: $("#d-name").textContent, rows, wap: $("#wap").href };
}

/* sending: the request goes to Luis by email through the website (/api/visit, see worker/index.js).
   If nothing answers (no signal, or a preview copy of the page with nothing behind it),
   the visitor gets the WhatsApp button with everything filled in instead, so no request is lost. */
const API = "/api/visit", hp = $("#l-x");
/* on the website a sent request goes on to its own thank-you page (thank-you.html, 2026-12-23), so the ad tracking
   can count the lead there, once. The ads landing page has no such page and thanks the visitor in place. */
const THANKS = bld.dataset.thanks || "";
let sending = false;
function payload() {
  const utm = {};
  new URLSearchParams(location.search).forEach((v, k) => { if (/^utm_/.test(k)) utm[k] = v.slice(0, 100); });
  return {
    name: st.name.trim(), phone: st.phone.trim(), how: st.how, lang: st.lang,
    work: sorted().map(id => ({ name: NAME[id], details: st.items[id] || [] })),
    size: st.size, when: st.when, town: st.town.trim(), notes: st.notes.trim(), day: st.day, time: st.time,
    before: st.sent || 0, extra: hp ? hp.value : "", utm,
  };
}
async function send() {
  if (sending) return;
  sending = true;
  next.disabled = true;
  next.textContent = "Sending…";
  let ok = false;
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  const timer = setTimeout(() => ctl && ctl.abort(), 15000);
  try {
    const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload()), signal: ctl ? ctl.signal : undefined });
    ok = r.ok && (await r.json()).ok === true;
  } catch (e) { /* no signal, blocked, or nothing behind this copy of the page */ }
  clearTimeout(timer);
  sending = false;
  next.disabled = false;
  st.out = ok ? "sent" : "wa";
  if (ok && THANKS) {
    st.sent = Date.now();
    const t = recap();
    st.step = DONE;
    render(); /* the thank-you shows here too, so the Back button returns to it */
    try { sessionStorage.setItem("ppp-thanks", JSON.stringify(t)); } catch (e) { /* the page still thanks them, without the list */ }
    location.assign(THANKS + "#sent");
    return;
  }
  if (ok) {
    st.sent = Date.now();
    /* one place for the ad tracking to count a lead, once it is set up */
    document.dispatchEvent(new CustomEvent("ppp:lead"));
    try { if (typeof window.fbq === "function") window.fbq("track", "Lead"); if (typeof window.gtag === "function") window.gtag("event", "generate_lead"); } catch (e) { /* tracking is optional */ }
  }
  recap();
  show(DONE, 1);
  $("#done").focus({ preventScroll: true });
}

bld.addEventListener("submit", e => {
  e.preventDefault();
  if (st.step === 1 && !st.svc.length) {
    const h = $(".step[data-s='1'] .hint");
    h.textContent = "Pick at least one to keep going.";
    if (!RM) h.animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }], { duration: 300 });
    return;
  }
  if (st.step === DAYSTEP && !(st.day && st.time)) {
    const h = cal.hint;
    h.textContent = !st.day ? "Pick a day to keep going, or tap Any day works for me." : "Pick a time to keep going.";
    if (!RM) h.animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }], { duration: 300 });
    if (st.day && !cal.tw.hidden) cal.tw.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "center" });
    return;
  }
  if (st.step === CONTACT) {
    const bad = [];
    F.name.setAttribute("aria-invalid", !st.name.trim()); if (!st.name.trim()) bad.push(F.name);
    const okPhone = digits(st.phone).length >= 10;
    F.phone.setAttribute("aria-invalid", !okPhone); if (!okPhone) bad.push(F.phone);
    if (bad.length) {
      err.hidden = false;
      err.textContent = !st.name.trim() && !okPhone ? "Please add your name and a phone number." : !okPhone ? "Please add a phone number with the area code." : "Please add your name.";
      bad[0].focus();
      return;
    }
    err.hidden = true;
    send();
    return;
  }
  show(st.step + 1, 1);
});
back.addEventListener("click", () => show(Math.max(1, st.step - 1), -1));
$("#edit").addEventListener("click", () => show(1, -1));

/* a short note at the bottom of the screen */
const toast = $("#toast"), toastT = $("#toast-t"), toastA = $("#toast-a");
let toastTimer = 0;
function say(msg, link) {
  toastT.textContent = msg;
  toastA.hidden = !link;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4200);
}

/* service cards further down add work to the estimate */
document.addEventListener("click", e => {
  const c = e.target.closest(".card[data-add]");
  if (!c) return;
  const id = c.dataset.add, had = st.svc.includes(id);
  toggleSvc(id);
  if (!had && st.step === DONE) st.step = 2;
  render();
  say(had ? `${NAME[id]} taken off your project.` : `${NAME[id]} added to your project.`, true);
});

/* start over: a second tap within 3 seconds clears every answer, here and on the home page form */
let clrArm = 0;
clr.addEventListener("click", () => {
  if (!clrArm) {
    clr.textContent = "Tap again to clear";
    clrArm = setTimeout(() => { clr.textContent = "Start over"; clrArm = 0; }, 3000);
    return;
  }
  clearTimeout(clrArm); clrArm = 0; clr.textContent = "Start over";
  st = fresh();
  calMonth = monthOf(FIRST);
  if (cal.hint) cal.hint.textContent = CAL_HINT;
  Object.values(F).forEach(el => { el.value = ""; el.removeAttribute("aria-invalid"); });
  err.hidden = true;
  $(".step[data-s='1'] .hint").textContent = "Pick as many as you like.";
  show(1, -1);
  say("Your answers were cleared.", false);
});

/* links on the page scroll there without changing the address */
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.classList.contains("skip")) return;
  const id = a.getAttribute("href").slice(1);
  e.preventDefault();
  if (a.closest(".toast")) toast.hidden = true;
  if (id === "start") { scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" }); return; }
  const el = document.getElementById(id);
  if (el) go(el);
});

/* phone bar: shows once the builder is off the screen */
const mbar = $("#mbar");
const barCb = ([e]) => { mbar.hidden = e.isIntersecting || scrollY < 200; };
let barWatch;
try { barWatch = new IntersectionObserver(barCb, { root: document, rootMargin: "-90px 0px 0px 0px" }); } catch (e) { barWatch = new IntersectionObserver(barCb); }
barWatch.observe(bld);

/* open with the saved answers: from the home page form ("Book my visit") the visitor lands on the
   details step; anyone else picks up where they left off. Also keeps what they picked if the page is updated while open. */
function start(d) {
  let note = false;
  if (d && d.step) st = tidy(d);
  else {
    const saved = loadDraft();
    if (saved) {
      st = tidy(saved);
      if (saved.go) st.step = st.svc.length ? 2 : 1;
      note = filled();
    }
  }
  if (askedFor && NAME[askedFor] && !st.svc.includes(askedFor)) {
    st.svc.push(askedFor);
    if (st.step > 2) st.step = 2; /* a new service: show its details */
  }
  if (st.phone) st.phone = phoneShow(phoneDigits(st.phone));
  Object.entries(F).forEach(([k, el]) => { el.value = st[k] || ""; });
  if (isDay(st.day) && openDay(st.day)) calMonth = monthOf(st.day);
  if (st.step === DONE) recap();
  render();
  if (note) say("We kept your answers so far.", false);
}
const H = window.claude?.hot;
H?.snapshot?.(() => st);
if (H?.ready) H.ready(start); else start(H?.data ?? {});

/* ---------- before and after ---------- */
const baTabs = $$(".batabs [role=tab]"), cmps = $$(".cmp"), baCap = $("#bacap");
const setP = (c, v) => c.style.setProperty("--p", v + "%");
cmps.forEach(c => { const r = $("input", c); r.addEventListener("input", () => { c.dataset.touched = 1; setP(c, r.value); }); });
baTabs.forEach((t, i) => t.addEventListener("click", () => {
  baTabs.forEach((x, k) => x.setAttribute("aria-selected", k === i));
  cmps.forEach((c, k) => { c.hidden = k !== i; });
  baCap.textContent = LP.ba[i] || "";
  hint(cmps[i]);
}));
/* a gentle sweep the first time each comparison comes into view, so people see it moves */
function hint(c) {
  if (RM || c.dataset.hinted || c.dataset.touched) return;
  c.dataset.hinted = 1;
  const r = $("input", c), t0 = performance.now(), D = 1800;
  const step = now => {
    if (c.dataset.touched) return;
    const k = Math.min(1, (now - t0) / D), v = 50 + Math.sin(k * Math.PI * 2) * 18 * (1 - k * 0.4) * (k < 1 ? 1 : 0);
    setP(c, v.toFixed(1)); r.value = Math.round(v);
    if (k < 1) requestAnimationFrame(step); else { setP(c, 50); r.value = 50; }
  };
  requestAnimationFrame(step);
}
const baWatch = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { hint(e.target); baWatch.unobserve(e.target); } }), { threshold: 0.6 });
cmps.forEach(c => baWatch.observe(c));

/* ---------- sections flow in as you scroll down, like the main site ---------- */
if (!RM && "IntersectionObserver" in window) {
  const items = $$(".sh2 > *, .batabs, .cmp:not([hidden]), .bacap, .flow li, .cards li, .ctin > *");
  items.forEach(el => el.classList.add("rv"));
  document.documentElement.classList.add("rvon");
  const io = (cb, margin) => { try { return new IntersectionObserver(cb, { root: document, rootMargin: margin }); } catch (e) { return new IntersectionObserver(cb, { rootMargin: margin }); } };
  const showIn = io(es => {
    es.filter(e => e.isIntersecting && !e.target.classList.contains("in"))
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
      .forEach((e, k) => { e.target.style.setProperty("--d", (Math.min(k, 7) * 0.09).toFixed(2) + "s"); e.target.classList.add("in"); });
  }, "0px 0px -8% 0px");
  const reset = io(es => es.forEach(e => {
    if (!e.isIntersecting && e.boundingClientRect.top >= innerHeight) e.target.classList.remove("in");
  }), "100000px 0px 0px 0px");
  items.forEach(el => { showIn.observe(el); reset.observe(el); });
}
}
