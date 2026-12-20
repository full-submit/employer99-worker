const RANK_POINTS = [40, 25, 15, 5];
const WEEKLY_TRIES_MAX = 3;
const MAX_DAILY_ADS = 24;
const ADS_PER_POST = 6;
const MAX_DAILY_POSTS = 4;
const MAX_MONTHLY_POSTS = 8;
const AD_COOLDOWN_MS = 90 * 1000; // 1.5 minutes cap
const MAX_AD_COOLDOWN_MS = 90 * 1000;
const STAT_UPGRADE_COST_PTS = 120;
const AD_SPEND_PTS_COST = 80;
const BETA_MEMBER_THRESHOLD = 5;
const PRIZE_POOL_MEMBER_THRESHOLD = 15;

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const DEFAULT_SPLASH_IMAGE =
  "https://raw.githubusercontent.com/full-submit/employer99.github.io/refs/heads/main/1797590674120.jpg";

const DEFAULT_QUESTION_IMAGE =
  "https://raw.githubusercontent.com/full-submit/employer99.github.io/refs/heads/main/comic-question.jpg";

const DEFAULT_CHANNEL_URL = "https://t.me/whisperchannels";

const CHANNEL_PRIZE_FEED = [
  {
    id: "pz-01",
    tag: "#prize reward + post",
    title: "Weekly Top Capo Drop",
    detail: "Top-ranked replies, cash reserves, & active posts qualify for the weekly #prize reward post inside Whisper Channels.",
    url: DEFAULT_CHANNEL_URL
  },
  {
    id: "pz-02",
    tag: "#prize reward + post",
    title: "Clan Streak Bonus",
    detail: "Ads are capped at 1.5m cooldown — upgrade Attack, Defend & Negotiate to protect pts & cash.",
    url: DEFAULT_CHANNEL_URL
  }
];

const NEWS_HEADLINES = [
  "NEW POST: #prize reward + post live in @whisperchannels — tap to view!",
  "AD CAP: Cooldown capped at 1.5 minutes • Up to 8 scenario posts per month!",
  "CLAN STATS: Upgrade Attack, Defend & Negotiate to shield cash & pts on Clan Board.",
  "STANCE ROLL: First user's input rolls Attack or Defense for each new scenario.",
  "SCORE ECONOMY: Spend pts to watch ads & bank cash straight into your total score."
];

const MONTHLY_THEMES = [
  { month: "January", icon: "❄️", list: [
    ["Midnight Docks", "Rival crews test our frozen docks every midnight. What is your call?", ["Deploy silent snipers across every pier before dawn", "Negotiate a temporary truce with dock union bosses", "Send rookie runners to count their incoming crates", "Ignore the noise and lock the warehouse gates"]],
    ["Icebreaker Convoy", "Supply barges are stalled behind harbor ice. Your move?", ["Hire private icebreakers to clear the main lane", "Unload cargo onto trucks at the outer pier", "Pay port authority to prioritize our vessels", "Wait for the morning thaw before moving"]],
    ["Snowed-In Vault", "A blizzard traps our armored courier near the vault. Order?", ["Dispatch backup SUVs with trusted guards immediately", "Have him shelter inside our nearby social club", "Reroute the deposit through a local safe house", "Tell him to stay put until plows clear roads"]],
    ["New Year Audit", "Old year books show a quiet leak in cash tips. Action?", ["Freeze payouts and audit every shift manager", "Interview bartenders separately before sunrise", "Compare register logs with door camera footage", "Reset the ledger and monitor next week closely"]],
    ["Frosty Truce", "A rival underboss requests a winter coffee meeting. Reply?", ["Bring two quiet witnesses and pick a public diner", "Send a loyal capo in your place to listen", "Demand his proposal in writing first", "Decline politely and keep guards alert"]],
    ["Frozen Wires", "Cold snaps knock out alley cameras behind the lounge. Step?", ["Post two rotating lookouts until repairs finish", "Install battery backup lights at every exit", "Close the back alley gate for the night", "Leave the lounge open with front staff only"]],
    ["Winter Coats", "A new boutique front needs a reliable manager. Who gets it?", ["Promote a veteran bookkeeper with spotless loyalty", "Pair a sharp rookie with a senior supervisor", "Hire an outside manager under strict contract", "Run it yourself for the first thirty days"]],
    ["January Tribute", "Smaller crews ask for lower winter dues during slow traffic. Call?", ["Offer a temporary cut tied to spring repayment", "Hold dues firm but extend the deadline a week", "Waive half in exchange for extra street info", "Refuse changes to keep all terms consistent"]]
  ]},
  { month: "February", icon: "📒", list: [
    ["Ledger Audit", "A trusted captain hides cash inside ledger books. How do you respond?", ["Audit every account quietly before confronting him alone", "Freeze his family accounts and seize his cars", "Ask another lieutenant to copy his missing pages", "Wait until the monthly payroll meeting to ask"]],
    ["Valentine Gala", "High rollers pack our private lounge on gala night. Priority?", ["Double discreet floor security near the VIP tables", "Limit entry strictly to verified invitees", "Add a second coat-check team for fast exits", "Keep normal staffing and lock the back office"]],
    ["Red Envelope", "An anonymous note warns of a mole in accounting. Next move?", ["Set a fake number trap to trace who leaks it", "Restrict ledger access to two senior partners", "Quietly review phone logs of new clerks", "Toss the note unless a second clue appears"]],
    ["Florist Front", "Our flower shop front gets a surprise city inspection. Order?", ["Present clean receipts and keep back doors shut", "Call our retained lawyer to oversee the visit", "Move ledger binders to the delivery van", "Close early for renovations tomorrow"]],
    ["Courier Mix-Up", "Two sealed envelopes were swapped on route. Fix?", ["Intercept both couriers before delivery is made", "Verify contents by coded phone confirmation", "Send a trusted driver to retrieve the wrong bag", "Have recipients hold both until morning"]],
    ["Heartbreak Leak", "A junior driver brags about routes at a bar. Action?", ["Reassign him to non-sensitive errands immediately", "Change next week's pickup schedule tonight", "Have a senior capo give him a stern warning", "Bench him for a week without pay"]],
    ["Sweetheart Deal", "A supplier offers a steep discount for exclusive rights. Call?", ["Negotiate a trial month with exit terms", "Accept if quality matches our current stock", "Split orders so we keep backup suppliers", "Pass and stay with our proven vendor"]],
    ["Leap Night Run", "Rain floods the main tunnel during a late pickup. Route?", ["Switch to the elevated highway detour right away", "Delay the pickup by two hours until drains clear", "Use smaller vans on side streets to blend in", "Cancel tonight and reschedule for dawn"]]
  ]},
  { month: "March", icon: "📡", list: [
    ["Wiretap Alert", "Federal agents wiretap our downtown social club phone. First move?", ["Burn the burner lines and relocate leadership immediately", "Feed false rumors about shipments to mislead them", "Keep talking normally so suspicion stays low tonight", "Shut down the club for a full week"]],
    ["Spring Cleaning", "Old receipts pile up in the back storage room. Order?", ["Shred expired records and digitize essentials", "Move archives to a climate-controlled locker", "Assign two clerks to sort by quarter", "Leave them boxed until tax season ends"]],
    ["St. Patrick Parade", "Crowds block our main delivery avenue all afternoon. Plan?", ["Deliver before sunrise while streets are clear", "Use bicycle couriers for small envelopes", "Park staging vans two blocks outside the route", "Push deliveries to the following morning"]],
    ["Green Light Deal", "A warehouse owner wants to sell fast below market. Move?", ["Run a title check and close quickly in cash", "Form a clean holding company for the deed", "Lease with an option to buy after 90 days", "Wait to see if another buyer pushes the price"]],
    ["Static on Radio", "Our night-shift radios pick up unknown chatter. Response?", ["Switch all teams to backup encrypted channels", "Stop radio use and rely on timed check-ins", "Log the frequency and trace its range", "Ignore unless chatter mentions our streets"]],
    ["March Madness", "Sportsbook volume triples in one weekend. Priority?", ["Cap single bets to protect house liquidity", "Add an extra clerk to verify payout slips", "Move surplus cash to the main vault hourly", "Keep standard limits and ride the rush"]],
    ["Windy Pier", "Gale winds knock down a crate at the dockyard. Action?", ["Lock the yard and inventory every item inside", "Bring in extra crew to repack before morning", "Check camera angles for any passing witnesses", "Wait for winds to drop before moving crates"]],
    ["Ides Warning", "A veteran advisor warns a rival plans a buyout. Reply?", ["Meet loyal stakeholders to lock down shares", "Audit our contracts for any loose clauses", "Prepare a counter-offer to stay ahead", "Keep working quietly and watch their moves"]]
  ]},
  { month: "April", icon: "🚛", list: [
    ["Border Convoy", "Smuggled crates sit delayed at the northern border. Your order?", ["Bribe customs clerks to clear crates before sunset", "Reroute trucks through mountain logging trails tonight", "Send couriers ahead to pay off local police", "Leave the shipment parked until fog clears"]],
    ["Tax Day Scrutiny", "Accountants flag an unusual spike in catering bills. Fix?", ["Reconcile every invoice with signed event logs", "Have outside counsel review the filing draft", "Shift non-urgent expenses to the next quarter", "File an extension for extra review time"]],
    ["April Showers", "Heavy rain leaks into the basement storage room. Move?", ["Elevate all boxes onto steel pallets immediately", "Call a roofing crew for emergency patching", "Transfer sensitive files to the upstairs safe", "Place buckets and monitor overnight"]],
    ["Spring Auction", "Rare vintage cars hit a private charity auction. Call?", ["Bid discreetly through a licensed broker", "Cap spending at appraised resale value", "Inspect service history before placing a bid", "Skip the auction and save cash reserves"]],
    ["Fool's Rumor", "A prank message claims the club is under raid. Action?", ["Verify with two independent contacts before reacting", "Keep doors calm so patrons do not panic", "Trace which number originated the text", "Send a brief all-clear once confirmed"]],
    ["Detour Signs", "Roadwork blocks the usual alley behind our garage. Plan?", ["Use the east side entrance after business hours", "Coordinate deliveries with smaller vans", "Temporarily stage inventory at the annex", "Wait a week until paving finishes"]],
    ["Greenhouse Front", "Our botanical front gets an offer for local catering. Decision?", ["Accept on a trial basis to build clean revenue", "Price carefully to ensure strong margins", "Partner with a trusted chef for events", "Focus only on regular retail sales"]],
    ["Easter Weekend", "Holiday travel leaves half our drivers out of town. Fix?", ["Pay overtime to two reliable standbys", "Consolidate Saturday routes into one early run", "Bring in a senior capo to cover dispatch", "Pause non-urgent runs until Tuesday"]]
  ]},
  { month: "May", icon: "🎰", list: [
    ["Casino Skim", "A pit boss skims chips from the high-roller lounge. How do you handle it?", ["Swap the pit crew and trace every missing chip", "Bring him into the back office for a firm settlement", "Plant an undercover dealer to film the next shift", "Dock his tips and watch him closely next month"]],
    ["VIP High Roller", "A visiting tycoon requests a private late-night table. Terms?", ["Verify funds first and assign senior dealers", "Set clear house limits before cards are dealt", "Reserve the soundproof suite with two hosts", "Offer standard floor VIP seating instead"]],
    ["Derby Day Bets", "Horse race wagers flood our phones before post time. Action?", ["Lock lines five minutes early to avoid late leaks", "Balance books with partner houses automatically", "Assign a supervisor solely to approve big slips", "Cap payouts per ticket for the afternoon"]],
    ["Mayday Glitch", "The lounge POS system freezes during peak dinner. Fix?", ["Switch to handwritten numbered receipts immediately", "Restart the backup router behind the bar", "Comp small drinks to keep guests relaxed", "Call tech support for an emergency visit"]],
    ["Mother's Day Brunch", "Our restaurant front books solid for Sunday brunch. Priority?", ["Bring extra kitchen prep to avoid delays", "Reserve a quiet corner table for family elders", "Pre-set menus to speed table turnover", "Close walk-ins and honor reservations only"]],
    ["Neon Sign Out", "Half our storefront neon flickers before a big night. Move?", ["Shut the sign off cleanly until repaired", "Hire an electrician for same-day ballast swap", "Add warm window spotlights for curb appeal", "Wait until Monday's routine maintenance"]],
    ["Card Counter", "Floor cameras spot a guest counting cards flawlessly. Call?", ["Politely invite him to dine and skip blackjack", "Increase shoe shuffle frequency at that table", "Have the pit boss watch quietly for patterns", "Lower the table maximum until he leaves"]],
    ["Rooftop Expansion", "A landlord offers the rooftop deck above our club. Plan?", ["Draft a long-term lease with noise permits", "Test structural weight before adding seating", "Open it weekends only as a cigar lounge", "Pass and keep focus on the main floor"]]
  ]},
  { month: "June", icon: "🛥️", list: [
    ["Harbor Customs", "A patrol boat blocks our summer yacht drop off the coast. Next step?", ["Trigger a decoy flare south and slip cargo north", "Drop waterproof crates at the buoy for midnight pickup", "Have the captain invite inspectors aboard for dinner", "Turn back to port and reschedule for tomorrow"]],
    ["Summer Regatta", "Hundreds of boats crowd the bay during race week. Strategy?", ["Schedule our tender runs strictly after midnight", "Rent a discreet slip at the quiet south marina", "Use standard fishing gear as plain cover", "Hold coastal runs until Monday morning"]],
    ["Marina Fees", "The harbormaster raises slip fees by twenty percent. Call?", ["Lock a two-year rate at a modest compromise", "Move smaller boats to our private boathouse", "Audit our dock usage to drop unused slips", "Pay the increase to avoid friction"]],
    ["Sunset Charter", "An investor wants to charter our flagship yacht. Move?", ["Collect a full deposit with strict crew rules", "Assign only veteran deckhands for the trip", "Restrict access to the lower cabin office", "Politely decline private charters this season"]],
    ["Beacon Outage", "A dockside navigation light fails in heavy fog. Action?", ["Suspend incoming boats until visibility improves", "Use handheld marine spotlights to guide docking", "Radio the harbor office to log the outage", "Divert the vessel to the lit west pier"]],
    ["Ice Supply", "Our marina cooler breaks before a holiday weekend. Fix?", ["Order emergency ice trucks from inland depots", "Shift perishables to the restaurant walk-in", "Bring in a portable generator cooler unit", "Limit cold bar service for one evening"]],
    ["Drone Sighting", "A hobby drone hovers over our private dockyard. Response?", ["Cover open crates and move meetings indoors", "Note the launch direction and alert security", "Keep crews calm with no sudden commotion", "Wait to see if it leaves on its own"]],
    ["Solstice Meeting", "Capos gather on the coast for mid-year reviews. Format?", ["Hold a short, focused summit with written goals", "Review monthly scores and adjust quotas", "Seat rivals separately to keep discussions smooth", "Move the meeting online to skip travel"]]
  ]},
  { month: "July", icon: "🔥", list: [
    ["Warehouse Heat", "A rival crew threatens to torch our east-side depot. What do you do?", ["Double armed guards and strike their depot first", "Move inventory out overnight to safe garages", "Pay off the neighborhood watch for early alerts", "Close the shutters and wait out the threat"]],
    ["Fireworks Cover", "Holiday fireworks drown out street noise all night. Move?", ["Run discreet maintenance shifts inside the depot", "Keep guards posted on rooftops watching alleys", "Secure all flammables away from open vents", "Close early so staff enjoy the holiday"]],
    ["Power Brownout", "Heatwaves strain the city grid near our cold storage. Action?", ["Fire up backup diesel generators before temps rise", "Keep freezer doors sealed to retain cold air", "Shift sensitive stock to our north facility", "Monitor gauges hourly until power stabilizes"]],
    ["Block Party", "A neighborhood festival brings crowds past our front. Call?", ["Sponsor free water booths to earn local goodwill", "Keep side doors locked and staffed quietly", "Move delivery vans to the rear lot early", "Close the office window blinds for privacy"]],
    ["Fake Permit", "A contractor shows up with a suspicious city notice. Response?", ["Call city hall directly to verify the paper", "Keep him outside the gate until confirmed", "Photograph the document for our legal team", "Reschedule work after written confirmation"]],
    ["Mid-Summer Dip", "Lounge traffic slows while regulars travel abroad. Plan?", ["Host themed live-jazz nights to draw locals", "Run a quiet renovation on slow weekdays", "Offer loyalty perks for returning members", "Trim weekday hours to cut overhead"]],
    ["Cooling Failure", "The VIP suite AC quits during a crucial meeting. Fix?", ["Move the meeting to the chilled cellar room", "Bring portable spot coolers in within minutes", "Open upper transom vents and serve iced drinks", "Reschedule the talk for tomorrow morning"]],
    ["July Payroll", "A bank holiday delays direct deposits by one day. Action?", ["Advance cash envelopes to key staff on time", "Notify all managers early to prevent rumors", "Verify wire cutoffs with our bank liaison", "Process payouts first thing the next morning"]]
  ]},
  { month: "August", icon: "🏛️", list: [
    ["City Hall Vote", "A councilman stalls our waterfront permit before the vote. Your move?", ["Leverage his old campaign debts to flip the vote", "Donate to his rival to force a fast compromise", "Send a sharp lawyer with revised zoning papers", "Delay construction until the next election cycle"]],
    ["Zoning Hearing", "Local residents protest our late-night lounge hours. Response?", ["Offer soundproofing upgrades and early patio close", "Present petitions from supportive local businesses", "Have counsel propose a 90-day trial permit", "Shorten weekend hours temporarily"]],
    ["Campaign Dinner", "A rising candidate invites our front to buy a table. Call?", ["Attend politely with strict legal compliance", "Send a junior representative to listen quietly", "Donate a modest, public amount only", "Skip the dinner to stay low profile"]],
    ["Press Inquiry", "A young reporter asks about our real estate holdings. Reply?", ["Refer all questions to our corporate spokesperson", "Issue a brief, factual statement on local jobs", "Review public filings to ensure everything matches", "Decline comment and keep records clean"]],
    ["Inspection Surprise", "Health inspectors arrive early at our flagship diner. Move?", ["Walk them through spotless prep stations calmly", "Fix minor checklist items on the spot", "Call the head chef to verify temp logs", "Log every note for immediate follow-up"]],
    ["August Heat", "Asphalt softens behind the heavy truck loading bay. Action?", ["Lay steel plates to spread axle weight evenly", "Shift heavy deliveries to cooler dawn hours", "Use lighter box trucks for a week", "Schedule resurfacing for early autumn"]],
    ["Backroom Bid", "Two rival contractors bid for our lobby remodel. Choice?", ["Split the job with clear milestone penalties", "Pick the proven crew with solid references", "Check bonding and insurance certificates first", "Hold the bid until next quarter"]],
    ["End-of-Summer Run", "Tourism peaks for the final August weekend. Priority?", ["Staff extra hosts to manage long waitlists", "Keep reserve cash stocked for busy tills", "Schedule morning restocks before 8 AM", "Run normal shifts with tight oversight"]]
  ]},
  { month: "September", icon: "🎓", list: [
    ["Campus Recruits", "Sharp college recruits want into the syndicate. How do you vet them?", ["Run a loyalty sting before trusting them with routes", "Pair each rookie with a veteran capo for 30 days", "Start them on harmless courier runs for cash", "Turn them away until they prove themselves outside"]],
    ["Dormitory Tip", "A student clerk spots a rival bookie on campus. Action?", ["Verify the scale before making any move", "Offer local services with better reliability", "Keep our name out of campus disputes", "Ignore unless it cuts into core volume"]],
    ["Alumni Mixer", "Old college ties open doors to a banking firm. Plan?", ["Build a legitimate advisory relationship slowly", "Host a discreet dinner to explore joint deals", "Keep business talk strictly separated from club ops", "Send a thank-you note and stay in touch"]],
    ["Semester Rush", "Print shop front orders double for fall term. Move?", ["Hire two seasonal temps on clean contracts", "Run presses on an extended evening shift", "Order bulk paper early to beat shortages", "Cap rush jobs to protect quality"]],
    ["Lab Intern", "A tech-savvy intern offers to upgrade our spreadsheets. Call?", ["Test skills on dummy data with zero real names", "Have senior staff audit every formula created", "Hire on a short freelance basis only", "Keep existing offline ledger systems"]],
    ["Library Meet", "An informant asks to meet inside the old library. Reply?", ["Arrive early to check both exits calmly", "Keep the conversation brief and low voice", "Leave phones inside the car outside", "Suggest a busier café instead"]],
    ["Homecoming Game", "Football weekend packs every downtown bar. Strategy?", ["Set cover charges early to keep the crowd upscale", "Stock top-shelf inventory twice as deep", "Add door staff to check IDs carefully", "Close private rooms for regular VIPs only"]],
    ["Autumn Prep", "Cooler weather returns for outdoor patio nights. Action?", ["Install propane heaters and wool blankets", "Update the menu with warm seasonal dishes", "Book acoustic trios for Friday evenings", "Close patio seating after October first"]]
  ]},
  { month: "October", icon: "🎭", list: [
    ["Masquerade Leak", "Someone leaked the guest list for the autumn gala. Your response?", ["Feed each suspect a fake time to trap the mole", "Switch venues last minute with coded invites", "Hire extra bouncers to check every ID twice", "Cancel the gala and send apologies out"]],
    ["Costume Entry", "Guests arrive in full masks at the club door. Rule?", ["Require quick ID check at a private side desk", "Issue stamped wristbands after verification", "Station discreet guards inside every hall", "Keep masks optional outside the main ballroom"]],
    ["Foggy Alley", "Thick October fog blinds exterior security cameras. Move?", ["Switch to thermal lights and foot patrols", "Lock all secondary doors from inside", "Require coded knocks for late deliveries", "Post a lookout by the front awning"]],
    ["Harvest Gala", "A rival don sends an expensive vintage crate. Call?", ["Have staff inspect seals before opening", "Thank him politely and keep it unopened", "Display it in the lounge with zero fanfare", "Return it with a courteous note"]],
    ["Pumpkin Front", "Our seasonal market stand pulls huge cash flow. Plan?", ["Deposit daily takings on varied schedules", "Use clean receipts to track every crate", "Offer leftover produce to local shelters", "Keep it open through early November"]],
    ["Blackout Prank", "Breakers trip right before midnight during the party. Fix?", ["Switch emergency glow strips on within seconds", "Guards hold exits calmly until lights return", "Reset the main panel with a flashlight", "Comp the next round to keep spirits high"]],
    ["Ghost Account", "An old vendor invoice keeps billing automatically. Action?", ["Freeze autopay and audit the last six months", "Demand signed proof of every delivery", "Close the account and open a fresh one", "Flag the bank to monitor for repeats"]],
    ["Late-Night Audit", "Halloween weekend leaves registers packed with cash. Step?", ["Count twice with two senior witnesses", "Secure deposits in the timed floor safe", "Cross-check bar tabs with inventory logs", "Leave small float cash for morning open"]]
  ]},
  { month: "November", icon: "🌧️", list: [
    ["Courtroom Witness", "A key witness agrees to testify against a captain. What is the play?", ["Retain the best defense team to shred his timeline", "Buy out his debt so he relocates out of state", "Dig up his past records to weaken credibility", "Prepare the captain for a short plea deal"]],
    ["Jury Pool", "Lawyers prep opening statements before the trial. Priority?", ["Focus strictly on weak physical evidence", "Organize clean character references early", "Keep media coverage calm and factual", "File motions to exclude hearsay notes"]],
    ["Rainy Surveillance", "A parked sedan sits outside our diner all afternoon. Move?", ["Have staff note the plate calmly without staring", "Use rear exits for regular office errands", "Keep conversations inside strictly benign", "Ask a local beat cop to check it out"]],
    ["Thanksgiving Feast", "Family elders gather for the annual club dinner. Rule?", ["Ban business talk until after dessert", "Assign trusted hosts to serve every table", "Seat old rivals on opposite ends warmly", "Close to the public for the entire evening"]],
    ["November Chill", "Boiler pressure drops inside the main building. Fix?", ["Call our licensed plumber for same-day service", "Bleed upper radiators to restore steady heat", "Run backup electric heaters in the office", "Schedule a full furnace replacement next spring"]],
    ["Black Friday Rush", "Downtown crowds jam our storefront retail front. Plan?", ["Queue guests neatly outside with hot cider", "Keep high-value items locked behind glass", "Add two cashiers to prevent bottlenecks", "Close early once daily targets hit"]],
    ["Sealed Brief", "Our attorney delivers a thick red-tabbed folder. Action?", ["Read it alone inside the locked back office", "Highlight key dates for every partner", "Store the original in the fireproof vault", "Destroy all loose scratch notes after"]],
    ["Year-End Forecast", "Treasurers project a strong finish to the year. Call?", ["Reinvest half into clean property fronts", "Set aside a healthy winter emergency reserve", "Reward loyal capos with performance bonuses", "Keep cash liquid until January clears"]]
  ]},
  { month: "December", icon: "🎄", list: [
    ["Year-End Summit", "All five families meet for the winter truce and split. Your stance?", ["Claim top territory backed by our highest score", "Propose a balanced split to keep profits flowing", "Form a quiet side pact with two smaller clans", "Hold our current turf and avoid new risks"]],
    ["Holiday Bonuses", "Staff await end-of-year envelopes at the club. Policy?", ["Scale payouts fairly by loyalty and score", "Deliver top envelopes personally with thanks", "Pair cash bonuses with extra paid days off", "Keep amounts flat to preserve cash reserves"]],
    ["Charity Toy Drive", "Neighborhood kids line up at our community hall. Move?", ["Sponsor full gift bags and hot cocoa anonymously", "Invite local press to spotlight the front", "Have younger recruits help organize boxes", "Double the budget from lounge profits"]],
    ["Snowed-In Airport", "A visiting partner's flight cancels in a blizzard. Action?", ["Book a suite and private car for the night", "Move our summit dinner to tomorrow evening", "Arrange a secure video briefing instead", "Send courier copies of the final agreement"]],
    ["New Year's Eve", "Champagne tables sell out a week before midnight. Plan?", ["Double floor security and check every coat", "Lock the safe before the countdown starts", "Stage backup cabs outside the main awning", "Raise door prices to keep the crowd elite"]],
    ["Winter Ledger", "Final yearly numbers lock on December 31st. Order?", ["Verify every monthly total with two auditors", "Archive signed books inside the offsite vault", "Publish top clan scores on the leaderboard", "Reset weekly tries for January launch"]],
    ["Gift Baskets", "Vendors send wine crates to every office door. Rule?", ["Log every gift and share evenly with staff", "Send crisp thank-you cards to key partners", "Keep personal favors strictly off the books", "Donate extras to the local food pantry"]],
    ["Midnight Toast", "One minute remains before the new year begins. Speech?", ["Honor loyalty, discipline, and next year's goals", "Keep it short and raise a glass to the crew", "Announce January's fresh scenario calendar", "Thank the beta members who built the clan"]]
  ]}
];

const SCENARIO_CATALOG = [];
MONTHLY_THEMES.forEach((mObj, mIdx) => {
  const mm = String(mIdx + 1).padStart(2, "0");
  mObj.list.forEach((item, sIdx) => {
    const nn = String(sIdx + 1).padStart(2, "0");
    SCENARIO_CATALOG.push({
      id: `scn-${mm}-${nn}`,
      month: mObj.month,
      monthIndex: mIdx,
      icon: mObj.icon,
      scenario: item[0],
      question: item[1],
      options: item[2],
      image: "/api/question-image"
    });
  });
});

const REPLIES_BY_SCENARIO = Object.fromEntries(
  SCENARIO_CATALOG.map((s) => [
    s.id,
    s.options.map((text, idx) => ({
      id: `${s.id}-r${idx + 1}`,
      label: `R${idx + 1}`,
      stance: idx === 0 ? "attack" : idx === 1 ? "negotiate" : "defend",
      text,
      points: RANK_POINTS[idx] ?? 5
    }))
  ])
);

const SEED_MEMBERS = [
  {
    username: "don_vance",
    photoUrl: "https://t.me/i/userpic/320/don_vance.jpg",
    adsWatched: 12,
    dailyAdsWatched: 0,
    dailyAdDate: "",
    dailyPostsCreated: 0,
    replyCredits: 1,
    peerRepliesReceived: 2,
    weeklyTries: WEEKLY_TRIES_MAX,
    lastAdAt: 0,
    weekKey: "",
    points: 1820,
    cash: 640,
    stats: { attack: 2, defend: 2, negotiate: 2 },
    year: 2026,
    calendar: { "2026-12": { pts: 260, ads: 12 } },
    usedScenariosByMonth: {}
  }
];

const MEMORY_MEMBERS = new Map(SEED_MEMBERS.map((m) => [m.username, structuredClone(m)]));
const currentNowMonthIdx = new Date().getMonth();
const seedScenario = SCENARIO_CATALOG.find((s) => s.monthIndex === currentNowMonthIdx) || SCENARIO_CATALOG[0];
const MEMORY_POSTS = [
  {
    id: "post-seed-01",
    author: "don_vance",
    scenarioId: seedScenario.id,
    month: seedScenario.month,
    monthIndex: seedScenario.monthIndex,
    icon: seedScenario.icon,
    scenario: seedScenario.scenario,
    text: seedScenario.question,
    stance: "defend",
    seedInput: "seed:don_vance",
    createdAt: Date.now(),
    replies: []
  }
];
const MEMORY_REWARD_EVENTS = new Set();

function hashSeedStance(seedInput) {
  let h = 2166136261;
  const str = String(seedInput || "mafia");
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 2 === 0 ? "attack" : "defend";
}

function currentWeekKey(now = new Date()) {
  const oneJan = new Date(now.getFullYear(), 0, 1);
  const week = Math.ceil(((now - oneJan) / 86400000 + oneJan.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${week}`;
}

function currentMonthKey(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function currentDayKey(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

function getActiveMonthInfo(now = new Date()) {
  const monthIndex = now.getMonth();
  return { monthIndex, monthName: MONTH_NAMES[monthIndex], monthKey: currentMonthKey(now) };
}

function normalizePath(pathname) {
  if (!pathname || pathname === "/") return "/";
  return pathname.replace(/\/+$/, "") || "/";
}

function parseUsername(initDataHeader) {
  try {
    const params = new URLSearchParams(initDataHeader || "");
    const rawUser = params.get("user");
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed && typeof parsed.username === "string" && parsed.username.trim()) {
        return parsed.username.trim();
      }
      if (parsed && parsed.id) {
        return `tg_${parsed.id}`;
      }
    }
  } catch (_) {}
  return "capo_guest";
}

function getMaxTries(env) {
  const n = Number(env && env.WEEKLY_TRIES_MAX);
  return Number.isInteger(n) && n > 0 ? n : WEEKLY_TRIES_MAX;
}

function getMaxDailyAds(env) {
  const n = Number(env && env.MAX_DAILY_ADS);
  return Number.isInteger(n) && n > 0 ? n : MAX_DAILY_ADS;
}

function getCooldownMs(env) {
  const rawSec = Number(env && env.AD_COOLDOWN_SECONDS);
  if (Number.isFinite(rawSec) && rawSec >= 0) {
    return Math.min(MAX_AD_COOLDOWN_MS, rawSec * 1000);
  }
  const minutes = Number(env && env.AD_COOLDOWN_MINUTES);
  if (Number.isFinite(minutes) && minutes >= 0) {
    return Math.min(MAX_AD_COOLDOWN_MS, minutes * 60 * 1000);
  }
  return AD_COOLDOWN_MS;
}

function isDebugEnabled(env) {
  return String((env && env.ADSGRAM_DEBUG) || "false") === "true";
}

function computeStageStatus(memberCount, adsgramDebug) {
  const isDebug = Boolean(adsgramDebug);
  const betaActive = isDebug || memberCount >= BETA_MEMBER_THRESHOLD;
  const prizePoolActive = memberCount >= PRIZE_POOL_MEMBER_THRESHOLD;
  const stage = prizePoolActive ? "prize-pool-live" : "beta-onboarding";
  return {
    memberCount,
    betaThreshold: BETA_MEMBER_THRESHOLD,
    prizePoolThreshold: PRIZE_POOL_MEMBER_THRESHOLD,
    betaActive,
    prizePoolActive,
    prizePoolCapped: prizePoolActive,
    stage
  };
}

function getKvBinding(env) {
  const candidate = (env && (env.MAFIA_KV || env.DB)) || null;
  if (candidate && typeof candidate.get === "function" && typeof candidate.put === "function") {
    return candidate;
  }
  return null;
}

function getD1Binding(env) {
  const candidate = (env && (env.MAFIA_DB || env.DB)) || null;
  if (candidate && typeof candidate.prepare === "function") {
    return candidate;
  }
  return null;
}

async function loadAllMembers(env) {
  const kv = getKvBinding(env);
  if (kv) {
    const raw = await kv.get("members_v1", { type: "json" });
    if (Array.isArray(raw) && raw.length > 0) {
      return new Map(raw.map((m) => [m.username, m]));
    }
    const seeded = Array.from(MEMORY_MEMBERS.values());
    await kv.put("members_v1", JSON.stringify(seeded));
    return new Map(seeded.map((m) => [m.username, m]));
  }
  const d1 = getD1Binding(env);
  if (d1) {
    await d1.prepare("CREATE TABLE IF NOT EXISTS mafia_store (k TEXT PRIMARY KEY, v TEXT NOT NULL)").run();
    const row = await d1.prepare("SELECT v FROM mafia_store WHERE k = ?1").bind("members_v1").first();
    if (row && row.v) {
      const parsed = JSON.parse(row.v);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return new Map(parsed.map((m) => [m.username, m]));
      }
    }
    const seeded = Array.from(MEMORY_MEMBERS.values());
    await d1.prepare("INSERT OR REPLACE INTO mafia_store (k, v) VALUES (?1, ?2)").bind("members_v1", JSON.stringify(seeded)).run();
    return new Map(seeded.map((m) => [m.username, m]));
  }
  return MEMORY_MEMBERS;
}

async function saveAllMembers(env, map) {
  const payload = JSON.stringify(Array.from(map.values()));
  const kv = getKvBinding(env);
  if (kv) {
    await kv.put("members_v1", payload);
    return;
  }
  const d1 = getD1Binding(env);
  if (d1) {
    await d1.prepare("INSERT OR REPLACE INTO mafia_store (k, v) VALUES (?1, ?2)").bind("members_v1", payload).run();
  }
}

async function loadAllPosts(env) {
  const kv = getKvBinding(env);
  if (kv) {
    const raw = await kv.get("user_posts_v1", { type: "json" });
    if (Array.isArray(raw)) return raw;
  }
  return MEMORY_POSTS;
}

async function saveAllPosts(env, posts) {
  const kv = getKvBinding(env);
  if (kv) {
    await kv.put("user_posts_v1", JSON.stringify(posts.slice(-300)));
  }
}

function normalizeMember(map, username, maxTries) {
  const now = new Date();
  const wk = currentWeekKey(now);
  const yr = now.getFullYear();
  const today = currentDayKey(now);

  if (!map.has(username)) {
    map.set(username, {
      username,
      photoUrl: `https://t.me/i/userpic/320/${encodeURIComponent(username)}.jpg`,
      adsWatched: 0,
      dailyAdsWatched: 0,
      dailyAdDate: today,
      dailyPostsCreated: 0,
      replyCredits: 0,
      peerRepliesReceived: 0,
      weeklyTries: maxTries,
      lastAdAt: 0,
      weekKey: wk,
      points: 120,
      cash: 150,
      stats: { attack: 1, defend: 1, negotiate: 1 },
      year: yr,
      calendar: {},
      usedScenariosByMonth: {}
    });
  }

  const m = map.get(username);
  m.calendar = m.calendar || {};
  m.usedScenariosByMonth = m.usedScenariosByMonth || {};
  m.stats = m.stats || { attack: 1, defend: 1, negotiate: 1 };
  if (typeof m.stats.attack !== "number") m.stats.attack = 1;
  if (typeof m.stats.defend !== "number") m.stats.defend = 1;
  if (typeof m.stats.negotiate !== "number") m.stats.negotiate = 1;
  if (typeof m.cash !== "number") m.cash = 0;
  if (typeof m.points !== "number") m.points = 0;
  if (typeof m.lastAdAt !== "number") m.lastAdAt = 0;
  if (m.dailyAdDate !== today) {
    m.dailyAdDate = today;
    m.dailyAdsWatched = 0;
    m.dailyPostsCreated = 0;
    m.replyCredits = 0;
  }
  if (typeof m.dailyAdsWatched !== "number") m.dailyAdsWatched = 0;
  if (typeof m.dailyPostsCreated !== "number") m.dailyPostsCreated = 0;
  if (typeof m.replyCredits !== "number") m.replyCredits = 0;
  if (typeof m.peerRepliesReceived !== "number") m.peerRepliesReceived = 0;
  if (m.weekKey !== wk) {
    m.weekKey = wk;
    m.weeklyTries = maxTries;
  }
  if (m.year !== yr) m.year = yr;
  if (m.weeklyTries > maxTries) m.weeklyTries = maxTries;
  return m;
}

function getUsedScenarioIdsForMonth(member, monthKey) {
  const map = (member && member.usedScenariosByMonth) || {};
  const list = map[monthKey];
  return Array.isArray(list) ? list : [];
}

function getPostQuota(member, monthKey = currentMonthKey()) {
  const usedInMonth = getUsedScenarioIdsForMonth(member, monthKey).length;
  const monthlyRemaining = Math.max(0, MAX_MONTHLY_POSTS - usedInMonth);
  const earned = Math.min(MAX_DAILY_POSTS, Math.floor((member.dailyAdsWatched || 0) / ADS_PER_POST));
  const used = member.dailyPostsCreated || 0;
  const dailyRemaining = Math.max(0, earned - used);
  return {
    adsPerPost: ADS_PER_POST,
    maxDailyPosts: MAX_DAILY_POSTS,
    maxMonthlyPosts: MAX_MONTHLY_POSTS,
    monthlyPostsUsed: usedInMonth,
    monthlyPostsRemaining: monthlyRemaining,
    postsEarned: earned,
    postsUsed: used,
    postsRemaining: Math.min(dailyRemaining, monthlyRemaining),
    replyCredits: member.replyCredits || 0
  };
}

function buildLeaders(map) {
  return Array.from(map.values())
    .sort((a, b) => b.points - a.points)
    .slice(0, 25)
    .map((m) => ({
      username: m.username,
      points: m.points,
      cash: m.cash || 0,
      stats: m.stats || { attack: 1, defend: 1, negotiate: 1 },
      adsWatched: m.adsWatched,
      peerRepliesReceived: m.peerRepliesReceived || 0
    }));
}

function detectImageMime(pathOrHeader, upstreamMime) {
  const lower = (pathOrHeader || "").toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (upstreamMime && upstreamMime.startsWith("image/")) return upstreamMime;
  return "image/jpeg";
}

function buildSplashBgJs() {
  return `export const SPLASH_BG_CONFIG = {
  imageUrl: "/api/splash-image",
  overlayColor: "rgba(6, 14, 34, 0.72)",
  position: "center center",
  size: "cover",
  repeat: "no-repeat"
};

export function applySplashBackground(targetId = "splash-screen") {
  const el = document.getElementById(targetId);
  if (!el) return;
  el.style.backgroundImage = \`linear-gradient(\${SPLASH_BG_CONFIG.overlayColor}, \${SPLASH_BG_CONFIG.overlayColor}), url("\${SPLASH_BG_CONFIG.imageUrl}")\`;
  el.style.backgroundPosition = SPLASH_BG_CONFIG.position;
  el.style.backgroundSize = SPLASH_BG_CONFIG.size;
  el.style.backgroundRepeat = SPLASH_BG_CONFIG.repeat;
}
`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = normalizePath(url.pathname);
    const maxTries = getMaxTries(env);
    const maxDailyAds = getMaxDailyAds(env);
    const cooldownMs = getCooldownMs(env);
    const adsgramDebug = isDebugEnabled(env);
    const activeMonth = getActiveMonthInfo();

    if (path === "/" || path === "/index.html") {
      return new Response(HTML_PAGE, {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" }
      });
    }
    if (path === "/index.js") {
      return new Response(INDEX_JS, {
        headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-cache" }
      });
    }
    if (path === "/SplashBackgroundFile.js") {
      return new Response(buildSplashBgJs(), {
        headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-cache" }
      });
    }

    if (path === "/scenarios.json") return Response.json(SCENARIO_CATALOG);
    if (path === "/replies.json") return Response.json(REPLIES_BY_SCENARIO);

    if (path === "/api/config" && request.method === "GET") {
      const membersMap = await loadAllMembers(env);
      const stageStatus = computeStageStatus(membersMap.size, adsgramDebug);
      const channelUrl = (env && env.CHANNEL_URL) || DEFAULT_CHANNEL_URL;
      return Response.json({
        adsgramBlockId: (env && env.ADSGRAM_BLOCK_ID) || "",
        adsgramDebug,
        channelUrl,
        maxWeeklyTries: maxTries,
        maxDailyAds,
        adsPerPost: ADS_PER_POST,
        maxDailyPosts: MAX_DAILY_POSTS,
        maxMonthlyPosts: MAX_MONTHLY_POSTS,
        statUpgradeCostPts: STAT_UPGRADE_COST_PTS,
        adSpendPtsCost: AD_SPEND_PTS_COST,
        cooldownMs,
        activeMonth: activeMonth.monthName,
        activeMonthIndex: activeMonth.monthIndex,
        activeMonthKey: activeMonth.monthKey,
        stageStatus,
        channelPrizes: CHANNEL_PRIZE_FEED.map((p) => ({ ...p, url: channelUrl })),
        newsHeadlines: NEWS_HEADLINES
      });
    }

    if (path === "/api/splash-image" || path === "/api/question-image") {
      const targetUrl =
        path === "/api/question-image"
          ? (env && env.QUESTION_IMAGE_URL) || DEFAULT_QUESTION_IMAGE
          : (env && env.GITHUB_IMAGE_URL) || DEFAULT_SPLASH_IMAGE;
      let upstream = await fetch(targetUrl);
      if (!upstream.ok) upstream = await fetch(DEFAULT_SPLASH_IMAGE);
      if (!upstream.ok) return new Response("Image fetch failed", { status: upstream.status });
      const headers = new Headers();
      headers.set("Content-Type", detectImageMime(targetUrl, upstream.headers.get("Content-Type")));
      headers.set("Cache-Control", "public, max-age=300");
      return new Response(upstream.body, { status: 200, headers });
    }

    if (path === "/api/session" && request.method === "GET") {
      const membersMap = await loadAllMembers(env);
      const username = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const member = normalizeMember(membersMap, username, maxTries);
      const allPosts = await loadAllPosts(env);
      const monthPosts = allPosts.filter((p) => {
        const pIdx = typeof p.monthIndex === "number"
          ? p.monthIndex
          : (SCENARIO_CATALOG.find((s) => s.id === p.scenarioId)?.monthIndex ?? activeMonth.monthIndex);
        return pIdx === activeMonth.monthIndex;
      });
      const stageStatus = computeStageStatus(membersMap.size, adsgramDebug);
      const channelUrl = (env && env.CHANNEL_URL) || DEFAULT_CHANNEL_URL;
      const usedScenarioIds = getUsedScenarioIdsForMonth(member, activeMonth.monthKey);
      const monthScenarios = SCENARIO_CATALOG.filter(
        (s) => s.monthIndex === activeMonth.monthIndex && !usedScenarioIds.includes(s.id)
      );
      return Response.json({
        username,
        dailyAdsWatched: member.dailyAdsWatched,
        maxDailyAds,
        quota: getPostQuota(member, activeMonth.monthKey),
        points: member.points,
        cash: member.cash || 0,
        stats: member.stats,
        statUpgradeCostPts: STAT_UPGRADE_COST_PTS,
        adSpendPtsCost: AD_SPEND_PTS_COST,
        nextAdAt: member.lastAdAt ? member.lastAdAt + cooldownMs : 0,
        activeMonth: activeMonth.monthName,
        activeMonthIndex: activeMonth.monthIndex,
        activeMonthKey: activeMonth.monthKey,
        usedScenarioIds,
        posts: monthPosts,
        scenarios: monthScenarios,
        repliesByScenario: REPLIES_BY_SCENARIO,
        leaders: buildLeaders(membersMap),
        stageStatus,
        channelPrizes: CHANNEL_PRIZE_FEED.map((p) => ({ ...p, url: channelUrl })),
        newsHeadlines: NEWS_HEADLINES
      });
    }

    if (path === "/api/stats/upgrade" && request.method === "POST") {
      const membersMap = await loadAllMembers(env);
      const username = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const member = normalizeMember(membersMap, username, maxTries);
      const body = await request.json().catch(() => ({}));
      const stat = String(body.stat || "").toLowerCase();
      if (!["attack", "defend", "negotiate"].includes(stat)) {
        return Response.json({ ok: false, error: "Invalid stat" }, { status: 400 });
      }
      if (member.points < STAT_UPGRADE_COST_PTS) {
        return Response.json({ ok: false, error: `Need ${STAT_UPGRADE_COST_PTS} pts to upgrade ${stat}.` }, { status: 400 });
      }
      member.points -= STAT_UPGRADE_COST_PTS;
      member.stats[stat] = (member.stats[stat] || 1) + 1;
      await saveAllMembers(env, membersMap);
      return Response.json({
        ok: true,
        points: member.points,
        cash: member.cash,
        stats: member.stats,
        leaders: buildLeaders(membersMap)
      });
    }

    if (path === "/api/questions/create" && request.method === "POST") {
      const membersMap = await loadAllMembers(env);
      const username = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const member = normalizeMember(membersMap, username, maxTries);
      const quota = getPostQuota(member, activeMonth.monthKey);
      if (quota.monthlyPostsRemaining <= 0) {
        return Response.json(
          { ok: false, error: `Monthly post limit reached (${MAX_MONTHLY_POSTS}/${MAX_MONTHLY_POSTS} for ${activeMonth.monthName}).` },
          { status: 403 }
        );
      }
      if (quota.postsRemaining <= 0) {
        return Response.json(
          { ok: false, error: "Watch 6 ads to unlock 1 post (24/24 = 4 posts max/day, 8/month).", quota },
          { status: 403 }
        );
      }
      const body = await request.json().catch(() => ({}));
      const scenario = SCENARIO_CATALOG.find(
        (s) => s.id === body.scenarioId && s.monthIndex === activeMonth.monthIndex
      );
      if (!scenario) {
        return Response.json(
          { ok: false, error: `Only ${activeMonth.monthName} scenarios can be posted this month.` },
          { status: 400 }
        );
      }
      const usedScenarioIds = getUsedScenarioIdsForMonth(member, activeMonth.monthKey);
      if (usedScenarioIds.includes(scenario.id)) {
        return Response.json(
          { ok: false, error: `You already used ${scenario.scenario} in ${activeMonth.monthName}. Pick another one until next month.` },
          { status: 409 }
        );
      }
      const firstInput = String(body.firstInput || `${username}:${scenario.id}:${Date.now()}`).trim();
      const stance = hashSeedStance(firstInput);
      member.usedScenariosByMonth[activeMonth.monthKey] = [...usedScenarioIds, scenario.id];
      const allPosts = await loadAllPosts(env);
      const post = {
        id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        author: username,
        scenarioId: scenario.id,
        month: scenario.month,
        monthIndex: scenario.monthIndex,
        monthKey: activeMonth.monthKey,
        icon: scenario.icon,
        scenario: scenario.scenario,
        text: scenario.question,
        stance,
        seedInput: firstInput,
        createdAt: Date.now(),
        replies: []
      };
      allPosts.unshift(post);
      member.dailyPostsCreated += 1;
      await saveAllMembers(env, membersMap);
      await saveAllPosts(env, allPosts);
      const updatedUsed = getUsedScenarioIdsForMonth(member, activeMonth.monthKey);
      const remainingScenarios = SCENARIO_CATALOG.filter(
        (s) => s.monthIndex === activeMonth.monthIndex && !updatedUsed.includes(s.id)
      );
      const monthPosts = allPosts.filter((p) => {
        const pIdx = typeof p.monthIndex === "number"
          ? p.monthIndex
          : (SCENARIO_CATALOG.find((s) => s.id === p.scenarioId)?.monthIndex ?? activeMonth.monthIndex);
        return pIdx === activeMonth.monthIndex;
      });
      return Response.json({
        ok: true,
        post,
        stance,
        quota: getPostQuota(member, activeMonth.monthKey),
        usedScenarioIds: updatedUsed,
        scenarios: remainingScenarios,
        posts: monthPosts,
        leaders: buildLeaders(membersMap)
      });
    }

    if (path === "/api/questions/reply" && request.method === "POST") {
      const membersMap = await loadAllMembers(env);
      const responder = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const responderMember = normalizeMember(membersMap, responder, maxTries);
      const body = await request.json().catch(() => ({}));
      const allPosts = await loadAllPosts(env);
      const post = allPosts.find((p) => p.id === body.postId);
      if (!post) {
        return Response.json({ ok: false, error: "Question not found" }, { status: 404 });
      }
      if (post.author === responder) {
        return Response.json({ ok: false, error: "Cannot reply to your own question" }, { status: 403 });
      }
      if (post.replies.some((r) => r.from === responder)) {
        return Response.json({ ok: false, error: "Already replied" }, { status: 409 });
      }
      if ((responderMember.replyCredits || 0) <= 0) {
        return Response.json(
          { ok: false, error: "Watch 1 ad to unlock reply points!" },
          { status: 403 }
        );
      }
      const options = REPLIES_BY_SCENARIO[post.scenarioId] || [];
      const chosen = options.find((r) => r.id === body.replyId);
      if (!chosen) {
        return Response.json({ ok: false, error: "Invalid reply for scenario" }, { status: 400 });
      }
      responderMember.replyCredits -= 1;

      const authorMember = normalizeMember(membersMap, post.author, maxTries);
      const defLvl = authorMember.stats?.defend || 1;
      const atkLvl = responderMember.stats?.attack || 1;
      const negLvl = responderMember.stats?.negotiate || 1;

      // Match stance bonus if reply aligns with post's rolled attack/defense stance
      const stanceMatch = chosen.stance === (post.stance || "defend");
      const rawPoints = chosen.points + (stanceMatch ? 10 : 0) + atkLvl * 2;
      const rawCashLoss = Math.max(10, Math.round(chosen.points * 1.5));
      const mitigation = Math.min(0.85, defLvl * 0.14);
      const shieldedCashLoss = Math.max(0, Math.round(rawCashLoss * (1 - mitigation)));
      const cashGain = Math.round(chosen.points * 1.2 + negLvl * 12);

      post.replies.push({
        from: responder,
        replyId: chosen.id,
        stance: chosen.stance,
        text: chosen.text,
        points: rawPoints,
        stanceMatch,
        shieldedCashLoss,
        createdAt: Date.now()
      });

      authorMember.peerRepliesReceived += 1;
      authorMember.points += Math.max(5, Math.round(rawPoints * (0.6 + mitigation * 0.4)));
      authorMember.cash = Math.max(0, (authorMember.cash || 0) - shieldedCashLoss);

      responderMember.points += rawPoints;
      responderMember.cash = (responderMember.cash || 0) + cashGain;

      const mk = currentMonthKey();
      responderMember.calendar[mk] = responderMember.calendar[mk] || { pts: 0, ads: 0 };
      responderMember.calendar[mk].pts += rawPoints;

      await saveAllMembers(env, membersMap);
      await saveAllPosts(env, allPosts);
      const monthPosts = allPosts.filter((p) => {
        const pIdx = typeof p.monthIndex === "number"
          ? p.monthIndex
          : (SCENARIO_CATALOG.find((s) => s.id === p.scenarioId)?.monthIndex ?? activeMonth.monthIndex);
        return pIdx === activeMonth.monthIndex;
      });
      return Response.json({
        ok: true,
        post,
        posts: monthPosts,
        quota: getPostQuota(responderMember, activeMonth.monthKey),
        points: responderMember.points,
        cash: responderMember.cash,
        pointsEarned: rawPoints,
        cashEarned: cashGain,
        stanceMatch,
        shieldedCashLoss,
        leaders: buildLeaders(membersMap)
      });
    }

    if (path === "/api/ad/reward" && request.method === "GET") {
      const telegramId = (url.searchParams.get("userid") || url.searchParams.get("userId") || "").trim();
      const eventId = (url.searchParams.get("event_id") || "").trim();
      if (!telegramId) {
        return Response.json({ ok: false, error: "Missing userid" }, { status: 400 });
      }
      const dedupKey = eventId ? `ev:${eventId}` : `tg:${telegramId}:${currentDayKey()}:${Math.floor(Date.now() / 5000)}`;
      if (MEMORY_REWARD_EVENTS.has(dedupKey)) {
        return Response.json({ ok: true, deduplicated: true, userid: telegramId });
      }
      MEMORY_REWARD_EVENTS.add(dedupKey);
      const membersMap = await loadAllMembers(env);
      const member = normalizeMember(membersMap, `tg_${telegramId}`, maxTries);
      if (member.dailyAdsWatched < maxDailyAds) {
        member.lastAdAt = Date.now();
        member.dailyAdsWatched += 1;
        member.adsWatched += 1;
        member.replyCredits += 1;
        const mk = currentMonthKey();
        member.calendar[mk] = member.calendar[mk] || { pts: 0, ads: 0 };
        member.calendar[mk].ads += 1;
        await saveAllMembers(env, membersMap);
      }
      return Response.json({
        ok: true,
        userid: telegramId,
        dailyAdsWatched: member.dailyAdsWatched,
        maxDailyAds,
        quota: getPostQuota(member, activeMonth.monthKey)
      });
    }

    if (path === "/api/ad/claim" && request.method === "POST") {
      const membersMap = await loadAllMembers(env);
      const username = parseUsername(request.headers.get("X-Telegram-Init-Data"));
      const member = normalizeMember(membersMap, username, maxTries);
      const body = await request.json().catch(() => ({}));
      const payWithPts = Boolean(body.payWithPts);

      if (member.dailyAdsWatched >= maxDailyAds) {
        return Response.json({ ok: false, error: "Daily ad cap reached (24/24)" }, { status: 429 });
      }
      const nowMs = Date.now();
      const elapsedMs = member.lastAdAt ? nowMs - member.lastAdAt : cooldownMs;
      if (!payWithPts && cooldownMs > 0 && elapsedMs < cooldownMs) {
        return Response.json({ ok: false, error: "Ad cooldown active (1.5m max)", nextAdAt: member.lastAdAt + cooldownMs }, { status: 429 });
      }
      if (payWithPts) {
        if (member.points < AD_SPEND_PTS_COST) {
          return Response.json({ ok: false, error: `Need ${AD_SPEND_PTS_COST} pts to unlock an ad credit.` }, { status: 400 });
        }
        member.points -= AD_SPEND_PTS_COST;
        member.cash = (member.cash || 0) + 35;
      } else {
        member.lastAdAt = nowMs;
      }
      member.dailyAdsWatched += 1;
      member.adsWatched += 1;
      member.replyCredits += 1;
      const mk = currentMonthKey();
      member.calendar[mk] = member.calendar[mk] || { pts: 0, ads: 0 };
      member.calendar[mk].ads += 1;
      await saveAllMembers(env, membersMap);
      return Response.json({
        ok: true,
        dailyAdsWatched: member.dailyAdsWatched,
        maxDailyAds,
        points: member.points,
        cash: member.cash,
        quota: getPostQuota(member, activeMonth.monthKey),
        nextAdAt: payWithPts ? (member.lastAdAt ? member.lastAdAt + cooldownMs : 0) : member.lastAdAt + cooldownMs,
        leaders: buildLeaders(membersMap)
      });
    }

    if (path === "/api/members" && request.method === "GET") {
      const membersMap = await loadAllMembers(env);
      const stageStatus = computeStageStatus(membersMap.size, adsgramDebug);
      return Response.json({ maxDailyAds, adsPerPost: ADS_PER_POST, maxDailyPosts: MAX_DAILY_POSTS, maxMonthlyPosts: MAX_MONTHLY_POSTS, stageStatus, members: Array.from(membersMap.values()) });
    }

    if (path === "/api/leaderboard" && request.method === "GET") {
      const membersMap = await loadAllMembers(env);
      const stageStatus = computeStageStatus(membersMap.size, adsgramDebug);
      const channelUrl = (env && env.CHANNEL_URL) || DEFAULT_CHANNEL_URL;
      return Response.json({
        statusLabel: stageStatus.prizePoolActive ? "Prize Pool Live" : "Beta Onboarding (Uncapped until 15 members)",
        stageStatus,
        channelPrizes: CHANNEL_PRIZE_FEED.map((p) => ({ ...p, url: channelUrl })),
        leaders: buildLeaders(membersMap)
      });
    }

    return new Response("Not found", { status: 404 });
  }
};

const HTML_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>Mafia's Online</title>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <script src="https://sad.adsgram.ai/js/sad.min.js"></script>
  <style>
    :root { --bg:#070b14; --panel:#101827; --card:#162235; --text:#f3f6fb; --muted:#9fb0c9; --accent:#d4af37; --border:rgba(255,255,255,0.12); --led:#22ff88; }
    * { box-sizing:border-box; -webkit-user-select:none; user-select:none; }
    html, body { margin:0; padding:0; width:100%; height:100dvh; overflow:hidden; background:var(--bg); color:var(--text); font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; }
    #splash-screen { position:fixed; inset:0; z-index:9999; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:24px; text-align:center; background-color:#0b1936; transition:opacity 0.4s ease, visibility 0.4s ease; }
    #splash-screen.splash-hidden { opacity:0; visibility:hidden; pointer-events:none; }
    .typewriter-text { margin:0; font-size:26px; font-weight:800; color:var(--accent); border-right:2px solid var(--accent); padding-right:5px; min-height:34px; }
    .splash-lang-tag { margin-top:6px; font-size:11px; color:#cbd5e1; letter-spacing:0.08em; text-transform:uppercase; }
    .loading-track { width:220px; max-width:80vw; height:8px; margin-top:16px; border-radius:999px; background:rgba(255,255,255,0.18); border:1px solid rgba(212,175,55,0.4); overflow:hidden; }
    .loading-fill { width:0%; height:100%; border-radius:999px; background:linear-gradient(90deg, #b88a1c, #f6d365, #d4af37); transition:width 0.15s linear; }
    #app-root { display:none; height:100dvh; flex-direction:column; overflow:hidden; }
    .news-ticker-bar { flex-shrink:0; display:flex; align-items:center; gap:8px; padding:5px 10px; background:#030812; border-bottom:1px solid rgba(34,255,136,0.4); text-decoration:none; overflow:hidden; }
    .news-badge { flex-shrink:0; background:#ef4444; color:#fff; font-size:9px; font-weight:800; letter-spacing:0.08em; padding:2px 6px; border-radius:4px; animation:newsPulse 1.4s infinite; }
    @keyframes newsPulse { 0%,100% { opacity:1; } 50% { opacity:0.6; } }
    .ticker-window { flex:1; min-width:0; overflow:hidden; white-space:nowrap; }
    .ticker-track { display:inline-block; padding-left:100%; font-family:"Courier New", ui-monospace, SFMono-Regular, monospace; font-size:11px; font-weight:700; color:var(--led); letter-spacing:0.04em; text-shadow:0 0 8px rgba(34,255,136,0.65); animation:tickerScroll 26s linear infinite; }
    @keyframes tickerScroll { 0% { transform:translateX(0); } 100% { transform:translateX(-100%); } }
    .brand-title-bar { flex-shrink:0; text-align:center; padding:5px 10px 3px; background:rgba(7,11,20,0.96); border-bottom:1px solid rgba(212,175,55,0.22); }
    .brand-title { margin:0; font-size:18px; font-weight:900; letter-spacing:0.08em; text-transform:uppercase; color:var(--accent); text-shadow:0 2px 10px rgba(212,175,55,0.35); }
    .top-header { flex-shrink:0; display:flex; align-items:center; justify-content:space-between; gap:6px; padding:6px 10px; background:rgba(16,24,39,0.96); border-bottom:1px solid var(--border); }
    .btn { background:var(--card); color:var(--text); border:1px solid var(--border); border-radius:8px; padding:7px 10px; font-size:11px; font-weight:600; cursor:pointer; text-decoration:none; display:inline-flex; align-items:center; justify-content:center; gap:4px; }
    .btn:disabled { opacity:0.5; cursor:not-allowed; }
    .btn-gold { background:var(--accent); color:#090d16; border:none; }
    .dashboard { flex:1; min-height:0; width:100%; max-width:520px; margin:0 auto; display:flex; flex-direction:column; overflow:hidden; }
    .top-half-stage { position:relative; flex:1 1 50%; min-height:0; width:100%; overflow:hidden; background:#090e1a; border-bottom:2px solid var(--accent); }
    .comic-stage-img { width:100%; height:100%; object-fit:cover; object-position:center top; display:block; transition:filter 0.25s ease, transform 0.25s ease; }
    .top-half-stage.panel-open .comic-stage-img { filter:brightness(0.28) blur(1px); transform:scale(1.02); }
    .top-stage-overlay { position:absolute; inset:0; background:rgba(3,7,18,0.62); display:none; flex-direction:column; padding:8px; gap:6px; z-index:10; }
    .top-stage-overlay.open { display:flex; }
    .guide-loop-wrap { position:absolute; left:10px; right:10px; bottom:10px; z-index:5; pointer-events:none; display:flex; justify-content:center; transition:opacity 0.25s ease; }
    .top-half-stage.panel-open .guide-loop-wrap { opacity:0; }
    .guide-pill { max-width:94%; background:rgba(7,11,20,0.84); border:1.5px solid rgba(212,175,55,0.75); border-radius:10px; padding:7px 12px; font-size:11px; line-height:1.35; text-align:center; color:#f8fafc; box-shadow:0 6px 18px rgba(0,0,0,0.55); backdrop-filter:blur(4px); overflow:hidden; clip-path:inset(0 0 100% 0); opacity:0; transform:translateY(6px); transition:clip-path 0.55s cubic-bezier(0.22,1,0.36,1), opacity 0.5s ease, transform 0.5s ease; }
    .guide-pill.blinds-down, .guide-pill.show { clip-path:inset(0 0 0 0); opacity:1; transform:translateY(0); }
    .guide-pill.fade-out { clip-path:inset(0 0 0 0); opacity:0; transform:translateY(-4px); }
    .guide-pill strong { color:var(--accent); }
    .bottom-half-dock { flex:0 0 auto; max-height:52%; width:100%; padding:8px 12px 10px; display:flex; flex-direction:column; justify-content:center; gap:6px; background:var(--bg); overflow:hidden; }
    .quota-bar { width:100%; flex-shrink:0; display:grid; grid-template-columns:repeat(4,1fr); gap:5px; padding:6px; border-radius:10px; background:var(--panel); border:1px solid var(--border); font-size:10px; text-align:center; }
    .stats-strip { width:100%; display:grid; grid-template-columns:repeat(3,1fr); gap:5px; }
    .stat-btn { background:var(--panel); color:var(--text); border:1px solid rgba(212,175,55,0.32); border-radius:8px; padding:5px 6px; font-size:10px; font-weight:700; cursor:pointer; }
    .action-grid { width:100%; display:grid; grid-template-columns:repeat(3,1fr); gap:6px; }
    .action-grid .btn { padding:9px 8px; font-size:11px; border-radius:9px; }
    .action-grid .btn.active-tab { border-color:var(--accent); box-shadow:0 0 0 1px rgba(212,175,55,0.45); }
    .prize-banner { width:100%; background:rgba(212,175,55,0.12); border:1px solid rgba(212,175,55,0.38); border-radius:10px; padding:6px 10px; font-size:10px; color:#f8fafc; display:flex; align-items:center; justify-content:space-between; gap:8px; }
    .panel-title { position:relative; z-index:2; flex-shrink:0; font-size:12px; font-weight:700; color:var(--accent); display:flex; justify-content:space-between; align-items:center; background:rgba(10,16,30,0.88); padding:6px 8px; border-radius:8px; border:1px solid rgba(212,175,55,0.4); }
    .panel-scroll { position:relative; z-index:2; flex:1; min-height:0; overflow-y:auto; display:flex; flex-direction:column; gap:6px; padding-right:2px; -webkit-overflow-scrolling:touch; }
    .post-card { background:rgba(16,24,39,0.88); border:1px solid rgba(255,255,255,0.22); border-radius:9px; padding:8px; font-size:11px; backdrop-filter:blur(3px); }
    .post-meta { font-size:10px; color:#cbd5e1; margin-bottom:3px; }
    .stance-tag { display:inline-block; padding:1px 6px; border-radius:999px; font-size:9px; font-weight:800; text-transform:uppercase; background:rgba(212,175,55,0.2); color:var(--accent); margin-left:4px; }
    .reply-grid { display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-top:6px; }
    .reply-btn { text-align:left; background:rgba(30,48,77,0.92); color:var(--text); border:1px solid rgba(255,255,255,0.22); border-radius:6px; padding:6px 7px; font-size:10px; cursor:pointer; }
    .reply-btn:disabled { opacity:0.55; cursor:not-allowed; }
    .leader-row { display:flex; justify-content:space-between; align-items:center; padding:7px 8px; border-radius:8px; background:rgba(16,24,39,0.88); border:1px solid rgba(255,255,255,0.22); font-size:11px; backdrop-filter:blur(3px); }
    .prize-link { display:block; padding:8px; border-radius:8px; background:rgba(20,30,50,0.9); color:#f8fafc; border:1px solid rgba(212,175,55,0.45); font-size:11px; text-decoration:none; backdrop-filter:blur(3px); }
    .scenario-item { background:rgba(16,24,39,0.88); border:1px solid rgba(255,255,255,0.22); border-radius:9px; padding:9px; cursor:pointer; font-size:11px; text-align:left; color:var(--text); backdrop-filter:blur(3px); }
    .scenario-item:hover { border-color:var(--accent); }
    .reply-picker-card { background:rgba(16,24,39,0.92); border:1px solid rgba(212,175,55,0.45); border-radius:10px; padding:9px; display:flex; flex-direction:column; gap:6px; backdrop-filter:blur(4px); }
    .seed-input { width:100%; background:rgba(10,16,30,0.92); color:var(--text); border:1px solid rgba(212,175,55,0.45); border-radius:8px; padding:7px 9px; font-size:11px; }
  </style>
</head>
<body>
  <div id="splash-screen">
    <h1 id="splash-typewriter" class="typewriter-text"></h1>
    <div id="splash-lang-tag" class="splash-lang-tag">English</div>
    <div class="loading-track"><div id="splash-loading-fill" class="loading-fill"></div></div>
    <p id="browser-telegram-notice" style="display:none;margin-top:12px;font-size:12px;color:#e2e8f0;"></p>
  </div>
  <div id="app-root">
    <a id="news-ticker-link" class="news-ticker-bar" href="https://t.me/whisperchannels" target="_blank" rel="noopener noreferrer">
      <span class="news-badge">LIVE</span>
      <div class="ticker-window">
        <span id="news-ticker-text" class="ticker-track">NEW POST: #prize reward + post live in @whisperchannels • 1.5m ad cap • 8 posts/month!</span>
      </div>
    </a>
    <div class="brand-title-bar">
      <h1 class="brand-title">Mafia's Online</h1>
    </div>
    <header class="top-header">
      <div style="display:flex;gap:6px;align-items:center;">
        <a id="channel-link" class="btn" href="https://t.me/whisperchannels" target="_blank" rel="noopener noreferrer">#prize Channel</a>
        <span id="stage-badge" style="font-size:10px;color:var(--accent);font-weight:700;">Beta Onboarding</span>
      </div>
      <strong id="member-progress" style="font-size:10px;color:var(--muted);">1/15 to Pool</strong>
    </header>
    <main class="dashboard">
      <section id="top-half-stage" class="top-half-stage">
        <img class="comic-stage-img" src="/api/question-image" alt="Mafia Comic Scene" draggable="false" />
        <div class="guide-loop-wrap">
          <div id="guide-pill" class="guide-pill blinds-down">1.5m ad cap • Up to 8 posts/month • Tap <strong>🛡️ Clan Board</strong> to defend &amp; reply.</div>
        </div>
        <div id="clanboard-panel" class="top-stage-overlay">
          <div class="panel-title">
            <span id="clanboard-panel-title">🛡️ Clan Board</span>
            <button id="close-clanboard-btn" class="btn" type="button">Close</button>
          </div>
          <div id="feed-view" class="panel-scroll"></div>
        </div>
        <div id="leaderboard-panel" class="top-stage-overlay">
          <div class="panel-title">
            <span>🏆 Leaderboard &amp; #prize</span>
            <button id="close-leaderboard-btn" class="btn" type="button">Close</button>
          </div>
          <div class="panel-scroll">
            <div id="leaders-view" style="display:flex;flex-direction:column;gap:5px;"></div>
            <div class="panel-title" style="margin-top:8px;"><span>Channel #prize reward + post</span></div>
            <div id="channel-prizes-view" style="display:flex;flex-direction:column;gap:5px;"></div>
          </div>
        </div>
        <div id="ask-panel" class="top-stage-overlay">
          <div class="panel-title">
            <span id="ask-panel-title">❓ Monthly Scenarios</span>
            <button id="close-ask-btn" class="btn" type="button">Close</button>
          </div>
          <input id="seed-input" class="seed-input" type="text" maxlength="60" placeholder="First user's input (rolls Attack or Defense stance)..." />
          <div id="scenario-list" class="panel-scroll"></div>
        </div>
      </section>
      <section class="bottom-half-dock">
        <div class="quota-bar">
          <span id="pts-stat">Pts: 0</span>
          <span id="cash-stat">Cash: $0</span>
          <span id="ads-stat">Ads: 0/24</span>
          <span id="posts-stat">Month: 0/8</span>
        </div>
        <div class="stats-strip">
          <button id="upg-attack-btn" class="stat-btn" type="button">⚔️ Atk 1 (120p)</button>
          <button id="upg-defend-btn" class="stat-btn" type="button">🛡️ Def 1 (120p)</button>
          <button id="upg-negotiate-btn" class="stat-btn" type="button">🤝 Neg 1 (120p)</button>
        </div>
        <div class="action-grid">
          <button id="open-clanboard-btn" class="btn" type="button">🛡️ Clan Board</button>
          <button id="open-leaderboard-btn" class="btn" type="button">🏆 Leaderboard</button>
          <button id="open-ask-btn" class="btn" type="button">❓ Ask (8/mo)</button>
          <button id="watch-ad-btn" class="btn btn-gold" type="button">▶ Ad (1.5m)</button>
          <button id="spend-pts-ad-btn" class="btn" type="button" style="grid-column:span 2;">💎 Spend 80 Pts → Ad Credit + $35 Score Cash</button>
        </div>
        <div class="prize-banner">
          <span><strong>#prize reward + post</strong> drops live in channel</span>
          <a id="prize-cta-link" class="btn btn-gold" href="https://t.me/whisperchannels" target="_blank" rel="noopener noreferrer">Open</a>
        </div>
      </section>
    </main>
  </div>
  <script type="module">
    import { applySplashBackground } from "./SplashBackgroundFile.js";
    applySplashBackground("splash-screen");
  </script>
  <script src="/index.js"></script>
</body>
</html>`;

const INDEX_JS = `const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];
const SPLASH_SEQUENCE = [
  { lang: "English", text: "Mafia's Online" },
  { lang: "Russian", text: "Мафия Онлайн" },
  { lang: "German", text: "Mafia Online" },
  { lang: "Bemba", text: "Mafia Pa Intaneti" },
  { lang: "English", text: "Mafia's Online" }
];
const GUIDE_TIPS = [
  "Ads capped at <strong>1.5m</strong> • Up to <strong>8 posts/month</strong> • Tap <strong>🛡️ Clan Board</strong> to defend.",
  "Upgrade <strong>Atk / Def / Neg</strong> with pts to shield cash &amp; pts on Clan Board.",
  "Enter your first input in <strong>❓ Ask</strong> to roll <strong>Attack</strong> or <strong>Defense</strong>, or spend 80 pts for an ad."
];
let guideIdx = 0;
let guideTimer = null;
let guideFadeTimer = null;
const state = {
  username: "capo_guest",
  dailyAdsWatched: 0,
  maxDailyAds: 24,
  points: 0,
  cash: 0,
  stats: { attack: 1, defend: 1, negotiate: 1 },
  statUpgradeCostPts: 120,
  adSpendPtsCost: 80,
  activeMonth: MONTH_NAMES[new Date().getMonth()],
  activeMonthIndex: new Date().getMonth(),
  activeMonthKey: "",
  usedScenarioIds: [],
  quota: { postsEarned: 0, postsUsed: 0, postsRemaining: 0, maxDailyPosts: 4, maxMonthlyPosts: 8, monthlyPostsUsed: 0, monthlyPostsRemaining: 8, replyCredits: 0 },
  scenarios: [],
  repliesByScenario: {},
  posts: [],
  leaders: [],
  channelPrizes: [],
  newsHeadlines: [],
  stageStatus: { memberCount: 1, prizePoolThreshold: 15, prizePoolActive: false },
  nextAdAt: 0,
  activeReplyPostId: null
};
let adsgramController = null;
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
function playBlindsThenFadeLoop(resetIndex = false) {
  const pill = document.getElementById("guide-pill");
  if (!pill) return;
  if (guideTimer) { clearInterval(guideTimer); guideTimer = null; }
  if (guideFadeTimer) { clearTimeout(guideFadeTimer); guideFadeTimer = null; }
  if (resetIndex) guideIdx = 0;
  const showBlinds = () => {
    pill.innerHTML = GUIDE_TIPS[guideIdx];
    pill.classList.remove("show", "fade-out", "blinds-down");
    void pill.offsetWidth;
    pill.classList.add("blinds-down");
    guideFadeTimer = setTimeout(() => {
      pill.classList.remove("blinds-down");
      pill.classList.add("fade-out");
    }, 2200);
  };
  showBlinds();
  guideTimer = setInterval(() => {
    guideIdx = (guideIdx + 1) % GUIDE_TIPS.length;
    showBlinds();
  }, 3400);
}
async function runSplashTypewriter() {
  const el = document.getElementById("splash-typewriter");
  const langEl = document.getElementById("splash-lang-tag");
  const fillEl = document.getElementById("splash-loading-fill");
  if (!el) return;
  for (let s = 0; s < SPLASH_SEQUENCE.length; s++) {
    const item = SPLASH_SEQUENCE[s];
    if (langEl) langEl.textContent = item.lang;
    el.textContent = "";
    for (let i = 1; i <= item.text.length; i++) {
      el.textContent = item.text.slice(0, i);
      const pct = Math.round(((s + i / item.text.length) / SPLASH_SEQUENCE.length) * 100);
      if (fillEl) fillEl.style.width = pct + "%";
      await sleep(38);
    }
    await sleep(180);
  }
  if (fillEl) fillEl.style.width = "100%";
}
function isInsideTelegram() {
  const tg = window.Telegram && window.Telegram.WebApp;
  return Boolean(tg && ((tg.initData && tg.initData.length > 0) || (tg.initDataUnsafe && tg.initDataUnsafe.user)));
}
function getInitData() {
  return (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) || "";
}
function renderNewsTicker() {
  const ticker = document.getElementById("news-ticker-text");
  if (!ticker) return;
  const items = state.newsHeadlines && state.newsHeadlines.length
    ? state.newsHeadlines
    : ["NEW POST: #prize reward + post live in @whisperchannels • 1.5m ad cap • 8 posts/month!"];
  ticker.textContent = items.join("   ///   ");
}
function syncUI() {
  document.getElementById("pts-stat").textContent = `Pts: ${state.points}`;
  document.getElementById("cash-stat").textContent = `Cash: $${state.cash}`;
  document.getElementById("ads-stat").textContent = `Ads: ${state.dailyAdsWatched}/${state.maxDailyAds}`;
  document.getElementById("posts-stat").textContent = `Month: ${state.quota.monthlyPostsUsed || 0}/${state.quota.maxMonthlyPosts || 8}`;
  const stg = state.stats || { attack: 1, defend: 1, negotiate: 1 };
  const cost = state.statUpgradeCostPts || 120;
  document.getElementById("upg-attack-btn").textContent = `⚔️ Atk ${stg.attack} (${cost}p)`;
  document.getElementById("upg-defend-btn").textContent = `🛡️ Def ${stg.defend} (${cost}p)`;
  document.getElementById("upg-negotiate-btn").textContent = `🤝 Neg ${stg.negotiate} (${cost}p)`;
  const st = state.stageStatus || {};
  document.getElementById("stage-badge").textContent = st.prizePoolActive ? "Prize Pool Live" : "Beta Onboarding";
  document.getElementById("member-progress").textContent = st.prizePoolActive
    ? `${st.memberCount} Members • Live`
    : `${st.memberCount}/${st.prizePoolThreshold} to Pool`;
  const adBtn = document.getElementById("watch-ad-btn");
  const remMs = Math.max(0, state.nextAdAt - Date.now());
  adBtn.disabled = state.dailyAdsWatched >= state.maxDailyAds || remMs > 0;
  if (remMs > 0) {
    const mins = Math.floor(remMs / 60000);
    const secs = Math.floor((remMs % 60000) / 1000);
    adBtn.textContent = `Next ${mins}:${String(secs).padStart(2, "0")}`;
  } else {
    adBtn.textContent = "▶ Ad (1.5m)";
  }
  const spendBtn = document.getElementById("spend-pts-ad-btn");
  spendBtn.disabled = state.dailyAdsWatched >= state.maxDailyAds || state.points < (state.adSpendPtsCost || 80);
}
function renderLeaders() {
  const el = document.getElementById("leaders-view");
  el.innerHTML = (state.leaders || []).map((r, i) =>
    `<div class="leader-row"><span>#${i + 1} @${r.username} • 🛡️${r.stats?.defend || 1}</span><strong>${r.points} pts • $${r.cash || 0}</strong></div>`
  ).join("");
}
function renderChannelPrizes() {
  const el = document.getElementById("channel-prizes-view");
  el.innerHTML = (state.channelPrizes || []).map((p) =>
    `<a class="prize-link" href="${p.url}" target="_blank" rel="noopener noreferrer">
      <div style="font-weight:700;color:var(--accent);">${p.tag} — ${p.title}</div>
      <div style="color:#cbd5e1;font-size:10px;margin-top:2px;">${p.detail}</div>
    </a>`
  ).join("");
}
function renderScenarioModalList() {
  const worldMonthIdx = new Date().getMonth();
  const worldMonthName = MONTH_NAMES[worldMonthIdx];
  const titleEl = document.getElementById("ask-panel-title");
  const monthScenarios = (state.scenarios || []).filter(
    (s) => s.monthIndex === worldMonthIdx && !(state.usedScenarioIds || []).includes(s.id)
  );
  const leftMonthPosts = Math.max(0, (state.quota.maxMonthlyPosts || 8) - (state.quota.monthlyPostsUsed || 0));
  if (titleEl) {
    titleEl.textContent = `❓ ${worldMonthName} (${leftMonthPosts}/8 left)`;
  }
  const list = document.getElementById("scenario-list");
  if (leftMonthPosts <= 0) {
    list.innerHTML = `<div class="post-card">Monthly limit reached (8/8 posts for ${worldMonthName}).</div>`;
    return;
  }
  if (!monthScenarios.length) {
    list.innerHTML = `<div class="post-card">You have used all 8 ${worldMonthName} scenarios for this month.</div>`;
    return;
  }
  list.innerHTML = monthScenarios.map((s) =>
    `<button class="scenario-item" data-sid="${s.id}" type="button">
      <div style="font-weight:700;color:var(--accent);margin-bottom:2px;">${s.icon} ${s.month} — ${s.scenario}</div>
      <div>${s.question}</div>
    </button>`
  ).join("");
  list.querySelectorAll(".scenario-item").forEach((btn) => {
    btn.addEventListener("click", () => handleCreatePost(btn.dataset.sid));
  });
}
function renderFeed() {
  const worldMonthIdx = new Date().getMonth();
  const worldMonthName = MONTH_NAMES[worldMonthIdx];
  const clanTitle = document.getElementById("clanboard-panel-title");
  const monthPosts = (state.posts || []).filter((post) => {
    if (typeof post.monthIndex === "number") return post.monthIndex === worldMonthIdx;
    if (post.month) return post.month === worldMonthName;
    return true;
  });
  if (clanTitle) {
    clanTitle.textContent = `🛡️ ${worldMonthName} Clan Board (Def Lv.${state.stats?.defend || 1})`;
  }
  const feed = document.getElementById("feed-view");
  if (!monthPosts.length) {
    feed.innerHTML = `<div class="post-card">No ${worldMonthName} mafia questions yet. Watch 6 ads to unlock 1 post.</div>`;
    return;
  }
  feed.innerHTML = monthPosts.map((post) => {
    const isAuthor = post.author === state.username;
    const opts = state.repliesByScenario[post.scenarioId] || [];
    const alreadyReplied = (post.replies || []).some((r) => r.from === state.username);
    const hasCredit = (state.quota.replyCredits || 0) > 0;
    const isOpen = state.activeReplyPostId === post.id;
    let actionHtml = "";
    if (isAuthor) {
      actionHtml = `<div class="post-meta">Your post • Replies: ${(post.replies || []).length}</div>`;
    } else if (alreadyReplied) {
      actionHtml = `<div class="post-meta">Replied • ${(post.replies || []).length} total</div>`;
    } else if (!isOpen) {
      actionHtml = `<button class="btn btn-gold reply-open-btn" data-pid="${post.id}" type="button" style="margin-top:6px;">Open Reply Card</button>`;
    } else {
      actionHtml = `<div class="reply-picker-card" style="margin-top:6px;">
        <div class="panel-title"><span>Pick Reply Card</span><button class="btn reply-cancel-btn" type="button">Hide</button></div>
        <div class="reply-grid">${opts.map((o) =>
          `<button class="reply-btn" data-pid="${post.id}" data-rid="${o.id}" type="button">${o.label} [${o.stance}] (+${o.points}): ${o.text}</button>`
        ).join("")}</div>
        ${!hasCredit ? '<div class="post-meta" style="color:var(--accent);">Watch 1 ad or spend 80 pts to unlock reply points.</div>' : ""}
      </div>`;
    }
    return `<div class="post-card">
      <div class="post-meta">${post.icon || "🎭"} @${post.author} • ${post.scenario || post.scenarioId} <span class="stance-tag">${post.stance || "defend"}</span></div>
      <div>${post.text}</div>
      ${actionHtml}
    </div>`;
  }).join("");
  feed.querySelectorAll(".reply-open-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeReplyPostId = btn.dataset.pid;
      renderFeed();
    });
  });
  feed.querySelectorAll(".reply-cancel-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeReplyPostId = null;
      renderFeed();
    });
  });
  feed.querySelectorAll(".reply-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if ((state.quota.replyCredits || 0) <= 0) {
        alert("Watch 1 ad or spend 80 pts to unlock reply points!");
        return;
      }
      const res = await fetch("/api/questions/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": getInitData() },
        body: JSON.stringify({ postId: btn.dataset.pid, replyId: btn.dataset.rid })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.error || "Watch 1 ad to unlock reply points!");
        return;
      }
      state.activeReplyPostId = null;
      state.posts = data.posts || state.posts;
      state.leaders = data.leaders || state.leaders;
      state.quota = data.quota || state.quota;
      state.points = data.points ?? state.points;
      state.cash = data.cash ?? state.cash;
      renderFeed();
      renderLeaders();
      syncUI();
    });
  });
}
async function loadSession() {
  const [cfgRes, sesRes] = await Promise.all([
    fetch("/api/config"),
    fetch("/api/session", { headers: { "X-Telegram-Init-Data": getInitData() } })
  ]);
  if (cfgRes.ok) {
    const cfg = await cfgRes.json();
    state.maxDailyAds = cfg.maxDailyAds || 24;
    if (cfg.statUpgradeCostPts) state.statUpgradeCostPts = cfg.statUpgradeCostPts;
    if (cfg.adSpendPtsCost) state.adSpendPtsCost = cfg.adSpendPtsCost;
    if (cfg.activeMonth) state.activeMonth = cfg.activeMonth;
    if (typeof cfg.activeMonthIndex === "number") state.activeMonthIndex = cfg.activeMonthIndex;
    if (cfg.activeMonthKey) state.activeMonthKey = cfg.activeMonthKey;
    if (cfg.newsHeadlines) state.newsHeadlines = cfg.newsHeadlines;
    if (cfg.channelUrl) {
      document.getElementById("channel-link").href = cfg.channelUrl;
      document.getElementById("prize-cta-link").href = cfg.channelUrl;
      document.getElementById("news-ticker-link").href = cfg.channelUrl;
    }
  }
  if (sesRes.ok) {
    const ses = await sesRes.json();
    state.username = ses.username || state.username;
    state.dailyAdsWatched = ses.dailyAdsWatched || 0;
    state.points = ses.points || 0;
    state.cash = ses.cash || 0;
    state.stats = ses.stats || state.stats;
    state.quota = ses.quota || state.quota;
    state.nextAdAt = ses.nextAdAt || 0;
    if (ses.activeMonth) state.activeMonth = ses.activeMonth;
    if (typeof ses.activeMonthIndex === "number") state.activeMonthIndex = ses.activeMonthIndex;
    if (ses.activeMonthKey) state.activeMonthKey = ses.activeMonthKey;
    state.usedScenarioIds = ses.usedScenarioIds || [];
    state.scenarios = ses.scenarios || [];
    state.repliesByScenario = ses.repliesByScenario || {};
    state.posts = ses.posts || [];
    state.leaders = ses.leaders || [];
    state.channelPrizes = ses.channelPrizes || [];
    state.stageStatus = ses.stageStatus || state.stageStatus;
    if (ses.newsHeadlines) state.newsHeadlines = ses.newsHeadlines;
    renderNewsTicker();
    renderScenarioModalList();
    renderFeed();
    renderLeaders();
    renderChannelPrizes();
  }
  syncUI();
}
async function handleWatchAd(payWithPts = false) {
  const btn = document.getElementById(payWithPts ? "spend-pts-ad-btn" : "watch-ad-btn");
  btn.disabled = true;
  try {
    if (!payWithPts) {
      const cfgRes = await fetch("/api/config").catch(() => null);
      const cfg = cfgRes && cfgRes.ok ? await cfgRes.json() : {};
      if (cfg.adsgramBlockId && window.Adsgram && typeof window.Adsgram.init === "function") {
        if (!adsgramController) adsgramController = window.Adsgram.init({ blockId: String(cfg.adsgramBlockId), debug: Boolean(cfg.adsgramDebug) });
        await adsgramController.show();
      }
    }
    const res = await fetch("/api/ad/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": getInitData() },
      body: JSON.stringify({ payWithPts })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error || "Unable to claim ad credit.");
      return;
    }
    state.dailyAdsWatched = data.dailyAdsWatched ?? state.dailyAdsWatched;
    state.points = data.points ?? state.points;
    state.cash = data.cash ?? state.cash;
    state.quota = data.quota || state.quota;
    state.leaders = data.leaders || state.leaders;
    if (typeof data.nextAdAt === "number") state.nextAdAt = data.nextAdAt;
    renderFeed();
    renderLeaders();
    syncUI();
  } finally { syncUI(); }
}
async function handleUpgradeStat(stat) {
  const res = await fetch("/api/stats/upgrade", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": getInitData() },
    body: JSON.stringify({ stat })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { alert(data.error || "Not enough pts."); return; }
  state.points = data.points ?? state.points;
  state.cash = data.cash ?? state.cash;
  state.stats = data.stats || state.stats;
  state.leaders = data.leaders || state.leaders;
  renderFeed();
  renderLeaders();
  syncUI();
}
async function handleCreatePost(scenarioId) {
  const firstInput = (document.getElementById("seed-input")?.value || "").trim();
  const res = await fetch("/api/questions/create", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": getInitData() },
    body: JSON.stringify({ scenarioId, firstInput })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { alert(data.error || "Watch 6 ads to unlock 1 post."); return; }
  state.quota = data.quota || state.quota;
  state.usedScenarioIds = data.usedScenarioIds || state.usedScenarioIds;
  state.scenarios = data.scenarios || state.scenarios;
  state.posts = data.posts || state.posts;
  state.leaders = data.leaders || state.leaders;
  renderScenarioModalList();
  closeTopPanels();
  syncUI();
  renderFeed();
  renderLeaders();
}
function closeTopPanels() {
  const stage = document.getElementById("top-half-stage");
  const hadOpenPanel = stage.classList.contains("panel-open");
  stage.classList.remove("panel-open");
  ["clanboard-panel", "leaderboard-panel", "ask-panel"].forEach((id) => {
    document.getElementById(id).classList.remove("open");
  });
  ["open-clanboard-btn", "open-leaderboard-btn", "open-ask-btn"].forEach((id) => {
    document.getElementById(id).classList.remove("active-tab");
  });
  if (hadOpenPanel) {
    playBlindsThenFadeLoop(true);
  }
}
function openTopPanel(panelId, btnId) {
  if (guideTimer) { clearInterval(guideTimer); guideTimer = null; }
  if (guideFadeTimer) { clearTimeout(guideFadeTimer); guideFadeTimer = null; }
  const stage = document.getElementById("top-half-stage");
  stage.classList.remove("panel-open");
  ["clanboard-panel", "leaderboard-panel", "ask-panel"].forEach((id) => {
    document.getElementById(id).classList.remove("open");
  });
  ["open-clanboard-btn", "open-leaderboard-btn", "open-ask-btn"].forEach((id) => {
    document.getElementById(id).classList.remove("active-tab");
  });
  stage.classList.add("panel-open");
  document.getElementById(panelId).classList.add("open");
  document.getElementById(btnId).classList.add("active-tab");
}
document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("watch-ad-btn").addEventListener("click", () => handleWatchAd(false));
  document.getElementById("spend-pts-ad-btn").addEventListener("click", () => handleWatchAd(true));
  document.getElementById("upg-attack-btn").addEventListener("click", () => handleUpgradeStat("attack"));
  document.getElementById("upg-defend-btn").addEventListener("click", () => handleUpgradeStat("defend"));
  document.getElementById("upg-negotiate-btn").addEventListener("click", () => handleUpgradeStat("negotiate"));
  document.getElementById("open-clanboard-btn").addEventListener("click", () => openTopPanel("clanboard-panel", "open-clanboard-btn"));
  document.getElementById("open-leaderboard-btn").addEventListener("click", () => openTopPanel("leaderboard-panel", "open-leaderboard-btn"));
  document.getElementById("open-ask-btn").addEventListener("click", () => openTopPanel("ask-panel", "open-ask-btn"));
  document.getElementById("close-clanboard-btn").addEventListener("click", closeTopPanels);
  document.getElementById("close-leaderboard-btn").addEventListener("click", closeTopPanels);
  document.getElementById("close-ask-btn").addEventListener("click", closeTopPanels);
  if (!isInsideTelegram()) {
    await runSplashTypewriter();
    const n = document.getElementById("browser-telegram-notice");
    n.style.display = "block";
    n.textContent = "Open Mafia's Online inside Telegram to enter.";
    return;
  }
  const tg = window.Telegram.WebApp;
  tg.ready();
  tg.expand();
  await Promise.all([loadSession(), runSplashTypewriter()]);
  playBlindsThenFadeLoop(true);
  setInterval(syncUI, 1000);
  document.getElementById("app-root").style.display = "flex";
  document.getElementById("splash-screen").classList.add("splash-hidden");
});
`;