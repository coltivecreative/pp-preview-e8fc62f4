// Professional Projects Painting: page behavior. Everything readable is in the HTML; this adds motion and controls.
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const go = (el, block = "start") => el.scrollIntoView({ behavior: RM ? "auto" : "smooth", block });
const setHash = h => { try { history.replaceState(null, "", h); } catch (e) { /* sandboxed frames may refuse */ } };
const clean = () => setHash(location.pathname + location.search);
const jumpTop = () => {
  const r = document.documentElement, b = r.style.scrollBehavior;
  r.style.scrollBehavior = "auto";
  scrollTo(0, 0);
  r.style.scrollBehavior = b;
};

/* every visit and every refresh opens at the top, on Home. The address never keeps a section in it.
   2026-12-25: a link from another page (a service page's "Services" goes to index.html#services) still lands on that
   part once the page has loaded; the address is cleaned the same way. */
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
const arrive = location.hash.slice(1);
if (location.hash) clean();
jumpTop();
addEventListener("load", jumpTop);

/* header turns solid once the page moves */
const top = $(".top");
const solid = () => top.classList.toggle("on", scrollY > 30);
addEventListener("scroll", solid, { passive: true });
solid();

/* phone menu */
const mb = $(".menu-b"), sheet = $("#menu");
const menu = open => {
  sheet.hidden = !open;
  mb.setAttribute("aria-expanded", open);
  document.body.classList.toggle("lock", open);
  if (open) $("a", sheet).focus();
};
mb.addEventListener("click", () => menu(sheet.hidden));
sheet.addEventListener("click", e => { if (e.target.closest("a, .x")) menu(false); });
addEventListener("keydown", e => { if (e.key === "Escape" && !sheet.hidden) { menu(false); mb.focus(); } });

/* the logo (and every Home link) goes back to the top */
document.addEventListener("click", e => {
  if (!e.target.closest('a[href="#home"]')) return;
  e.preventDefault();
  if (!sheet.hidden) menu(false);
  scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" });
  clean();
});

/* which part of the page is in view: the last section whose top has passed 40% of the screen */
const navs = $$(".pills a[data-s]"), secs = $$("[data-nav]");
let spyFrame = 0;
function spy() {
  spyFrame = 0;
  const line = innerHeight * 0.4;
  let cur = secs[0];
  for (const s of secs) if (s.getBoundingClientRect().top <= line) cur = s;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = secs.at(-1);
  navs.forEach(a => a.setAttribute("aria-current", a.dataset.s === cur.dataset.nav));
}
addEventListener("scroll", () => { if (!spyFrame) spyFrame = requestAnimationFrame(spy); }, { passive: true });
addEventListener("resize", spy);
addEventListener("load", spy);
spy();

/* the opening reel: steady speed whatever the screen, paused when out of view */
const tracks = $$(".reel .track");
if (tracks.length) {
  const speed = () => tracks.forEach(t => { const w = t.scrollWidth / 2; if (w > 0) t.style.animationDuration = (w / 26).toFixed(1) + "s"; });
  speed();
  addEventListener("load", speed);
  new IntersectionObserver(([e]) => tracks.forEach(t => t.classList.toggle("off", !e.isIntersecting))).observe($(".hero"));
  /* phones: a tapped photo opens its service (the service-link code below does the work). This lets the press show. */
  $(".reel").addEventListener("touchstart", () => {}, { passive: true });
}

/* Our services flows in: the heading and tabs fade in as the section comes up, then each line of
   "What we do" rises in as you scroll down to it. Lines that come in together follow each other.
   Scroll back up past a line and it flows in again the next time you come down. A new tab starts fresh. */
let freshPanel = () => {};
const svcSec = $("#services");
/* the service pages (2026-12-25) flow in the same way: each of their service sections, the questions and the other services */
const svcScopes = svcSec ? [svcSec] : $$(".svx");
if (!RM && svcScopes.length && "IntersectionObserver" in window) {
  const items = [...svcScopes.flatMap(sc => $$(".shead .eyebrow, .shead h2, .shead > p, .tabs, .ph3, .pin, .sh, .scope li, .ptxt > .btn, .ptxt > .tl, .pmed", sc)),
    ...$$(".ftxt > *, .feat .cmp, .revs > .eyebrow, .rsum, .rvw, .cfig, .ctxt > *, .stxt > *, .letter > *"),
    ...$$(".svp .faq > div, .svp .how li, .svp .more .shead > *, .svp .mgrid li")];
  items.forEach(el => el.classList.add("rv"));
  document.documentElement.classList.add("rvon");
  /* measured against this page's own window, so it behaves the same inside a frame */
  const io = (cb, margin) => { try { return new IntersectionObserver(cb, { root: document, rootMargin: margin }); } catch (e) { return new IntersectionObserver(cb, { rootMargin: margin }); } };
  const show = io(es => {
    es.filter(e => e.isIntersecting && !e.target.classList.contains("in"))
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
      .forEach((e, k) => {
        e.target.style.setProperty("--d", (Math.min(k, 7) * 0.09).toFixed(2) + "s");
        e.target.classList.add("in");
      });
  }, "0px 0px -8% 0px");
  /* a line resets only once it is fully below the screen, so nothing ever blinks out in view.
     The watch area reaches far above the screen, so a jump straight to the top resets everything too. */
  const reset = io(es => es.forEach(e => {
    if (!e.isIntersecting && e.boundingClientRect.top >= innerHeight) e.target.classList.remove("in");
  }), "100000px 0px 0px 0px");
  items.forEach(el => { show.observe(el); reset.observe(el); });
  freshPanel = p => $$(".rv", p).forEach(el => {
    el.classList.remove("in");
    show.unobserve(el);
    show.observe(el);
  });
}

/* service tabs */
const tabs = $$(".tabs [role=tab]");
const ids = tabs.map(t => t.dataset.id);
function pick(k, focus) {
  tabs.forEach((t, i) => {
    const on = i === k, p = document.getElementById(t.getAttribute("aria-controls"));
    t.setAttribute("aria-selected", on);
    t.tabIndex = on ? 0 : -1;
    if (on && p.hidden) { p.hidden = false; freshPanel(p); }
    else p.hidden = !on;
  });
  const t = tabs[k], bar = t.parentNode;
  if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: t.offsetLeft - 24, behavior: RM ? "auto" : "smooth" });
  if (focus) t.focus();
}
tabs.forEach((t, i) => t.addEventListener("click", () => pick(i)));
$(".tabs")?.addEventListener("keydown", e => {
  const k = tabs.indexOf(document.activeElement);
  if (k < 0) return;
  const n = tabs.length;
  const to = { ArrowRight: (k + 1) % n, ArrowLeft: (k - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault();
  pick(to, true);
});

/* links to a service (#kitchens and so on) open its tab */
const tabBar = $(".tabs");
function route() {
  const k = ids.indexOf(location.hash.slice(1));
  if (k > -1) { pick(k); go(tabBar); }
}
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const k = ids.indexOf(a.getAttribute("href").slice(1));
  if (k < 0) return;
  e.preventDefault();
  pick(k);
  /* "See every stage of this kitchen" opens that kitchen's own photos */
  if (a.dataset.proj) $('.proj [data-v="' + a.dataset.proj + '"]')?.click();
  /* a finished bathroom in the opening photos opens on that same bathroom */
  if (a.dataset.pick) { const [v, k] = a.dataset.pick.split(":"); document.getElementById(v)?.dispatchEvent(new CustomEvent("pick", { detail: +k })); }
  go(tabBar);
});
addEventListener("hashchange", () => { route(); clean(); });
if (arrive) addEventListener("load", () => {
  const k = ids.indexOf(arrive), el = k > -1 ? tabBar : document.getElementById(arrive);
  if (!el) return;
  if (k > -1) pick(k);
  const r = document.documentElement, b = r.style.scrollBehavior;
  r.style.scrollBehavior = "auto";
  el.scrollIntoView({ block: "start" });
  r.style.scrollBehavior = b;
});

/* full-size photo */
const lb = $("#lb"), lbImg = $("img", lb), lbCap = $("figcaption", lb), lbCt = $(".ct", lb);
let L = [], li = 0, onClose = null;
function lbShow(k) {
  li = (k + L.length) % L.length;
  const s = L[li];
  lbImg.src = s.dataset.full;
  lbImg.alt = $(".ph img", s).alt;
  const t = document.createElement("strong"), d = document.createElement("span");
  t.textContent = s.dataset.t;
  d.textContent = s.dataset.d;
  lbCap.replaceChildren(t, d);
  lbCt.textContent = `${li + 1} / ${L.length}`;
}
function lbOpen(list, k, cb) {
  L = list; onClose = cb;
  lbShow(k);
  $(".pv", lb).hidden = $(".nx", lb).hidden = L.length < 2;
  lb.showModal();
}
$(".x", lb).addEventListener("click", () => lb.close());
$(".pv", lb).addEventListener("click", () => lbShow(li - 1));
$(".nx", lb).addEventListener("click", () => lbShow(li + 1));
lb.addEventListener("click", e => { if (e.target === lb || e.target.tagName === "FIGURE") lb.close(); });
lb.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft") lbShow(li - 1);
  if (e.key === "ArrowRight") lbShow(li + 1);
});
lb.addEventListener("close", () => { if (onClose) onClose(li); });

/* the photo viewer: one job, stage by stage, each photo shown whole */
function viewer(el) {
  const slides = $$(".slide", el), th = $$(".thumbs button", el), n = slides.length;
  const wipe = el.dataset.mode === "wipe";
  const stage = $(".stage", el), cap = $(".cap", el), pl = $(".pl", el);
  const cn = $(".n", cap), ct = $("strong", cap), cd = $("p", cap);
  let i = 0, play = !RM && n > 1, vis = false, timer = 0, clean = 0, swiped = false;

  function show(j) {
    j = (j + n) % n;
    if (j === i) return;
    const a = slides[i], b = slides[j];
    slides.forEach(s => s.classList.remove("in", "was"));
    void b.offsetWidth;
    a.classList.add("was");
    a.classList.remove("on");
    b.classList.add("on");
    stage.style.setProperty("--arc", b.style.getPropertyValue("--ar"));
    if (wipe) b.classList.add("in");
    clearTimeout(clean);
    clean = setTimeout(() => a.classList.remove("was"), RM ? 0 : 1300);
    slides.forEach((s, k) => {
      s.setAttribute("aria-hidden", k !== j);
      $(".ph", s).tabIndex = k === j ? 0 : -1;
    });
    th.forEach((x, k) => x.setAttribute("aria-current", k === j));
    const tb = th[j], row = tb.parentNode;
    if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: tb.offsetLeft - row.clientWidth / 2 + 27, behavior: RM ? "auto" : "smooth" });
    cn.textContent = `${j + 1} / ${n}`;
    ct.textContent = b.dataset.t;
    cd.textContent = b.dataset.d;
    i = j;
  }
  function next() { show(i + 1); tick(); }
  function tick() {
    clearTimeout(timer);
    if (play && vis) timer = setTimeout(next, i === n - 1 ? 5200 : wipe ? 3800 : 3300);
  }
  function setPlay(p) {
    play = p && n > 1;
    pl.setAttribute("aria-pressed", play);
    pl.setAttribute("aria-label", play ? "Pause" : "Play");
    cap.setAttribute("aria-live", play ? "off" : "polite");
    tick();
  }
  const user = j => { setPlay(false); show(j); };

  $(".pv", el).addEventListener("click", () => user(i - 1));
  $(".nx", el).addEventListener("click", () => user(i + 1));
  pl.addEventListener("click", () => { setPlay(!play); if (play) next(); });
  th.forEach((x, k) => x.addEventListener("click", () => user(k)));
  slides.forEach(s => $(".ph", s).addEventListener("click", () => {
    if (swiped) { swiped = false; return; }
    setPlay(false);
    lbOpen(slides, i, k => show(k));
  }));

  let x0 = null, y0 = 0;
  stage.addEventListener("pointerdown", e => { x0 = e.clientX; y0 = e.clientY; });
  stage.addEventListener("pointerup", e => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { swiped = true; setTimeout(() => { swiped = false; }, 400); user(i + (dx < 0 ? 1 : -1)); }
  });
  stage.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { e.preventDefault(); user(i + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); user(i - 1); }
  });

  el.addEventListener("pick", e => { show(e.detail); tick(); });
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; tick(); }, { threshold: 0.4 }).observe(stage);
  setPlay(play);
}
$$(".viewer").forEach(viewer);

/* project chips inside a service (the Bathrooms buttons that open a pop-up are handled below) */
$$(".proj:not(.pop)").forEach(g => {
  const bs = $$("button", g);
  bs.forEach(b => b.addEventListener("click", () => bs.forEach(x => {
    const on = x === b;
    x.setAttribute("aria-pressed", on);
    document.getElementById(x.dataset.v).hidden = !on;
  })));
});

/* Bathrooms (Sir, 2026-12-21): a shower's button opens its stages in a pop-up over a light background. Tapping outside it,
   the X, Escape or the phone's back button closes it. Each opening starts at the first stage. */
$$("dialog.sp").forEach(sp => {
  const h = $("h3", sp), vs = $$(".viewer", sp);
  let pushed = false;
  const shut = () => { if (sp.open) sp.close(); };
  $$('[aria-controls="' + sp.id + '"]').forEach(b => b.addEventListener("click", () => {
    vs.forEach(v => { v.hidden = v.id !== b.dataset.sp; });
    h.textContent = b.firstChild.textContent;
    sp.showModal();
    sp.scrollTop = 0;
    document.body.classList.add("lock");
    document.getElementById(b.dataset.sp).dispatchEvent(new CustomEvent("pick", { detail: 0 }));
    try { history.pushState({ sp: sp.id }, ""); pushed = true; } catch (e) { pushed = false; }
  }));
  $(".x", sp).addEventListener("click", shut);
  sp.addEventListener("click", e => { if (e.target === sp) shut(); });
  sp.addEventListener("close", () => {
    document.body.classList.remove("lock");
    if (pushed) { pushed = false; try { history.back(); } catch (e) { /* sandboxed frames may refuse */ } }
  });
  addEventListener("popstate", () => {
    if (!sp.open) return;
    pushed = false;
    if (lb.open) lb.close();
    sp.close();
  });
});

/* the featured before and after: drag the line. The first time it comes into view it sways once, so people see it moves. */
const cmps = $$(".cmp");
const setP = (c, v) => c.style.setProperty("--p", v + "%");
cmps.forEach(c => { const r = $("input", c); r.addEventListener("input", () => { c.dataset.touched = 1; setP(c, r.value); }); });
function hint(c) {
  if (RM || c.dataset.hinted || c.dataset.touched) return;
  c.dataset.hinted = 1;
  const r = $("input", c), t0 = performance.now(), D = 1800;
  const step = now => {
    if (c.dataset.touched) return;
    const k = Math.min(1, (now - t0) / D), v = k < 1 ? 50 + Math.sin(k * Math.PI * 2) * 18 * (1 - k * 0.4) : 50;
    setP(c, v.toFixed(1)); r.value = Math.round(v);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
if ("IntersectionObserver" in window) {
  const w = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    w.unobserve(e.target);
    setTimeout(() => hint(e.target), 900); /* after it has flowed in */
  }), { threshold: 0.6 });
  cmps.forEach(c => w.observe(c));
}

/* phones: the call, WhatsApp and estimate bar slides up once the opening form is above the screen,
   and steps aside at the contact footer, which has the same buttons */
const mbar = $("#mbar"), heroForm = $("#estimate") || $("[data-bar]"), footCta = $(".fcta");
if (mbar && heroForm && footCta) {
  let barFrame = 0;
  const upd = () => {
    barFrame = 0;
    const past = heroForm.getBoundingClientRect().bottom < 0, foot = footCta.getBoundingClientRect().top < innerHeight;
    mbar.classList.toggle("on", past && !foot);
    document.body.classList.toggle("barup", past && !foot); /* the Q&A button sits above the bar */
  };
  addEventListener("scroll", () => { if (!barFrame) barFrame = requestAnimationFrame(upd); }, { passive: true });
  addEventListener("resize", upd);
  upd();
}

/* the corner Q&A (Sir, 2026-12-21): a small chat box with quick answers. It shows once the page has moved a little,
   steps aside while someone types in a form, and a typed question goes to Luis by text or WhatsApp. */
const qa = $("#qa");
if (qa) {
  const qb = $(".qa-b", qa), qp = $("#qa-p"), qbody = $(".qa-body", qa), qlog = $(".qa-log", qa), qin = $("#qa-in"), qtpl = $("#qa-ans");
  const qSms = $(".qa-sms", qa), qWa = $(".qa-wa", qa);
  const qOpen = o => {
    qp.hidden = !o;
    qb.setAttribute("aria-expanded", o);
    qa.classList.toggle("open", o);
  };
  qb.addEventListener("click", () => qOpen(qp.hidden));
  $(".qa-x", qa).addEventListener("click", () => { qOpen(false); qb.focus(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && !qp.hidden) { qOpen(false); qb.focus(); } });
  document.addEventListener("click", e => { if (!qp.hidden && !qa.contains(e.target)) qOpen(false); });
  /* a link in an answer (a service, the towns, Book a visit) closes the box and goes there */
  qp.addEventListener("click", e => { const a = e.target.closest("a"); if (a && !a.closest(".qa-send, .qa-call")) qOpen(false); });
  const bubble = (cls, node) => { const d = document.createElement("div"); d.className = "msg " + cls; if (node) d.append(node); qlog.append(d); return d; };
  $$(".qa-qs button", qa).forEach(b => b.addEventListener("click", () => {
    const p = document.createElement("p"); p.textContent = b.textContent;
    const qq = bubble("q", p);
    /* keep the question at the top of the box, with the answer under it */
    const toQ = () => qbody.scrollTo({ top: Math.max(0, qbody.scrollTop + qq.getBoundingClientRect().top - qbody.getBoundingClientRect().top - 12), behavior: RM ? "auto" : "smooth" });
    b.classList.add("asked");
    const dots = bubble("a typing");
    dots.innerHTML = "<i></i><i></i><i></i>";
    dots.setAttribute("aria-hidden", "true");
    toQ();
    setTimeout(() => {
      const ans = $('[data-a="' + b.dataset.q + '"]', qtpl.content).cloneNode(true);
      dots.replaceWith(ans);
      toQ();
    }, RM ? 0 : 700);
  }));
  /* the typed question rides along in the text or WhatsApp message */
  const qMsg = () => "Hi, I saw your website." + (qin.value.trim() ? " " + qin.value.trim() : "");
  const qLinks = () => { qSms.href = qa.dataset.sms + encodeURIComponent(qMsg()); qWa.href = qa.dataset.wa + encodeURIComponent(qMsg()); };
  qin.addEventListener("input", qLinks);
  qLinks();
  $(".qa-ask", qa).addEventListener("submit", e => { e.preventDefault(); (getComputedStyle(qSms).display !== "none" ? qSms : qWa).click(); });
  /* show after the first bit of scrolling; step aside while a form field outside the box is in use */
  let qFrame = 0;
  const qShow = () => { qFrame = 0; qa.classList.toggle("show", scrollY > 420); };
  addEventListener("scroll", () => { if (!qFrame) qFrame = requestAnimationFrame(qShow); }, { passive: true });
  qShow();
  document.addEventListener("focusin", e => { if (e.target.matches("input, textarea, select") && !qa.contains(e.target)) qa.classList.add("away"); });
  document.addEventListener("focusout", e => { if (!qa.contains(e.target)) qa.classList.remove("away"); });
}

/* the home estimate form. What the visitor types is saved on their device as they type
   (the same draft the estimate page uses), and "Book my visit" takes it all to estimate.html. */
const form = $("#estimate"), svcSel = $("#f-service"), saved = $("#saved");
if (form && svcSel) {
const KEY = "ppp-estimate", KEEP = 30 * 864e5;
const FIELDS = { name: "#f-name", phone: "#f-phone", town: "#f-town", notes: "#f-msg" };
const SVC = new Set($$("option", svcSel).map(o => o.value).filter(v => v && v !== "other"));
function loadDraft() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { /* storage can be off */ }
  if (!raw && window.name.startsWith(KEY + ":")) raw = window.name.slice(KEY.length + 1);
  try { const d = JSON.parse(raw); if (d && d.v === 1 && Date.now() - (d.t || 0) < KEEP) return d; } catch (e) { /* nothing saved yet */ }
  return {};
}
function saveDraft(d, handoff) {
  const txt = JSON.stringify(Object.assign(d, { v: 1, t: Date.now() }));
  try { localStorage.setItem(KEY, txt); return true; } catch (e) { /* storage can be off */ }
  if (handoff) window.name = KEY + ":" + txt; /* still carries it to the estimate page in this tab */
  return false;
}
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
phoneBox($(FIELDS.phone));
let picked = "";
function fill(d) {
  Object.entries(FIELDS).forEach(([k, q]) => { if (typeof d[k] === "string") $(q).value = k === "phone" ? phoneShow(phoneDigits(d[k])) : d[k]; });
  svcSel.value = (Array.isArray(d.svc) && d.svc.find(id => SVC.has(id))) || "";
  picked = svcSel.value;
}
function collect(handoff) {
  const d = loadDraft();
  Object.entries(FIELDS).forEach(([k, q]) => { d[k] = $(q).value.slice(0, k === "notes" ? 2000 : 120); });
  const list = Array.isArray(d.svc) ? d.svc.filter(id => id !== picked) : [];
  if (SVC.has(svcSel.value) && !list.includes(svcSel.value)) list.unshift(svcSel.value);
  d.svc = list;
  picked = svcSel.value;
  if (handoff) d.go = 1;
  return saveDraft(d, handoff);
}
fill(loadDraft());
const typed = () => !!svcSel.value || Object.values(FIELDS).some(q => $(q).value.trim());
try { if (localStorage.getItem(KEY) && typed()) saved.hidden = false; } catch (e) { /* storage can be off */ }
form.addEventListener("input", () => { if (collect(false) && typed()) saved.hidden = false; });
form.addEventListener("submit", e => {
  e.preventDefault();
  collect(true);
  location.assign("estimate.html");
});
/* keep the form as it was if the page is updated while it is open */
const H = window.claude?.hot;
H?.snapshot?.(() => ({ f: Object.fromEntries(Object.entries(FIELDS).map(([k, q]) => [k, $(q).value])), s: svcSel.value }));
H?.ready?.(d => { if (d && d.f) fill(Object.assign({}, d.f, { svc: d.s ? [d.s] : [] })); });
}

/* other links on the page (Services, About, Contact) scroll there without changing the address */
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || a.classList.contains("skip")) return;
  const el = document.getElementById(a.getAttribute("href").slice(1));
  if (!el) return;
  e.preventDefault();
  go(el);
});
}
