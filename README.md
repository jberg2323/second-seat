# Second Seat: The Chief of Staff Blueprint

A diagnostic for founders, principals and executives. Seventeen questions tell you what kind of Chief of Staff you actually need, what the market pays for that seat, and where you're about to make an expensive mistake. You leave with a finished job description and a launch kit for every channel.

It also works as a **Recruiter Desk** for people who place chiefs of staff.

## What it does

**For principals**
- **Live signal.** Each answer pulls toward one of seven seats in real time: Executive Partner, Operator, Strategist, Founding CoS, Portfolio Conductor, Private Office Head, Consigliere.
- **Diagnosis.** Primary and secondary archetype, match %, a radar chart, what you need and what you don't, a hiring-readiness score (decision rights, delegation, autonomy, clarity), and reality-check flags. Examples: "you described an EA job with a CoS title", "zero decision rights", "budget is $X below market".
- **Compensation.** A P25/P50/P75/P90 base band built from a transparent multiplier model (archetype × level × setting × stage × metro × AI fluency). It also gives the bonus, equity or upside, fully loaded cost, the fractional alternative, the search fee and your budget gap. Every multiplier is shown, and every anchor links to a dated source.
- **Job description.** Generated from the archetype and editable inline. Copy it, download it as .md, or print to PDF.
- **Launch kit.** A LinkedIn post (opens prefilled), an Indeed listing (pay-transparent), an email to your network (opens in Mail), a text (opens in Messages or WhatsApp), and a Slack/CoS community post, plus a 10-day launch sequence.
- **Interview kit, first 90 days, and sourcing.** A scorecard, questions, a work sample, the interview loop, a 30/60/90 plan, day-one decision rights, a LinkedIn boolean string, and the backgrounds this person usually comes from.
- **AI Studio.** Bring your own Anthropic API key, stored only in your browser. You get:
  - a **live market pulse** that uses Claude with web search for current, sourced comp on this exact seat
  - a job description rewritten in your voice
  - a blunt stress-test of the hire
  - an open "ask the advisor" box

**For recruiters (Recruiter Desk)**
- Run the blueprint live with a client, or send an **intake link** (`?invite=1&by=…&reply=…&for=…`). The client takes it alone and emails you a share link at the end.
- Each search gets a six-stage board (Sourced → Placed). Candidates are scored 1–5 on the archetype's five traits, which gives a fit %.
- KPIs: active searches, candidates in flight, placements, and projected fees at your default %.
- A client memo channel, candidate outreach copy, and JSON export/import of the whole desk.

**Sticky by design.** Results are shareable by URL (`#r=…`). Your last blueprint is remembered. Nothing goes to a server.

## Data
Market anchors are as of Dec 2026. Sources: Recruiting from Scratch (median $185K, P25 $158K, P75 $213K across 297 postings), Founderpath, GoFractional (live, $175/hr average), Ask a Chief of Staff, Chief of Staff Association and Bloom Talent family-office postings, Fortune, Stealth Agents (search fees) and Carta. All links are in the app. Ranges are estimates, not offers. To recalibrate, edit `data.js`.

## Run it
Static files only, with no build step. Open `index.html` or serve the folder:

```
python3 -m http.server
```

Files: `index.html`, `styles.css`, `data.js` (archetypes, questions and the market model), `app.js` (engine, views, AI and desk).
