/* Second Seat — data layer: archetypes, questions, market model, sources.
   Every market number here is traceable to a source in SOURCES (as of Dec 2026). */

const DATA_AS_OF = "Dec 2026";

const ARCHETYPES = {
  exec: {
    name: "The Executive Partner",
    short: "Executive Partner",
    glyph: "◐",
    tagline: "An elite EA+ who guards your time like it's capital.",
    desc: "You don't need a strategist yet. You need someone who owns your calendar, inbox, briefs and follow-through so completely that you stop dropping balls. Calling this a Chief of Staff attracts the wrong people and costs more.",
    base: 135000,
    fracHours: 20,
    titles: ["Executive Partner to the CEO", "Executive Business Partner", "Chief of Staff (Executive Office)"],
    needs: ["Total ownership of calendar, inbox triage and travel", "A brief in your hands before every meeting", "Every commitment you make tracked and closed"],
    notNeed: "A strategist or project lead. That's a later hire, once your time is yours again.",
    resp: [
      "Own the calendar and inbox end to end, using decision rules we agree on together",
      "Prepare a one-page brief for every meaningful meeting: who, why, what we want, what to watch",
      "Track every commitment made in meetings and drive it to done",
      "Run travel, events and logistics for both work and personal life",
      "Guard access: decide who gets time, who gets redirected, and who gets a polite no",
      "Keep the office running on clean systems (AI assistants, shared docs, templates)"
    ],
    outcomes: ["The principal's inbox is under control every Friday", "Zero missed follow-ups from meetings", "Two or more hours a day of deep work returned to the principal"],
    quals: ["Five or more years supporting a C-level executive, founder or UHNW principal", "Discretion you can prove, with references who will vouch for it", "Calm, anticipatory, and three steps ahead of the calendar", "Fluent in Google Workspace or M365 and everyday AI assistants"],
    traits: ["Discretion", "Anticipation", "Systems", "Communication", "Composure"],
    interview: [
      "Walk me through how you'd triage 200 unread emails on your first Monday.",
      "Tell me about a time you said no on your executive's behalf. How did you decide?",
      "What does your system for tracking commitments look like? Show me.",
      "A board member and the principal's spouse both need the same hour. What happens?"
    ],
    caseStudy: "Here is a real (anonymized) week of calendar and 40 inbox subjects. Redesign the week and draft replies to five of them. Time limit: 60 minutes."
  },
  operator: {
    name: "The Operator",
    short: "Operator",
    glyph: "◧",
    tagline: "Runs the operating rhythm so the company works without you in the room.",
    desc: "Your problem isn't ideas, it's follow-through across the team. You need someone to build and run the cadence: the leadership meeting, goals, metrics and decisions that actually get closed. This is the classic path to COO.",
    base: 190000,
    fracHours: 16,
    titles: ["Chief of Staff to the CEO", "Chief of Staff, Operations", "Chief of Staff & Head of Business Operations"],
    needs: ["One operating cadence everyone actually follows", "Decisions closed and owned, not re-litigated", "A dashboard you trust without chasing anyone"],
    notNeed: "Another manager of managers. You need connective tissue between your leaders, not another layer.",
    resp: [
      "Design and run the operating rhythm: weekly leadership meeting, quarterly planning, goals and reviews",
      "Act as the principal's proxy in leadership meetings and close the loop on every decision",
      "Build and own the company dashboard: the 10 numbers that matter, refreshed without chasing",
      "Lead cross-functional initiatives that fall between teams",
      "Prepare board meetings and investor updates",
      "Spot bottlenecks early and fix the system, not just the symptom"
    ],
    outcomes: ["The leadership team runs on one cadence with written decisions", "Board prep takes days, not weeks", "Three or more cross-functional projects shipped that had been stuck"],
    quals: ["Experience in operations, consulting, strategy or a prior CoS seat", "Proven at leading through influence, not authority", "Comfortable with numbers: models, metrics and goal-setting", "Writes crisply and runs a meeting tightly"],
    traits: ["Execution", "Systems thinking", "Influence", "Analytical rigor", "Judgment"],
    interview: [
      "Describe an operating cadence you built from scratch. What broke first?",
      "Tell me about a decision you drove that a senior leader disagreed with.",
      "Which 10 metrics would you put on our dashboard in week two, and why?",
      "How do you know when to escalate something to me and when to handle it?"
    ],
    caseStudy: "Here are our last three leadership meeting notes and the current goals doc. Design the operating rhythm for next quarter and present it in 20 minutes."
  },
  strategist: {
    name: "The Strategist",
    short: "Strategist",
    glyph: "◭",
    tagline: "A second brain for the bets that decide the next five years.",
    desc: "The machine runs. What's missing is someone who can take the biggest, most ambiguous questions (new market, acquisition, pricing, the board narrative) and turn them into decisions. Think top-tier consultant with an owner's mindset.",
    base: 200000,
    fracHours: 12,
    titles: ["Chief of Staff to the CEO", "Chief of Staff & Head of Strategy", "Chief of Staff, Strategy & Special Projects"],
    needs: ["Hard, ambiguous questions turned into clear recommendations", "A board and investor story that sharpens every quarter", "Someone who thinks at your altitude"],
    notNeed: "An operator to run meetings. If your cadence is weak, fix that first or this hire turns into a slide factory.",
    resp: [
      "Lead the principal's top strategic projects: new markets, M&A, pricing, partnerships",
      "Own the narrative for the board and investors, plus the materials that carry it",
      "Turn messy data and opinions into clear decision memos",
      "Run annual and long-range planning with the leadership team",
      "Track competitors and the market, and say what it means for us",
      "Draft and sharpen the principal's most important writing"
    ],
    outcomes: ["Two or more strategic decisions made faster and better because of their work", "Board materials the principal is proud of", "A long-range plan the leadership team actually uses"],
    quals: ["Background in strategy consulting, investing, corp dev or a strategy seat", "Elite structured thinking and writing", "Business judgment: knows which analysis matters", "Executive presence with boards and investors"],
    traits: ["Structured thinking", "Synthesis", "Writing", "Business judgment", "Executive presence"],
    interview: [
      "Walk me through the hardest strategic question you've answered. What did you get wrong?",
      "Here's our P&L. What's the one question you'd want answered first?",
      "Show me a memo you wrote that changed a decision.",
      "When does more analysis make a decision worse?"
    ],
    caseStudy: "Pick one strategic question we're facing (we'll give you three). Deliver a two-page decision memo and defend it live for 30 minutes."
  },
  builder: {
    name: "The Founding Chief of Staff",
    short: "Founding CoS",
    glyph: "◩",
    tagline: "A second builder who does whatever the company needs this quarter.",
    desc: "Nothing is finished yet, and that's the point. You need a high-range generalist who stands up ops, hiring, finance basics and the first processes, then hands them off and moves to the next fire. Pay partly in equity, because they're betting with you.",
    base: 160000,
    fracHours: 20,
    titles: ["Founding Chief of Staff", "Chief of Staff, Office of the Founder", "Chief of Staff & Head of Operations"],
    needs: ["Someone who owns what nobody owns", "Systems stood up before the chaos scales", "A partner who can hire, launch and hand off"],
    notNeed: "A polished big-company operator. Process for its own sake will slow you down.",
    resp: [
      "Own whatever isn't owned: ops, vendors, finance setup, legal coordination, internal tools",
      "Run hiring for early roles: sourcing, interviews, closing",
      "Stand up the first real systems and processes, then hand them off",
      "Write and send investor updates and prepare for fundraising",
      "Launch projects end to end, from a first GTM experiment to an office move",
      "Be the founder's thinking partner on what matters this quarter"
    ],
    outcomes: ["Three or more functions stood up and handed to owners", "The founder spends 50% more time on product and customers", "Key early hires closed"],
    quals: ["Startup experience, ideally early-stage, or a high-ownership operator background", "Huge range and a bias to action", "Comfortable with ambiguity and changing priorities", "Treats equity as real ownership"],
    traits: ["Bias to action", "Range", "Resourcefulness", "Ownership", "Ambiguity tolerance"],
    interview: [
      "Tell me about something you built from nothing. What did you do on day one?",
      "What's a task most people would think is beneath them that you did anyway?",
      "How would you decide what to own first here?",
      "When did you hand off something you built? How did you know it was time?"
    ],
    caseStudy: "Here's our current mess: open roles, tools, and a broken process. Give us a 30-day plan and do one item from it for real during the interview day."
  },
  portfolio: {
    name: "The Portfolio Conductor",
    short: "Portfolio Conductor",
    glyph: "◫",
    tagline: "Your presence, multiplied across every company you touch.",
    desc: "You're one person spread across many companies, and the gaps between them are where value leaks. You need someone who runs the portfolio rhythm, shows up for you in rooms you can't be in, and spots the cross-portfolio plays only you can see.",
    base: 215000,
    fracHours: 14,
    titles: ["Portfolio Chief of Staff", "Chief of Staff to the Principal", "Chief of Staff, Portfolio Operations"],
    needs: ["One view of every company: KPIs, risks and asks", "A trusted stand-in for you in portfolio meetings", "Cross-portfolio leverage: intros, talent, deals"],
    notNeed: "An operator inside one company. Their job is to look across, not down.",
    resp: [
      "Run the portfolio rhythm: monthly reviews, KPI roll-ups and early-warning signals for each company",
      "Represent the principal in portfolio company meetings and with their CEOs",
      "Find and broker cross-portfolio leverage: intros, shared vendors, talent and partnerships",
      "Run deal-flow intake: screen, summarize and route opportunities",
      "Keep the principal's priorities and commitments in sync across every entity",
      "Prepare the principal for board seats and high-stakes portfolio decisions"
    ],
    outcomes: ["One portfolio dashboard the principal reads weekly", "Measurable cross-portfolio wins: intros, deals, shared hires", "The principal's time across companies cut by a third"],
    quals: ["Experience in VC/PE, holding companies, consulting or multi-entity operations", "Builds trust fast with founder-CEOs", "Commercial judgment and pattern recognition", "Thrives switching between contexts many times a day"],
    traits: ["Pattern recognition", "Relationship trust", "Prioritization", "Commercial judgment", "Context switching"],
    interview: [
      "How would you build a picture of a 10-company portfolio in your first 30 days?",
      "A portfolio CEO pushes back on you as 'just staff.' What do you do?",
      "Give me an example of value you created between two organizations.",
      "Which signals tell you a company is about to go sideways?"
    ],
    caseStudy: "Here are short profiles of five portfolio companies. Find three cross-portfolio opportunities and the single biggest risk. Present in 25 minutes."
  },
  private: {
    name: "The Private Office Head",
    short: "Private Office Head",
    glyph: "◪",
    tagline: "One person who makes your whole life run like a well-managed company.",
    desc: "Your homes, staff, family logistics, advisors and assets have become a second full-time job. You need a senior, very discreet operator who runs the private office like a business, so your attention goes where only you can put it.",
    base: 230000,
    fracHours: 20,
    titles: ["Chief of Staff to the Principal", "Head of Private Office", "Chief of Staff, Family Office"],
    needs: ["Homes, staff and vendors run to a standard without you", "Advisors (legal, tax, wealth) coordinated in one place", "Travel, security and family calendar handled quietly"],
    notNeed: "A business strategist. This role is about how life runs, with absolute discretion.",
    resp: [
      "Oversee household operations across properties: staff, vendors, maintenance and standards",
      "Coordinate the principal's advisors (legal, tax, wealth, insurance) and keep one source of truth",
      "Run travel, aviation, events and security with the right partners",
      "Own family calendars and logistics across every household member",
      "Manage private office budgets, payments and reporting",
      "Lead confidential projects: renovations, acquisitions, philanthropy"
    ],
    outcomes: ["The private office runs on a written operating manual", "Advisors aligned, with a monthly report the principal actually reads", "No surprises: issues are surfaced and handled before they escalate"],
    quals: ["Seven or more years in family office, estate management, UHNW support or luxury hospitality leadership", "Has led household or office staff", "Absolute discretion, NDA-ready, with strong references", "Calm, service-minded, firm with vendors"],
    traits: ["Discretion", "Operational command", "Service judgment", "Staff leadership", "Calm under pressure"],
    interview: [
      "Describe the most complex household or private office you've run. What was the operating model?",
      "A long-tenured staff member is underperforming and the family loves them. Walk me through it.",
      "How do you keep advisors aligned without becoming the bottleneck?",
      "Tell me about a time discretion cost you something."
    ],
    caseStudy: "Two properties, eight staff, three advisors, a summer of travel. Build the operating manual outline and the first 30-day audit plan."
  },
  consigliere: {
    name: "The Consigliere",
    short: "Consigliere",
    glyph: "◮",
    tagline: "The keeper of your most important relationships and your best deals.",
    desc: "Your leverage is your network, and it's going cold because no one tends it. You need someone senior and trusted who owns your top relationships, hosts the room, follows up relentlessly and turns relationships into deals. This is the rarest seat. Pay for upside, not just hours.",
    base: 240000,
    fracHours: 10,
    titles: ["Chief of Staff & Head of Partnerships", "Chief of Staff to the Principal", "Principal's Partner, Relationships & Deals"],
    needs: ["Your top-100 relationships tended on a cadence", "Dinners and rooms that turn into pipeline", "Deals originated, qualified and followed up"],
    notNeed: "A back-office operator. This person is the front of the house.",
    resp: [
      "Own the principal's top relationships: a living map, a cadence and the next move for each",
      "Host and orchestrate dinners, salons and events that create real opportunities",
      "Originate, qualify and advance deals and partnerships for the principal",
      "Represent the principal externally with founders, investors and partners",
      "Prepare the principal for high-stakes conversations with context, goals and the ask",
      "Turn relationship capital into measurable pipeline and closed outcomes"
    ],
    outcomes: ["A measurable pipeline of deals originated through the network", "Top relationships touched on a set cadence, with none going cold", "Two or more marquee partnerships closed"],
    quals: ["A senior track record in BD, investing, sales leadership or a trusted-advisor role", "Exceptional social intelligence and judgment", "Commercial instinct: knows a real deal from a nice dinner", "Absolute trust and discretion"],
    traits: ["Trust", "Social intelligence", "Commercial instinct", "Discretion", "Follow-through"],
    interview: [
      "Tell me about a relationship you turned into a deal. Walk me through every touch.",
      "How do you decide who gets the principal's time?",
      "Describe a dinner you hosted that changed something.",
      "How do you protect the principal's reputation while pushing for an outcome?"
    ],
    caseStudy: "Here is a list of 30 names from the principal's network. Pick the five highest-leverage people and design the next move with each, including the ask."
  }
};

const ARCH_ORDER = ["exec", "operator", "strategist", "builder", "portfolio", "private", "consigliere"];

/* Questions. Each option: label, s (archetype scores), set (attributes). */
const QUESTIONS = [
  { id: "who", chapter: "I · The Principal",
    q: { self: "First, who is this right hand for?", client: "First, who is your client?" },
    hint: "This sets the world they'll operate in.",
    options: [
      { k: "founder", label: "A founder or CEO building a company", s: { builder: 1, operator: 1, strategist: 1 }, set: { setting: "startup" } },
      { k: "exec", label: "An executive inside a larger company", s: { operator: 2, strategist: 1 }, set: { setting: "enterprise" } },
      { k: "portfolio", label: "A principal with a portfolio of companies", s: { portfolio: 3, consigliere: 1 }, set: { setting: "portfolio" } },
      { k: "family", label: "A family office or UHNW principal", s: { private: 3, consigliere: 1 }, set: { setting: "family" } },
      { k: "investor", label: "An investor or fund GP", s: { portfolio: 2, strategist: 1, consigliere: 1 }, set: { setting: "fund" } },
      { k: "nonprofit", label: "A nonprofit, foundation or public leader", s: { operator: 2, exec: 1 }, set: { setting: "nonprofit" } }
    ] },
  { id: "stage", chapter: "I · The Principal",
    q: { self: "How big is the world they'll be operating in?", client: "How big is the world they'll be operating in?" },
    options: [
      { k: "seed", label: "Under 15 people, still finding the shape", s: { builder: 3 }, set: { stage: "seed" } },
      { k: "growth", label: "15–150, scaling fast", s: { operator: 2, strategist: 1 }, set: { stage: "growth" } },
      { k: "scale", label: "150–1,000: a real org with real politics", s: { operator: 2, strategist: 2 }, set: { stage: "scale" } },
      { k: "enterprise", label: "1,000+", s: { strategist: 2, operator: 1 }, set: { stage: "enterprise" } },
      { k: "multi", label: "Several companies or entities at once", s: { portfolio: 3 }, set: { stage: "multi" } },
      { k: "private", label: "A family, homes, assets and staff", s: { private: 3 }, set: { stage: "private" } }
    ] },
  { id: "pain", chapter: "II · The Load",
    q: { self: "It's 9 p.m. on a Sunday. Which sentence is most true?", client: "It's 9 p.m. on a Sunday. Which sentence would they say is most true?" },
    hint: "Go with your gut. The first answer is usually the honest one.",
    options: [
      { k: "inbox", label: "My inbox and calendar run my life.", s: { exec: 4 } },
      { k: "cracks", label: "Things fall through the cracks between my leaders.", s: { operator: 4 } },
      { k: "bets", label: "The big bets aren't getting the thinking they deserve.", s: { strategist: 4 } },
      { k: "nothing", label: "Nothing's built yet. I need a second builder.", s: { builder: 4 } },
      { k: "ten", label: "I can't be in ten companies at once.", s: { portfolio: 4 } },
      { k: "life", label: "My personal life is a second full-time job.", s: { private: 4 } },
      { k: "cold", label: "Key relationships go cold and deals slip because I can't follow up.", s: { consigliere: 4 } }
    ] },
  { id: "leaks", chapter: "II · The Load", multi: 3,
    q: { self: "Where does your week actually go? Pick the three biggest leaks.", client: "Where does their week actually go? Pick the three biggest leaks." },
    options: [
      { k: "email", label: "Email, scheduling, logistics", s: { exec: 2 } },
      { k: "status", label: "Internal meetings and chasing status", s: { operator: 2 } },
      { k: "board", label: "Board, investors and reporting", s: { strategist: 2 } },
      { k: "hiring", label: "Hiring", s: { builder: 1, operator: 1 } },
      { k: "deals", label: "Sales, partners and deals", s: { consigliere: 2 } },
      { k: "checkins", label: "Check-ins across companies", s: { portfolio: 2 } },
      { k: "home", label: "Family, homes and travel", s: { private: 2, exec: 1 } },
      { k: "fires", label: "Firefighting", s: { builder: 2, operator: 1 } }
    ] },
  { id: "handoff", chapter: "II · The Load", multi: 3,
    q: { self: "If you trusted them completely, what would you hand over tomorrow?", client: "If they trusted this person completely, what would they hand over tomorrow?" },
    hint: "Pick up to three. Fewer than two is a signal.",
    options: [
      { k: "cal", label: "My calendar and inbox", s: { exec: 2 } },
      { k: "lt", label: "Running the leadership meeting and follow-ups", s: { operator: 2 } },
      { k: "project", label: "A big strategic project I keep postponing", s: { strategist: 2 } },
      { k: "fire", label: "Whatever's on fire this month", s: { builder: 2 } },
      { k: "ceos", label: "Check-ins with the CEOs I back", s: { portfolio: 2 } },
      { k: "homes", label: "My homes, staff and family logistics", s: { private: 2 } },
      { k: "people", label: "Following up with the people who matter most", s: { consigliere: 2 } }
    ] },
  { id: "rights", chapter: "III · The Seat",
    q: { self: "When they speak for you, how far does that go?", client: "When this person speaks for the principal, how far does that go?" },
    hint: "Decision rights are what separate a Chief of Staff from an assistant.",
    options: [
      { k: "none", label: "It doesn't. I approve everything.", s: { exec: 2 }, set: { rights: 1 } },
      { k: "logistics", label: "Logistics and scheduling", s: { exec: 1 }, set: { rights: 2 } },
      { k: "ops", label: "Operational calls, inside guardrails we set", s: { operator: 2 }, set: { rights: 3 } },
      { k: "proxy", label: "With my leadership team, as my proxy", s: { operator: 1, strategist: 1 }, set: { rights: 4 } },
      { k: "external", label: "Externally: partners, investors, deal counterparts", s: { consigliere: 2, portfolio: 1 }, set: { rights: 5 } }
    ] },
  { id: "team", chapter: "III · The Seat",
    q: { self: "Will they lead people?", client: "Will they lead people?" },
    options: [
      { k: "ic", label: "No, an individual contributor", set: { team: 0 } },
      { k: "one", label: "One or two (an EA or coordinator)", set: { team: 1 } },
      { k: "small", label: "A small team (3–8)", s: { private: 1, operator: 1 }, set: { team: 2 } },
      { k: "office", label: "An entire office or function", s: { private: 1 }, set: { team: 3 } }
    ] },
  { id: "rhythm", chapter: "III · The Seat",
    q: { self: "Be honest: how does the operation run today?", client: "Be honest: how does their operation run today?" },
    options: [
      { k: "vibes", label: "On vibes. No real cadence.", s: { operator: 2, builder: 1 }, set: { rhythm: 1 } },
      { k: "some", label: "Some meetings, inconsistent follow-through", s: { operator: 2 }, set: { rhythm: 2 } },
      { k: "oiled", label: "Well-oiled. I need leverage, not structure.", s: { strategist: 2, consigliere: 1 }, set: { rhythm: 3 } }
    ] },
  { id: "personal", chapter: "III · The Seat",
    q: { self: "How close to your personal life does this role get?", client: "How close to the principal's personal life does this role get?" },
    options: [
      { k: "work", label: "Work only", s: { operator: 1, strategist: 1 }, set: { personal: 0 } },
      { k: "some", label: "Some overlap: travel, events, family calendar", s: { exec: 1, consigliere: 1 }, set: { personal: 1 } },
      { k: "full", label: "Fully integrated: family, homes, staff, finances", s: { private: 3 }, set: { personal: 2 } }
    ] },
  { id: "breaks", chapter: "III · The Seat",
    q: { self: "Something breaks at 4 p.m. What do you want from them?", client: "Something breaks at 4 p.m. What does the principal want from them?" },
    options: [
      { k: "now", label: "Tell me immediately, unfiltered.", s: { exec: 1 }, set: { autonomy: 1 } },
      { k: "rec", label: "Bring me the problem and a recommendation.", s: { strategist: 1, operator: 1 }, set: { autonomy: 2 } },
      { k: "handle", label: "Handle it. Tell me Friday.", s: { operator: 1, builder: 1, private: 1 }, set: { autonomy: 3 } }
    ] },
  { id: "horizon", chapter: "III · The Seat",
    q: { self: "Two years from now, where is this person?", client: "Two years from now, where is this person?" },
    options: [
      { k: "coo", label: "Running operations, a future COO", s: { operator: 3 } },
      { k: "lead", label: "Leading a company or business line", s: { strategist: 2, builder: 1, portfolio: 1 } },
      { k: "office", label: "Running my family office", s: { private: 3 } },
      { k: "side", label: "Still at my side, my consigliere", s: { consigliere: 3, exec: 1 } },
      { k: "tour", label: "On to something great. It's a tour of duty.", s: { strategist: 1, builder: 1 } }
    ] },
  { id: "level", chapter: "IV · The Terms",
    q: { self: "What level of person are you picturing?", client: "What level of person is the principal picturing?" },
    options: [
      { k: "rising", label: "Rising star: sharp, 3–6 years in", set: { level: 2 } },
      { k: "seasoned", label: "Seasoned operator: 7–12 years", set: { level: 3 } },
      { k: "senior", label: "Senior executive: 12+ years, has run things", set: { level: 4 } }
    ] },
  { id: "ai", chapter: "IV · The Terms",
    q: { self: "How AI-native do they need to be?", client: "How AI-native do they need to be?" },
    options: [
      { k: "ok", label: "Comfortable with the tools", set: { ai: 0 } },
      { k: "daily", label: "Uses AI every day to move faster", set: { ai: 1 } },
      { k: "builds", label: "Builds AI agents and automations for my office", s: { operator: 1 }, set: { ai: 2 } }
    ] },
  { id: "shape", chapter: "IV · The Terms",
    q: { self: "What shape of commitment?", client: "What shape of commitment?" },
    options: [
      { k: "ft", label: "Full-time, all in", set: { shape: "ft" } },
      { k: "frac", label: "Fractional: a few days a week", set: { shape: "frac" } },
      { k: "both", label: "Not sure. Show me both.", set: { shape: "both" } }
    ] },
  { id: "where", chapter: "IV · The Terms", grid: true,
    q: { self: "Where's the seat?", client: "Where's the seat?" },
    options: [
      { k: "sf", label: "SF Bay Area", set: { metro: "sf" } },
      { k: "nyc", label: "New York", set: { metro: "nyc" } },
      { k: "la", label: "Los Angeles", set: { metro: "la" } },
      { k: "bos", label: "Boston", set: { metro: "bos" } },
      { k: "sea", label: "Seattle", set: { metro: "sea" } },
      { k: "aus", label: "Austin", set: { metro: "aus" } },
      { k: "mia", label: "Miami", set: { metro: "mia" } },
      { k: "den", label: "Denver", set: { metro: "den" } },
      { k: "chi", label: "Chicago", set: { metro: "chi" } },
      { k: "dal", label: "Dallas–Houston", set: { metro: "dal" } },
      { k: "other", label: "Elsewhere in the US", set: { metro: "other" } },
      { k: "remote", label: "Remote (US)", set: { metro: "remote" } }
    ] },
  { id: "presence", chapter: "IV · The Terms",
    q: { self: "How present do they need to be?", client: "How present do they need to be?" },
    options: [
      { k: "remote", label: "Remote is fine", set: { presence: "remote" } },
      { k: "hybrid", label: "Hybrid, a few days together", set: { presence: "hybrid" } },
      { k: "onsite", label: "In person, every day", set: { presence: "onsite" } },
      { k: "travel", label: "Travels with me", s: { exec: 1, consigliere: 1, private: 1 }, set: { presence: "travel" } }
    ] },
  { id: "budget", chapter: "IV · The Terms",
    q: { self: "Gut check: what were you expecting to pay in base salary?", client: "Gut check: what is the principal expecting to pay in base salary?" },
    hint: "No wrong answer. We'll show you where the market really is.",
    options: [
      { k: "b1", label: "Under $100K", set: { budget: 85000 } },
      { k: "b2", label: "$100K–$150K", set: { budget: 125000 } },
      { k: "b3", label: "$150K–$200K", set: { budget: 175000 } },
      { k: "b4", label: "$200K–$275K", set: { budget: 237000 } },
      { k: "b5", label: "$275K+", set: { budget: 300000 } }
    ] }
];

/* Market model. Base anchors are national P50 base salaries for a "Level 3" hire in a growth-stage setting. */
const MARKET = {
  levelMult: { 1: 0.78, 2: 0.88, 3: 1.0, 4: 1.15, 5: 1.3 },
  levelName: { 1: "Associate", 2: "Rising", 3: "Seasoned", 4: "Senior", 5: "Executive" },
  levelYears: { 1: "2–4", 2: "3–6", 3: "7–12", 4: "12+", 5: "15+" },
  settingMult: { startup: 0.95, enterprise: 1.08, portfolio: 1.06, family: 1.12, fund: 1.1, nonprofit: 0.8 },
  settingName: { startup: "venture-backed company", enterprise: "large company", portfolio: "multi-company portfolio", family: "family office / private office", fund: "investment firm", nonprofit: "nonprofit / public sector" },
  stageMult: { seed: 0.9, growth: 1.0, scale: 1.04, enterprise: 1.08, multi: 1.04, private: 1.0 },
  metro: {
    sf: { name: "the SF Bay Area", m: 1.15, li: "San Francisco Bay Area", ind: "San Francisco, CA" },
    nyc: { name: "New York", m: 1.15, li: "New York, New York", ind: "New York, NY" },
    la: { name: "Los Angeles", m: 1.08, li: "Los Angeles, California", ind: "Los Angeles, CA" },
    bos: { name: "Boston", m: 1.07, li: "Boston, Massachusetts", ind: "Boston, MA" },
    sea: { name: "Seattle", m: 1.07, li: "Seattle, Washington", ind: "Seattle, WA" },
    aus: { name: "Austin", m: 1.0, li: "Austin, Texas", ind: "Austin, TX" },
    mia: { name: "Miami", m: 1.02, li: "Miami, Florida", ind: "Miami, FL" },
    den: { name: "Denver", m: 0.99, li: "Denver, Colorado", ind: "Denver, CO" },
    chi: { name: "Chicago", m: 1.0, li: "Chicago, Illinois", ind: "Chicago, IL" },
    dal: { name: "Dallas–Houston", m: 0.98, li: "Dallas, Texas", ind: "Dallas, TX" },
    other: { name: "the US", m: 0.92, li: "United States", ind: "United States" },
    remote: { name: "remote (US)", m: 0.97, li: "United States", ind: "Remote" }
  },
  aiPremium: [0, 0.03, 0.07],
  bonus: { startup: [0, 10], enterprise: [10, 20], portfolio: [10, 25], family: [15, 30], fund: [15, 35], nonprofit: [0, 8] },
  equity: {
    seed: "0.25%–1.0% in options, 4-year vest. This is the main lever. Pay less cash, more ownership.",
    growth: "0.1%–0.5% in options, depending on how close to the founder the seat sits.",
    scale: "0.05%–0.2% in options or RSUs.",
    enterprise: "An RSU grant in line with the director/VP band.",
    multi: "Profit interest or carry across the portfolio (often 0.5%–2% of the pool), or a share of deals they originate.",
    private: "Usually none. Expect a larger cash bonus, co-invest rights or a retention bonus instead."
  },
  fracHourly: 175,          // GoFractional live average
  fracBand: [150, 200],     // GoFractional middle 50%
  fracLevelMult: { 1: 0.75, 2: 0.85, 3: 1.0, 4: 1.2, 5: 1.4 },
  loadFactor: 1.25,         // payroll taxes + benefits
  recruiterFee: [0.20, 0.30],
  national: { p25: 158000, p50: 185000, p75: 213000 }
};

const SOURCES = [
  { name: "Recruiting from Scratch: CoS salary, 297 postings", date: "Jun 2026", fact: "Median base $185K; P25 $158K; P75 $213K", url: "https://www.recruitingfromscratch.com/blog/chief-of-staff-salary-in-2026-real-data-from-1-9-million-job-postings" },
  { name: "Founderpath: SaaS CoS benchmarks, 150 salaries", date: "Sep 2026", fact: "Top quartile starts at ~$160K; top-quartile average $187K", url: "https://founderpath.com/salary-benchmarks/saas/chief-of-staff" },
  { name: "GoFractional: live fractional CoS rates", date: "Live", fact: "Average $175/hr; middle 50% $150–$200; ~14 hrs/wk ≈ $8.4K–$11.2K/mo", url: "https://gofractional.com/insights/rates/chief-of-staff" },
  { name: "Ask a Chief of Staff: 2024 comp survey", date: "2024", fact: "Median $125K at 1–2 yrs of experience, rising to $175K at 15+ yrs", url: "https://askachiefofstaff.substack.com/p/issue-57-chief-of-staff-compensation" },
  { name: "Chief of Staff Association: single-family office search", date: "2026", fact: "Base $250K–$400K plus a performance bonus", url: "https://www.simplyhired.com/job/aMMRW1jR7NeTwfbKDkrhbriRwIDpPu_bfrfLke3H1e1CNakGS9gFZw" },
  { name: "Bloom Talent: CoS to UHNW entrepreneur", date: "2026", fact: "$200K–$270K+ DOE", url: "https://tealhq.com/job/chief-of-staff-to-uhnw-entrepreneur_ea3b11bb-0bc2-48c4-bd70-19ca0761f52a" },
  { name: "Fortune: CoS roles reaching $400K", date: "Aug 2026", fact: "Senior roles top $200K; some tech and finance seats reach $400K+ plus equity", url: "https://fortune.com/article/400k-salaries-direct-line-ceo-chief-of-staff-roles-csuite-springboard/" },
  { name: "Stealth Agents: cost of hiring a CoS", date: "2026", fact: "Contingency recruiters 20–25%; boutique CoS specialists 25–30% of base", url: "https://stealthagents.com/research/cost-of-hiring-a-chief-of-staff-2026" },
  { name: "Carta: State of Startup Compensation H1 2026", date: "Oct 2026", fact: "Startup equity and salary benchmarks by level", url: "https://carta.com/data/startup-compensation-h1-2026-full-report/" }
];

const RECRUIT_STAGES = ["Sourced", "Screened", "Principal intro", "Final round", "Offer", "Placed"];
