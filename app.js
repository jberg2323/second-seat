/* Second Seat: the Chief of Staff Blueprint. Vanilla JS, no build step, all data stays in the browser. */
(() => {
"use strict";

/* ---------- utils ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const r5 = (n) => Math.round(n / 5000) * 5000;
const k$ = (n) => n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : `$${Math.round(n / 1000)}K`;
const full$ = (n) => "$" + Math.round(n).toLocaleString("en-US");
const uid = () => Math.random().toString(36).slice(2, 9);
const store = {
  get(k, d) { try { const v = localStorage.getItem("ss." + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("ss." + k, JSON.stringify(v)); } catch {} }
};
const b64e = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64d = (s) => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))));
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("on"), 2200); }
async function copy(text) { try { await navigator.clipboard.writeText(text); } catch { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); } toast("Copied"); }
function download(name, text, type = "text/markdown") { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
const settings = () => store.get("settings", { name: "", firm: "", email: "", fee: 25, key: "", model: "claude-sonnet-5-5" });

/* ---------- recruiter sign-in ----------
   Only a slow one-way hash of the password is stored here (PBKDF2, 210k rounds).
   Recruiter Desk data never leaves the signed-in person's own browser. */
const AUTH = { salt: "second-seat/recruiter/v1", iter: 210000, hash: "bde188d664e9c0c15f85b7eac6a607764ba3f956e10e11ca96928405cd677db1" };
const isRec = () => { const s = store.get("auth", null); return !!s && s.h === AUTH.hash && s.exp > Date.now(); };
async function pwHash(pw) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: new TextEncoder().encode(AUTH.salt), iterations: AUTH.iter, hash: "SHA-256" }, key, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
}

/* ---------- state ---------- */
const S = {
  view: "home", mode: "self", qi: 0, answers: {}, intake: {}, tab: "diagnosis", channel: "jd",
  searchId: null, invite: null, jdOverride: null, shared: false, other: {}
};
const CHAPTER = { "I · The Principal": "About the person", "II · The Load": "Their workload", "III · The Seat": "The role", "IV · The Terms": "Pay and logistics" };
const copyKey = () => (S.mode === "recruiter" ? "client" : "self");
const you = (a, b) => (S.mode === "recruiter" ? b : a);

/* ---------- engine ---------- */
/* Typed ("something else") answers are read for keywords so they count toward the result. */
const KEYWORDS = {
  exec: /calendar|inbox|e-?mail|schedul|travel|logistic|admin|assistant|meeting prep|gatekeep/i,
  operator: /process|operat|cadence|okr|kpi|metric|dashboard|accountab|follow[- ]?(up|through)|meeting|execution|project manag|coo/i,
  strategist: /strateg|board|investor|fundrais|m&a|acqui|pricing|market|research|analys|memo|narrative|deck/i,
  builder: /hir|recruit|build|launch|startup|chaos|scrappy|zero to one|0 to 1|set ?up|fire/i,
  portfolio: /portfolio|companies|ventures|holdco|holding|fund|across (the )?(businesses|companies)/i,
  private: /family|home|house|estate|propert|kids|children|staff|household|personal|wife|husband|spouse|nanny|yacht|plane|aviation/i,
  consigliere: /relationship|network|deal|partner|intro|dinner|event|donor|client|sales|bd\b|business development|follow up with/i
};
const MAXKEYS = ["rights", "team", "level", "ai", "personal", "autonomy"];
function compute(answers, other = S.other) {
  const s = Object.fromEntries(ARCH_ORDER.map(k => [k, 0]));
  const at = { setting: "startup", stage: "growth", rights: 3, team: 0, rhythm: 2, personal: 0, autonomy: 2, level: 3, ai: 0, shape: "ft", metro: "other", presence: "hybrid", budget: null };
  let answered = 0;
  const lists = { metro: [], presence: [], setting: [], stage: [], shape: [] };
  for (const q of QUESTIONS) {
    const picks = [].concat(answers[q.id] || []).map(k => q.options.find(x => x.k === k)).filter(Boolean);
    const typed = ((other || {})[q.id] || "").trim();
    if (!picks.length && !typed) continue;
    answered++;
    // Capped questions ("pick up to 3") score every pick fully; open multi-select splits the points so picking everything doesn't inflate a seat.
    const w = q.multi ? 1 : 1 / Math.max(1, picks.length + (typed ? 1 : 0));
    const merged = {}, budgets = [];
    for (const o of picks) {
      for (const [a, n] of Object.entries(o.s || {})) s[a] += n * w;
      for (const [key, val] of Object.entries(o.set || {})) {
        if (lists[key]) lists[key].push(val);
        if (key === "budget") budgets.push(val);
        else if (MAXKEYS.includes(key)) merged[key] = Math.max(merged[key] ?? -Infinity, val);
        else if (key === "rhythm") merged[key] = Math.min(merged[key] ?? Infinity, val);
        else if (!(key in merged)) merged[key] = val; // first pick is the primary for categories
      }
    }
    if (budgets.length) merged.budget = budgets.reduce((x, y) => x + y, 0) / budgets.length;
    if (typed) for (const [a, re] of Object.entries(KEYWORDS)) if (re.test(typed)) s[a] += (q.multi ? 2 : 3) * (q.multi ? 1 : w);
    Object.assign(at, merged);
  }
  for (const k of ARCH_ORDER) s[k] = Math.round(s[k] * 10) / 10;
  at.lists = lists;
  const ranked = [...ARCH_ORDER].sort((a, b) => s[b] - s[a]);
  const [top, second] = ranked;
  const max = s[top] || 1;
  const fit = Object.fromEntries(ARCH_ORDER.map(k => [k, Math.round(100 * s[k] / max)]));
  const clarity = s[top] ? (s[top] - s[second]) / s[top] : 0;
  const confidence = Math.round(55 + 44 * Math.min(1, clarity / 0.4));

  let lvl = at.level + (at.rights >= 4 ? 0.5 : 0) + (at.team >= 2 ? 0.5 : 0) - (at.rights <= 2 && top !== "exec" ? 0.5 : 0);
  if (top === "exec") lvl = Math.min(lvl, 3);
  const level = Math.max(1, Math.min(5, Math.round(lvl)));

  const A = ARCHETYPES, M = MARKET, metro = M.metro[at.metro] || M.metro.other;
  const w = top === "exec" ? 0.85 : 0.7;
  const blend = w * A[top].base + (1 - w) * A[second].base;
  const settingM = top === "exec" ? 1 + (M.settingMult[at.setting] - 1) * 0.5 : M.settingMult[at.setting];
  const factors = [
    ["Archetype anchor", `${A[top].short} ${Math.round(w * 100)}% + ${A[second].short} ${Math.round((1 - w) * 100)}%`, full$(blend)],
    ["Level", `${M.levelName[level]} (L${level})`, "×" + M.levelMult[level].toFixed(2)],
    ["Setting", M.settingName[at.setting], "×" + settingM.toFixed(2)],
    ["Stage / scale", at.stage, "×" + M.stageMult[at.stage].toFixed(2)],
    ["Market", metro.name, "×" + metro.m.toFixed(2)],
    ["AI fluency", ["baseline", "daily user", "agent builder"][at.ai], "×" + (1 + M.aiPremium[at.ai]).toFixed(2)]
  ];
  const p50 = r5(Math.min(420000, blend * M.levelMult[level] * settingM * M.stageMult[at.stage] * metro.m * (1 + M.aiPremium[at.ai])));
  const p25 = r5(p50 * 0.86), p75 = r5(p50 * 1.16), p90 = r5(p50 * 1.32);
  const bonus = M.bonus[at.setting];
  const bonusMid = p50 * (bonus[0] + bonus[1]) / 200;
  const totalCash = p50 + bonusMid;
  const loaded = totalCash * M.loadFactor;
  const hourly = Math.round(M.fracHourly * M.fracLevelMult[level] * (0.85 + 0.15 * metro.m) / 5) * 5;
  const hrs = A[top].fracHours;
  const frac = { hourly, hrs, lo: Math.round(hourly * 0.86 * hrs * 4.33 / 100) * 100, hi: Math.round(hourly * 1.14 * hrs * 4.33 / 100) * 100 };
  frac.annual = (frac.lo + frac.hi) / 2 * 12;
  const fee = [p50 * M.recruiterFee[0], p50 * M.recruiterFee[1]];
  const gap = at.budget ? at.budget - p50 : null;

  const handoffN = [].concat(answers.handoff || []).length + (((other || {}).handoff || "").trim() ? 1 : 0);
  const readiness = {
    rights: Math.round((at.rights - 1) / 4 * 30),
    handoff: Math.round(Math.min(3, handoffN) / 3 * 25),
    autonomy: Math.round((at.autonomy - 1) / 2 * 20),
    clarity: Math.round(Math.min(1, clarity / 0.35) * 25)
  };
  readiness.total = readiness.rights + readiness.handoff + readiness.autonomy + readiness.clarity;
  readiness.label = readiness.total >= 72 ? "Ready to hire" : readiness.total >= 50 ? "Ready, with conditions" : "Not yet. Fix the seat first.";

  const res = { s, ranked, top, second, fit, clarity, confidence, at, level, answered, handoffN,
    comp: { p25, p50, p75, p90, bonus, bonusMid, totalCash, loaded, frac, fee, gap, equity: M.equity[at.stage], factors, metro }, readiness };
  res.flags = flagsFor(res);
  return res;
}

function flagsFor(r) {
  const A = ARCHETYPES, at = r.at, c = r.comp, F = [];
  const Y = (a, b) => you(a, b);
  if (r.top === "exec") F.push({ t: "warn", h: Y("You may not need a Chief of Staff yet.", "Your client may not need a Chief of Staff yet."),
    p: `What you described is an elite Executive Partner. The going rate is around ${k$(c.p50)}, versus ${k$(MARKET.national.p50)} median for a true CoS. Put "Chief of Staff" on this job and you'll attract strategists who leave in 9 months. Hire the Executive Partner now, then the CoS once time is under control.` });
  if (at.rights <= 1 && r.top !== "exec") F.push({ t: "warn", h: "Zero decision rights.", p: `You want ${A[r.top].name.toLowerCase()} but they can't decide anything. That's an assistant with a bigger salary, and strong candidates will see it in the first interview. Before posting, write down three decisions they own on day one.` });
  if (r.top === "strategist" && at.rhythm === 1) F.push({ t: "warn", h: "A strategist with no operating cadence becomes a slide factory.", p: "Your operation runs on vibes. Either hire an Operator first, or make building the cadence a 90-day mandate for this hire." });
  if (c.gap != null && c.gap < -0.12 * c.p50) F.push({ t: "warn", h: `The budget is ${k$(Math.abs(c.gap))} below market (${Math.round(-c.gap / c.p50 * 100)}%).`, p: `At ${k$(at.budget)} you'll get a thin pipeline or a more junior hire than you pictured. Options: go fractional (${k$(c.frac.lo)}–${k$(c.frac.hi)}/mo), drop one level, or close the gap with equity or a bonus tied to clear outcomes.` });
  if (c.gap != null && c.gap > 0.25 * c.p50) F.push({ t: "info", h: "You're above market. Use it.", p: "Don't overpay for the same person. Hire one level up, move faster than other bidders, or make the offer exploding so you win the best candidate." });
  if (at.shape === "frac" && at.personal === 2) F.push({ t: "warn", h: "Private-office work rarely works fractionally.", p: "When the role touches family, homes and staff, someone has to answer at 9 p.m. on a Saturday. Fractional works for strategy and portfolio seats, not for running a household." });
  if (at.level <= 2 && at.rights === 5) F.push({ t: "warn", h: "A rising star speaking externally for you is a reputation risk.", p: "You picked a 3–6 year profile but gave them external authority. Either raise the level, or keep external authority with you for the first six months." });
  if (r.clarity < 0.12) F.push({ t: "info", h: `The answers split between ${A[r.top].short} and ${A[r.second].short}.`, p: "That's the most common reason CoS hires fail: two jobs, one person. Choose which one matters for the next 12 months and write the job around it. The other half is a later hire." });
  if (r.handoffN < 2) F.push({ t: "warn", h: Y("You'd only hand off one thing.", "The principal would only hand off one thing."), p: "Founders who can't name three things to let go of usually aren't ready to delegate, and the hire stalls by month four. Pressure-test this before spending on the search." });
  if (at.personal === 2 && at.lists.presence.length && at.lists.presence.every(x => x === "remote")) F.push({ t: "warn", h: "Fully personal, fully remote.", p: "Running homes, staff and family logistics needs someone on the ground. Plan for in-person time, or budget for local staff they direct." });
  if (at.ai === 2) F.push({ t: "info", h: "You're hiring for AI-builder skills (about a 7% premium).", p: "Few CoS candidates can actually build agents. Screen with a live exercise: have them automate one real workflow from your office during the interview loop." });
  if (r.top === "consigliere" || r.second === "consigliere") F.push({ t: "info", h: "Pay for upside, not just hours.", p: "Relationship-and-deals seats work best with base or retainer plus a share of what they originate (a set % of deals, or profit interest). It attracts the right person and repels the wrong one." });
  return F;
}

/* ---------- content builders ---------- */
function ownWords() { return QUESTIONS.filter(q => ((S.other || {})[q.id] || "").trim()).map(q => [q.q.self.replace(/\?$/, "?").replace(/^(First|Be honest|Gut check): /, ""), S.other[q.id].trim()]); }
function titleFor(r) { return (S.intake.title || "").trim() || ARCHETYPES[r.top].titles[0]; }
const PRESENCE = { remote: "Remote (US)", hybrid: "Hybrid, with regular in-person time", onsite: "In person", travel: "In person, with frequent travel alongside the principal" };

function buildJD(r) {
  const A = ARCHETYPES[r.top], A2 = ARCHETYPES[r.second], I = S.intake, c = r.comp, at = r.at;
  const who = I.principal || (at.setting === "family" ? "the Principal" : at.setting === "portfolio" ? "the Principal" : "the CEO");
  const org = I.company || "";
  const O = S.other || {};
  const metros = [...new Set(at.lists.metro)].map(k => MARKET.metro[k].name.replace(/^the /, "")).map(n => n === "remote (US)" ? "Remote (US)" : n);
  if ((O.where || "").trim()) metros.push(O.where.trim());
  const pres = [...new Set(at.lists.presence)].map(k => PRESENCE[k]);
  if ((O.presence || "").trim()) pres.push(O.presence.trim());
  const loc = `${metros.length ? metros.join(" or ") : c.metro.name.replace(/^the /, "")}. ${pres.length ? pres.join("; ") : PRESENCE[at.presence]}`;
  const resp = [...A.resp];
  resp.push(A2.resp[0].replace(/^Own /, "Also own ").replace(/^Run /, "Also run ").replace(/^Lead /, "Also lead "));
  if ((O.handoff || "").trim()) resp.push(O.handoff.trim().replace(/^./, ch => ch.toUpperCase()));
  if (at.ai >= 1) resp.push(at.ai === 2 ? "Build the AI agents, automations and systems that let the office run at twice the speed" : "Use AI every day to turn hours of work into minutes, and teach the office to do the same");
  if (at.team >= 1) resp.push(at.team === 1 ? "Lead and develop an EA or coordinator" : at.team === 2 ? "Lead a small team (3–8 people) and set its standard" : "Lead the full office or function: hiring, standards and performance");
  const shape = at.shape === "frac" ? `Fractional, about ${c.frac.hrs} hours a week` : "Full-time";
  const comp = at.shape === "frac"
    ? `${full$(c.frac.lo)}–${full$(c.frac.hi)} per month (≈$${c.frac.hourly}/hr)`
    : `${full$(c.p25)}–${full$(c.p75)} base, plus a ${c.bonus[0]}–${c.bonus[1]}% bonus${r.at.stage === "seed" || r.at.stage === "growth" ? " and meaningful equity" : r.at.stage === "multi" ? " and profit interest / deal participation" : ""}`;
  const apply = I.apply || (settings().email ? settings().email : "[how to apply]");
  return `${titleFor(r)}${org ? ` | ${org}` : ""}

${loc} · ${shape}

ABOUT${org ? " " + org.toUpperCase() : ""}
${I.about || `[One or two sentences on what ${org || "we"} do${org ? "es" : ""}, why it matters, and what makes this moment interesting.]`}

THE ROLE
This is the right-hand seat to ${who.replace(/\.$/, "")}. ${A.tagline} ${A.desc.split(". ").slice(0, 2).join(". ")}.

WHAT YOU'LL OWN
${resp.map(x => "• " + x).join("\n")}

WHAT SUCCESS LOOKS LIKE IN 12 MONTHS
${A.outcomes.map(x => "• " + x).join("\n")}

YOU MIGHT BE THE ONE IF
${A.quals.map(x => "• " + x).join("\n")}
• ${MARKET.levelYears[r.level]} years of experience, at the ${MARKET.levelName[r.level].toLowerCase()} level
${at.rights >= 4 ? "• You're trusted to speak for a principal, and you know when not to\n" : ""}${I.extra ? "• " + I.extra + "\n" : ""}
WHAT WE OFFER
• ${comp}
• A front-row seat to how ${who === "the CEO" || who === "the Principal" ? "a principal" : who} thinks, decides and builds
• ${r.at.stage === "seed" ? "Real ownership: you'll shape the company, not just support it" : "A seat with real scope, with a clear path to " + (r.top === "operator" ? "COO" : r.top === "private" ? "running the family office" : r.top === "portfolio" ? "leading a portfolio company" : "a senior leadership role")}

HOW TO APPLY
Send a short note to ${apply} covering one thing you've built or run that you're proud of, and why this seat. No cover letter theater.`.replace(/\n{3,}/g, "\n\n");
}

function channels(r) {
  const st = settings(), I = S.intake, A = ARCHETYPES[r.top], c = r.comp, title = titleFor(r);
  const org = I.company ? ` at ${I.company}` : "";
  const sig = st.name ? `\n\n${st.name}${st.firm ? ", " + st.firm : ""}` : "";
  const range = r.at.shape === "frac" ? `${k$(c.frac.lo)}–${k$(c.frac.hi)}/mo` : `${k$(c.p25)}–${k$(c.p75)} + bonus`;
  const place = c.metro.name.replace(/^the /, "");
  const rec = S.mode === "recruiter" || S.mode === "searchview";
  const opener = rec ? `I'm partnering with ${I.principal || "an exceptional principal"}${org} to find their ${title}.` : `I'm hiring a ${title}${org}.`;
  const hook = {
    exec: "Someone who guards a calendar like it's capital.", operator: "Someone who builds the operating rhythm and runs it.",
    strategist: "Someone who turns the hardest questions into decisions.", builder: "A second builder who owns whatever isn't owned.",
    portfolio: "Someone who can be my presence across every company we touch.", private: "One person who makes everything run quietly and to a standard.",
    consigliere: "Someone who tends the relationships that matter most and turns them into deals."
  }[r.top];
  return {
    jd: buildJD(r),
    linkedin: `${opener}

Not a generalist assistant. Not a consultant on loan. ${hook}

What they'll own:
${A.resp.slice(0, 4).map(x => "→ " + x).join("\n")}

${place} · ${PRESENCE[r.at.presence]} · ${range}

If you've done this, or you know the person who has, DM me or comment below. Referrals that land get a very good dinner on me.

#ChiefOfStaff #Hiring #${A.short.replace(/\s|-/g, "")}`,
    indeed: `${title}${org}
Pay: ${r.at.shape === "frac" ? `${full$(c.frac.lo)}–${full$(c.frac.hi)} per month` : `${full$(c.p25)}–${full$(c.p75)} per year`}
Job type: ${r.at.shape === "frac" ? "Part-time / Contract" : "Full-time"}
Location: ${PRESENCE[r.at.presence]}, ${place}

${buildJD(r).split("\n").slice(3).join("\n")}`,
    email: `Subject: Who's the best ${A.short.toLowerCase().replace("the ", "")} you know?

Hi [first name],

${opener} ${hook}

The short version:
• ${A.resp[0]}
• ${A.resp[1]}
• ${A.resp[2]}
• ${place}, ${PRESENCE[r.at.presence].toLowerCase()}, ${range}

You know a lot of the right people. Who's the one name that comes to mind? Even a "talk to X" helps. Full description here: [link]${sig || "\n\n[Your name]"}`,
    text: `Quick one: ${rec ? `I'm helping ${I.principal || "a principal I trust"} find` : "I'm hiring"} a ${title.toLowerCase().includes("chief of staff") ? "Chief of Staff" : title} (${A.short}, ${place}, ${range}). Who's the best person you know for it? Even one name helps 🙏`,
    community: `🔎 ${rec ? "Search" : "Hiring"}: ${title}${org}
📍 ${place} · ${PRESENCE[r.at.presence]}
💰 ${range}
🧭 Archetype: ${A.name}. ${A.tagline}

Day one, they'll own:
${A.resp.slice(0, 3).map(x => "• " + x).join("\n")}

Looking for: ${MARKET.levelYears[r.level]} yrs, ${A.traits.slice(0, 3).join(", ").toLowerCase()}.
DM me if it's you, or if you know who it is.`,
    client: `${I.principal || "[Principal]"}: here's your Chief of Staff blueprint.

THE SEAT: ${A.name} (${r.confidence}% match), with a secondary pull toward ${ARCHETYPES[r.second].short}.
${A.tagline}

WHAT YOU NEED
${A.needs.map(x => "• " + x).join("\n")}
What you don't need: ${A.notNeed}

MARKET
• Base: ${full$(c.p25)}–${full$(c.p75)} (midpoint ${full$(c.p50)})
• Bonus: ${c.bonus[0]}–${c.bonus[1]}% · Equity: ${c.equity}
• Fully loaded first-year cost: about ${k$(c.loaded)}
• Fractional alternative: ${full$(c.frac.lo)}–${full$(c.frac.hi)}/mo
${r.flags.length ? "\nWHAT TO WATCH\n" + r.flags.map(f => "• " + f.h).join("\n") : ""}

${ownWords().length ? "\nIN YOUR OWN WORDS\n" + ownWords().map(([q, t]) => "• " + q + " " + t).join("\n") + "\n" : ""}
HIRING READINESS: ${r.readiness.total}/100. ${r.readiness.label}

Next step: confirm the seat and comp band, then we open the search this week.${sig}`
  };
}

function booleanString(r) {
  const kw = {
    exec: ['"executive business partner"', '"executive assistant to the CEO"', '"chief of staff"'],
    operator: ['"chief of staff"', '"business operations"', '"strategy and operations"', '"bizops"'],
    strategist: ['"chief of staff"', '"corporate development"', '"strategy"', '"consultant"'],
    builder: ['"chief of staff"', '"founding"', '"first hire"', '"operations lead"'],
    portfolio: ['"chief of staff"', '"portfolio operations"', '"venture"', '"private equity"', '"holding company"'],
    private: ['"chief of staff"', '"family office"', '"estate manager"', '"private office"', '"UHNW"'],
    consigliere: ['"chief of staff"', '"business development"', '"partnerships"', '"principal"', '"venture"']
  };
  const a = kw[r.top], b = kw[r.second].filter(x => !a.includes(x)).slice(0, 2);
  const ex = r.top === "exec" ? "" : ' NOT ("assistant" OR "intern")';
  return `(${a.slice(0, 2).join(" OR ")}) AND (${[...a.slice(2), ...b].join(" OR ") || '"operations"'})${ex}`;
}

/* ---------- views ---------- */
const app = () => $("#app");
function setView(v, opts = {}) {
  if ((v === "desk" || v === "search") && !isRec()) { openLogin(); return; }
  S.view = v; Object.assign(S, opts);
  document.body.classList.toggle("is-rec", isRec());
  document.querySelectorAll(".top-nav .link[data-go]").forEach(b => b.classList.toggle("on", (b.dataset.go === "desk") === (v === "desk" || v === "search")));
  render(); window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
}
function render() {
  const v = S.view;
  const html = v === "home" ? homeView() : v === "quiz" ? quizView() : v === "intake" ? intakeView() : v === "result" ? resultView() : v === "desk" ? deskView() : v === "search" ? searchView() : homeView();
  app().innerHTML = `<div class="view">${html}</div>`;
  if (v === "result") afterResult();
}

function homeView() {
  const inv = S.invite;
  const list = ARCH_ORDER.map(k => `<li><span>${ARCHETYPES[k].name}</span><em>${k$(ARCHETYPES[k].base)}</em></li>`).join("");
  return `
  ${inv ? `<div class="banner">✦ <span><b>${esc(inv.by || "Your advisor")}</b> invited you to build your Chief of Staff blueprint${inv.for ? ` for <b>${esc(inv.for)}</b>` : ""}. It takes about four minutes.</span></div>` : ""}
  <section class="hero">
    <div>
      <p class="eyebrow">The Chief of Staff Blueprint</p>
      <h1 class="display">Find the right-hand person <em>you actually need.</em></h1>
      <p class="lede">Answer 17 simple questions. You'll see what kind of Chief of Staff fits you, what they cost in today's market, and what could go wrong. At the end you get a job description and ready-to-send posts.</p>
      <div class="hero-ctas">
        <button class="btn btn-primary" data-action="start" data-mode="self">Build my blueprint <span class="arrow">→</span></button>
        <button class="btn btn-ghost rec-only" data-action="new-search">Start a client search</button>
      </div>
    </div>
    <aside class="hero-card">
      <p class="eyebrow">The seven kinds of Chief of Staff, with typical salary</p>
      <ul class="arch-list">${list}</ul>
    </aside>
  </section>
  <div class="strip">
    <div><b>${k$(MARKET.national.p50)}</b><span>US median CoS base, 2026</span></div>
    <div><b>${k$(MARKET.national.p25)}–${k$(MARKET.national.p75)}</b><span>Middle 50% of postings</span></div>
    <div><b>$${MARKET.fracHourly}/hr</b><span>Live fractional CoS average</span></div>
    <div><b>$400K+</b><span>Top family-office and finance seats</span></div>
  </div>
  <div class="how">
    <article><div class="n">i.</div><h3>Diagnose the seat</h3><p>Watch your answers pull live toward one of seven archetypes, from Executive Partner to Consigliere. We'll flag the moment you describe two jobs for one person.</p></article>
    <article><div class="n">ii.</div><h3>Price it honestly</h3><p>A comp band built from 2026 market data, adjusted for level, setting, city and AI fluency. Plus the fractional alternative, the fully loaded cost and your budget gap.</p></article>
    <article><div class="n">iii.</div><h3>Launch the search</h3><p>A finished job description, a LinkedIn post, an Indeed listing, network emails, texts, an interview kit and a 90-day plan. Sharpen any of it with AI.</p></article>
  </div>
  <div class="section-head rec-only"><h2 class="display">For people who <em>place</em> chiefs of staff.</h2>
    <button class="btn btn-ghost" data-go="desk">Open the Recruiter Desk <span class="arrow">→</span></button></div>
  <div class="grid3 rec-only">
    <div class="card"><h4>Intake in minutes</h4><p>Run the blueprint live with a principal, or send them an invite link. Their answers come back to you as a shareable blueprint.</p></div>
    <div class="card"><h4>Pipeline per search</h4><p>Six-stage board, candidate scorecards built from the archetype's traits, a fit score, and outreach copy for every candidate.</p></div>
    <div class="card"><h4>Know your number</h4><p>Projected placement fees across every search, sourcing boolean strings, and a client memo you can send that day.</p></div>
  </div>
  ${footer()}`;
}
const footer = () => `<footer class="foot"><span>Second Seat · Market data as of ${DATA_AS_OF}. Ranges are estimates, not offers.</span><span>Your answers stay in this browser. ${isRec() ? `<button class="foot-link" data-action="logout">Sign out of Recruiter Desk</button>` : `<button class="foot-link" data-action="login">Recruiter sign-in</button>`}</span></footer>`;

function quizView() {
  const q = QUESTIONS[S.qi], n = QUESTIONS.length;
  const v = S.answers[q.id], sel = [].concat(v || []);
  const letters = "ABCDEFGHIJKL";
  const opts = q.options.map((o, i) => `<button class="opt ${sel.includes(o.k) ? "sel" : ""}" role="checkbox" aria-checked="${sel.includes(o.k)}" data-action="pick" data-k="${o.k}"><span class="check" aria-hidden="true"></span><span class="opt-label">${esc(o.label)}</span></button>`).join("");
  const typed = (S.other || {})[q.id] || "";
  const canNext = sel.length > 0 || typed.trim().length > 0;
  return `<div class="quiz">
    <section>
      <div class="q-meta"><span class="q-count">Step ${S.qi + 1} of ${n}</span><span class="q-chapter">${CHAPTER[q.chapter] || q.chapter}</span></div>
      <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${S.qi + 1}"><i style="width:${((S.qi + 1) / n) * 100}%"></i></div>
      <h2 class="display q-title">${esc(q.q[copyKey()])}</h2>
      <p class="q-hint"><strong>${q.multi ? `Choose up to ${q.multi}.` : "Choose all that apply."}</strong> ${esc(q.hint || "")}</p>
      <div class="opts ${q.grid ? "grid" : ""}">${opts}</div>
      <label class="other ${typed.trim() ? "filled" : ""}"><span class="other-label">${q.id === "where" ? "Another city" : "Something else"} <span class="muted">(optional)</span></span><input id="other-input" type="text" value="${esc(typed)}" placeholder="${q.id === "where" ? "Type a city" : "Type your own answer here"}" autocomplete="off" maxlength="240"></label>
      <div class="q-nav">
        <button class="btn btn-ghost" data-action="back" ${S.qi === 0 ? "disabled style='visibility:hidden'" : ""}>← Back</button>
        <span class="spacer"></span>
        <button class="btn btn-primary btn-next" id="next-btn" data-action="next" ${canNext ? "" : "disabled style='opacity:.4'"}>${S.qi === n - 1 ? "Finish" : "Next"} →</button>
      </div>
    </section>
    ${signalPanel()}
  </div>`;
}
function signalPanel() {
  const r = compute(S.answers);
  const any = r.answered > 0;
  const bars = r.ranked.map((k, i) => `<div class="bar ${i === 0 && any ? "hi" : ""}"><div class="t"><i style="width:${any ? Math.max(4, r.fit[k]) : 4}%"></i><span>${ARCHETYPES[k].short}</span></div><span class="v">${any ? r.s[k] : "–"}</span></div>`).join("");
  return `<aside class="signal" aria-live="polite">
    <h4>Your answers so far point to</h4>
    <div class="lead">${any ? ARCHETYPES[r.top].name : "Answer the first question to see"}</div>
    <div class="bars">${bars}</div>
    <div class="foot">${any ? `Estimated salary so far: <b>${k$(r.comp.p25)}–${k$(r.comp.p75)}</b><br>It sharpens with every answer.` : "Every answer pulls toward one of seven seats. Watch it move."}</div>
  </aside>`;
}

function intakeView() {
  const I = S.intake, r = compute(S.answers);
  const ph = ARCHETYPES[r.top].titles;
  return `<section style="padding-top:clamp(20px,6vh,60px);max-width:760px">
    <p class="eyebrow">Last step (optional)</p>
    <h2 class="display q-title" style="margin:16px 0 12px">Make the job description <em>your own.</em></h2>
    <p class="lede" style="margin-bottom:28px">Anything you add here goes straight into the job description and outreach. Skip it and we'll leave clean placeholders.</p>
    <div class="form" id="intake">
      <div class="row2">
        <div class="field"><label>${you("Your name", "Principal's name")}</label><input name="principal" value="${esc(I.principal)}" placeholder="e.g. Alex Rivera"></div>
        <div class="field"><label>Company / office</label><input name="company" value="${esc(I.company)}" placeholder="e.g. Rivera Holdings"></div>
      </div>
      <div class="field"><label>Title</label><select name="title">${ph.map(t => `<option ${I.title === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div>
      <div class="field"><label>What ${you("you do", "they do")}, in a sentence or two</label><textarea name="about" placeholder="What the company or office does, and why this moment matters.">${esc(I.about)}</textarea></div>
      <div class="field"><label>One thing that's unique about this seat</label><input name="extra" value="${esc(I.extra)}" placeholder="e.g. You'll host our quarterly founder dinners in Austin"></div>
      <div class="field"><label>How to apply (email or link)</label><input name="apply" value="${esc(I.apply)}" placeholder="e.g. hiring@company.com"></div>
      <div class="q-nav"><button class="btn btn-ghost btn-sm" data-action="back">← Back</button><span class="spacer"></span>
        <button class="btn btn-ghost btn-sm" data-action="finish" data-skip="1">Skip</button>
        <button class="btn btn-primary" data-action="finish">Reveal the blueprint <span class="arrow">→</span></button></div>
    </div>
  </section>`;
}

function radarSVG(r) {
  const cx = 200, cy = 200, R = 128, n = ARCH_ORDER.length;
  const pt = (i, f) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f]; };
  const rings = [0.25, 0.5, 0.75, 1].map(f => `<polygon points="${ARCH_ORDER.map((_, i) => pt(i, f).join(",")).join(" ")}" fill="none" stroke="var(--line)" />`).join("");
  const axes = ARCH_ORDER.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, 1)[0]}" y2="${pt(i, 1)[1]}" stroke="var(--line)" />`).join("");
  const poly = ARCH_ORDER.map((k, i) => pt(i, Math.max(0.06, r.fit[k] / 100)).join(",")).join(" ");
  const labels = ARCH_ORDER.map((k, i) => { const [x, y] = pt(i, 1.2); const anchor = Math.abs(x - cx) < 10 ? "middle" : x > cx ? "start" : "end"; return `<text class="radar-lbl ${k === r.top ? "hi" : ""}" x="${x}" y="${y + 4}" text-anchor="${anchor}">${ARCHETYPES[k].short}</text>`; }).join("");
  const dots = ARCH_ORDER.map((k, i) => { const [x, y] = pt(i, Math.max(0.06, r.fit[k] / 100)); return `<circle cx="${x}" cy="${y}" r="${k === r.top ? 5 : 3}" fill="${k === r.top ? "var(--brass-2)" : "var(--brass)"}"/>`; }).join("");
  return `<svg viewBox="-70 0 540 400" role="img" aria-label="Archetype fit radar">${rings}${axes}<polygon class="radar-poly" points="${poly}"/>${dots}${labels}</svg>`;
}

function resultView() {
  const r = compute(S.answers), A = ARCHETYPES[r.top];
  S._r = r;
  const tabs = [["diagnosis", "Diagnosis"], ["comp", "Compensation"], ["jd", "Job description"], ["distribute", "Launch kit"], ["interview", "Interview kit"], ["plan", "First 90 days"], ...(isRec() ? [["sourcing", "Sourcing"]] : []), ["ai", "AI tools"]];
  const inv = S.invite;
  return `
  ${inv && !S.shared ? `<div class="banner">✦ <span>Send this blueprint to <b>${esc(inv.by || "your advisor")}</b> and they'll start the search.</span><span style="flex:1"></span><button class="btn btn-primary btn-sm" data-action="send-invite-back">Send to ${esc((inv.by || "advisor").split(" ")[0])}</button></div>` : ""}
  <section class="res-hero">
    <div>
      <p class="eyebrow">${S.mode === "recruiter" || S.mode === "searchview" ? `Blueprint for ${esc(S.intake.principal || S.intake.company || "your client")}` : "Your blueprint"} · ${r.confidence}% match</p>
      <h1 class="display">${A.name.replace("The ", "The <em>").replace(/$/, "</em>")}</h1><p class="res-sub">This is the kind of Chief of Staff your answers point to.</p>
      <p class="lede">${esc(A.tagline)} ${esc(A.desc)}</p>
      <div class="match">
        <span class="chip">Secondary: ${ARCHETYPES[r.second].short}</span>
        <span class="chip">Level: ${MARKET.levelName[r.level]}</span>
        <span class="chip">${k$(r.comp.p25)}–${k$(r.comp.p75)} base</span>
        <span class="chip">Readiness ${r.readiness.total}/100</span>
      </div>
      <div class="hero-ctas" style="margin-top:24px">
        <button class="btn btn-primary btn-sm" data-action="share">Copy share link</button>
        ${S.searchId ? `<button class="btn btn-ghost btn-sm" data-action="open-search" data-id="${S.searchId}">Back to search</button>` : `<button class="btn btn-ghost btn-sm rec-only" data-action="save-search">Save to Recruiter Desk</button>`}
        <button class="btn btn-ghost btn-sm" data-action="print">Print / PDF</button>
        <button class="btn btn-ghost btn-sm" data-action="retake">Retake</button>
      </div>
    </div>
    <aside class="fit-card"><h4>How well each kind fits</h4>${r.ranked.slice(0, 4).map((k, i) => `<div class="fit-row ${i === 0 ? "hi" : ""}"><span>${ARCHETYPES[k].name}</span><b>${r.fit[k]}%</b><div class="fit-bar"><i style="width:${Math.max(3, r.fit[k])}%"></i></div></div>`).join("")}<p class="muted" style="margin-top:12px">Your best fit scores 100%. The others are compared to it.</p></aside>
  </section>
  ${keepCard()}
  <nav class="tabs" role="tablist">${tabs.map(([k, l]) => `<button class="tab ${S.tab === k ? "on" : ""}" data-action="tab" data-tab="${k}">${l}</button>`).join("")}</nav>
  <div id="panel" class="panel">${panel(r)}</div>
  ${footer()}`;
}

function panel(r) {
  const A = ARCHETYPES[r.top], c = r.comp, t = S.tab;
  if (t === "diagnosis") {
    const R = r.readiness, circ = 2 * Math.PI * 58;
    return `<div class="grid2">
      <div class="card accent"><h4>What ${you("you", "they")} actually need</h4><ul>${A.needs.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
        <h4 style="margin-top:22px">What ${you("you", "they")} don't need</h4><p>${esc(A.notNeed)}</p></div>
      <div class="card" style="display:flex;gap:22px;align-items:center;flex-wrap:wrap">
        <svg class="score-ring" viewBox="0 0 140 140"><circle class="bg" cx="70" cy="70" r="58"/><circle class="fg" cx="70" cy="70" r="58" stroke-dasharray="${circ}" stroke-dashoffset="${circ * (1 - R.total / 100)}" transform="rotate(-90 70 70)"/><text x="70" y="84" text-anchor="middle">${R.total}</text></svg>
        <div style="flex:1;min-width:200px"><h4>Hiring readiness</h4><h3 style="margin-bottom:12px">${R.label}</h3>
          <dl class="kv"><dt>Decision rights</dt><dd>${R.rights}/30</dd><dt>Willingness to hand off</dt><dd>${R.handoff}/25</dd><dt>Autonomy granted</dt><dd>${R.autonomy}/20</dd><dt>Clarity of the seat</dt><dd>${R.clarity}/25</dd></dl></div>
      </div>
    </div>
    ${ownWords().length ? `<h4 style="margin:34px 0 14px">In ${you("your", "their")} own words</h4><div class="card"><dl class="kv words">${ownWords().map(([q, t]) => `<dt>${esc(q)}</dt><dd>${esc(t)}</dd>`).join("")}</dl><p class="muted" style="font-size:13px;margin-top:12px">Typed answers count toward the result: we read them for signals like family, deals, board or hiring. They also flow into the client memo and AI Studio.</p></div>` : ""}
    <h4 style="margin:34px 0 14px">Reality check · ${r.flags.length} ${r.flags.length === 1 ? "flag" : "flags"}</h4>
    ${r.flags.length ? r.flags.map(f => `<div class="flag ${f.t}"><span class="ic">${f.t === "warn" ? "!" : "i"}</span><div><b>${esc(f.h)}</b><p>${esc(f.p)}</p></div></div>`).join("") : `<div class="flag info"><span class="ic">✓</span><div><b>Clean read.</b><p>The seat, the authority and the budget line up. That's rare. Move fast.</p></div></div>`}
    <h4 style="margin:34px 0 14px">How the seven seats scored</h4>
    <div class="card"><div class="bars" style="display:grid;gap:10px">${r.ranked.map((k, i) => `<div class="bar ${i === 0 ? "hi" : ""}" style="grid-template-columns:1fr 56px"><div class="t"><i style="width:${Math.max(3, r.fit[k])}%"></i><span>${ARCHETYPES[k].name}</span></div><span class="v">${r.fit[k]}%</span></div>`).join("")}</div></div>`;
  }
  if (t === "comp") {
    const lo = Math.min(c.p25, r.at.budget || c.p25) * 0.85, hi = Math.max(c.p90, r.at.budget || 0) * 1.05;
    const pos = (v) => ((v - lo) / (hi - lo) * 100).toFixed(1) + "%";
    const mk = (v, l, cls = "") => `<div class="pin ${cls}" style="left:${pos(v)}"></div><div class="lab ${cls}" style="left:${pos(v)}">${l}</div>`;
    const m = c.metro, ind = encodeURIComponent(m.ind), li = encodeURIComponent(m.li);
    return `<div class="grid2">
      <div class="card accent"><h4>${r.at.shape === "frac" ? "Full-time equivalent base" : "Recommended base salary"}</h4>
        <div class="big-num">${k$(c.p50)} <small>midpoint</small></div>
        <p class="muted" style="margin-top:6px">Offer range ${full$(c.p25)}–${full$(c.p75)} · stretch to ${k$(c.p90)} for a top-decile candidate</p>
        <div class="range"><div class="track"></div><div class="band" style="left:${pos(c.p25)};width:calc(${pos(c.p75)} - ${pos(c.p25)})"></div>
          ${mk(c.p25, "P25 " + k$(c.p25))}${mk(c.p50, "P50")}${mk(c.p75, "P75 " + k$(c.p75))}
          ${r.at.budget ? `<div class="pin budget" style="left:${pos(r.at.budget)}"></div><div class="lab up budget" style="left:${pos(r.at.budget)}">Your budget ${k$(r.at.budget)}</div>` : ""}</div>
      </div>
      <div class="card"><h4>The full package</h4><dl class="kv">
        <dt>Base (midpoint)</dt><dd>${full$(c.p50)}</dd>
        <dt>Bonus target</dt><dd>${c.bonus[0]}–${c.bonus[1]}%</dd>
        <dt>Total cash (mid)</dt><dd>${full$(c.totalCash)}</dd>
        <dt>Fully loaded, year one</dt><dd>${full$(c.loaded)}</dd>
        <div class="sep"></div>
        <dt>Fractional rate</dt><dd>$${c.frac.hourly}/hr · ~${c.frac.hrs} hrs/wk</dd>
        <dt>Fractional retainer</dt><dd>${full$(c.frac.lo)}–${full$(c.frac.hi)}/mo</dd>
        <div class="sep"></div>
        <dt>Search fee (20–30%)</dt><dd>${k$(c.fee[0])}–${k$(c.fee[1])}</dd>
        ${c.gap != null ? `<dt>Budget vs. market</dt><dd style="color:${c.gap < 0 ? "var(--ember)" : "var(--sage)"}">${c.gap < 0 ? "−" : "+"}${k$(Math.abs(c.gap))}</dd>` : ""}
      </dl></div>
    </div>
    <div class="grid2" style="margin-top:18px">
      <div class="card"><h4>Equity / upside</h4><p>${esc(c.equity)}</p>${r.top === "consigliere" || r.top === "portfolio" ? `<p style="margin-top:10px">For relationship and deal seats, structure part of the pay as a share of deals they originate or a profit interest. It aligns incentives and filters out tourists.</p>` : ""}</div>
      <div class="card"><h4>Live market check</h4><p>The model is anchored to dated sources (below). Check today's live postings for this seat:</p>
        <div class="channel-row" style="margin-top:14px">
          <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://www.linkedin.com/jobs/search/?keywords=%22chief%20of%20staff%22&location=${li}">LinkedIn, ${esc(m.name.replace(/^the /, ""))} ↗</a>
          <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://www.indeed.com/jobs?q=%22chief+of+staff%22&l=${ind}">Indeed ↗</a>
          <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://gofractional.com/insights/rates/chief-of-staff">Fractional rates (live) ↗</a>
        </div>
        <p class="muted" style="font-size:13.5px">Want a live, sourced comp read on this exact seat? Open <b>AI tools → Live market pulse</b>.</p></div>
    </div>
    <h4 style="margin:34px 0 12px">How this number was built</h4>
    <div class="card"><dl class="kv">${c.factors.map(f => `<dt>${f[0]} <span class="muted">· ${esc(f[1])}</span></dt><dd>${f[2]}</dd>`).join("")}<div class="sep"></div><dt><b>Midpoint (rounded to $5K)</b></dt><dd><b>${full$(c.p50)}</b></dd></dl>
      <p class="muted" style="font-size:13px;margin-top:14px">Archetype anchors are national P50 base salaries for a seasoned (L3) hire in a growth-stage company, calibrated to the US median of ${k$(MARKET.national.p50)} (P25 ${k$(MARKET.national.p25)}, P75 ${k$(MARKET.national.p75)}) and to published family-office and fractional rates. Ranges are estimates, not offers.</p></div>
    <h4 style="margin:34px 0 4px">Sources · as of ${DATA_AS_OF}</h4>
    <div class="sources">${SOURCES.map(s => `<div class="src"><a href="${s.url}" target="_blank" rel="noopener">${esc(s.name)} ↗</a><span>${esc(s.date)}</span><p>${esc(s.fact)}</p></div>`).join("")}</div>`;
  }
  if (t === "jd") {
    const jd = S.jdOverride || buildJD(r);
    return `<div class="channel-row">
      <button class="btn btn-primary btn-sm" data-action="copy-jd">Copy</button>
      <button class="btn btn-ghost btn-sm" data-action="dl-jd">Download .md</button>
      <button class="btn btn-ghost btn-sm" data-action="print">Print / PDF</button>
      ${S.jdOverride ? `<button class="btn btn-ghost btn-sm" data-action="reset-jd">Reset to generated</button>` : ""}
      <span style="flex:1"></span><span class="muted" style="font-size:13px;align-self:center">Edit inline. Your changes carry through to the launch kit.</span></div>
    <div class="doc"><textarea id="jd-text" spellcheck="true">${esc(jd)}</textarea></div>`;
  }
  if (t === "distribute") {
    const ch = channels(r);
    if (S.jdOverride) { ch.jd = S.jdOverride; }
    const list = [["linkedin", "LinkedIn post"], ["indeed", "Indeed listing"], ["email", "Email to network"], ["text", "Text to network"], ["community", "Slack / CoS communities"], ...(S.mode === "recruiter" || S.mode === "searchview" ? [["client", "Client memo"]] : [])];
    if (!list.find(x => x[0] === S.channel)) S.channel = "linkedin";
    const body = ch[S.channel];
    const acts = {
      linkedin: `<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(body)}">Open in LinkedIn ↗</a><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://www.linkedin.com/talent/post-a-job">Post as a LinkedIn job ↗</a>`,
      indeed: `<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://employers.indeed.com/p/post-job">Open Indeed ↗</a><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wellfound.com/recruit/overview">Wellfound (startups) ↗</a>`,
      email: `<button class="btn btn-ghost btn-sm" data-action="mailto">Open in Mail ↗</button>`,
      text: `<a class="btn btn-ghost btn-sm" href="sms:?&body=${encodeURIComponent(body)}">Open in Messages ↗</a><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(body)}">WhatsApp ↗</a>`,
      community: `<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://talent.csa.org">CSA talent board ↗</a>`,
      client: `<button class="btn btn-ghost btn-sm" data-action="mailto">Email to client ↗</button>`
    }[S.channel];
    return `<div class="channel-row">${list.map(([k, l]) => `<button class="channel ${S.channel === k ? "on" : ""}" data-action="channel" data-ch="${k}">${l}</button>`).join("")}</div>
      <div class="copybox"><textarea id="ch-text">${esc(body)}</textarea>
        <div class="actions"><button class="btn btn-primary btn-sm" data-action="copy-ch">Copy</button>${acts}</div></div>
      <div class="card" style="margin-top:18px"><h4>Launch sequence</h4><ul>
        <li><b>Day 0:</b> post on LinkedIn from ${you("your", "the principal's")} profile${S.mode === "recruiter" ? " and yours" : ""}, and list it on Indeed${r.at.stage === "seed" || r.at.stage === "growth" ? " and Wellfound" : ""}.</li>
        <li><b>Day 0–1:</b> personal email to the 20 best-connected people ${you("you know", "the principal knows")}. A one-name ask beats a forward.</li>
        <li><b>Day 1:</b> text the 10 people who owe ${you("you", "them")} one. Short, specific, one name.</li>
        <li><b>Day 2:</b> post in Chief of Staff communities (CoS Network, Ask a Chief of Staff, CSA).</li>
        <li><b>Day 3–10:</b> run first-round screens against the interview kit. The goal is a shortlist of 5 by day 14.</li></ul></div>`;
  }
  if (t === "interview") {
    return `<div class="grid2">
      <div class="card accent"><h4>Scorecard · rate each 1–5</h4><ul>${A.traits.map(x => `<li><b style="color:var(--bone)">${x}</b></li>`).join("")}</ul>
        <p class="muted" style="margin-top:12px;font-size:13.5px">Hire at an average of 4+ with no score below 3. Anything else is a "no" that only feels like a "maybe".</p></div>
      <div class="card"><h4>Work sample</h4><p>${esc(A.caseStudy)}</p><p class="muted" style="margin-top:10px;font-size:13.5px">Always pay for take-homes longer than 2 hours. The best candidates notice.</p></div>
    </div>
    <h4 style="margin:30px 0 12px">Questions that separate the real thing</h4>
    <div class="grid2">${[...A.interview, ...ARCHETYPES[r.second].interview.slice(0, 2)].map((q, i) => `<div class="card"><span class="eyebrow">${i < 4 ? A.short : ARCHETYPES[r.second].short}</span><p style="margin-top:8px;color:var(--bone);font-size:16px">${esc(q)}</p></div>`).join("")}</div>
    <h4 style="margin:30px 0 12px">The loop</h4>
    <div class="grid3"><div class="card"><h4>1 · Screen (30 min)</h4><p>Motivation, the career story, and a values check. ${S.mode === "recruiter" ? "You run this." : "A trusted advisor or recruiter can run this."}</p></div>
      <div class="card"><h4>2 · Deep dive (90 min)</h4><p>Two of the questions above plus the work sample, debriefed live.</p></div>
      <div class="card"><h4>3 · Day with the principal</h4><p>A half day shadowing real meetings. Watch how they read the room and what they write down.</p></div></div>`;
  }
  if (t === "plan") {
    const P = {
      30: ["Meet every key stakeholder 1:1 and map who matters", `Audit ${r.top === "private" ? "the household, staff and advisors" : r.top === "portfolio" ? "every company's KPIs, risks and asks" : r.top === "consigliere" ? "the top-100 relationships and their status" : "how decisions, meetings and follow-ups really work"}`, "Agree on decision rights in writing", "Ship one visible quick win"],
      60: [A.resp[0], A.resp[1], "Install the weekly principal sync and a shared priorities doc", r.at.ai ? "Automate the three most repetitive workflows with AI" : "Build the core templates and systems"],
      90: [A.outcomes[0], "Run the rhythm without the principal pushing it", "Present a 6-month plan: what to own next and what to hand off", "First formal feedback, given in both directions"]
    };
    return `<div class="plan">${[30, 60, 90].map(d => `<div class="card"><h3>${d}</h3><h4>${d === 30 ? "Listen & map" : d === 60 ? "Own & install" : "Run & prove"}</h4><ul>${P[d].map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}</div>
      <div class="card" style="margin-top:18px"><h4>Decision rights to agree on day one</h4><ul>
      ${["Calendar: who gets time, and what gets declined", "Spending they can approve without asking (set a dollar threshold)", "Which meetings they attend as the principal's proxy", "What they can say externally, and to whom", "When to escalate: the 3 things the principal always wants to hear first"].slice(0, r.at.rights >= 3 ? 5 : 3).map(x => `<li>${x}</li>`).join("")}</ul></div>`;
  }
  if (t === "sourcing") {
    const bool = booleanString(r);
    const feeders = {
      exec: ["Senior EAs to public-company CEOs", "Executive business partners at top tech companies", "EAs to UHNW principals and family offices"],
      operator: ["BizOps and strategy-and-operations leads at growth-stage startups", "Ex-consultants (MBB) 2–4 years out", "Prior chiefs of staff at Series B–D companies"],
      strategist: ["Ex-MBB engagement managers", "Corp dev and strategy leads", "Investors (VC/PE associates and VPs) who want to operate"],
      builder: ["Early employees (#1–#15) at venture-backed startups", "Ex-founders", "Generalist operators from high-growth teams"],
      portfolio: ["VC and PE platform and portfolio-operations teams", "Holdco and search-fund operators", "Chiefs of staff to serial founders"],
      private: ["Family-office operations leads", "Estate managers at UHNW households", "Luxury hospitality GMs (hotels, private aviation, yachts)"],
      consigliere: ["BD and partnerships leads at venture-backed companies", "Investor-relations and platform leads at funds", "Ex-founders with deep networks in the principal's world"]
    };
    return `<div class="grid2">
      <div class="card accent"><h4>LinkedIn / Recruiter boolean</h4><p class="mono" style="font-size:13.5px;color:var(--bone);word-break:break-word">${esc(bool)}</p>
        <div class="channel-row" style="margin:14px 0 0"><button class="btn btn-primary btn-sm" data-action="copy-text" data-text="${esc(bool)}">Copy</button>
        <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(bool)}">Run on LinkedIn ↗</a></div></div>
      <div class="card"><h4>Where this person works today</h4><ul>${[...feeders[r.top], ...feeders[r.second].slice(0, 1)].map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
    </div>
    <div class="card" style="margin-top:18px"><h4>Candidate outreach (personalize line one)</h4>
      <div class="copybox" style="border:0"><textarea id="cand-msg" style="min-height:180px;padding:0">Hi [first name], [one specific line about their work].

${S.mode === "recruiter" || S.mode === "searchview" ? `I'm leading a search for ${S.intake.principal || "a principal I know well"}` : "I'm hiring"}: a ${titleFor(r)} seat that's closer to ${ARCHETYPES[r.top].tagline.toLowerCase().replace(/\.$/, "")}. Base is ${k$(r.comp.p25)}–${k$(r.comp.p75)}.

Your background in [x] is exactly the shape of it. Open to 20 minutes this week?${settings().name ? "\n\n" + settings().name : ""}</textarea></div>
      <button class="btn btn-ghost btn-sm" data-action="copy-el" data-el="cand-msg">Copy</button></div>`;
  }
  if (t === "ai") {
    const st = settings();
    return `${st.key ? "" : `<div class="banner">✦ <span>The AI tools use your own Anthropic API key, stored only in this browser. Add it once in <b>Settings</b>.</span><span style="flex:1"></span><button class="btn btn-primary btn-sm" data-open="settings">Add key</button></div>`}
    <div class="grid2" style="margin-top:18px">
      <div class="card"><h4>Live market pulse · web search</h4><p>Claude searches the web right now for comp on this exact seat in ${esc(c.metro.name)}, then checks it against the model, with sources.</p>
        <button class="btn btn-primary btn-sm" style="margin-top:14px" data-action="ai" data-job="pulse">Run live pulse</button><div class="ai-out" id="ai-pulse"></div></div>
      <div class="card"><h4>Rewrite the job description in ${you("my", "the principal's")} voice</h4>
        <div class="field"><textarea id="voice" placeholder="Optional: paste a few paragraphs ${you("you've", "they've")} written (an email, a post) so the job description sounds like ${you("you", "them")}."></textarea></div>
        <button class="btn btn-primary btn-sm" style="margin-top:12px" data-action="ai" data-job="jd">Rewrite job description</button><div class="ai-out" id="ai-jd"></div>
        <button class="btn btn-ghost btn-sm" id="use-jd" style="margin-top:10px;display:none" data-action="use-ai-jd">Use this version</button></div>
      <div class="card"><h4>Stress-test the seat</h4><p>A blunt, first-principles critique of the blueprint: what's wrong with this hire, what will make it fail, and what to change before posting.</p>
        <button class="btn btn-primary btn-sm" style="margin-top:14px" data-action="ai" data-job="stress">Stress-test it</button><div class="ai-out" id="ai-stress"></div></div>
      <div class="card"><h4>Ask the advisor</h4><div class="field"><textarea id="ask" placeholder="e.g. Should I hire this as fractional first, then convert? How do I structure a deal-share for a consigliere?"></textarea></div>
        <button class="btn btn-primary btn-sm" style="margin-top:12px" data-action="ai" data-job="ask">Ask</button><div class="ai-out" id="ai-ask"></div></div>
    </div>`;
  }
  return "";
}
function afterResult() {
  const ta = $("#jd-text"); if (ta) { const fit = () => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 8 + "px"; }; fit(); ta.addEventListener("input", () => { S.jdOverride = ta.value; persist(); fit(); }); }
}

/* ---------- AI ---------- */
function context(r) {
  const c = r.comp, I = S.intake;
  return `Chief of Staff blueprint
- Principal: ${I.principal || "n/a"} | Company: ${I.company || "n/a"} | About: ${I.about || "n/a"}
- Setting: ${MARKET.settingName[r.at.setting]}, stage ${r.at.stage}, market ${c.metro.name}, presence ${r.at.presence}, shape ${r.at.shape}
- Primary archetype: ${ARCHETYPES[r.top].name} (${r.confidence}% match); secondary: ${ARCHETYPES[r.second].name}
- Level: L${r.level} ${MARKET.levelName[r.level]}; decision rights ${r.at.rights}/5; team ${r.at.team}; AI requirement ${r.at.ai}/2; personal-life integration ${r.at.personal}/2
- Model comp: base P25 ${c.p25}, P50 ${c.p50}, P75 ${c.p75}; bonus ${c.bonus[0]}-${c.bonus[1]}%; fractional ${c.frac.lo}-${c.frac.hi}/mo; stated budget ${r.at.budget || "n/a"}
- Readiness ${r.readiness.total}/100; flags: ${r.flags.map(f => f.h).join(" | ") || "none"}
- Answers: ${JSON.stringify(S.answers)}
- In their own words: ${ownWords().map(([q, t]) => q + " " + t).join(" | ") || "none"}`;
}
async function claude(prompt, { system, search = false, max = 1800 } = {}) {
  const st = settings(); if (!st.key) throw new Error("NOKEY");
  const body = { model: st.model || "claude-sonnet-5-5", max_tokens: max, system, messages: [{ role: "user", content: prompt }] };
  if (search) body.tools = [{ type: "web_search_20250305", name: "web_search", max_uses: 5 }];
  const res = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "content-type": "application/json", "x-api-key": st.key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j?.error?.message || "HTTP " + res.status);
  return (j.content || []).filter(b => b.type === "text").map(b => b.text).join("").trim();
}
const SYS = "You are a world-class executive search partner who has placed hundreds of Chiefs of Staff with founders, executives, portfolio principals and family offices. Be direct, specific and quantified. No filler, no hedging, plain language. Use short paragraphs and simple dashes for lists. Never use markdown headers or bold.";
async function runAI(job) {
  const r = S._r || compute(S.answers), out = $("#ai-" + job);
  if (!settings().key) { openSettings(); return; }
  out.innerHTML = `<span class="spinner"></span> Thinking${job === "pulse" ? " and searching the web" : ""}…`;
  const ctx = context(r);
  try {
    let txt;
    if (job === "pulse") txt = await claude(`${ctx}\n\nSearch the web for the most current (last 12 months) compensation data for this exact Chief of Staff seat: archetype, setting, level and market. Report: 1) a live base range with the specific sources and dates; 2) whether the model's P25–P75 is high, low or right, and by how much; 3) bonus and equity norms for this setting; 4) one negotiation insight. Under 250 words. End with a "Sources:" list of URLs.`, { system: SYS, search: true, max: 2200 });
    if (job === "jd") { const v = $("#voice").value.trim(); txt = await claude(`${ctx}\n\nCurrent job description:\n${S.jdOverride || buildJD(r)}\n\n${v ? `Voice sample from the principal:\n"""${v}"""\n\nRewrite the job description so it sounds like this person wrote it.` : "Rewrite the job description so it's sharper, more human and more magnetic to elite candidates."} Keep every factual detail (comp, location, scope). Keep the same section order with plain-text section labels in caps. Cut every cliché. Output only the job description.`, { system: SYS, max: 2500 }); $("#use-jd").style.display = "inline-flex"; }
    if (job === "stress") txt = await claude(`${ctx}\n\nStress-test this hire from first principles. 1) The single most likely reason this hire fails within 6 months. 2) Where the principal's stated wants contradict their answers. 3) What the principal must change before posting. 4) The one question to ask the principal that will expose the truth. Be blunt. Under 300 words.`, { system: SYS });
    if (job === "ask") { const q = $("#ask").value.trim(); if (!q) { out.textContent = "Type a question first."; return; } txt = await claude(`${ctx}\n\nQuestion: ${q}`, { system: SYS }); }
    out.textContent = txt || "(no response)";
  } catch (e) {
    out.textContent = e.message === "NOKEY" ? "Add your API key in Settings." : `Couldn't reach Claude: ${e.message}. Check your key and model in Settings.`;
  }
}

/* ---------- desk ---------- */
const searches = () => store.get("searches", []);
const saveSearches = (a) => store.set("searches", a);
function deskView() {
  const all = searches(), st = settings();
  const inflight = all.reduce((n, s) => n + s.candidates.filter(c => c.stage < 5).length, 0);
  const placed = all.filter(s => s.candidates.some(c => c.stage === 5)).length;
  const proj = all.reduce((n, s) => { const r = compute(s.answers, s.other); return n + r.comp.p50 * (s.fee ?? st.fee) / 100; }, 0);
  return `<div class="desk-head"><div><p class="eyebrow">Recruiter Desk${st.firm ? " · " + esc(st.firm) : ""}</p><h1 class="display" style="margin-top:14px">Every seat, <em>in flight.</em></h1></div>
    <div class="hero-ctas"><button class="btn btn-primary" data-action="new-search">New search <span class="arrow">→</span></button><button class="btn btn-ghost" data-action="invite">Send intake link</button></div></div>
  <div class="kpis"><div class="kpi"><b>${all.length}</b><span>Active searches</span></div><div class="kpi"><b>${inflight}</b><span>Candidates in flight</span></div><div class="kpi"><b>${placed}</b><span>Placed</span></div><div class="kpi"><b>${k$(proj)}</b><span>Projected fees at ${st.fee}%</span></div></div>
  ${all.length ? `<div class="searches">${all.map(s => { const r = compute(s.answers, s.other); const cs = s.candidates; const best = cs.length ? Math.max(...cs.map(fitOf)) : null; return `<button class="search-card" data-action="open-search" data-id="${s.id}"><span class="eyebrow">${ARCHETYPES[r.top].name}</span><h3>${esc(s.client)}</h3><div class="meta"><span class="chip">${k$(r.comp.p25)}–${k$(r.comp.p75)}</span><span class="chip">${cs.length} candidates</span>${best != null ? `<span class="chip">Top fit ${best}%</span>` : ""}</div><span class="muted" style="font-size:13px">Opened ${new Date(s.created).toLocaleDateString()} · fee ≈ ${k$(r.comp.p50 * (s.fee ?? st.fee) / 100)}</span></button>`; }).join("")}</div>`
    : `<div class="empty"><h3 class="display">No searches yet.</h3><p>Run a blueprint with a client, or send them an intake link and let them do it themselves.</p></div>`}
  <div class="channel-row" style="margin-top:24px"><button class="btn btn-ghost btn-sm" data-action="export">Export desk (.json)</button><label class="btn btn-ghost btn-sm" style="cursor:pointer">Import<input type="file" accept=".json" id="import" hidden></label></div>
  ${footer()}`;
}
const fitOf = (c) => { const v = Object.values(c.scores || {}).filter(Boolean); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length / 5 * 100) : 0; };
function searchView() {
  const s = searches().find(x => x.id === S.searchId); if (!s) return deskView();
  const r = compute(s.answers, s.other), st = settings(), fee = s.fee ?? st.fee;
  const cols = RECRUIT_STAGES.map((name, i) => { const cs = s.candidates.filter(c => c.stage === i); return `<div class="col"><h5>${name}<span>${cs.length}</span></h5>${cs.map(c => `<div class="cand" data-action="edit-cand" data-cid="${c.id}"><b>${esc(c.name)}</b><span class="muted" style="font-size:12.5px">${esc(c.role || "")}</span><div class="fit">Fit ${fitOf(c)}%</div><div class="mv"><button data-action="move" data-cid="${c.id}" data-d="-1" ${i === 0 ? "hidden" : ""}>←</button><button data-action="move" data-cid="${c.id}" data-d="1" ${i === 5 ? "hidden" : ""}>→</button></div></div>`).join("")}</div>`; }).join("");
  return `<div class="desk-head"><div><p class="eyebrow"><a href="#" data-go="desk" style="color:inherit">Recruiter Desk</a> / Search</p><h1 class="display" style="margin-top:14px">${esc(s.client)}</h1>
      <div class="match"><span class="chip">${ARCHETYPES[r.top].name}</span><span class="chip">${k$(r.comp.p25)}–${k$(r.comp.p75)}</span><span class="chip">Readiness ${r.readiness.total}</span><span class="chip">Fee ${fee}% ≈ ${k$(r.comp.p50 * fee / 100)}</span></div></div>
    <div class="hero-ctas"><button class="btn btn-primary" data-action="add-cand">Add candidate</button><button class="btn btn-ghost" data-action="open-blueprint" data-id="${s.id}">Open blueprint</button><button class="btn btn-ghost btn-sm" data-action="search-settings" data-id="${s.id}">⋯</button></div></div>
  <div class="board">${cols}</div>
  ${s.candidates.length ? "" : `<div class="empty" style="margin-top:16px"><p>Add your first candidate. They'll be scored on the five traits that matter for <b>${ARCHETYPES[r.top].name}</b>: ${ARCHETYPES[r.top].traits.join(", ")}.</p></div>`}
  ${footer()}`;
}
function candModal(cid) {
  const s = searches().find(x => x.id === S.searchId), r = compute(s.answers, s.other), A = ARCHETYPES[r.top];
  const c = s.candidates.find(x => x.id === cid) || { id: uid(), name: "", role: "", url: "", notes: "", ask: "", stage: 0, scores: {} };
  modal(`<button class="x" data-action="close">✕</button><h3>${c.name ? esc(c.name) : "New candidate"}</h3><p class="muted" style="margin-bottom:18px">Scored against ${A.name}</p>
    <div class="form" id="cand-form" data-cid="${c.id}">
      <div class="row2"><div class="field"><label>Name</label><input name="name" value="${esc(c.name)}"></div><div class="field"><label>Current role</label><input name="role" value="${esc(c.role)}"></div></div>
      <div class="row2"><div class="field"><label>LinkedIn URL</label><input name="url" value="${esc(c.url)}"></div><div class="field"><label>Comp ask</label><input name="ask" value="${esc(c.ask)}" placeholder="$"></div></div>
      <div class="field"><label>Stage</label><select name="stage">${RECRUIT_STAGES.map((n, i) => `<option value="${i}" ${c.stage === i ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      <div class="field"><label>Scorecard</label><div class="scores">${A.traits.map(t => `<div class="score-row"><span>${t}</span><div class="dots" data-trait="${esc(t)}">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${(c.scores || {})[t] === n ? "on" : ""}" data-action="score" data-n="${n}">${n}</button>`).join("")}</div></div>`).join("")}</div></div>
      <div class="field"><label>Notes</label><textarea name="notes">${esc(c.notes)}</textarea></div>
      <div class="q-nav">${c.name ? `<button class="btn btn-ghost btn-sm" data-action="del-cand" style="color:var(--ember)">Remove</button>` : ""}${c.url ? `<a class="btn btn-ghost btn-sm" href="${esc(c.url)}" target="_blank" rel="noopener">LinkedIn ↗</a>` : ""}<span class="spacer"></span><button class="btn btn-primary btn-sm" data-action="save-cand">Save</button></div>
    </div>`);
  $("#cand-form")._scores = { ...(c.scores || {}) };
}

/* ---------- modal + settings ---------- */
function modal(html) { const m = $("#modal"); m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; setTimeout(() => m.querySelector("input,textarea,button")?.focus(), 50); }
function openLogin() {
  modal(`<button class="x" data-action="close" aria-label="Close">✕</button><h3>Recruiter sign-in</h3><p class="muted" style="margin-bottom:18px">This part of the site is private.</p>
  <form class="form" id="login-form" autocomplete="on"><input type="text" name="username" value="recruiter" autocomplete="username" hidden>
    <div class="field"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" required></div>
    <p id="login-err" role="alert" style="color:var(--warn);font-weight:700;min-height:1.5em"></p>
    <div class="q-nav" style="margin-top:4px"><span class="spacer"></span><button class="btn btn-primary" type="submit">Sign in</button></div></form>`);
  setTimeout(() => $("#pw")?.focus(), 80);
}
function closeModal() { $("#modal").hidden = true; $("#modal").innerHTML = ""; }
function openSettings() {
  const st = settings();
  modal(`<button class="x" data-action="close">✕</button><h3>Settings</h3><p class="muted" style="margin-bottom:18px">Stored only in this browser.</p>
  <div class="form" id="settings-form">
    <div class="row2"><div class="field"><label>Your name</label><input name="name" value="${esc(st.name)}" placeholder="Used to sign outreach"></div><div class="field rec-only"><label>Firm</label><input name="firm" value="${esc(st.firm)}"></div></div>
    <div class="row2"><div class="field"><label>Your email</label><input name="email" value="${esc(st.email)}" placeholder="Where invited blueprints come back"></div><div class="field rec-only"><label>Default placement fee %</label><input name="fee" type="number" min="0" max="50" value="${st.fee}"></div></div>
    <div class="field"><label>Anthropic API key (for AI Studio)</label><input name="key" type="password" value="${esc(st.key)}" placeholder="sk-ant-…" autocomplete="off"></div>
    <div class="field"><label>Model</label><input name="model" value="${esc(st.model || "claude-sonnet-5-5")}"></div>
    <p class="muted" style="font-size:13px">Your key goes from this browser straight to Anthropic's API. It's never sent anywhere else. Use a key with a spend limit.</p>
    <div class="q-nav"><span class="spacer"></span><button class="btn btn-primary btn-sm" data-action="save-settings">Save</button></div></div>`);
}
function formData(el) { const o = {}; el.querySelectorAll("input[name],textarea[name],select[name]").forEach(i => o[i.name] = i.value); return o; }

/* ---------- keep a copy (text it to yourself) ---------- */
function smsLink() { return `sms:?&body=${encodeURIComponent("My Chief of Staff blueprint: " + shareURL())}`; }
function keepCard() {
  if (S.mode === "recruiter" || S.mode === "searchview") return "";
  return `<section class="card keep" id="keep">
    <h4>Keep a copy</h4>
    <p>Send this blueprint to your phone so you can come back to it any time.</p>
    <div class="keep-row">
      <a class="btn btn-primary btn-sm" href="${smsLink()}" data-action="text-copy">Text it to me</a>
      <button class="btn btn-ghost btn-sm" data-action="share">Copy the link</button>
    </div>
    <p class="keep-alt">"Text it to me" opens your messages app with a private link to your blueprint. Send it to yourself.</p>
  </section>`;
}

/* ---------- persistence & share ---------- */
function persist() {
  if (S.mode === "searchview" && S.searchId) { const all = searches(), s = all.find(x => x.id === S.searchId); if (s) { s.jd = S.jdOverride; saveSearches(all); } return; }
  /* Blueprints are not saved on the device, so every visit starts fresh. Share links (#r=...) carry a finished blueprint. */
}
/* Short share links: each answer is stored as its option number, and text fields only when filled in.
   Old #r= links still open. */
const SHARE_MODES = { self: "s", recruiter: "r", searchview: "r", invited: "i" };
const SHARE_FIELDS = { principal: "n", company: "c", title: "t", about: "d", extra: "x", apply: "y" };
function shareURL() {
  const a = QUESTIONS.map(q => [].concat(S.answers[q.id] || []).map(k => q.options.findIndex(o => o.k === k)).filter(i => i >= 0).map(i => i.toString(36)).join("")).join(".").replace(/\.+$/, "");
  const p = new URLSearchParams();
  p.set("b", (SHARE_MODES[S.mode] || "s") + a);
  QUESTIONS.forEach((q, i) => { const t = ((S.other || {})[q.id] || "").trim(); if (t) p.set("o" + i.toString(36), t); });
  Object.entries(SHARE_FIELDS).forEach(([k, c]) => { const v = ((S.intake || {})[k] || "").trim(); if (v) p.set(c, v); });
  if (S.jdOverride) p.set("j", S.jdOverride);
  return location.origin + location.pathname + "#" + p.toString();
}
function readShare(hash) {
  const p = new URLSearchParams(hash.replace(/^#/, "")), b = p.get("b");
  if (!b) return null;
  const modes = { s: "self", r: "recruiter", i: "invited" }, parts = b.slice(1).split(".");
  const answers = {}, other = {}, intake = {};
  QUESTIONS.forEach((q, i) => {
    const keys = [...(parts[i] || "")].map(ch => (q.options[parseInt(ch, 36)] || {}).k).filter(Boolean);
    if (keys.length) answers[q.id] = keys;
    const t = p.get("o" + i.toString(36)); if (t) other[q.id] = t;
  });
  Object.entries(SHARE_FIELDS).forEach(([k, c]) => { const v = p.get(c); if (v) intake[k] = v; });
  return { a: answers, o: other, i: intake, m: modes[b[0]] || "self", j: p.get("j") || null };
}

/* ---------- flow actions ---------- */
function start(mode, keep) { S.mode = mode; S.qi = 0; if (!keep) { S.answers = {}; S.other = {}; S.intake = {}; S.jdOverride = null; } S.tab = "diagnosis"; S.shared = false; setView("quiz"); }
function pick(k) {
  const q = QUESTIONS[S.qi];
  const cur = [].concat(S.answers[q.id] || []);
  const i = cur.indexOf(k);
  if (i >= 0) cur.splice(i, 1); else { if (q.multi && cur.length >= q.multi) cur.shift(); cur.push(k); }
  S.answers[q.id] = cur; persist();
  document.querySelectorAll(".opt").forEach(b => { const on = cur.includes(b.dataset.k); b.classList.toggle("sel", on); b.setAttribute("aria-checked", on); });
  refreshQuiz();
}
function answeredNow() { const q = QUESTIONS[S.qi]; return [].concat(S.answers[q.id] || []).length > 0 || ((S.other || {})[q.id] || "").trim().length > 0; }
function refreshQuiz() {
  const nb = $("#next-btn"); if (nb) { const ok = answeredNow(); nb.disabled = !ok; nb.style.opacity = ok ? "" : ".4"; }
  const sp = $(".signal"); if (sp) sp.outerHTML = signalPanel();
}
function next() { if (S.view === "quiz" && !answeredNow()) return; if (S.qi < QUESTIONS.length - 1) { S.qi++; render(); } else setView("intake"); }
function back() { if (S.view === "intake") { S.qi = QUESTIONS.length - 1; setView("quiz"); return; } if (S.qi > 0) { S.qi--; render(); } }
function finish(skip) {
  if (!skip) S.intake = { ...S.intake, ...formData($("#intake")) }; else S.intake.title = S.intake.title || "";
  S.tab = "diagnosis"; persist();
  if (S.mode === "recruiter") {
    const all = searches();
    if (S.searchId) { const s = all.find(x => x.id === S.searchId); if (s) { s.answers = S.answers; s.other = S.other; s.intake = S.intake; } }
    else { const id = uid(); all.unshift({ id, client: S.intake.principal || S.intake.company || S._pendingClient || "New client", created: Date.now(), answers: S.answers, other: S.other, intake: S.intake, candidates: [], fee: settings().fee }); S.searchId = id; }
    saveSearches(all); toast("Saved to your Recruiter Desk");
  }
  setView("result");
}

/* ---------- events ---------- */
document.addEventListener("click", async (e) => {
  const go = e.target.closest("[data-go]"); if (go) { e.preventDefault(); if (go.dataset.go === "home") { S.searchId = null; history.replaceState(null, "", location.pathname + location.search); } setView(go.dataset.go); return; }
  if (e.target.closest("[data-open='settings']")) { openSettings(); return; }
  if (e.target.id === "modal") { closeModal(); return; }
  const b = e.target.closest("[data-action]"); if (!b) return;
  const a = b.dataset.action;
  const r = S._r;
  switch (a) {
    case "start": S.searchId = null; start(S.invite ? "invited" : b.dataset.mode); break;
    case "pick": pick(b.dataset.k); break;
    case "next": next(); break;
    case "back": back(); break;
    case "finish": finish(!!b.dataset.skip); break;
    case "tab": S.tab = b.dataset.tab; $("#panel").innerHTML = panel(compute(S.answers)); $("#panel").className = "panel"; void $("#panel").offsetWidth; document.querySelectorAll(".tab").forEach(t => t.classList.toggle("on", t.dataset.tab === S.tab)); afterResult(); break;
    case "channel": S.channel = b.dataset.ch; $("#panel").innerHTML = panel(compute(S.answers)); break;
    case "copy-jd": copy($("#jd-text").value); break;
    case "dl-jd": download(`${(titleFor(r) + " " + (S.intake.company || "")).trim().replace(/\W+/g, "-")}.md`, $("#jd-text").value); break;
    case "reset-jd": S.jdOverride = null; persist(); $("#panel").innerHTML = panel(compute(S.answers)); afterResult(); break;
    case "copy-ch": copy($("#ch-text").value); break;
    case "copy-text": copy(b.dataset.text); break;
    case "copy-el": copy($("#" + b.dataset.el).value); break;
    case "mailto": { const t = $("#ch-text").value; const m = t.match(/^Subject: (.*)\n+/); const subj = m ? m[1] : `${titleFor(r)} blueprint`; const body = m ? t.slice(m[0].length) : t; location.href = `mailto:?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`; break; }
    case "share": copy(shareURL()); break;
    case "text-copy": e.preventDefault(); location.href = smsLink(); break;
    case "print": window.print(); break;
    case "retake": start(S.mode === "searchview" ? "recruiter" : S.mode, false); break;
    case "save-search": {
      if (!isRec()) { openLogin(); break; }
      const all = searches(); const id = uid();
      all.unshift({ id, client: S.intake.principal || S.intake.company || "New client", created: Date.now(), answers: S.answers, other: S.other, intake: S.intake, candidates: [], fee: settings().fee });
      saveSearches(all); S.searchId = id; toast("Added to Recruiter Desk"); render(); break;
    }
    case "send-invite-back": {
      const inv = S.invite || {}; const to = inv.reply || "";
      const body = `Hi ${(inv.by || "").split(" ")[0] || "there"},\n\nHere's my Chief of Staff blueprint: ${ARCHETYPES[r.top].name}, ${k$(r.comp.p25)}–${k$(r.comp.p75)} base.\n\nFull blueprint: ${shareURL()}\n\n${S.intake.principal || ""}`;
      location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent("My Chief of Staff blueprint")}&body=${encodeURIComponent(body)}`; break;
    }
    case "login": openLogin(); break;
    case "logout": store.set("auth", null); S.searchId = null; toast("Signed out"); setView("home"); break;
    case "new-search": if (!isRec()) { openLogin(); break; } modal(`<button class="x" data-action="close">✕</button><h3>New search</h3><p class="muted" style="margin-bottom:18px">You'll run the blueprint on your client's behalf. It works best live, on a call with them.</p><div class="form"><div class="field"><label>Client / principal</label><input id="ns-client" placeholder="e.g. Randall M."></div><div class="q-nav"><span class="spacer"></span><button class="btn btn-primary btn-sm" data-action="ns-go">Start intake →</button></div></div>`); break;
    case "ns-go": { const v = $("#ns-client").value.trim(); closeModal(); S.searchId = null; S._pendingClient = v; start("recruiter"); S.intake = { principal: v }; break; }
    case "invite": {
      if (!isRec()) { openLogin(); break; }
      const st = settings();
      modal(`<button class="x" data-action="close">✕</button><h3>Send an intake link</h3><p class="muted" style="margin-bottom:18px">Your client takes the blueprint on their own. At the end, they send the results straight back to you.</p>
      <div class="form"><div class="field"><label>Client name</label><input id="inv-for" placeholder="e.g. Tenzin"></div>
      ${st.name && st.email ? "" : `<p class="muted" style="font-size:13px">Tip: add your name and email in Settings so the link says who it's from and where to reply.</p>`}
      <div class="q-nav"><span class="spacer"></span><button class="btn btn-primary btn-sm" data-action="inv-make">Create link</button></div><div id="inv-out"></div></div>`); break;
    }
    case "inv-make": {
      const st = settings(), f = $("#inv-for").value.trim();
      const u = `${location.origin}${location.pathname}?invite=1&by=${encodeURIComponent(st.name || "")}&reply=${encodeURIComponent(st.email || "")}&for=${encodeURIComponent(f)}`;
      const note = `${f ? f.split(" ")[0] + ", b" : "B"}efore we start the search, take four minutes with this. It'll show exactly what kind of Chief of Staff you need and what the market pays, and it sends the results back to me.\n\n${u}`;
      $("#inv-out").innerHTML = `<div class="copybox" style="margin-top:14px"><textarea id="inv-note" style="min-height:150px">${esc(note)}</textarea><div class="actions"><button class="btn btn-primary btn-sm" data-action="copy-el" data-el="inv-note">Copy message</button><a class="btn btn-ghost btn-sm" href="sms:?&body=${encodeURIComponent(note)}">Text it</a><a class="btn btn-ghost btn-sm" href="mailto:?subject=${encodeURIComponent("Your Chief of Staff blueprint")}&body=${encodeURIComponent(note)}">Email it</a></div></div>`; break;
    }
    case "open-search": S.searchId = b.dataset.id; setView("search"); break;
    case "open-blueprint": { const s = searches().find(x => x.id === b.dataset.id); S.answers = s.answers; S.other = s.other || {}; S.intake = s.intake || {}; S.mode = "searchview"; S.jdOverride = s.jd || null; S.tab = "diagnosis"; setView("result"); break; }
    case "search-settings": {
      const s = searches().find(x => x.id === b.dataset.id);
      modal(`<button class="x" data-action="close">✕</button><h3>Search settings</h3><div class="form" style="margin-top:16px"><div class="field"><label>Client name</label><input id="ss-name" value="${esc(s.client)}"></div><div class="field"><label>Fee %</label><input id="ss-fee" type="number" value="${s.fee ?? settings().fee}"></div>
      <div class="q-nav"><button class="btn btn-ghost btn-sm" data-action="ss-rerun">Re-run intake</button><button class="btn btn-ghost btn-sm" data-action="ss-del" style="color:var(--ember)">Delete search</button><span class="spacer"></span><button class="btn btn-primary btn-sm" data-action="ss-save">Save</button></div></div>`); break;
    }
    case "ss-save": { const all = searches(), s = all.find(x => x.id === S.searchId); s.client = $("#ss-name").value; s.fee = +$("#ss-fee").value; saveSearches(all); closeModal(); render(); break; }
    case "ss-del": { if (!confirmDel(b)) break; saveSearches(searches().filter(x => x.id !== S.searchId)); closeModal(); S.searchId = null; setView("desk"); break; }
    case "ss-rerun": { const s = searches().find(x => x.id === S.searchId); closeModal(); S.answers = { ...s.answers }; S.other = { ...(s.other || {}) }; S.intake = { ...(s.intake || {}) }; S.mode = "recruiter"; S.qi = 0; S.tab = "diagnosis"; setView("quiz"); break; }
    case "add-cand": candModal(null); break;
    case "edit-cand": if (!e.target.closest("[data-action='move']")) candModal(b.dataset.cid); break;
    case "move": { e.stopPropagation(); const all = searches(), s = all.find(x => x.id === S.searchId), c = s.candidates.find(x => x.id === b.dataset.cid); c.stage = Math.max(0, Math.min(5, c.stage + +b.dataset.d)); saveSearches(all); render(); if (c.stage === 5) toast(`🎉 ${c.name} placed`); break; }
    case "score": { const row = b.closest(".dots"); const f = $("#cand-form"); f._scores[row.dataset.trait] = +b.dataset.n; row.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); break; }
    case "save-cand": {
      const f = $("#cand-form"), d = formData(f); if (!d.name.trim()) { toast("Add a name"); break; }
      const all = searches(), s = all.find(x => x.id === S.searchId); const cid = f.dataset.cid;
      const obj = { id: cid, name: d.name, role: d.role, url: d.url, ask: d.ask, notes: d.notes, stage: +d.stage, scores: f._scores };
      const i = s.candidates.findIndex(x => x.id === cid); if (i >= 0) s.candidates[i] = obj; else s.candidates.push(obj);
      saveSearches(all); closeModal(); render(); break;
    }
    case "del-cand": { if (!confirmDel(b)) break; const f = $("#cand-form"); const all = searches(), s = all.find(x => x.id === S.searchId); s.candidates = s.candidates.filter(x => x.id !== f.dataset.cid); saveSearches(all); closeModal(); render(); break; }
    case "export": download(`second-seat-desk-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ searches: searches() }, null, 2), "application/json"); break;
    case "save-settings": { const d = formData($("#settings-form")); d.fee = +d.fee || 25; store.set("settings", d); closeModal(); toast("Saved"); render(); break; }
    case "close": closeModal(); break;
    case "ai": runAI(b.dataset.job); break;
    case "use-ai-jd": { S.jdOverride = $("#ai-jd").textContent; persist(); if (S.searchId) { const all = searches(), s = all.find(x => x.id === S.searchId); if (s) { s.jd = S.jdOverride; saveSearches(all); } } toast("Job description updated"); break; }
  }
});
function confirmDel(b) { if (b.dataset.armed) return true; b.dataset.armed = "1"; b.textContent = "Tap again to confirm"; return false; }
document.addEventListener("input", (e) => {
  if (e.target.id !== "other-input") return;
  const q = QUESTIONS[S.qi]; S.other = S.other || {}; S.other[q.id] = e.target.value;
  e.target.closest(".other").classList.toggle("filled", !!e.target.value.trim());
  persist(); clearTimeout(S._ot); S._ot = setTimeout(refreshQuiz, 250);
  const nb = $("#next-btn"); if (nb) { const ok = answeredNow(); nb.disabled = !ok; nb.style.opacity = ok ? "" : ".4"; }
});
document.addEventListener("submit", async (e) => {
  if (e.target.id !== "login-form") return;
  e.preventDefault();
  const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true; btn.textContent = "Checking…";
  const h = await pwHash($("#pw").value);
  if (h === AUTH.hash) { store.set("auth", { h, exp: Date.now() + 30 * 864e5 }); closeModal(); toast("Signed in"); setView("desk"); }
  else { $("#login-err").textContent = "That password didn't match. Please try again."; btn.disabled = false; btn.textContent = "Sign in"; $("#pw").select(); }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "import") { const f = e.target.files[0]; if (!f) return; f.text().then(t => { try { const d = JSON.parse(t); const cur = searches(); const ids = new Set(cur.map(x => x.id)); saveSearches([...cur, ...(d.searches || []).filter(x => !ids.has(x.id))]); toast("Imported"); render(); } catch { toast("That file didn't parse"); } }); }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("#modal").hidden) { closeModal(); return; }
  if (S.view === "quiz" && e.target.id === "other-input" && e.key === "Enter") { e.preventDefault(); next(); return; }
  if (S.view !== "quiz" || !$("#modal").hidden || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
  const q = QUESTIONS[S.qi];
  const i = "abcdefghijkl".indexOf(e.key.toLowerCase());
  if (i >= 0 && i < q.options.length && !e.metaKey && !e.ctrlKey) { e.preventDefault(); pick(q.options[i].k); }
  else if (e.key === "Enter" && answeredNow()) { e.preventDefault(); next(); }
  else if (e.key === "ArrowLeft" || e.key === "Backspace") { e.preventDefault(); back(); }
});

/* ---------- boot ---------- */
(function boot() {
  const p = new URLSearchParams(location.search);
  if (p.get("invite")) S.invite = { by: p.get("by") || "", reply: p.get("reply") || "", for: p.get("for") || "" };
  const short = readShare(location.hash);
  if (short) { const d = short; S.answers = d.a; S.other = d.o; S.intake = d.i; S.mode = d.m; S.jdOverride = d.j; S.shared = true; S.tab = "diagnosis"; setView("result"); return; }
  const h = location.hash.match(/#r=([\w-]+)/);
  if (h) {
    try { const d = b64d(h[1]); S.answers = d.a || {}; S.other = d.o || {}; S.intake = d.i || {}; S.mode = d.m || "self"; S.jdOverride = d.j || null; S.shared = true; S.tab = "diagnosis"; setView("result"); return; } catch {}
  }
  try { localStorage.removeItem("ss.last"); } catch {}
  setView("home");
  if (location.hash === "#desk") setView("desk");
  window.addEventListener("hashchange", () => { if (location.hash === "#desk") setView("desk"); });
})();
})();
