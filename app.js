/* =====================================================================
   Family Chore Board — static app (no build step)
   Local Mode: localStorage.  Cloud Mode: Firebase Firestore (CDN, v10).
   ===================================================================== */

const APP_VERSION = 1;
const LS_STATE = "choreTracker.state.v1";
const LS_CLOUD = "choreTracker.cloudConfig.v1";
const LS_DEVICE = "choreTracker.device.v1";
const FB_VERSION = "10.14.1";
const WRITE_DEBOUNCE_MS = 250;

/* ---------------------------- Constants ---------------------------- */
const KID_COLORS = [
  { id: "coral", name: "Coral" }, { id: "sky", name: "Sky" }, { id: "mint", name: "Mint" },
  { id: "lavender", name: "Lavender" }, { id: "sunshine", name: "Sunshine" }, { id: "peach", name: "Peach" },
  { id: "rose", name: "Rose" }, { id: "teal", name: "Teal" },
];
const PROFILE_ANIMALS = [
  ["🦄", "Unicorn"], ["🦁", "Lion"], ["🦖", "T-Rex"], ["🦕", "Dino"], ["🦈", "Shark"], ["🐶", "Puppy"],
  ["🐱", "Kitten"], ["🐼", "Panda"], ["🐉", "Dragon"], ["🦊", "Fox"], ["🦋", "Butterfly"], ["🐬", "Dolphin"],
  ["🐺", "Wolf"], ["🐯", "Tiger"], ["🐻", "Bear"], ["🐰", "Bunny"], ["🐢", "Turtle"], ["🐵", "Monkey"],
  ["🦉", "Owl"], ["🐧", "Penguin"], ["🐙", "Octopus"], ["🐴", "Horse"], ["🦅", "Eagle"], ["🐝", "Bee"],
  ["🐨", "Koala"], ["🐸", "Frog"], ["🦒", "Giraffe"], ["🐘", "Elephant"], ["🦩", "Flamingo"], ["🐳", "Whale"],
];
const REQUEST_EMOJIS = ["🎁", "🍦", "🎬", "🍕", "🎮", "🧸", "🏊", "🚴", "🎢", "🧁", "🛍️", "🌙", "🎨", "⚽", "📚", "🍿", "🏖️", "🛻", "🦖", "🐶", "🎪", "🎳", "🛹", "🍔"];
const KID_EMOJIS = ["🦁","🦄","🐯","🐼","🐸","🦊","🐵","🐶","🐱","🐰","🐨","🦖","🚀","⚽","🌟","🎨","🦸","👸","🤖","🐙"];
const CHORE_EMOJIS = ["🛏️","🪥","🎒","🍽️","🧸","🐶","📚","📖","👕","🗑️","🧺","🧹","🥣","🚿","👟","🧦","🥛","🍎","🎹","✏️","🧴","🪴","🧼","🐱","🧽","🧻","🚰","🥪","🚌","💤","🙏","🏃","🧩","💧","🪟","🍂"];
const BONUS_EMOJIS = ["⭐","🌟","💪","🧽","🚗","🍂","🪴","🧺","🍪","🎁","🏆","🧹","🐶","🍽️","🧼","🛒"];
const REWARD_EMOJIS = ["🍦","🎬","🍕","🎮","🧸","🏊","🚴","📱","🎢","🧁","🛍️","🌙","🎨","⚽","📚","🍿","🏖️","🎁","💵","🛏️"];
const BUCKETS = [
  { id: "morning", label: "Morning", emoji: "🌅" },
  { id: "afternoon", label: "Afternoon", emoji: "☀️" },
  { id: "evening", label: "Evening", emoji: "🌙" },
  { id: "anytime", label: "Anytime", emoji: "🕒" },
];
const SCHEDULES = [
  { id: "daily", label: "Every day" },
  { id: "weekdays", label: "Weekdays (Mon–Fri)" },
  { id: "weekends", label: "Weekends" },
  { id: "specific", label: "Specific days" },
  { id: "once", label: "One-off (date)" },
];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* ---------------------------- Utilities ---------------------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const uid = (p = "id") => p + "_" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));

function pad(n) { return String(n).padStart(2, "0"); }
function toKey(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function fromKey(k) { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); }
function addDays(k, n) { const d = fromKey(k); d.setDate(d.getDate() + n); return toKey(d); }
function todayKey() { return toKey(new Date()); }
function dowOf(k) { return fromKey(k).getDay(); }
function fmtLong(k) { return fromKey(k).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" }); }
function fmtShort(k) { return fromKey(k).toLocaleDateString(undefined, { month: "short", day: "numeric" }); }
function fmtWhen(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) + " " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}
function pctText(p) { return p == null ? "—" : `${Math.round(p)}%`; }
function relDayLabel(k) {
  const t = todayKey();
  if (k === t) return "Today";
  if (k === addDays(t, -1)) return "Yesterday";
  if (k === addDays(t, 1)) return "Tomorrow";
  return fromKey(k).toLocaleDateString(undefined, { weekday: "long" });
}

/* ---------------------------- Sample data ---------------------------- */
function emptyState() {
  return {
    version: APP_VERSION,
    settings: { familyName: "Our Family", pin: "1234", requireApproval: false, theme: "light", isSample: false },
    kids: [], chores: [], bonuses: [], rewards: [],
    completions: {}, bonusLog: {}, skips: {}, adjustments: [], redemptions: [], rewardRequests: [],
    updatedAt: Date.now(),
  };
}

function sampleState() {
  const s = emptyState();
  const t = todayKey();
  const start = addDays(t, -30);
  s.settings.familyName = "The Goff Family";
  s.settings.isSample = true;
  const emma = { id: "kid_emma", name: "Emma", emoji: "🦄", color: "lavender", goalRewardId: "rw_movie", createdDate: start };
  const leo = { id: "kid_leo", name: "Leo", emoji: "🦁", color: "sky", goalRewardId: "rw_icecream", createdDate: start };
  s.kids = [emma, leo];
  const both = [emma.id, leo.id];
  const mk = (title, emoji, bucket, kidIds, schedule = { type: "daily" }, points = 0) =>
    ({ id: uid("ch"), title, emoji, bucket, kidIds, schedule, points, createdDate: start });
  s.chores = [
    mk("Make bed", "🛏️", "morning", both),
    mk("Brush teeth", "🪥", "morning", both),
    mk("Get dressed", "👕", "morning", both),
    mk("Eat breakfast", "🥣", "morning", both),
    mk("Pack backpack", "🎒", "morning", both, { type: "weekdays" }),
    mk("Homework", "📚", "afternoon", both, { type: "weekdays" }),
    mk("Read for 20 minutes", "📖", "afternoon", both),
    mk("Tidy up toys", "🧸", "afternoon", both),
    mk("Feed the dog", "🐶", "afternoon", [leo.id]),
    mk("Brush teeth", "🪥", "evening", both),
    mk("Put on pajamas", "💤", "evening", both),
    mk("Put clothes in hamper", "🧺", "evening", both),
    mk("Clear the table", "🍽️", "evening", [emma.id]),
    mk("Take out trash", "🗑️", "anytime", [leo.id], { type: "specific", days: [2, 5] }),
    mk("Water the plants", "🪴", "anytime", [emma.id], { type: "weekends" }),
  ];
  s.rewards = [
    { id: "rw_icecream", name: "Ice cream trip", emoji: "🍦", cost: 20 },
    { id: "rw_movie", name: "Pick movie night", emoji: "🎬", cost: 35 },
    { id: "rw_screen", name: "30 min extra screen time", emoji: "🎮", cost: 15 },
    { id: "rw_toy", name: "Small toy from the store", emoji: "🧸", cost: 60 },
    { id: "rw_late", name: "Stay up 30 min late", emoji: "🌙", cost: 25 },
  ];
  // Deterministic pseudo-random history for the past 20 days
  let seed = 42;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 20; i >= 1; i--) {
    const k = addDays(t, -i);
    for (const kid of s.kids) {
      for (const ch of s.chores) {
        if (!isScheduled(ch, kid.id, k)) continue;
        const p = kid.id === emma.id ? 0.9 : 0.78;
        if (i <= 3 || rnd() < p) s.completions[ckey(k, ch.id, kid.id)] = { status: "done", at: fromKey(k).getTime() + 9 * 3600e3 };
      }
    }
  }
  // A family vacation day last week (excluded from compliance)
  s.skips[addDays(t, -6)] = { family: true, kids: [] };
  // Today: a bit of progress
  const mark = (kid, title, bucket) => {
    const ch = s.chores.find((c) => c.title === title && c.bucket === bucket);
    if (ch && isScheduled(ch, kid.id, t)) s.completions[ckey(t, ch.id, kid.id)] = { status: "done", at: Date.now() };
  };
  mark(emma, "Make bed", "morning"); mark(emma, "Brush teeth", "morning"); mark(emma, "Get dressed", "morning");
  mark(leo, "Make bed", "morning"); mark(leo, "Eat breakfast", "morning");

  s.bonuses = [
    { id: "bn_dishes", title: "Unload the dishwasher", emoji: "🍽️", points: 5, assign: "any", date: t, repeatDaily: true, createdDate: start },
    { id: "bn_car", title: "Help wash the car", emoji: "🚗", points: 10, assign: "any", date: t, repeatDaily: false, createdDate: t },
    { id: "bn_laundry", title: "Fold laundry", emoji: "🧺", points: 5, assign: emma.id, date: t, repeatDaily: false, createdDate: t },
    { id: "bn_leaves", title: "Sweep the porch", emoji: "🍂", points: 8, assign: leo.id, date: t, repeatDaily: false, createdDate: t },
  ];
  s.adjustments = [
    { id: uid("adj"), kidId: emma.id, delta: 12, reason: "Great week helping out", at: fromKey(addDays(t, -3)).getTime() },
    { id: uid("adj"), kidId: leo.id, delta: 10, reason: "Bonus: cleaned room without being asked", at: fromKey(addDays(t, -2)).getTime() },
    { id: uid("adj"), kidId: emma.id, delta: 8, reason: "Helped with groceries", at: fromKey(addDays(t, -1)).getTime() },
  ];
  return s;
}

function normalizeState(raw) {
  const base = emptyState();
  const s = Object.assign(base, raw || {});
  s.settings = Object.assign(emptyState().settings, (raw && raw.settings) || {});
  for (const k of ["kids", "chores", "bonuses", "rewards", "adjustments", "redemptions", "rewardRequests"]) if (!Array.isArray(s[k])) s[k] = [];
  for (const k of ["completions", "bonusLog", "skips"]) if (!s[k] || typeof s[k] !== "object") s[k] = {};
  for (const ch of s.chores) {
    if (!Array.isArray(ch.kidIds)) ch.kidIds = [];
    if (!ch.schedule) ch.schedule = { type: "daily" };
    if (!ch.bucket) ch.bucket = "anytime";
    ch.points = Number(ch.points) || 0;
  }
  return s;
}

/* ---------------------------- App state ---------------------------- */
let state = null;
const ui = {
  view: "board",
  date: todayKey(),
  bucket: "all",
  mobileKid: "overview",
  locked: false,
  statsKidHistory: null,
};
let device = { theme: null, locked: false };

const ckey = (date, choreId, kidId) => `${date}|${choreId}|${kidId}`;
const bkey = (date, bonusId) => `${date}|${bonusId}`;

function loadDevice() {
  try { device = Object.assign(device, JSON.parse(localStorage.getItem(LS_DEVICE) || "{}")); } catch (e) { /* ignore */ }
}
function saveDevice() { try { localStorage.setItem(LS_DEVICE, JSON.stringify(device)); } catch (e) { /* ignore */ } }

function loadLocal() {
  try {
    const raw = localStorage.getItem(LS_STATE);
    if (raw) return normalizeState(JSON.parse(raw));
  } catch (e) { console.warn("Could not read saved data", e); }
  return null;
}
function saveLocal() {
  try { localStorage.setItem(LS_STATE, JSON.stringify(state)); } catch (e) { toast("Could not save to this browser's storage."); }
}

/** Apply a mutation, persist, sync, re-render. */
function commit(mutator, opts = {}) {
  mutator(state);
  state.updatedAt = Date.now();
  saveLocal();
  scheduleCloudWrite();
  if (!opts.noRender) render();
}

/* ---------------------------- Domain logic ---------------------------- */
function kidById(id) { return state.kids.find((k) => k.id === id); }
function rewardById(id) { return state.rewards.find((r) => r.id === id); }

function isScheduled(ch, kidId, date) {
  if (!ch.kidIds.includes(kidId)) return false;
  if (ch.createdDate && date < ch.createdDate) return false;
  const sch = ch.schedule || { type: "daily" };
  const dow = dowOf(date);
  switch (sch.type) {
    case "daily": return true;
    case "weekdays": return dow >= 1 && dow <= 5;
    case "weekends": return dow === 0 || dow === 6;
    case "specific": return Array.isArray(sch.days) && sch.days.includes(dow);
    case "once": return sch.date === date;
    default: return true;
  }
}
function choresFor(kidId, date, bucket = "all") {
  return state.chores.filter((ch) => isScheduled(ch, kidId, date) && (bucket === "all" || ch.bucket === bucket));
}
function completionOf(date, choreId, kidId) { return state.completions[ckey(date, choreId, kidId)] || null; }
function isSkipped(kidId, date) {
  const sk = state.skips[date];
  if (!sk) return false;
  return !!sk.family || (Array.isArray(sk.kids) && sk.kids.includes(kidId));
}
function isFamilySkipped(date) { return !!(state.skips[date] && state.skips[date].family); }

function dayStats(kidId, date) {
  const list = choresFor(kidId, date);
  let done = 0, pending = 0;
  for (const ch of list) {
    const c = completionOf(date, ch.id, kidId);
    if (c && c.status === "done") done++;
    else if (c && c.status === "pending") pending++;
  }
  return { total: list.length, done, pending, skipped: isSkipped(kidId, date) };
}

/** Compliance over [from, to] inclusive. Skipped days and days with no chores are excluded. */
function compliance(kidId, from, to) {
  let done = 0, total = 0, days = 0, skippedDays = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const st = dayStats(kidId, d);
    if (st.skipped) { skippedDays++; continue; }
    if (st.total === 0) continue;
    done += st.done; total += st.total; days++;
  }
  return { done, total, days, skippedDays, pct: total ? (done / total) * 100 : null };
}
function kidStart(kid) {
  let start = kid.createdDate || todayKey();
  for (const key of Object.keys(state.completions)) {
    const [d, , kidId] = key.split("|");
    if (kidId === kid.id && d < start) start = d;
  }
  return start;
}
function complianceWindows(kid) {
  const t = todayKey();
  return {
    d7: compliance(kid.id, addDays(t, -6), t),
    d30: compliance(kid.id, addDays(t, -29), t),
    all: compliance(kid.id, kidStart(kid), t),
  };
}

/** Streak: consecutive fully-completed days. Skipped / no-chore days neither break nor add.
 *  Today only counts once fully done; an unfinished today doesn't break the streak. */
function streak(kidId) {
  const kid = kidById(kidId);
  if (!kid) return 0;
  const start = kidStart(kid);
  const t = todayKey();
  let n = 0;
  let d = t;
  const ts = dayStats(kidId, t);
  const todayComplete = !ts.skipped && ts.total > 0 && ts.done === ts.total;
  if (todayComplete) n++;
  d = addDays(t, -1);
  let guard = 0;
  while (d >= start && guard++ < 3650) {
    const st = dayStats(kidId, d);
    if (st.skipped || st.total === 0) { d = addDays(d, -1); continue; }
    if (st.done === st.total) { n++; d = addDays(d, -1); continue; }
    break;
  }
  return n;
}
function bestStreak(kidId) {
  const kid = kidById(kidId);
  if (!kid) return 0;
  const start = kidStart(kid);
  const t = todayKey();
  let best = 0, cur = 0, guard = 0;
  for (let d = start; d <= t && guard++ < 3650; d = addDays(d, 1)) {
    const st = dayStats(kidId, d);
    if (st.skipped || st.total === 0) continue;
    if (st.done === st.total) { cur++; best = Math.max(best, cur); }
    else if (d !== t) cur = 0;
  }
  return Math.max(best, streak(kidId));
}

/* Bonus chores */
function bonusActiveOn(b, date) {
  if (b.repeatDaily) return date >= (b.createdDate || b.date);
  return b.date === date;
}
function bonusEntry(b, date) { return state.bonusLog[bkey(date, b.id)] || null; }
function grabsFor(date) {
  return state.bonuses.filter((b) => b.assign === "any" && bonusActiveOn(b, date));
}
function assignedBonusFor(kidId, date) {
  return state.bonuses.filter((b) => b.assign === kidId && bonusActiveOn(b, date));
}
function claimedBonusFor(kidId, date) {
  // Up-for-grabs bonuses claimed by this kid on this date
  return state.bonuses.filter((b) => {
    if (b.assign !== "any" || !bonusActiveOn(b, date)) return false;
    const e = bonusEntry(b, date);
    return e && e.kidId === kidId;
  });
}

/* Points */
function pointsBreakdown(kidId) {
  let earned = 0, spent = 0, adjusted = 0;
  for (const [key, c] of Object.entries(state.completions)) {
    const [, choreId, kid] = key.split("|");
    if (kid !== kidId || !c || c.status !== "done") continue;
    const ch = state.chores.find((x) => x.id === choreId);
    if (ch) earned += Number(ch.points) || 0;
  }
  for (const [key, e] of Object.entries(state.bonusLog)) {
    const [, bonusId] = key.split("|");
    if (!e || e.kidId !== kidId || e.status !== "done") continue;
    const b = state.bonuses.find((x) => x.id === bonusId);
    if (b) earned += Number(b.points) || 0;
  }
  for (const a of state.adjustments) if (a.kidId === kidId) adjusted += Number(a.delta) || 0;
  for (const r of state.redemptions) if (r.kidId === kidId) spent += Number(r.cost) || 0;
  return { earned, spent, adjusted, balance: earned + adjusted - spent };
}
function balance(kidId) { return pointsBreakdown(kidId).balance; }

function pendingItems() {
  const items = [];
  for (const [key, c] of Object.entries(state.completions)) {
    if (!c || c.status !== "pending") continue;
    const [date, choreId, kidId] = key.split("|");
    const ch = state.chores.find((x) => x.id === choreId);
    const kid = kidById(kidId);
    if (!ch || !kid) continue;
    if (!isScheduled(ch, kidId, date)) continue;
    items.push({ type: "chore", date, choreId, kidId, title: ch.title, emoji: ch.emoji, kid, at: c.at || 0, points: ch.points || 0 });
  }
  for (const [key, e] of Object.entries(state.bonusLog)) {
    if (!e || e.status !== "pending") continue;
    const [date, bonusId] = key.split("|");
    const b = state.bonuses.find((x) => x.id === bonusId);
    const kid = kidById(e.kidId);
    if (!b || !kid) continue;
    items.push({ type: "bonus", date, bonusId, kidId: e.kidId, title: b.title, emoji: b.emoji, kid, at: e.at || 0, points: b.points || 0 });
  }
  items.sort((a, b) => a.at - b.at);
  return items;
}

/* ---------------------------- Cloud sync ---------------------------- */
const cloud = { status: "local", db: null, ref: null, unsub: null, fs: null, timer: null, writing: false, dirty: false, config: null, familyId: null, lastError: "" };

function validConfig(c) {
  return c && typeof c === "object" && typeof c.apiKey === "string" && c.apiKey && !c.apiKey.startsWith("YOUR_")
    && typeof c.projectId === "string" && c.projectId && !c.projectId.startsWith("YOUR_");
}
function readStoredCloudConfig() {
  try { const raw = localStorage.getItem(LS_CLOUD); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}
function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlDecode(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  const bin = atob(s);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
function consumeSyncHash() {
  const h = location.hash || "";
  const m = h.match(/[#&]sync=([A-Za-z0-9\-_]+)/);
  if (!m) return false;
  try {
    const cfg = JSON.parse(b64urlDecode(m[1]));
    if (validConfig(cfg)) {
      localStorage.setItem(LS_CLOUD, JSON.stringify(cfg));
      history.replaceState(null, "", location.pathname + location.search);
      toast("☁️ Cloud sync configured from link!");
      return true;
    }
  } catch (e) { console.warn("Invalid sync link", e); }
  return false;
}
function activeCloudConfig() {
  const stored = readStoredCloudConfig();
  if (stored && stored.disabled) return null;
  if (validConfig(stored)) return stored;
  if (validConfig(window.CHORE_FIREBASE_CONFIG)) return window.CHORE_FIREBASE_CONFIG;
  return null;
}
function setSyncStatus(status, err = "") {
  cloud.status = status; cloud.lastError = err;
  const pill = $("#syncPill");
  pill.classList.remove("online", "connecting", "error");
  if (status !== "local") pill.classList.add(status);
  const labels = { local: "Local Mode", connecting: "Connecting…", online: "Synced", error: "Sync error" };
  $("#syncLabel").textContent = labels[status] || status;
  pill.title = err ? `Cloud sync: ${err}` : labels[status];
}

async function initCloud() {
  const cfg = activeCloudConfig();
  if (!cfg) { setSyncStatus("local"); return; }
  cloud.config = cfg;
  cloud.familyId = (cfg.familyId && String(cfg.familyId).trim()) || "goff-family";
  setSyncStatus("connecting");
  try {
    const [{ initializeApp }, fs] = await Promise.all([
      import(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-app.js`),
      import(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-firestore.js`),
    ]);
    cloud.fs = fs;
    const appCfg = Object.assign({}, cfg);
    delete appCfg.familyId;
    const app = initializeApp(appCfg, "chore-tracker-" + Date.now());
    try {
      // Offline cache: keeps working without internet and syncs when back online.
      cloud.db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
    } catch (e) {
      cloud.db = fs.getFirestore(app);
    }
    cloud.ref = fs.doc(cloud.db, "families", cloud.familyId);
    cloud.unsub = fs.onSnapshot(cloud.ref, { includeMetadataChanges: true }, (snap) => {
      if (snap.metadata && snap.metadata.hasPendingWrites) return;
      if (!snap.exists()) {
        // First device: seed the cloud with what we have locally.
        cloud.dirty = true;
        scheduleCloudWrite();
        setSyncStatus(snap.metadata && snap.metadata.fromCache ? "connecting" : "online");
        return;
      }
      const data = snap.data();
      if (data && typeof data.payload === "string") {
        try {
          const remote = normalizeState(JSON.parse(data.payload));
          if (!cloud.dirty && !cloud.writing && JSON.stringify(remote) !== JSON.stringify(state)) {
            state = remote;
            saveLocal();
            render();
          }
        } catch (e) { console.warn("Bad cloud payload", e); }
      }
      setSyncStatus(snap.metadata && snap.metadata.fromCache && !navigator.onLine ? "connecting" : "online");
    }, (err) => {
      console.warn("Firestore listen error", err);
      setSyncStatus("error", err && err.message ? err.message : String(err));
    });
  } catch (e) {
    console.warn("Cloud sync unavailable", e);
    setSyncStatus("error", e && e.message ? e.message : String(e));
  }
}
function scheduleCloudWrite() {
  if (!cloud.ref) return;
  cloud.dirty = true;
  clearTimeout(cloud.timer);
  cloud.timer = setTimeout(flushCloudWrite, WRITE_DEBOUNCE_MS);
}
async function flushCloudWrite() {
  if (!cloud.ref || cloud.writing) return;
  cloud.writing = true;
  const snapshot = JSON.stringify(state);
  try {
    await cloud.fs.setDoc(cloud.ref, { payload: snapshot, updatedAt: Date.now(), app: "chore-tracker" });
    if (JSON.stringify(state) === snapshot) cloud.dirty = false;
  } catch (e) {
    console.warn("Cloud write failed", e);
    setSyncStatus("error", e && e.message ? e.message : String(e));
  } finally {
    cloud.writing = false;
    if (cloud.dirty) { clearTimeout(cloud.timer); cloud.timer = setTimeout(flushCloudWrite, 1500); }
  }
}
async function stopCloud() {
  if (cloud.unsub) { try { cloud.unsub(); } catch (e) { /* ignore */ } }
  cloud.unsub = null; cloud.ref = null; cloud.db = null; cloud.dirty = false;
  setSyncStatus("local");
}

/* ---------------------------- Toasts & confetti ---------------------------- */
function toast(msg, ms = 2400) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  $("#toasts").appendChild(el);
  setTimeout(() => el.remove(), ms);
}

const confetti = (() => {
  let parts = [];
  let raf = null;
  const canvas = () => $("#confetti");
  function resize() {
    const c = canvas();
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.floor(innerWidth * dpr); c.height = Math.floor(innerHeight * dpr);
    c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function burst(x, y, colors) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    resize();
    const palette = colors || ["#ef6f6c", "#4a90e2", "#3fb27f", "#e5a823", "#8f7ae5", "#f08a4b", "#e0679f"];
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 4 + Math.random() * 9;
      parts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 5,
        w: 6 + Math.random() * 7, h: 8 + Math.random() * 8,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
        color: palette[i % palette.length], life: 1,
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    const c = canvas();
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 40);
    for (const p of parts) {
      p.vy += 0.28; p.vx *= 0.99;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 0.012;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (parts.length) raf = requestAnimationFrame(tick);
    else { raf = null; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  return { burst };
})();
function burstAt(el) {
  let x = innerWidth / 2, y = innerHeight / 2;
  if (el && el.getBoundingClientRect) { const r = el.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
  confetti.burst(x, y);
}

/* ---------------------------- Modals ---------------------------- */
let modalStack = [];
function openModal({ title, body, foot = "", wide = false, onMount, testid = "modal" }) {
  const root = $("#modalRoot");
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true" data-testid="${testid}">
      <div class="modal-head"><h2>${title}</h2><button class="btn icon-btn ghost" data-close aria-label="Close">✕</button></div>
      <div class="modal-body">${body}</div>
      ${foot ? `<div class="modal-foot">${foot}</div>` : ""}
    </div>`;
  root.appendChild(backdrop);
  const close = () => { backdrop.remove(); modalStack = modalStack.filter((m) => m !== api); };
  backdrop.addEventListener("mousedown", (e) => { if (e.target === backdrop) close(); });
  $("[data-close]", backdrop).addEventListener("click", close);
  const api = { el: backdrop, close };
  modalStack.push(api);
  if (onMount) onMount(backdrop, close);
  return api;
}
function closeAllModals() { modalStack.slice().forEach((m) => m.close()); }
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modalStack.length) modalStack[modalStack.length - 1].close();
});

function confirmDialog({ title, message, confirmLabel = "Confirm", danger = false, testid = "confirm" }) {
  return new Promise((resolve) => {
    let answered = false;
    const m = openModal({
      title, testid,
      body: `<p class="hint" style="font-size:17px">${message}</p>`,
      foot: `<button class="btn" data-no>Cancel</button><button class="btn ${danger ? "danger" : "primary"}" data-yes data-testid="confirm-yes">${esc(confirmLabel)}</button>`,
      onMount(el, close) {
        $("[data-no]", el).onclick = () => { answered = true; close(); resolve(false); };
        $("[data-yes]", el).onclick = () => { answered = true; close(); resolve(true); };
        const obs = new MutationObserver(() => { if (!document.body.contains(el)) { obs.disconnect(); if (!answered) resolve(false); } });
        obs.observe($("#modalRoot"), { childList: true });
      },
    });
    return m;
  });
}

/** Ask for the parent PIN if locked. Resolves true if allowed. */
function requireParent(reason = "Enter the Parent PIN to continue") {
  if (!ui.locked) return Promise.resolve(true);
  return pinPrompt(reason);
}
function pinPrompt(reason, { verify = (pin) => pin === String(state.settings.pin) } = {}) {
  return new Promise((resolve) => {
    let entered = "";
    let done = false;
    openModal({
      title: "🔒 Parent PIN", testid: "pin-modal",
      body: `
        <p class="hint" style="text-align:center;font-size:16px">${esc(reason)}</p>
        <div class="pin-display" id="pinDisplay">${[0, 1, 2, 3].map(() => '<span class="pin-dot"></span>').join("")}</div>
        <div class="pin-pad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="pin-key" data-k="${n}" data-testid="pin-${n}">${n}</button>`).join("")}
          <button class="pin-key" data-k="clear" aria-label="Clear">⌫</button>
          <button class="pin-key" data-k="0" data-testid="pin-0">0</button>
          <button class="pin-key" data-k="cancel" aria-label="Cancel" style="font-size:18px">Cancel</button>
        </div>
        <p class="error-text" id="pinError" style="text-align:center;min-height:22px"></p>`,
      onMount(el, close) {
        const dots = $$(".pin-dot", el);
        const draw = () => dots.forEach((d, i) => d.classList.toggle("filled", i < entered.length));
        const finish = (ok) => { done = true; close(); resolve(ok); };
        const check = () => {
          if (verify(entered)) { finish(true); return; }
          $("#pinError", el).textContent = "Wrong PIN, try again.";
          const disp = $("#pinDisplay", el);
          disp.classList.remove("shake"); void disp.offsetWidth; disp.classList.add("shake");
          entered = ""; draw();
        };
        el.addEventListener("click", (e) => {
          const b = e.target.closest("[data-k]");
          if (!b) return;
          const k = b.dataset.k;
          if (k === "cancel") { finish(false); return; }
          if (k === "clear") { entered = entered.slice(0, -1); draw(); return; }
          if (entered.length < 4) entered += k;
          draw();
          if (entered.length === 4) setTimeout(check, 120);
        });
        const keyHandler = (e) => {
          if (!document.body.contains(el)) { document.removeEventListener("keydown", keyHandler); return; }
          if (/^[0-9]$/.test(e.key) && entered.length < 4) { entered += e.key; draw(); if (entered.length === 4) setTimeout(check, 120); }
          else if (e.key === "Backspace") { entered = entered.slice(0, -1); draw(); }
        };
        document.addEventListener("keydown", keyHandler);
        const obs = new MutationObserver(() => { if (!document.body.contains(el)) { obs.disconnect(); if (!done) resolve(false); } });
        obs.observe($("#modalRoot"), { childList: true });
      },
    });
  });
}

/* ---------------------------- Rendering ---------------------------- */
function applyTheme() {
  const theme = device.theme || state.settings.theme || "light";
  document.documentElement.setAttribute("data-theme", theme);
  $("#themeBtn").textContent = theme === "dark" ? "☀️" : "🌙";
}

function pendingRequests() { return (state.rewardRequests || []).filter((r) => r.status === "pending"); }

function renderTopbar() {
  $("#familyName").textContent = state.settings.familyName || "Family Chore Board";
  const now = new Date();
  $("#clock").textContent = now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) + " · " + now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  $("#dateLabel").innerHTML = `<small>${esc(relDayLabel(ui.date))}</small>${esc(window.innerWidth <= 820 ? fromKey(ui.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }) : fmtLong(ui.date))}`;
  $("#todayBtn").classList.toggle("is-today", ui.date === todayKey());
  const sk = state.skips[ui.date];
  const anySkip = sk && (sk.family || (sk.kids && sk.kids.length));
  $("#skipDayBtn").classList.toggle("active", !!anySkip);
  $("#skipDayBtn").innerHTML = sk && sk.family ? "🏖️ Skipped" : anySkip ? "🏖️ Skip (some)" : "🏖️ Skip Day";
  $$("#viewTabs .tab, #mobileTabs .tab").forEach((t) => t.classList.toggle("active", t.dataset.view === ui.view));
  const pend = pendingItems().length;
  const pb = $("#pendingBtn");
  pb.classList.toggle("hidden", pend === 0);
  $("#pendingCount").textContent = `Pending (${pend})`;
  const reqN = pendingRequests().length;
  $$("#viewTabs .tab[data-view=rewards], #mobileTabs .tab[data-view=rewards]").forEach((t) => {
    let b = t.querySelector(".tab-badge");
    if (reqN > 0) {
      if (!b) { b = document.createElement("span"); b.className = "tab-badge"; b.dataset.testid = "requests-badge"; t.appendChild(b); }
      b.textContent = String(reqN);
    } else if (b) b.remove();
  });
  pb.dataset.testid = "pending-btn";
  const lb = $("#lockBtn");
  lb.classList.toggle("locked", ui.locked);
  lb.innerHTML = ui.locked ? '🔒 <span id="lockLabel">Kid Mode</span>' : '🔓 <span id="lockLabel">Parent</span>';
  lb.setAttribute("aria-label", ui.locked ? "Kid Mode (locked). Tap to unlock." : "Parent Mode (unlocked). Tap to lock.");
  $("#datenav").style.visibility = ui.view === "board" ? "visible" : "visible";
}

function render() {
  applyTheme();
  renderTopbar();
  const main = $("#main");
  const scrollPositions = $$(".kid-body, .panel-scroll", main).map((el) => el.scrollTop);
  if (ui.view === "board") main.innerHTML = renderBoard();
  else if (ui.view === "stats") main.innerHTML = `<div class="panel-scroll">${renderStats()}</div>`;
  else if (ui.view === "rewards") main.innerHTML = `<div class="panel-scroll">${renderRewards()}</div>`;
  else main.innerHTML = `<div class="panel-scroll">${renderSettings()}</div>`;
  $$(".kid-body, .panel-scroll", main).forEach((el, i) => { if (scrollPositions[i]) el.scrollTop = scrollPositions[i]; });
}

function kidClass(kid) { return "kid-" + (KID_COLORS.some((c) => c.id === kid.color) ? kid.color : "sky"); }

function renderBoard() {
  const kids = state.kids;
  const mobile = window.innerWidth <= 820;
  if (mobile && ui.mobileKid !== "overview" && !kidById(ui.mobileKid)) ui.mobileKid = "overview";
  const toolbar = `
    <div class="toolbar">
      <div class="pills" role="tablist" aria-label="Time of day">
        <button class="pill ${ui.bucket === "all" ? "active" : ""}" data-bucket="all" data-testid="bucket-all">All</button>
        ${BUCKETS.map((b) => `<button class="pill ${ui.bucket === b.id ? "active" : ""}" data-bucket="${b.id}" data-testid="bucket-${b.id}"><span class="pe">${b.emoji}</span><span class="pl">${b.label}</span></button>`).join("")}
      </div>
      <div class="spacer"></div>
      <button class="btn" data-action="add-bonus" data-testid="add-bonus">⭐ <span class="add-label">Bonus Chore</span></button>
      <button class="btn primary" data-action="add-chore" data-testid="add-chore">＋ <span class="add-label">Add Chore</span></button>
    </div>`;
  const switcher = kids.length ? `
    <div class="kid-switch" id="kidSwitch">
      <button class="kid-tab ${ui.mobileKid === "overview" ? "active" : ""}" data-mkid="overview" data-testid="mkid-overview">👨‍👩‍👧‍👦 Overview</button>
      ${kids.map((k) => `<button class="kid-tab ${kidClass(k)} ${ui.mobileKid === k.id ? "active" : ""}" data-mkid="${k.id}" data-testid="mkid-${k.id}">${esc(k.emoji)} ${esc(k.name)}</button>`).join("")}
    </div>` : "";

  if (!kids.length) {
    return toolbar + `<div class="card empty"><span class="big">👋</span>No kids yet. Tap <b>Settings → Kids → Add Kid</b> to get started.</div>`;
  }

  const grabs = renderGrabs();
  let cols;
  if (mobile && ui.mobileKid === "overview") {
    cols = `<div class="board" id="board"><div class="overview">${kids.map((k) => renderOverviewCard(k)).join("")}</div></div>`;
  } else {
    cols = `<div class="board ${kids.length > 3 ? "many" : ""}" id="board">${kids.filter((k) => !mobile || ui.mobileKid === k.id).map((k) => renderKidColumn(k, mobile)).join("")}</div>`;
  }
  return toolbar + switcher + grabs + cols;
}

function renderGrabs() {
  const list = grabsFor(ui.date);
  const open = list.filter((b) => { const e = bonusEntry(b, ui.date); return !e || e.status !== "done"; });
  return `
    <section class="grabs" data-testid="grabs">
      <div class="grabs-title">⭐ Up for Grabs<small>Bonus chores · first come, first served</small></div>
      <div class="grabs-list">
        ${list.length === 0 ? `<div class="grabs-empty">No bonus chores up for grabs today. ${ui.locked ? "" : "Tap ⭐ Bonus Chore to add one."}</div>` : ""}
        ${list.map((b) => renderGrabCard(b)).join("")}
      </div>
    </section>`;
}
function renderGrabCard(b) {
  const e = bonusEntry(b, ui.date);
  const claimer = e ? kidById(e.kidId) : null;
  if (e && claimer) {
    const pending = e.status === "pending";
    return `
      <div class="grab-card ${pending ? "pending" : ""} ${kidClass(claimer)}" data-testid="grab-${b.id}">
        <span class="emoji">${esc(b.emoji)}</span>
        <div class="info"><span class="name">${esc(b.title)}</span><span class="pts">⭐ ${b.points} pts</span></div>
        <span class="badge ${pending ? "pending" : "bonus"}">${pending ? "⏳ Pending" : "✅"} ${esc(claimer.emoji)} ${esc(claimer.name)}</span>
        <button class="btn small" data-action="bonus-menu" data-bonus="${b.id}" aria-label="Bonus options">⋯</button>
      </div>`;
  }
  return `
    <div class="grab-card" data-testid="grab-${b.id}">
      <span class="emoji">${esc(b.emoji)}</span>
      <div class="info"><span class="name">${esc(b.title)}</span><span class="pts">⭐ ${b.points} pts${b.repeatDaily ? " · daily" : ""}</span></div>
      <div class="claimers">
        ${state.kids.map((k) => `<button class="claim-btn ${kidClass(k)}" data-action="claim-bonus" data-bonus="${b.id}" data-kid="${k.id}" data-testid="claim-${b.id}-${k.id}" title="${esc(k.name)}: Claim & Done" aria-label="${esc(k.name)} claims ${esc(b.title)}">${esc(k.emoji)}<small>Done!</small></button>`).join("")}
      </div>
      <button class="btn small ghost" data-action="bonus-menu" data-bonus="${b.id}" aria-label="Bonus options">⋯</button>
    </div>`;
}

function kidHeader(kid, date) {
  const st = dayStats(kid.id, date);
  const w = complianceWindows(kid);
  const str = streak(kid.id);
  const bal = balance(kid.id);
  const pct = st.total ? (st.done / st.total) * 100 : 0;
  const goal = kid.goalRewardId ? rewardById(kid.goalRewardId) : null;
  let goalHtml = "";
  if (goal) {
    const gp = Math.max(0, Math.min(100, goal.cost ? (bal / goal.cost) * 100 : 100));
    goalHtml = `<div class="goal" data-testid="goal-${kid.id}"><span class="g-emoji">${esc(goal.emoji)}</span><div class="progress thin"><i style="width:${gp}%"></i></div><span class="g-text">${esc(goal.name)} · ${Math.max(0, bal)}/${goal.cost}</span></div>`;
  }
  return `
    <div class="kid-head">
      <div class="kid-head-row">
        <button class="avatar avatar-btn" data-action="kid-profile" data-kid="${kid.id}" data-testid="avatar-${kid.id}" title="Customize my profile" aria-label="${esc(kid.name)}: customize my profile">${esc(kid.emoji)}<span class="avatar-sparkle">✨</span></button>
        <div class="kid-name-wrap">
          <div class="kid-name" data-testid="kid-name-${kid.id}">${esc(kid.name)}</div>
          ${kid.nickname ? `<div class="kid-nickname" data-testid="nickname-${kid.id}">“${esc(kid.nickname)}”</div>` : ""}
          <div class="kid-sub">🔥 ${str} day streak</div>
        </div>
        <div class="points-badge" data-testid="balance-${kid.id}"><b>${bal}</b><span>points</span></div>
        <div class="kid-actions">
          <button class="btn" data-action="adjust-points" data-kid="${kid.id}" data-testid="adjust-${kid.id}" title="Adjust points" aria-label="Adjust points for ${esc(kid.name)}">±</button>
          <button class="btn" data-action="kid-profile" data-kid="${kid.id}" data-testid="profile-${kid.id}" title="My Profile" aria-label="${esc(kid.name)}'s profile">🎨</button>
          ${ui.locked ? "" : `<button class="btn" data-action="edit-kid" data-kid="${kid.id}" data-testid="edit-kid-${kid.id}" title="Edit kid (parent)" aria-label="Edit ${esc(kid.name)}">✏️</button>`}
        </div>
      </div>
      <div class="today-row">
        <div class="progress"><i style="width:${pct}%" data-testid="today-bar-${kid.id}"></i></div>
        <span class="count" data-testid="today-count-${kid.id}">${st.skipped ? "Skipped" : `${st.done}/${st.total} done`}${st.pending ? ` · ${st.pending} ⏳` : ""}</span>
      </div>
      <div class="stat-chips">
        <span class="chip">7-day <b data-testid="comp7-${kid.id}">${pctText(w.d7.pct)}</b></span>
        <span class="chip">30-day <b data-testid="comp30-${kid.id}">${pctText(w.d30.pct)}</b></span>
        <span class="chip">All-time <b data-testid="compall-${kid.id}">${pctText(w.all.pct)}</b></span>
      </div>
      ${goalHtml}
    </div>`;
}

function renderOverviewCard(kid) {
  const st = dayStats(kid.id, ui.date);
  const w = complianceWindows(kid);
  const pct = st.total ? (st.done / st.total) * 100 : 0;
  return `
    <div class="overview-card ${kidClass(kid)}" data-action="open-kid" data-kid="${kid.id}" data-testid="overview-${kid.id}">
      <div class="kid-head-row">
        <div class="avatar">${esc(kid.emoji)}</div>
        <div class="kid-name-wrap"><div class="kid-name">${esc(kid.name)}</div><div class="kid-sub">🔥 ${streak(kid.id)} day streak · 7-day ${pctText(w.d7.pct)}</div></div>
        <div class="points-badge"><b>${balance(kid.id)}</b><span>points</span></div>
      </div>
      <div class="today-row"><div class="progress"><i style="width:${pct}%"></i></div><span class="count">${st.skipped ? "Skipped" : `${st.done}/${st.total} done`}${st.pending ? ` · ${st.pending} ⏳` : ""}</span></div>
    </div>`;
}

function renderKidColumn(kid, mobile) {
  const date = ui.date;
  const skipped = isSkipped(kid.id, date);
  const list = choresFor(kid.id, date, ui.bucket);
  const groups = BUCKETS.map((b) => ({ b, items: list.filter((c) => c.bucket === b.id) })).filter((g) => g.items.length);
  const bonusAssigned = assignedBonusFor(kid.id, date);
  const bonusClaimed = claimedBonusFor(kid.id, date);
  const showBonus = ui.bucket === "all" || ui.bucket === "anytime";
  let body = "";
  if (skipped) {
    const fam = isFamilySkipped(date);
    body += `<div class="skip-banner" data-testid="skip-banner-${kid.id}"><span>🏖️ ${fam ? "Family skip day" : "Skip day"} — doesn't count against compliance</span>${ui.locked ? "" : `<button class="btn small" data-action="unskip" data-kid="${kid.id}">Undo</button>`}</div>`;
  }
  if (!groups.length) {
    body += `<div class="empty"><span class="big">🎉</span>${ui.bucket === "all" ? "No chores scheduled for this day." : "Nothing in this routine."}</div>`;
  }
  for (const g of groups) {
    body += `<div class="bucket-title">${g.b.emoji} ${g.b.label}</div>`;
    body += g.items.map((ch) => renderChore(ch, kid, date)).join("");
  }
  if (showBonus && (bonusAssigned.length || bonusClaimed.length)) {
    body += `<div class="bucket-title">⭐ Bonus</div>`;
    body += bonusAssigned.map((b) => renderBonusRow(b, kid, date)).join("");
    body += bonusClaimed.map((b) => renderBonusRow(b, kid, date)).join("");
  }
  return `
    <section class="kid-col ${kidClass(kid)}" data-kid-col="${kid.id}" data-testid="col-${kid.id}">
      ${kidHeader(kid, date)}
      <div class="kid-body">${body}</div>
      <div class="kid-foot">
        <button class="btn" data-action="add-chore" data-kid="${kid.id}">＋ Chore</button>
        <button class="btn" data-action="kid-skip" data-kid="${kid.id}" data-testid="kid-skip-${kid.id}">${skipped && !isFamilySkipped(date) ? "🏖️ Unskip" : "🏖️ Skip"}</button>
        <button class="btn" data-action="goto-rewards" data-kid="${kid.id}">🎁 Rewards</button>
      </div>
    </section>`;
}

function renderChore(ch, kid, date) {
  const c = completionOf(date, ch.id, kid.id);
  const status = c ? c.status : "open";
  const check = status === "done" ? "✓" : status === "pending" ? "⏳" : status === "rejected" ? "✕" : "";
  const meta = [];
  if (ch.points > 0) meta.push(`<span class="badge pts">⭐ ${ch.points} pts</span>`);
  if (status === "pending") meta.push(`<span class="badge pending">Pending Approval</span>`);
  if (status === "rejected") meta.push(`<span class="badge rejected">Try again</span>`);
  const approvalBtns = status === "pending" && !ui.locked
    ? `<div class="approve-row">
         <button class="btn small good" data-action="approve" data-chore="${ch.id}" data-kid="${kid.id}" data-testid="approve-${ch.id}-${kid.id}" aria-label="Approve">✓</button>
         <button class="btn small danger" data-action="reject" data-chore="${ch.id}" data-kid="${kid.id}" data-testid="reject-${ch.id}-${kid.id}" aria-label="Reject">✕</button>
       </div>` : "";
  return `
    <div class="chore ${status === "done" ? "done" : ""} ${status === "pending" ? "pending" : ""} ${status === "rejected" ? "rejected" : ""}" data-testid="chore-${ch.id}-${kid.id}" data-status="${status}">
      <button class="chore-tap" data-action="toggle-chore" data-chore="${ch.id}" data-kid="${kid.id}" data-testid="toggle-${ch.id}-${kid.id}" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;text-align:left;min-height:52px" aria-label="${esc(ch.title)}">
        <span class="c-emoji">${esc(ch.emoji)}</span>
        <span class="c-main"><span class="c-title">${esc(ch.title)}</span>${meta.length ? `<span class="c-meta">${meta.join("")}</span>` : ""}</span>
        <span class="check">${check}</span>
      </button>
      ${approvalBtns}
      ${ui.locked ? "" : `<button class="edit-btn" data-action="edit-chore" data-chore="${ch.id}" data-testid="edit-${ch.id}" aria-label="Edit ${esc(ch.title)}">✏️</button>`}
    </div>`;
}

function renderBonusRow(b, kid, date) {
  const e = bonusEntry(b, date);
  const status = e ? e.status : "open";
  const check = status === "done" ? "✓" : status === "pending" ? "⏳" : status === "rejected" ? "✕" : "";
  const meta = [`<span class="badge bonus">⭐ ${b.points} pts bonus</span>`];
  if (b.assign === "any") meta.push(`<span>Up for Grabs</span>`);
  if (status === "pending") meta.push(`<span class="badge pending">Pending Approval</span>`);
  if (status === "rejected") meta.push(`<span class="badge rejected">Try again</span>`);
  const approvalBtns = status === "pending" && !ui.locked
    ? `<div class="approve-row">
         <button class="btn small good" data-action="approve-bonus" data-bonus="${b.id}" data-testid="approve-bonus-${b.id}" aria-label="Approve">✓</button>
         <button class="btn small danger" data-action="reject-bonus" data-bonus="${b.id}" data-testid="reject-bonus-${b.id}" aria-label="Reject">✕</button>
       </div>` : "";
  return `
    <div class="chore ${status === "done" ? "done" : ""} ${status === "pending" ? "pending" : ""} ${status === "rejected" ? "rejected" : ""}" data-testid="bonus-${b.id}-${kid.id}" data-status="${status}">
      <button data-action="toggle-bonus" data-bonus="${b.id}" data-kid="${kid.id}" data-testid="toggle-bonus-${b.id}-${kid.id}" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;text-align:left;min-height:52px">
        <span class="c-emoji">${esc(b.emoji)}</span>
        <span class="c-main"><span class="c-title">${esc(b.title)}</span><span class="c-meta">${meta.join("")}</span></span>
        <span class="check">${check}</span>
      </button>
      ${approvalBtns}
      ${ui.locked ? "" : `<button class="edit-btn" data-action="bonus-menu" data-bonus="${b.id}" aria-label="Bonus options">⋯</button>`}
    </div>`;
}

/* ---- Stats view ---- */
function renderStats() {
  if (!state.kids.length) return `<div class="card empty"><span class="big">📊</span>Add kids to see stats.</div>`;
  const t = todayKey();
  return `
    <div class="panel-head"><h2>📊 Stats &amp; Compliance</h2><div class="spacer"></div><span class="hint">Skipped days and days with no chores are excluded.</span></div>
    <div class="grid-cards">
      ${state.kids.map((kid) => {
        const w = complianceWindows(kid);
        let totalDone = 0;
        for (const [key, c] of Object.entries(state.completions)) { const [, , kidId] = key.split("|"); if (kidId === kid.id && c && c.status === "done") totalDone++; }
        let bonusDone = 0;
        for (const e of Object.values(state.bonusLog)) if (e && e.kidId === kid.id && e.status === "done") bonusDone++;
        const bars = [];
        for (let i = 13; i >= 0; i--) {
          const d = addDays(t, -i);
          const st = dayStats(kid.id, d);
          const dow = DOW[dowOf(d)];
          let cls = "", h = 0, label = "";
          if (st.skipped) { cls = "skip"; h = 100; label = "🏖️"; }
          else if (st.total === 0) { cls = "none"; h = 6; label = "–"; }
          else { h = Math.max(6, (st.done / st.total) * 100); label = `${Math.round((st.done / st.total) * 100)}%`; }
          bars.push(`<div class="bar14" title="${esc(fmtLong(d))}: ${st.skipped ? "Skipped" : st.total ? `${st.done}/${st.total}` : "No chores"}"><span class="pct">${label}</span><div class="col ${cls}" style="height:${h}%"></div><small>${dow}<br>${fromKey(d).getDate()}</small></div>`);
        }
        const hist = pointHistory(kid.id).slice(0, 8);
        return `
        <div class="card stat-card ${kidClass(kid)}" data-testid="stats-${kid.id}">
          <div class="stat-top"><div class="avatar">${esc(kid.emoji)}</div><h3>${esc(kid.name)}</h3><div class="spacer" style="flex:1"></div><div class="points-badge"><b>${balance(kid.id)}</b><span>points</span></div></div>
          <div class="metric-row">
            <div class="metric"><b data-testid="stats7-${kid.id}">${pctText(w.d7.pct)}</b><span>7-day</span></div>
            <div class="metric"><b data-testid="stats30-${kid.id}">${pctText(w.d30.pct)}</b><span>30-day</span></div>
            <div class="metric"><b data-testid="statsall-${kid.id}">${pctText(w.all.pct)}</b><span>All-time</span></div>
            <div class="metric"><b>🔥 ${streak(kid.id)}</b><span>Streak (best ${bestStreak(kid.id)})</span></div>
          </div>
          <div class="bars14">${bars.join("")}</div>
          <div class="legend"><span><i style="background:var(--kid)"></i>Daily completion</span><span><i style="background:var(--warn-bg);border:1px dashed var(--warn)"></i>Skipped</span><span><i style="background:var(--bg-2)"></i>No chores</span></div>
          <div class="metric-row" style="margin-top:14px;grid-template-columns:repeat(3,1fr)">
            <div class="metric"><b data-testid="total-done-${kid.id}">${totalDone}</b><span>Chores completed</span></div>
            <div class="metric"><b>${bonusDone}</b><span>Bonus chores</span></div>
            <div class="metric"><b>${w.d30.done}/${w.d30.total}</b><span>30-day done</span></div>
          </div>
          <h3 style="font-size:17px;margin:6px 0 8px">Point history</h3>
          <div class="history">${hist.length ? hist.map(historyRow).join("") : `<div class="hint">No point activity yet.</div>`}</div>
          <div class="btn-row" style="margin-top:10px"><button class="btn" data-action="adjust-points" data-kid="${kid.id}">± Adjust points</button></div>
        </div>`;
      }).join("")}
    </div>`;
}
function pointHistory(kidId) {
  const rows = [];
  for (const [key, c] of Object.entries(state.completions)) {
    const [date, choreId, kid] = key.split("|");
    if (kid !== kidId || !c || c.status !== "done") continue;
    const ch = state.chores.find((x) => x.id === choreId);
    if (ch && ch.points > 0) rows.push({ at: c.at || fromKey(date).getTime(), emoji: ch.emoji, text: ch.title, delta: ch.points });
  }
  for (const [key, e] of Object.entries(state.bonusLog)) {
    const [date, bonusId] = key.split("|");
    if (!e || e.kidId !== kidId || e.status !== "done") continue;
    const b = state.bonuses.find((x) => x.id === bonusId);
    if (b) rows.push({ at: e.at || fromKey(date).getTime(), emoji: b.emoji, text: `Bonus: ${b.title}`, delta: b.points });
  }
  for (const a of state.adjustments) if (a.kidId === kidId) rows.push({ at: a.at, emoji: "✏️", text: a.reason || "Manual adjustment", delta: a.delta });
  for (const r of state.redemptions) if (r.kidId === kidId) rows.push({ at: r.at, emoji: r.emoji || "🎁", text: `Redeemed: ${r.rewardName}`, delta: -r.cost });
  rows.sort((a, b) => b.at - a.at);
  return rows;
}
function historyRow(r) {
  return `<div class="history-row"><span>${esc(r.emoji)}</span><span>${esc(r.text)}</span><span class="when">${esc(fmtWhen(r.at))}</span><span class="delta ${r.delta >= 0 ? "pos" : "neg"}">${r.delta >= 0 ? "+" : ""}${r.delta}</span></div>`;
}

/* ---- Rewards view ---- */
function renderRewards() {
  const balances = state.kids.map((kid) => {
    const bal = balance(kid.id);
    const goal = kid.goalRewardId ? rewardById(kid.goalRewardId) : null;
    const target = goal || state.rewards.filter((r) => r.cost > bal).sort((a, b) => a.cost - b.cost)[0] || null;
    const gp = target ? Math.max(0, Math.min(100, target.cost ? (bal / target.cost) * 100 : 100)) : 0;
    return `
      <div class="card balance-card ${kidClass(kid)}" data-testid="reward-kid-${kid.id}">
        <div class="row"><div class="avatar">${esc(kid.emoji)}</div><h3>${esc(kid.name)}</h3><div class="bal" data-testid="reward-balance-${kid.id}">⭐ ${bal}</div></div>
        ${target ? `<div class="goal"><span class="g-emoji">${esc(target.emoji)}</span><div class="progress thin"><i style="width:${gp}%"></i></div><span class="g-text">${goal ? "🎯 " : "Next: "}${esc(target.name)} · ${Math.max(0, bal)}/${target.cost}</span></div>` : `<div class="hint">${state.rewards.length ? "🎉 Can afford every reward!" : "No rewards yet."}</div>`}
        <div class="btn-row"><button class="btn small" data-action="pick-goal" data-kid="${kid.id}" data-testid="pick-goal-${kid.id}">🎯 ${goal ? "Change goal" : "Set goal reward"}</button><button class="btn small" data-action="adjust-points" data-kid="${kid.id}">± Adjust points</button></div>
      </div>`;
  }).join("");
  const rewards = state.rewards.slice().sort((a, b) => a.cost - b.cost).map((r) => {
    const goalKids = state.kids.filter((k) => k.goalRewardId === r.id);
    return `
    <div class="reward ${goalKids.length ? "goal-of" : ""}" data-testid="reward-${r.id}">
      ${ui.locked ? "" : `<button class="edit-btn" data-action="edit-reward" data-reward="${r.id}" data-testid="edit-reward-${r.id}" aria-label="Edit ${esc(r.name)}">✏️</button>`}
      ${goalKids.length ? `<div class="goal-tag">🎯 Goal: ${esc(goalKids.map((k) => k.name).join(", "))}</div>` : ""}
      <div class="r-emoji">${esc(r.emoji)}</div>
      <div class="r-name">${esc(r.name)}</div>
      <div class="r-cost">⭐ ${r.cost} points</div>
      <div class="r-actions">
        ${state.kids.map((k) => {
          const afford = balance(k.id) >= r.cost;
          return `<button class="btn small ${kidClass(k)} ${afford ? "" : ""}" style="background:var(--kid-soft);color:var(--kid-ink);border-color:transparent" data-action="redeem" data-reward="${r.id}" data-kid="${k.id}" data-testid="redeem-${r.id}-${k.id}" ${afford ? "" : "disabled"} title="${afford ? "Redeem" : "Not enough points"}">${esc(k.emoji)} Redeem</button>`;
        }).join("")}
      </div>
    </div>`;
  }).join("");
  const reds = state.redemptions.slice().sort((a, b) => b.at - a.at).slice(0, 12);
  return `
    <div class="panel-head"><h2>🎁 Rewards Store</h2><div class="spacer"></div><button class="btn request-btn" data-action="request-reward" data-testid="request-reward">✨ Request a Reward</button>${ui.locked ? "" : `<button class="btn primary" data-action="add-reward" data-testid="add-reward">＋ Add Reward</button>`}</div>
    ${renderRequests()}
    <div class="kid-balances">${balances || `<div class="hint">Add kids in Settings.</div>`}</div>
    <div class="reward-grid">${rewards || `<div class="card empty"><span class="big">🎁</span>No rewards yet. Tap “Add Reward”.</div>`}</div>
    <div class="card" style="margin-top:14px">
      <h3 style="font-size:18px;margin-bottom:8px">Redemption history</h3>
      <div class="history">${reds.length ? reds.map((r) => { const k = kidById(r.kidId); return `<div class="history-row"><span>${esc(r.emoji || "🎁")}</span><span>${esc(k ? k.emoji + " " + k.name : "(removed kid)")} redeemed <b>${esc(r.rewardName)}</b></span><span class="when">${esc(fmtWhen(r.at))}</span><span class="delta neg">-${r.cost}</span></div>`; }).join("") : `<div class="hint">No redemptions yet.</div>`}</div>
    </div>`;
}

/* ---- Settings view ---- */
function scheduleLabel(sch) {
  if (!sch) return "Every day";
  if (sch.type === "specific") return (sch.days || []).map((d) => DOW[d]).join(", ") || "No days";
  if (sch.type === "once") return "Once on " + fmtShort(sch.date);
  return (SCHEDULES.find((s) => s.id === sch.type) || {}).label || sch.type;
}
function renderSettings() {
  const cfg = activeCloudConfig();
  const theme = device.theme || state.settings.theme || "light";
  return `
    <div class="panel-head"><h2>⚙️ Settings</h2><div class="spacer"></div>${ui.locked ? `<span class="badge pending">🔒 Kid Mode — changes need the Parent PIN</span>` : ""}</div>
    <div class="settings-grid">
      <div class="card">
        <h3>👨‍👩‍👧‍👦 Kids</h3>
        ${state.kids.map((k) => `<div class="list-row ${kidClass(k)}" data-testid="settings-kid-${k.id}"><span class="emoji">${esc(k.emoji)}</span><span class="grow">${esc(k.name)}<small>${esc((KID_COLORS.find((c) => c.id === k.color) || {}).name || k.color)} · ⭐ ${balance(k.id)} pts</small></span><button class="btn small" data-action="edit-kid" data-kid="${k.id}" data-testid="settings-edit-kid-${k.id}">✏️ Edit</button></div>`).join("") || `<div class="hint">No kids yet.</div>`}
        <div class="btn-row" style="margin-top:8px"><button class="btn primary" data-action="add-kid" data-testid="add-kid">＋ Add Kid</button></div>
      </div>

      <div class="card">
        <h3>🔒 Parent Controls</h3>
        <div class="setting-row"><div class="lbl">Parent PIN<small>Default is 1234. Used to unlock Kid Mode.</small></div><button class="btn" data-action="change-pin" data-testid="change-pin">Change PIN</button></div>
        <div class="setting-row"><div class="lbl">${ui.locked ? "Kid Mode is ON" : "Kid Mode is OFF"}<small>In Kid Mode, kids can check off chores and view everything; edits need the PIN. Applies to this device only.</small></div><button class="btn ${ui.locked ? "primary" : ""}" data-action="toggle-lock" data-testid="settings-lock">${ui.locked ? "🔓 Unlock" : "🔒 Lock (Kid Mode)"}</button></div>
        <div class="setting-row"><div class="lbl">Require parent approval<small>Kids' check-offs show “Pending Approval” until a parent approves.</small></div><button class="switch ${state.settings.requireApproval ? "on" : ""}" data-action="toggle-approval" data-testid="toggle-approval" role="switch" aria-checked="${!!state.settings.requireApproval}" aria-label="Require parent approval"></button></div>
        <div class="setting-row"><div class="lbl">Evening (dark) mode<small>Easier on the eyes at night. Saved on this device.</small></div><button class="switch ${theme === "dark" ? "on" : ""}" data-action="toggle-theme" role="switch" aria-checked="${theme === "dark"}" aria-label="Evening mode"></button></div>
        <div class="setting-row"><div class="lbl">Family name</div><button class="btn" data-action="rename-family" data-testid="rename-family">${esc(state.settings.familyName)} ✏️</button></div>
      </div>

      <div class="card">
        <h3>📋 Chores (${state.chores.length})</h3>
        <div style="max-height:340px;overflow:auto">
        ${state.chores.map((ch) => `<div class="list-row" data-testid="settings-chore-${ch.id}"><span class="emoji">${esc(ch.emoji)}</span><span class="grow">${esc(ch.title)}<small>${esc((BUCKETS.find((b) => b.id === ch.bucket) || {}).label || "")} · ${esc(scheduleLabel(ch.schedule))} · ${esc(ch.kidIds.map((id) => (kidById(id) || {}).name || "?").join(", "))}${ch.points ? ` · ⭐ ${ch.points}` : ""}</small></span><button class="btn small" data-action="edit-chore" data-chore="${ch.id}">✏️</button></div>`).join("") || `<div class="hint">No chores yet.</div>`}
        </div>
        <div class="btn-row" style="margin-top:8px"><button class="btn primary" data-action="add-chore" data-testid="settings-add-chore">＋ Add Chore</button></div>
      </div>

      <div class="card">
        <h3>⭐ Bonus Chores (${state.bonuses.length})</h3>
        <div style="max-height:340px;overflow:auto">
        ${state.bonuses.map((b) => `<div class="list-row"><span class="emoji">${esc(b.emoji)}</span><span class="grow">${esc(b.title)}<small>⭐ ${b.points} pts · ${b.assign === "any" ? "Up for Grabs" : esc((kidById(b.assign) || {}).name || "?")} · ${b.repeatDaily ? "Repeats daily" : "On " + esc(fmtShort(b.date))}</small></span><button class="btn small" data-action="bonus-menu" data-bonus="${b.id}">⋯</button></div>`).join("") || `<div class="hint">No bonus chores yet.</div>`}
        </div>
        <div class="btn-row" style="margin-top:8px"><button class="btn primary" data-action="add-bonus" data-testid="settings-add-bonus">＋ Add Bonus Chore</button></div>
      </div>

      <div class="card">
        <h3>☁️ Cloud Sync</h3>
        <p class="hint" style="margin-bottom:10px">Status: <b data-testid="cloud-status">${esc({ local: "Local Mode (saved in this browser only)", connecting: "Connecting…", online: "Synced with Firebase", error: "Sync error: " + cloud.lastError }[cloud.status])}</b>${cloud.familyId ? `<br>Family ID: <code>${esc(cloud.familyId)}</code>` : ""}</p>
        <div class="btn-row">
          <button class="btn primary" data-action="cloud-setup" data-testid="cloud-setup">${cfg ? "Change" : "Set up"} Cloud Sync</button>
          ${cfg ? `<button class="btn" data-action="copy-sync-link" data-testid="copy-sync-link">🔗 Copy Sync Link</button><button class="btn danger" data-action="cloud-disable" data-testid="cloud-disable">Use Local Mode</button>` : ""}
        </div>
      </div>

      <div class="card">
        <h3>💾 Backup &amp; Data</h3>
        <p class="hint" style="margin-bottom:10px">${state.settings.isSample ? "You're viewing <b>sample data</b>. Edit it freely or clear it to start fresh." : "Export a backup file regularly if you use Local Mode."}</p>
        <div class="btn-row">
          <button class="btn" data-action="export" data-testid="export-btn">⬇️ Export Backup</button>
          <button class="btn" data-action="import" data-testid="import-btn">⬆️ Import Backup</button>
          <button class="btn" data-action="load-sample" data-testid="load-sample">✨ Load Sample Data</button>
          <button class="btn danger" data-action="clear-all" data-testid="clear-all">🧹 ${state.settings.isSample ? "Reset / Clear Sample Data" : "Clear All Data"}</button>
        </div>
        <input type="file" id="importFile" accept="application/json,.json" class="hidden">
      </div>
    </div>
    <p class="hint" style="margin-top:14px;text-align:center">Family Chore Board · v${APP_VERSION}</p>`;
}

/* ---------------------------- Actions: chores ---------------------------- */
function toggleChore(choreId, kidId, el) {
  const date = ui.date;
  const c = completionOf(date, choreId, kidId);
  const status = c ? c.status : "open";
  const ch = state.chores.find((x) => x.id === choreId);
  if (!ch) return;
  const key = ckey(date, choreId, kidId);
  if (status === "open" || status === "rejected") {
    if (state.settings.requireApproval) {
      commit((s) => { s.completions[key] = { status: "pending", at: Date.now() }; });
      toast("⏳ Sent to a parent for approval");
    } else {
      commit((s) => { s.completions[key] = { status: "done", at: Date.now() }; });
      burstAt(el);
      const st = dayStats(kidId, date);
      if (st.total && st.done === st.total) { toast(`🎉 ${kidById(kidId).name} finished all chores!`); confetti.burst(innerWidth / 2, innerHeight / 3); }
    }
  } else if (status === "pending") {
    if (ui.locked) {
      // Kid can take back a pending check-off (e.g., tapped by mistake)
      commit((s) => { delete s.completions[key]; });
    } else {
      openPendingApproval();
    }
  } else if (status === "done") {
    if (ui.locked && state.settings.requireApproval) { toast("🔒 Ask a parent to undo an approved chore."); return; }
    commit((s) => { delete s.completions[key]; });
  }
}
function approveCompletion(choreId, kidId, date) {
  commit((s) => { s.completions[ckey(date, choreId, kidId)] = { status: "done", at: Date.now(), approvedAt: Date.now() }; });
}
function rejectCompletion(choreId, kidId, date) {
  commit((s) => { s.completions[ckey(date, choreId, kidId)] = { status: "rejected", at: Date.now() }; });
}

function openPendingApproval() {
  const items = pendingItems();
  openModal({
    title: `⏳ Pending Approvals (${items.length})`, testid: "pending-modal", wide: true,
    body: items.length ? `<div style="display:flex;flex-direction:column;gap:8px">${items.map((it, i) => `
        <div class="pending-item ${kidClass(it.kid)}" data-testid="pending-item-${i}">
          <span class="emoji">${esc(it.emoji)}</span>
          <div class="grow">${esc(it.title)}${it.type === "bonus" ? ` <span class="badge bonus">Bonus ⭐ ${it.points}</span>` : it.points ? ` <span class="badge pts">⭐ ${it.points}</span>` : ""}<small>${esc(it.kid.emoji)} ${esc(it.kid.name)} · ${esc(fmtLong(it.date))}</small></div>
          <button class="btn good" data-pa="approve" data-i="${i}" data-testid="pa-approve-${i}">✓ Approve</button>
          <button class="btn danger" data-pa="reject" data-i="${i}" data-testid="pa-reject-${i}">✕ Reject</button>
        </div>`).join("")}</div>` : `<div class="empty"><span class="big">✅</span>Nothing waiting for approval.</div>`,
    foot: items.length > 1 ? `<button class="btn primary left" data-pa="all" data-testid="pa-approve-all">✓ Approve all</button><button class="btn" data-close2>Close</button>` : `<button class="btn" data-close2>Close</button>`,
    onMount(el, close) {
      $("[data-close2]", el).onclick = close;
      el.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-pa]");
        if (!b) return;
        if (!(await requireParent("Enter the Parent PIN to approve"))) return;
        const list = pendingItems();
        const apply = (it, approve) => {
          if (it.type === "chore") (approve ? approveCompletion : rejectCompletion)(it.choreId, it.kidId, it.date);
          else approveBonus(it.bonusId, it.date, approve);
        };
        if (b.dataset.pa === "all") { list.forEach((it) => apply(it, true)); toast("✅ All approved"); }
        else { const it = list[Number(b.dataset.i)]; if (it) apply(it, b.dataset.pa === "approve"); }
        close();
        if (pendingItems().length) openPendingApproval();
      });
    },
  });
}

function choreForm(existing, defaultKidId) {
  const date = ui.date;
  const ch = existing ? clone(existing) : {
    id: null, title: "", emoji: "🛏️", bucket: ui.bucket !== "all" ? ui.bucket : "morning",
    kidIds: defaultKidId ? [defaultKidId] : state.kids.map((k) => k.id),
    schedule: { type: "daily" }, points: 0,
  };
  if (!ch.schedule.days) ch.schedule.days = [1, 2, 3, 4, 5];
  if (!ch.schedule.date) ch.schedule.date = date;
  const draw = () => `
    <div class="field"><label>Chore name</label><input type="text" id="chTitle" maxlength="60" value="${esc(ch.title)}" placeholder="e.g. Make bed" data-testid="chore-title"></div>
    <div class="field"><span class="flabel">Icon</span><div class="emoji-grid" id="chEmoji">${CHORE_EMOJIS.map((e) => `<button class="emoji-opt ${e === ch.emoji ? "active" : ""}" data-emoji="${e}">${e}</button>`).join("")}</div></div>
    <div class="field"><span class="flabel">Who does it?</span><div class="choice-row" id="chKids">${state.kids.map((k) => `<button class="choice kid-choice ${kidClass(k)} ${ch.kidIds.includes(k.id) ? "active" : ""}" data-kid="${k.id}" data-testid="chore-kid-${k.id}">${esc(k.emoji)} ${esc(k.name)}</button>`).join("")}</div></div>
    <div class="field"><span class="flabel">Routine</span><div class="choice-row" id="chBucket">${BUCKETS.map((b) => `<button class="choice ${b.id === ch.bucket ? "active" : ""}" data-bucket="${b.id}">${b.emoji} ${b.label}</button>`).join("")}</div></div>
    <div class="field-row">
      <div class="field"><span class="flabel">Repeats</span><div class="choice-row" id="chSched">${SCHEDULES.map((s) => `<button class="choice ${s.id === ch.schedule.type ? "active" : ""}" data-sched="${s.id}" data-testid="sched-${s.id}">${s.label}</button>`).join("")}</div></div>
      <div class="field"><label>Points (optional)</label><input type="number" id="chPoints" min="0" max="999" step="1" value="${Number(ch.points) || 0}" data-testid="chore-points"><span class="hint">Regular chores default to 0 points. Use bonus chores for points.</span></div>
    </div>
    <div class="field ${ch.schedule.type === "specific" ? "" : "hidden"}" id="chDaysWrap"><span class="flabel">Days of week</span><div class="dow-row">${DOW.map((d, i) => `<button class="dow ${ch.schedule.days.includes(i) ? "active" : ""}" data-dow="${i}" data-testid="dow-${i}">${d}</button>`).join("")}</div></div>
    <div class="field ${ch.schedule.type === "once" ? "" : "hidden"}" id="chDateWrap"><label>Date</label><input type="date" id="chDate" value="${esc(ch.schedule.date)}"></div>
    <p class="error-text" id="chError"></p>`;
  openModal({
    title: existing ? "✏️ Edit Chore" : "＋ Add Chore", wide: true, testid: "chore-modal",
    body: draw(),
    foot: `${existing ? `<button class="btn danger left" data-del data-testid="delete-chore">🗑️ Delete</button>` : ""}<button class="btn" data-cancel>Cancel</button><button class="btn primary" data-save data-testid="save-chore">Save</button>`,
    onMount(el, close) {
      const sync = () => { ch.title = $("#chTitle", el).value; ch.points = Math.max(0, Math.round(Number($("#chPoints", el).value) || 0)); const dt = $("#chDate", el); if (dt && dt.value) ch.schedule.date = dt.value; };
      const redraw = () => { sync(); $(".modal-body", el).innerHTML = draw(); };
      el.addEventListener("click", (e) => {
        const t = e.target.closest("button");
        if (!t) return;
        if (t.dataset.emoji) { ch.emoji = t.dataset.emoji; redraw(); }
        else if (t.dataset.kid && t.closest("#chKids")) { const id = t.dataset.kid; ch.kidIds = ch.kidIds.includes(id) ? ch.kidIds.filter((x) => x !== id) : ch.kidIds.concat(id); redraw(); }
        else if (t.dataset.bucket) { ch.bucket = t.dataset.bucket; redraw(); }
        else if (t.dataset.sched) { ch.schedule.type = t.dataset.sched; redraw(); }
        else if (t.dataset.dow != null) { const d = Number(t.dataset.dow); ch.schedule.days = ch.schedule.days.includes(d) ? ch.schedule.days.filter((x) => x !== d) : ch.schedule.days.concat(d).sort(); redraw(); }
      });
      $("[data-cancel]", el).onclick = close;
      const del = $("[data-del]", el);
      if (del) del.onclick = async () => {
        if (await confirmDialog({ title: "Delete chore?", message: `Delete “${esc(existing.title)}” for everyone? Its past history will be removed too.`, confirmLabel: "Delete", danger: true })) {
          commit((s) => {
            s.chores = s.chores.filter((c) => c.id !== existing.id);
            for (const k of Object.keys(s.completions)) if (k.split("|")[1] === existing.id) delete s.completions[k];
          });
          close(); toast("Chore deleted");
        }
      };
      $("[data-save]", el).onclick = () => {
        sync();
        if (!ch.title.trim()) { $("#chError", el).textContent = "Please enter a chore name."; return; }
        if (!ch.kidIds.length) { $("#chError", el).textContent = "Pick at least one kid."; return; }
        if (ch.schedule.type === "specific" && !ch.schedule.days.length) { $("#chError", el).textContent = "Pick at least one day of the week."; return; }
        const schedule = { type: ch.schedule.type };
        if (schedule.type === "specific") schedule.days = ch.schedule.days.slice();
        if (schedule.type === "once") schedule.date = ch.schedule.date;
        commit((s) => {
          if (existing) {
            const c = s.chores.find((x) => x.id === existing.id);
            Object.assign(c, { title: ch.title.trim(), emoji: ch.emoji, bucket: ch.bucket, kidIds: ch.kidIds.slice(), schedule, points: ch.points });
          } else {
            s.chores.push({ id: uid("ch"), title: ch.title.trim(), emoji: ch.emoji, bucket: ch.bucket, kidIds: ch.kidIds.slice(), schedule, points: ch.points, createdDate: schedule.type === "once" ? schedule.date : (date < todayKey() ? date : todayKey()) });
          }
          s.settings.isSample = false;
        });
        close();
      };
      setTimeout(() => { const i = $("#chTitle", el); if (i && !existing) i.focus(); }, 50);
    },
  });
}

/* ---------------------------- Actions: bonus ---------------------------- */
function bonusForm(existing) {
  const b = existing ? clone(existing) : { id: null, title: "", emoji: "⭐", points: 5, assign: "any", date: ui.date, repeatDaily: false };
  const draw = () => `
    <div class="field"><label>Bonus chore</label><input type="text" id="bnTitle" maxlength="60" value="${esc(b.title)}" placeholder="e.g. Wash the car" data-testid="bonus-title"></div>
    <div class="field"><span class="flabel">Icon</span><div class="emoji-grid" id="bnEmoji">${BONUS_EMOJIS.map((e) => `<button class="emoji-opt ${e === b.emoji ? "active" : ""}" data-emoji="${e}">${e}</button>`).join("")}</div></div>
    <div class="field-row">
      <div class="field"><label>Points</label><input type="number" id="bnPoints" min="1" max="999" value="${Number(b.points) || 5}" data-testid="bonus-points"></div>
      <div class="field ${b.repeatDaily ? "hidden" : ""}"><label>Date</label><input type="date" id="bnDate" value="${esc(b.date)}"></div>
    </div>
    <div class="field"><span class="flabel">Assign to</span><div class="choice-row" id="bnAssign">
      <button class="choice ${b.assign === "any" ? "active" : ""}" data-assign="any" data-testid="assign-any">⭐ Up for Grabs (any kid)</button>
      ${state.kids.map((k) => `<button class="choice kid-choice ${kidClass(k)} ${b.assign === k.id ? "active" : ""}" data-assign="${k.id}" data-testid="assign-${k.id}">${esc(k.emoji)} ${esc(k.name)}</button>`).join("")}
    </div></div>
    <div class="setting-row"><div class="lbl">Repeat every day<small>The bonus shows up fresh each day.</small></div><button class="switch ${b.repeatDaily ? "on" : ""}" id="bnRepeat" role="switch" data-testid="bonus-repeat"></button></div>
    <p class="error-text" id="bnError"></p>`;
  openModal({
    title: existing ? "⭐ Edit Bonus Chore" : "⭐ Add Bonus Chore", testid: "bonus-modal",
    body: draw(),
    foot: `${existing ? `<button class="btn danger left" data-del data-testid="delete-bonus">🗑️ Delete</button>` : ""}<button class="btn" data-cancel>Cancel</button><button class="btn primary" data-save data-testid="save-bonus">Save</button>`,
    onMount(el, close) {
      const sync = () => { b.title = $("#bnTitle", el).value; b.points = Math.max(0, Math.round(Number($("#bnPoints", el).value) || 0)); const d = $("#bnDate", el); if (d && d.value) b.date = d.value; };
      const redraw = () => { sync(); $(".modal-body", el).innerHTML = draw(); };
      el.addEventListener("click", (e) => {
        const t = e.target.closest("button"); if (!t) return;
        if (t.dataset.emoji) { b.emoji = t.dataset.emoji; redraw(); }
        else if (t.dataset.assign) { b.assign = t.dataset.assign; redraw(); }
        else if (t.id === "bnRepeat") { b.repeatDaily = !b.repeatDaily; redraw(); }
      });
      $("[data-cancel]", el).onclick = close;
      const del = $("[data-del]", el);
      if (del) del.onclick = async () => {
        if (await confirmDialog({ title: "Delete bonus chore?", message: `Delete “${esc(existing.title)}”? Points already earned from it will be removed.`, confirmLabel: "Delete", danger: true })) {
          commit((s) => { s.bonuses = s.bonuses.filter((x) => x.id !== existing.id); for (const k of Object.keys(s.bonusLog)) if (k.split("|")[1] === existing.id) delete s.bonusLog[k]; });
          close();
        }
      };
      $("[data-save]", el).onclick = () => {
        sync();
        if (!b.title.trim()) { $("#bnError", el).textContent = "Please enter a bonus chore name."; return; }
        commit((s) => {
          if (existing) {
            const x = s.bonuses.find((y) => y.id === existing.id);
            const assignChanged = x.assign !== b.assign;
            Object.assign(x, { title: b.title.trim(), emoji: b.emoji, points: b.points, assign: b.assign, date: b.date, repeatDaily: !!b.repeatDaily });
            if (assignChanged) for (const k of Object.keys(s.bonusLog)) if (k.split("|")[1] === x.id) delete s.bonusLog[k];
          } else {
            s.bonuses.push({ id: uid("bn"), title: b.title.trim(), emoji: b.emoji, points: b.points, assign: b.assign, date: b.date, repeatDaily: !!b.repeatDaily, createdDate: b.repeatDaily ? (b.date < todayKey() ? b.date : todayKey()) : b.date });
          }
          s.settings.isSample = false;
        });
        close();
      };
    },
  });
}

async function bonusMenu(bonusId) {
  const b = state.bonuses.find((x) => x.id === bonusId);
  if (!b) return;
  const e = bonusEntry(b, ui.date);
  const claimer = e ? kidById(e.kidId) : null;
  openModal({
    title: `${esc(b.emoji)} ${esc(b.title)}`, testid: "bonus-menu",
    body: `<p class="hint">⭐ ${b.points} points · ${b.assign === "any" ? "Up for Grabs" : esc((kidById(b.assign) || {}).name || "")} · ${b.repeatDaily ? "Repeats daily" : "On " + esc(fmtLong(b.date))}${claimer ? `<br>Claimed by ${esc(claimer.emoji)} ${esc(claimer.name)} (${e.status === "pending" ? "pending approval" : e.status})` : ""}</p>`,
    foot: `
      ${e ? `<button class="btn left" data-unclaim data-testid="unclaim-bonus">↩️ Undo claim</button>` : ""}
      ${e && e.status === "pending" ? `<button class="btn good" data-approve data-testid="menu-approve-bonus">✓ Approve</button>` : ""}
      <button class="btn" data-edit data-testid="menu-edit-bonus">✏️ Edit</button>
      <button class="btn" data-close3>Close</button>`,
    onMount(el, close) {
      $("[data-close3]", el).onclick = close;
      const guard = async () => { if (await requireParent()) return true; return false; };
      const un = $("[data-unclaim]", el); if (un) un.onclick = async () => { close(); if (await guard()) commit((s) => { delete s.bonusLog[bkey(ui.date, b.id)]; }); };
      const ap = $("[data-approve]", el); if (ap) ap.onclick = async () => { close(); if (await guard()) approveBonus(b.id, ui.date, true); };
      $("[data-edit]", el).onclick = async () => { close(); if (await guard()) bonusForm(b); };
    },
  });
}

function claimBonus(bonusId, kidId, el) {
  const b = state.bonuses.find((x) => x.id === bonusId);
  if (!b) return;
  const key = bkey(ui.date, bonusId);
  const e = state.bonusLog[key];
  if (e && e.status !== "rejected") {
    const k = kidById(e.kidId);
    toast(`Already claimed${k ? " by " + k.name : ""}!`);
    return;
  }
  if (b.assign !== "any" && b.assign !== kidId) return;
  const pending = !!state.settings.requireApproval;
  commit((s) => { s.bonusLog[key] = { kidId, status: pending ? "pending" : "done", at: Date.now() }; });
  if (!pending) { burstAt(el); toast(`⭐ ${kidById(kidId).name} earned ${b.points} points!`); }
  else toast("⏳ Sent to a parent for approval");
}
function toggleBonus(bonusId, kidId, el) {
  const b = state.bonuses.find((x) => x.id === bonusId);
  if (!b) return;
  const key = bkey(ui.date, bonusId);
  const e = state.bonusLog[key];
  const status = e ? e.status : "open";
  if (status === "open" || status === "rejected") { claimBonus(bonusId, kidId, el); return; }
  if (e.kidId !== kidId) return;
  if (status === "pending") {
    if (ui.locked) commit((s) => { delete s.bonusLog[key]; });
    else openPendingApproval();
    return;
  }
  if (status === "done") {
    if (ui.locked) {
      if (state.settings.requireApproval) { toast("🔒 Ask a parent to undo an approved bonus."); return; }
      // allow kids to undo their own accidental tap
    }
    commit((s) => { delete s.bonusLog[key]; });
  }
}
function approveBonus(bonusId, date, approve) {
  const key = bkey(date, bonusId);
  commit((s) => {
    const e = s.bonusLog[key];
    if (!e) return;
    if (approve) { e.status = "done"; e.approvedAt = Date.now(); }
    else { const b = s.bonuses.find((x) => x.id === bonusId); if (b && b.assign === "any") delete s.bonusLog[key]; else e.status = "rejected"; }
  });
}

/* ---------------------------- Actions: kids ---------------------------- */
function kidForm(existing) {
  const k = existing ? clone(existing) : { id: null, name: "", emoji: KID_EMOJIS[state.kids.length % KID_EMOJIS.length], color: KID_COLORS[state.kids.length % KID_COLORS.length].id, goalRewardId: null };
  const draw = () => `
    <div class="field"><label>Name</label><input type="text" id="kidName" maxlength="30" value="${esc(k.name)}" placeholder="Kid's name" data-testid="kid-name-input"></div>
    <div class="field"><span class="flabel">Avatar</span><div class="emoji-grid">${KID_EMOJIS.map((e) => `<button class="emoji-opt ${e === k.emoji ? "active" : ""}" data-emoji="${e}">${e}</button>`).join("")}</div></div>
    <div class="field"><span class="flabel">Color</span><div class="color-row">${KID_COLORS.map((c) => `<button class="color-opt kid-${c.id} ${c.id === k.color ? "active" : ""}" data-color="${c.id}" aria-label="${c.name}" title="${c.name}"></button>`).join("")}</div></div>
    <div class="field"><span class="flabel">Goal reward</span><div class="choice-row"><button class="choice ${!k.goalRewardId ? "active" : ""}" data-goal="">None</button>${state.rewards.map((r) => `<button class="choice ${k.goalRewardId === r.id ? "active" : ""}" data-goal="${r.id}">${esc(r.emoji)} ${esc(r.name)} · ${r.cost}</button>`).join("")}</div></div>
    <p class="error-text" id="kidError"></p>`;
  openModal({
    title: existing ? "✏️ Edit Kid" : "＋ Add Kid", testid: "kid-modal",
    body: draw(),
    foot: `${existing ? `<button class="btn danger left" data-del data-testid="delete-kid">🗑️ Remove Kid</button>` : ""}<button class="btn" data-cancel>Cancel</button><button class="btn primary" data-save data-testid="save-kid">Save</button>`,
    onMount(el, close) {
      const redraw = () => { k.name = $("#kidName", el).value; $(".modal-body", el).innerHTML = draw(); };
      el.addEventListener("click", (e) => {
        const t = e.target.closest("button"); if (!t) return;
        if (t.dataset.emoji) { k.emoji = t.dataset.emoji; redraw(); }
        else if (t.dataset.color) { k.color = t.dataset.color; redraw(); }
        else if (t.dataset.goal != null) { k.goalRewardId = t.dataset.goal || null; redraw(); }
      });
      $("[data-cancel]", el).onclick = close;
      const del = $("[data-del]", el);
      if (del) del.onclick = async () => {
        if (await confirmDialog({ title: `Remove ${esc(existing.name)}?`, message: `This removes ${esc(existing.name)} and all of their chore history and points.`, confirmLabel: "Remove", danger: true })) {
          commit((s) => {
            s.kids = s.kids.filter((x) => x.id !== existing.id);
            for (const ch of s.chores) ch.kidIds = ch.kidIds.filter((id) => id !== existing.id);
            s.chores = s.chores.filter((ch) => ch.kidIds.length);
            for (const key of Object.keys(s.completions)) if (key.split("|")[2] === existing.id) delete s.completions[key];
            for (const key of Object.keys(s.bonusLog)) if (s.bonusLog[key].kidId === existing.id) delete s.bonusLog[key];
            s.bonuses = s.bonuses.filter((b) => b.assign === "any" || b.assign !== existing.id);
            s.adjustments = s.adjustments.filter((a) => a.kidId !== existing.id);
            s.redemptions = s.redemptions.filter((r) => r.kidId !== existing.id);
            s.rewardRequests = (s.rewardRequests || []).filter((r) => r.kidId !== existing.id);
            for (const sk of Object.values(s.skips)) if (sk.kids) sk.kids = sk.kids.filter((id) => id !== existing.id);
            if (ui.mobileKid === existing.id) ui.mobileKid = "overview";
          });
          close(); toast(`${existing.name} removed`);
        }
      };
      $("[data-save]", el).onclick = () => {
        k.name = $("#kidName", el).value.trim();
        if (!k.name) { $("#kidError", el).textContent = "Please enter a name."; return; }
        commit((s) => {
          if (existing) Object.assign(s.kids.find((x) => x.id === existing.id), { name: k.name, emoji: k.emoji, color: k.color, goalRewardId: k.goalRewardId, nickname: k.nickname || "" });
          else s.kids.push({ id: uid("kid"), name: k.name, emoji: k.emoji, color: k.color, goalRewardId: k.goalRewardId, createdDate: todayKey() });
          s.settings.isSample = false;
        });
        close();
      };
    },
  });
}

/* ---------------------------- Actions: points & rewards ---------------------------- */
function adjustPointsForm(kidId) {
  const kid = kidById(kidId);
  if (!kid) return;
  let amount = 5;
  openModal({
    title: `± Adjust ${esc(kid.name)}'s Points`, testid: "adjust-modal",
    body: `
      <div class="${kidClass(kid)}" style="display:flex;align-items:center;gap:12px"><div class="avatar">${esc(kid.emoji)}</div><div style="font-weight:800;font-size:18px">Current balance: <span data-testid="adjust-balance">${balance(kidId)}</span> ⭐</div></div>
      <div class="field"><label>Amount</label>
        <div class="choice-row" style="align-items:center">
          ${[1, 5, 10].map((n) => `<button class="choice" data-amt="${n}">+${n}</button>`).join("")}
          <input type="number" id="adjAmount" min="0" step="1" value="${amount}" style="width:120px;min-height:48px;border-radius:14px;border:2px solid var(--line);padding:8px 12px;font-size:20px;font-weight:800;background:var(--surface-2)" data-testid="adjust-amount">
        </div></div>
      <div class="field"><label>Reason (optional)</label><input type="text" id="adjReason" maxlength="80" placeholder="e.g. Helped grandma" data-testid="adjust-reason"></div>
      <div class="history">${pointHistory(kidId).slice(0, 5).map(historyRow).join("")}</div>`,
    foot: `<button class="btn danger left" data-minus data-testid="adjust-minus">➖ Subtract</button><button class="btn" data-cancel>Cancel</button><button class="btn good" data-plus data-testid="adjust-plus">➕ Add Points</button>`,
    onMount(el, close) {
      $$("[data-amt]", el).forEach((b) => (b.onclick = () => { $("#adjAmount", el).value = b.dataset.amt; }));
      $("[data-cancel]", el).onclick = close;
      const apply = (sign) => {
        const n = Math.abs(Math.round(Number($("#adjAmount", el).value) || 0));
        if (!n) { toast("Enter an amount greater than 0"); return; }
        const reason = $("#adjReason", el).value.trim();
        commit((s) => { s.adjustments.push({ id: uid("adj"), kidId, delta: sign * n, reason, at: Date.now() }); });
        close();
        toast(`${sign > 0 ? "➕" : "➖"} ${n} points ${sign > 0 ? "added to" : "subtracted from"} ${kid.name}`);
      };
      $("[data-plus]", el).onclick = () => apply(1);
      $("[data-minus]", el).onclick = () => apply(-1);
    },
  });
}

function rewardForm(existing) {
  const r = existing ? clone(existing) : { id: null, name: "", emoji: "🍦", cost: 20 };
  const draw = () => `
    <div class="field"><label>Reward name</label><input type="text" id="rwName" maxlength="50" value="${esc(r.name)}" placeholder="e.g. Ice cream trip" data-testid="reward-name"></div>
    <div class="field"><span class="flabel">Icon</span><div class="emoji-grid">${REWARD_EMOJIS.map((e) => `<button class="emoji-opt ${e === r.emoji ? "active" : ""}" data-emoji="${e}">${e}</button>`).join("")}</div></div>
    <div class="field"><label>Point cost</label><input type="number" id="rwCost" min="1" max="9999" value="${Number(r.cost) || 20}" data-testid="reward-cost"></div>
    <p class="error-text" id="rwError"></p>`;
  openModal({
    title: existing ? "✏️ Edit Reward" : "＋ Add Reward", testid: "reward-modal",
    body: draw(),
    foot: `${existing ? `<button class="btn danger left" data-del data-testid="delete-reward">🗑️ Delete</button>` : ""}<button class="btn" data-cancel>Cancel</button><button class="btn primary" data-save data-testid="save-reward">Save</button>`,
    onMount(el, close) {
      el.addEventListener("click", (e) => {
        const t = e.target.closest("button[data-emoji]"); if (!t) return;
        r.name = $("#rwName", el).value; r.cost = Number($("#rwCost", el).value) || r.cost; r.emoji = t.dataset.emoji;
        $(".modal-body", el).innerHTML = draw();
      });
      $("[data-cancel]", el).onclick = close;
      const del = $("[data-del]", el);
      if (del) del.onclick = async () => {
        if (await confirmDialog({ title: "Delete reward?", message: `Delete “${esc(existing.name)}”? Past redemptions stay in history.`, confirmLabel: "Delete", danger: true })) {
          commit((s) => { s.rewards = s.rewards.filter((x) => x.id !== existing.id); for (const k of s.kids) if (k.goalRewardId === existing.id) k.goalRewardId = null; });
          close();
        }
      };
      $("[data-save]", el).onclick = () => {
        const name = $("#rwName", el).value.trim();
        const cost = Math.max(1, Math.round(Number($("#rwCost", el).value) || 0));
        if (!name) { $("#rwError", el).textContent = "Please enter a reward name."; return; }
        commit((s) => {
          if (existing) Object.assign(s.rewards.find((x) => x.id === existing.id), { name, emoji: r.emoji, cost });
          else s.rewards.push({ id: uid("rw"), name, emoji: r.emoji, cost });
          s.settings.isSample = false;
        });
        close();
      };
    },
  });
}

async function redeem(rewardId, kidId, el) {
  const r = rewardById(rewardId);
  const kid = kidById(kidId);
  if (!r || !kid) return;
  if (!(await requireParent("Enter the Parent PIN to redeem a reward"))) return;
  const bal = balance(kidId);
  if (bal < r.cost) { toast(`${kid.name} needs ${r.cost - bal} more points.`); return; }
  if (await confirmDialog({ title: `Redeem ${esc(r.emoji)} ${esc(r.name)}?`, message: `${esc(kid.name)} will spend <b>${r.cost}</b> points (${bal} → ${bal - r.cost}).`, confirmLabel: "Redeem" })) {
    commit((s) => { s.redemptions.push({ id: uid("red"), kidId, rewardId, rewardName: r.name, emoji: r.emoji, cost: r.cost, at: Date.now() }); });
    burstAt(el);
    toast(`🎁 ${kid.name} redeemed ${r.name}!`);
  }
}

function pickGoal(kidId) {
  const kid = kidById(kidId);
  if (!kid) return;
  openModal({
    title: `🎯 ${esc(kid.name)}'s Goal Reward`, testid: "goal-modal",
    body: `<div class="choice-row"><button class="choice ${!kid.goalRewardId ? "active" : ""}" data-goal="">No goal</button>${state.rewards.map((r) => `<button class="choice ${kid.goalRewardId === r.id ? "active" : ""}" data-goal="${r.id}" data-testid="goal-opt-${r.id}">${esc(r.emoji)} ${esc(r.name)} · ⭐ ${r.cost}</button>`).join("")}</div>`,
    onMount(el, close) {
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-goal]"); if (!b) return;
        commit((s) => { s.kids.find((k) => k.id === kidId).goalRewardId = b.dataset.goal || null; });
        close();
      });
    },
  });
}

/* ---------------------------- Actions: skip day ---------------------------- */
function skipDayDialog() {
  const date = ui.date;
  const sk = state.skips[date] || { family: false, kids: [] };
  const cur = { family: !!sk.family, kids: (sk.kids || []).slice() };
  const draw = () => `
    <p class="hint" style="font-size:16px">🏖️ Mark <b>${esc(fmtLong(date))}</b> as a skip day (sick day, vacation, travel). Skipped days don't count against compliance and don't break streaks.</p>
    <div class="choice-row">
      <button class="choice ${cur.family ? "active" : ""}" data-fam data-testid="skip-family">👨‍👩‍👧‍👦 Whole family</button>
      ${state.kids.map((k) => `<button class="choice kid-choice ${kidClass(k)} ${!cur.family && cur.kids.includes(k.id) ? "active" : ""}" data-skid="${k.id}" data-testid="skip-${k.id}" ${cur.family ? "disabled" : ""}>${esc(k.emoji)} ${esc(k.name)}</button>`).join("")}
    </div>`;
  openModal({
    title: "🏖️ Skip Day", testid: "skip-modal", body: draw(),
    foot: `<button class="btn danger left" data-clear data-testid="skip-clear">Clear skip</button><button class="btn" data-cancel>Cancel</button><button class="btn primary" data-save data-testid="skip-save">Save</button>`,
    onMount(el, close) {
      el.addEventListener("click", (e) => {
        const t = e.target.closest("button"); if (!t) return;
        if (t.hasAttribute("data-fam")) { cur.family = !cur.family; if (cur.family) cur.kids = []; }
        else if (t.dataset.skid) { const id = t.dataset.skid; cur.kids = cur.kids.includes(id) ? cur.kids.filter((x) => x !== id) : cur.kids.concat(id); }
        else return;
        $(".modal-body", el).innerHTML = draw();
      });
      $("[data-cancel]", el).onclick = close;
      $("[data-clear]", el).onclick = () => { commit((s) => { delete s.skips[date]; }); close(); };
      $("[data-save]", el).onclick = () => {
        commit((s) => { if (!cur.family && !cur.kids.length) delete s.skips[date]; else s.skips[date] = { family: cur.family, kids: cur.kids }; });
        close();
      };
    },
  });
}

/* ---------------------------- Actions: settings ---------------------------- */
async function changePin() {
  if (!(await pinPrompt("Enter the current Parent PIN"))) return;
  const first = await newPinPrompt("Choose a new 4-digit PIN");
  if (first == null) return;
  const second = await newPinPrompt("Enter the new PIN again");
  if (second == null) return;
  if (first !== second) { toast("PINs didn't match. PIN not changed."); return; }
  commit((s) => { s.settings.pin = first; });
  toast("🔒 Parent PIN updated");
}
function newPinPrompt(reason) {
  return new Promise((resolve) => {
    let entered = "";
    let done = false;
    openModal({
      title: "🔒 " + esc(reason), testid: "newpin-modal",
      body: `<div class="pin-display" id="npDisplay">${[0, 1, 2, 3].map(() => '<span class="pin-dot"></span>').join("")}</div>
        <div class="pin-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button class="pin-key" data-k="${n}" data-testid="npin-${n}">${n}</button>`).join("")}<button class="pin-key" data-k="clear">⌫</button><button class="pin-key" data-k="0" data-testid="npin-0">0</button><button class="pin-key" data-k="cancel" style="font-size:18px">Cancel</button></div>`,
      onMount(el, close) {
        const draw = () => $$(".pin-dot", el).forEach((d, i) => d.classList.toggle("filled", i < entered.length));
        el.addEventListener("click", (e) => {
          const b = e.target.closest("[data-k]"); if (!b) return;
          const k = b.dataset.k;
          if (k === "cancel") { done = true; close(); resolve(null); return; }
          if (k === "clear") { entered = entered.slice(0, -1); draw(); return; }
          if (entered.length < 4) entered += k;
          draw();
          if (entered.length === 4) setTimeout(() => { done = true; close(); resolve(entered); }, 120);
        });
        const obs = new MutationObserver(() => { if (!document.body.contains(el)) { obs.disconnect(); if (!done) resolve(null); } });
        obs.observe($("#modalRoot"), { childList: true });
      },
    });
  });
}

async function toggleLock() {
  if (ui.locked) {
    if (await pinPrompt("Enter the Parent PIN to unlock Parent Mode")) {
      ui.locked = false; device.locked = false; saveDevice(); render(); toast("🔓 Parent Mode");
    }
  } else {
    ui.locked = true; device.locked = true; saveDevice(); render(); toast("🔒 Kid Mode on");
  }
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `chore-board-backup-${todayKey()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast("⬇️ Backup downloaded");
}
function importBackup(file) {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const data = JSON.parse(String(reader.result));
      if (!data || !Array.isArray(data.kids)) throw new Error("Not a chore board backup");
      if (await confirmDialog({ title: "Import backup?", message: "This replaces the current board on all synced devices.", confirmLabel: "Import" })) {
        state = normalizeState(data);
        state.updatedAt = Date.now();
        saveLocal(); scheduleCloudWrite(); render();
        toast("⬆️ Backup imported");
      }
    } catch (e) { toast("Could not import: " + e.message); }
  };
  reader.readAsText(file);
}

function cloudSetupDialog() {
  const current = readStoredCloudConfig() || (validConfig(window.CHORE_FIREBASE_CONFIG) ? window.CHORE_FIREBASE_CONFIG : null);
  openModal({
    title: "☁️ Cloud Sync (Firebase)", wide: true, testid: "cloud-modal",
    body: `
      <p class="hint">Paste your Firebase web app config below (Firebase Console → Project settings → Your apps → SDK setup → Config). You can paste the JSON object or the whole <code>firebaseConfig = {...}</code> snippet. Add <code>"familyId"</code> to choose a shared board name (default <code>goff-family</code>).</p>
      <div class="field"><textarea id="cloudCfg" spellcheck="false" data-testid="cloud-config-input" placeholder='{\n  "apiKey": "AIza...",\n  "authDomain": "my-family.firebaseapp.com",\n  "projectId": "my-family",\n  "appId": "1:123:web:abc",\n  "familyId": "goff-family"\n}'>${current ? esc(JSON.stringify(current, null, 2)) : ""}</textarea></div>
      <p class="error-text" id="cloudError"></p>
      <p class="hint">After saving, use <b>Copy Sync Link</b> and open that link once on the Echo Show — it configures sync automatically.</p>`,
    foot: `<button class="btn" data-cancel>Cancel</button><button class="btn primary" data-save data-testid="cloud-save">Save &amp; Connect</button>`,
    onMount(el, close) {
      $("[data-cancel]", el).onclick = close;
      $("[data-save]", el).onclick = async () => {
        const cfg = parseFirebaseConfig($("#cloudCfg", el).value);
        if (!validConfig(cfg)) { $("#cloudError", el).textContent = "Couldn't find apiKey and projectId in that text."; return; }
        localStorage.setItem(LS_CLOUD, JSON.stringify(cfg));
        close();
        await stopCloud();
        await initCloud();
        render();
        toast("☁️ Cloud sync saved");
      };
    },
  });
}
function parseFirebaseConfig(text) {
  if (!text) return null;
  let t = text.trim();
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start >= 0 && end > start) t = t.slice(start, end + 1);
  try { return JSON.parse(t); } catch (e) { /* try JS-object style */ }
  try {
    const fixed = t.replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":').replace(/'/g, '"').replace(/,\s*}/g, "}");
    return JSON.parse(fixed);
  } catch (e) { return null; }
}
function syncLink() {
  const cfg = activeCloudConfig();
  if (!cfg) return null;
  const c = Object.assign({}, cfg);
  if (!c.familyId) c.familyId = "goff-family";
  return `${location.origin}${location.pathname}#sync=${b64urlEncode(JSON.stringify(c))}`;
}
async function copySyncLink() {
  const link = syncLink();
  if (!link) { toast("Set up Cloud Sync first."); return; }
  let ok = false;
  try { await navigator.clipboard.writeText(link); ok = true; } catch (e) { /* fallback below */ }
  if (ok) { toast("🔗 Sync link copied"); return; }
  openModal({
    title: "🔗 Sync Link", testid: "synclink-modal",
    body: `<p class="hint">Copy this link and open it once on the Echo Show:</p><div class="field"><textarea readonly id="syncLinkText">${esc(link)}</textarea></div>`,
    onMount(el) { const t = $("#syncLinkText", el); t.focus(); t.select(); },
  });
}

/* ---------------------------- Kid Profile Builder ---------------------------- */
function profileBuilder(kidId) {
  const kid = kidById(kidId);
  if (!kid) return;
  const p = { emoji: kid.emoji, color: kid.color, nickname: kid.nickname || "", goalRewardId: kid.goalRewardId || null };
  const animals = PROFILE_ANIMALS.slice();
  if (!animals.some(([e]) => e === p.emoji)) animals.unshift([p.emoji, "Current"]);
  const draw = () => `
    <div class="profile-preview ${kidClass({ color: p.color })}">
      <div class="avatar profile-avatar">${esc(p.emoji)}</div>
      <div><div class="kid-name">${esc(kid.name)}</div>${p.nickname.trim() ? `<div class="kid-nickname">“${esc(p.nickname.trim())}”</div>` : `<div class="kid-sub">Pick your animal!</div>`}</div>
    </div>
    <div class="field"><span class="flabel">🐾 Pick your animal</span>
      <div class="animal-grid">${animals.map(([e, n]) => `<button class="animal-opt ${e === p.emoji ? "active" : ""}" data-animal="${e}" data-testid="animal-${n.replace(/[^A-Za-z]/g, "")}" aria-label="${n}"><span>${e}</span><small>${n}</small></button>`).join("")}</div>
    </div>
    <div class="field"><span class="flabel">🎨 Pick your color</span>
      <div class="color-row">${KID_COLORS.map((c) => `<button class="color-opt kid-${c.id} ${c.id === p.color ? "active" : ""}" data-pcolor="${c.id}" data-testid="pcolor-${c.id}" aria-label="${c.name}" title="${c.name}"></button>`).join("")}</div>
    </div>
    <div class="field"><label>💬 Nickname or motto (optional)</label><input type="text" id="profNick" maxlength="30" value="${esc(p.nickname)}" placeholder='e.g. "Dino Master"' data-testid="profile-nickname"></div>
    <div class="field"><span class="flabel">🎯 My goal reward</span><div class="choice-row"><button class="choice ${!p.goalRewardId ? "active" : ""}" data-pgoal="">No goal</button>${state.rewards.map((r) => `<button class="choice ${p.goalRewardId === r.id ? "active" : ""}" data-pgoal="${r.id}" data-testid="pgoal-${r.id}">${esc(r.emoji)} ${esc(r.name)} · ${r.cost}</button>`).join("")}</div></div>`;
  openModal({
    title: `🎨 ${esc(kid.name)}'s Profile`, wide: true, testid: "profile-modal",
    body: draw(),
    foot: `<button class="btn" data-cancel>Cancel</button><button class="btn primary" data-save data-testid="save-profile">✨ Save My Profile</button>`,
    onMount(el, close) {
      const nick = () => { const i = $("#profNick", el); if (i) p.nickname = i.value; };
      const redraw = () => {
        nick();
        const grid = $(".animal-grid", el); const sc = grid ? grid.scrollTop : 0;
        const body = $(".modal-body", el); const bs = body.scrollTop;
        body.innerHTML = draw();
        const g2 = $(".animal-grid", el); if (g2) g2.scrollTop = sc;
        body.scrollTop = bs;
      };
      el.addEventListener("click", (e) => {
        const t = e.target.closest("button"); if (!t) return;
        if (t.dataset.animal) { p.emoji = t.dataset.animal; redraw(); }
        else if (t.dataset.pcolor) { p.color = t.dataset.pcolor; redraw(); }
        else if (t.dataset.pgoal != null) { p.goalRewardId = t.dataset.pgoal || null; redraw(); }
      });
      $("[data-cancel]", el).onclick = close;
      $("[data-save]", el).onclick = () => {
        nick();
        commit((s) => {
          const k = s.kids.find((x) => x.id === kidId);
          if (!k) return;
          k.emoji = p.emoji; k.color = p.color; k.nickname = p.nickname.trim().slice(0, 30); k.goalRewardId = p.goalRewardId;
        });
        close();
        burstAt($(`[data-testid="avatar-${kidId}"]`));
        toast(`✨ ${kid.name}'s profile saved!`);
      };
    },
  });
}

/* ---------------------------- Reward requests ---------------------------- */
function renderRequests() {
  const all = (state.rewardRequests || []).slice();
  const pend = all.filter((r) => r.status === "pending").sort((a, b) => a.at - b.at);
  const past = all.filter((r) => r.status !== "pending").sort((a, b) => (b.resolvedAt || 0) - (a.resolvedAt || 0)).slice(0, 10);
  if (!pend.length && !past.length) return "";
  const who = (r) => { const k = kidById(r.kidId); return k ? `${esc(k.emoji)} ${esc(k.name)}` : "Someone"; };
  return `
    <div class="card requests-card" data-testid="requests-section">
      <div class="panel-head" style="margin-bottom:8px"><h3 style="font-size:20px;font-weight:900">✨ Requests (${pend.length})</h3><div class="spacer"></div>${ui.locked && pend.length ? `<span class="hint">A parent will review these soon!</span>` : ""}</div>
      <div class="requests-list">
        ${pend.length ? pend.map((r) => { const k = kidById(r.kidId) || { color: "sky" }; return `
          <div class="request-item ${kidClass(k)}" data-testid="request-${r.id}">
            <span class="emoji">${esc(r.emoji || "🎁")}</span>
            <div class="grow"><b>${esc(r.text)}</b><small>${who(r)} · ${esc(fmtWhen(r.at))} · <span class="badge pending">Waiting for parent</span></small></div>
            ${ui.locked ? "" : `<button class="btn good" data-action="approve-request" data-req="${r.id}" data-testid="approve-request-${r.id}">✓ Approve &amp; Add to Store</button><button class="btn danger" data-action="dismiss-request" data-req="${r.id}" data-testid="dismiss-request-${r.id}">✕ Dismiss</button>`}
          </div>`; }).join("") : `<div class="hint">No requests waiting.</div>`}
      </div>
      ${past.length ? `<details class="past-requests"><summary>Past requests (${past.length})</summary><div class="requests-list" style="margin-top:8px">${past.map((r) => `
          <div class="request-item past" data-testid="past-request-${r.id}"><span class="emoji">${esc(r.emoji || "🎁")}</span><div class="grow"><b>${esc(r.text)}</b><small>${who(r)} · ${r.status === "approved" ? `✅ Added to store${r.cost ? ` · ⭐ ${r.cost}` : ""}` : "💭 Not this time"}${r.note ? ` · Note: ${esc(r.note)}` : ""}</small></div></div>`).join("")}</div></details>` : ""}
    </div>`;
}

function requestRewardForm() {
  if (!state.kids.length) { toast("Add a kid first in Settings."); return; }
  const r = { kidId: state.kids.length === 1 ? state.kids[0].id : null, emoji: "🎁", text: "" };
  const draw = () => `
    <div class="field"><span class="flabel">🙋 Who's asking?</span><div class="choice-row">${state.kids.map((k) => `<button class="choice kid-choice big-choice ${kidClass(k)} ${r.kidId === k.id ? "active" : ""}" data-rkid="${k.id}" data-testid="req-kid-${k.id}"><span style="font-size:26px">${esc(k.emoji)}</span> ${esc(k.name)}</button>`).join("")}</div></div>
    <div class="field"><span class="flabel">🎨 Pick an icon</span><div class="emoji-grid">${REQUEST_EMOJIS.map((e) => `<button class="emoji-opt ${e === r.emoji ? "active" : ""}" data-remoji="${e}">${e}</button>`).join("")}</div></div>
    <div class="field"><label>💭 What reward are you wishing for?</label><input type="text" id="reqText" maxlength="60" value="${esc(r.text)}" placeholder='e.g. "Trip to the arcade"' data-testid="req-text"></div>
    <p class="error-text" id="reqError"></p>`;
  openModal({
    title: "✨ Request a Reward", testid: "request-modal",
    body: draw(),
    foot: `<button class="btn" data-cancel>Cancel</button><button class="btn primary" data-send data-testid="send-request">📨 Send Request</button>`,
    onMount(el, close) {
      const sync = () => { const i = $("#reqText", el); if (i) r.text = i.value; };
      el.addEventListener("click", (e) => {
        const t = e.target.closest("button"); if (!t) return;
        if (t.dataset.rkid) { sync(); r.kidId = t.dataset.rkid; $(".modal-body", el).innerHTML = draw(); }
        else if (t.dataset.remoji) { sync(); r.emoji = t.dataset.remoji; $(".modal-body", el).innerHTML = draw(); }
      });
      $("[data-cancel]", el).onclick = close;
      $("[data-send]", el).onclick = () => {
        sync();
        if (!r.kidId) { $("#reqError", el).textContent = "Tap who's asking first."; return; }
        if (!r.text.trim()) { $("#reqError", el).textContent = "Tell us what reward you're wishing for!"; return; }
        commit((s) => {
          if (!Array.isArray(s.rewardRequests)) s.rewardRequests = [];
          s.rewardRequests.push({ id: uid("req"), kidId: r.kidId, emoji: r.emoji, text: r.text.trim(), status: "pending", note: "", at: Date.now() });
        });
        close();
        confetti.burst(innerWidth / 2, innerHeight / 3);
        toast("📨 Request sent to your parents!");
      };
    },
  });
}

function approveRequestDialog(reqId) {
  const r = (state.rewardRequests || []).find((x) => x.id === reqId);
  if (!r || r.status !== "pending") return;
  const kid = kidById(r.kidId);
  openModal({
    title: "✓ Approve &amp; Add to Store", testid: "approve-request-modal",
    body: `<div class="request-item ${kid ? kidClass(kid) : ""}"><span class="emoji">${esc(r.emoji)}</span><div class="grow"><b>${esc(r.text)}</b><small>Requested by ${kid ? esc(kid.emoji + " " + kid.name) : "a kid"}</small></div></div>
      <div class="field-row">
        <div class="field"><label>Reward name</label><input type="text" id="arName" maxlength="50" value="${esc(r.text)}" data-testid="approve-req-name"></div>
        <div class="field"><label>Point cost</label><input type="number" id="arCost" min="1" max="9999" value="25" data-testid="approve-req-cost"></div>
      </div>
      <p class="error-text" id="arError"></p>`,
    foot: `<button class="btn" data-cancel>Cancel</button><button class="btn good" data-save data-testid="approve-req-save">✓ Add to Rewards Store</button>`,
    onMount(el, close) {
      $("[data-cancel]", el).onclick = close;
      $("[data-save]", el).onclick = () => {
        const name = $("#arName", el).value.trim();
        const cost = Math.round(Number($("#arCost", el).value) || 0);
        if (!name) { $("#arError", el).textContent = "Please enter a reward name."; return; }
        if (cost < 1) { $("#arError", el).textContent = "Point cost must be at least 1."; return; }
        commit((s) => {
          const q = s.rewardRequests.find((x) => x.id === reqId);
          if (!q || q.status !== "pending") return;
          const id = uid("rw");
          s.rewards.push({ id, name, emoji: q.emoji || "🎁", cost });
          q.status = "approved"; q.cost = cost; q.rewardId = id; q.resolvedAt = Date.now();
        });
        close();
        toast(`🎁 “${name}” added to the Rewards Store`);
      };
    },
  });
}

function dismissRequestDialog(reqId) {
  const r = (state.rewardRequests || []).find((x) => x.id === reqId);
  if (!r || r.status !== "pending") return;
  openModal({
    title: "Dismiss request?", testid: "dismiss-request-modal",
    body: `<p class="hint" style="font-size:17px">Dismiss “${esc(r.text)}”? It won't be added to the store.</p>
      <div class="field"><label>Short note for your kid (optional)</label><input type="text" id="drNote" maxlength="80" placeholder='e.g. "Maybe for your birthday!"' data-testid="dismiss-note"></div>`,
    foot: `<button class="btn" data-cancel>Cancel</button><button class="btn danger" data-save data-testid="dismiss-confirm">Dismiss</button>`,
    onMount(el, close) {
      $("[data-cancel]", el).onclick = close;
      $("[data-save]", el).onclick = () => {
        const note = $("#drNote", el).value.trim();
        commit((s) => { const q = s.rewardRequests.find((x) => x.id === reqId); if (q && q.status === "pending") { q.status = "dismissed"; q.note = note; q.resolvedAt = Date.now(); } });
        close();
      };
    },
  });
}

/* ---------------------------- Event wiring ---------------------------- */
async function guarded(fn) { if (await requireParent()) fn(); }

document.addEventListener("click", async (e) => {
  const tab = e.target.closest("[data-view]");
  if (tab) { ui.view = tab.dataset.view; render(); return; }

  const pill = e.target.closest("[data-bucket]");
  if (pill && pill.closest(".pills")) { ui.bucket = pill.dataset.bucket; render(); return; }

  const mk = e.target.closest("[data-mkid]");
  if (mk) { ui.mobileKid = mk.dataset.mkid; render(); return; }

  const t = e.target.closest("[data-action]");
  if (!t) return;
  const a = t.dataset.action;
  const kidId = t.dataset.kid;
  switch (a) {
    case "open-kid": ui.mobileKid = kidId; render(); break;
    case "toggle-chore": toggleChore(t.dataset.chore, kidId, t); break;
    case "approve": guarded(() => { approveCompletion(t.dataset.chore, kidId, ui.date); burstAt(t); }); break;
    case "reject": guarded(() => rejectCompletion(t.dataset.chore, kidId, ui.date)); break;
    case "add-chore": guarded(() => { if (!state.kids.length) { toast("Add a kid first in Settings."); return; } choreForm(null, kidId); }); break;
    case "edit-chore": guarded(() => choreForm(state.chores.find((c) => c.id === t.dataset.chore))); break;
    case "add-bonus": guarded(() => bonusForm(null)); break;
    case "bonus-menu": bonusMenu(t.dataset.bonus); break;
    case "claim-bonus": claimBonus(t.dataset.bonus, kidId, t); break;
    case "toggle-bonus": toggleBonus(t.dataset.bonus, kidId, t); break;
    case "approve-bonus": guarded(() => { approveBonus(t.dataset.bonus, ui.date, true); burstAt(t); }); break;
    case "reject-bonus": guarded(() => approveBonus(t.dataset.bonus, ui.date, false)); break;
    case "kid-profile": profileBuilder(kidId); break;
    case "request-reward": requestRewardForm(); break;
    case "approve-request": guarded(() => approveRequestDialog(t.dataset.req)); break;
    case "dismiss-request": guarded(() => dismissRequestDialog(t.dataset.req)); break;
    case "add-kid": guarded(() => kidForm(null)); break;
    case "edit-kid": guarded(() => kidForm(kidById(kidId))); break;
    case "adjust-points": guarded(() => adjustPointsForm(kidId)); break;
    case "kid-skip": guarded(() => {
      const sk = state.skips[ui.date];
      if (sk && sk.family) { toast("This is a family skip day. Use Skip Day at the top to change it."); return; }
      commit((s) => {
        const cur = s.skips[ui.date] || { family: false, kids: [] };
        cur.kids = cur.kids || [];
        cur.kids = cur.kids.includes(kidId) ? cur.kids.filter((x) => x !== kidId) : cur.kids.concat(kidId);
        if (!cur.family && !cur.kids.length) delete s.skips[ui.date]; else s.skips[ui.date] = cur;
      });
    }); break;
    case "unskip": guarded(() => {
      commit((s) => {
        const sk = s.skips[ui.date]; if (!sk) return;
        if (sk.family) delete s.skips[ui.date];
        else { sk.kids = (sk.kids || []).filter((x) => x !== kidId); if (!sk.kids.length) delete s.skips[ui.date]; }
      });
    }); break;
    case "goto-rewards": ui.view = "rewards"; render(); break;
    case "add-reward": guarded(() => rewardForm(null)); break;
    case "edit-reward": guarded(() => rewardForm(rewardById(t.dataset.reward))); break;
    case "redeem": redeem(t.dataset.reward, kidId, t); break;
    case "pick-goal": guarded(() => pickGoal(kidId)); break;
    case "change-pin": changePin(); break;
    case "toggle-lock": toggleLock(); break;
    case "toggle-approval": guarded(() => commit((s) => { s.settings.requireApproval = !s.settings.requireApproval; })); break;
    case "toggle-theme": {
      const cur = device.theme || state.settings.theme || "light";
      device.theme = cur === "dark" ? "light" : "dark"; saveDevice(); render(); break;
    }
    case "rename-family": guarded(() => {
      openModal({
        title: "Family name", testid: "family-modal",
        body: `<div class="field"><input type="text" id="famName" maxlength="40" value="${esc(state.settings.familyName)}" data-testid="family-name-input"></div>`,
        foot: `<button class="btn" data-cancel>Cancel</button><button class="btn primary" data-save data-testid="family-save">Save</button>`,
        onMount(el, close) {
          $("[data-cancel]", el).onclick = close;
          $("[data-save]", el).onclick = () => { const v = $("#famName", el).value.trim(); commit((s) => { s.settings.familyName = v || "Our Family"; }); close(); };
        },
      });
    }); break;
    case "cloud-setup": guarded(() => cloudSetupDialog()); break;
    case "copy-sync-link": guarded(() => copySyncLink()); break;
    case "cloud-disable": guarded(async () => {
      if (await confirmDialog({ title: "Switch to Local Mode?", message: "This device will stop syncing. Your data stays saved in this browser.", confirmLabel: "Use Local Mode" })) {
        localStorage.removeItem(LS_CLOUD);
        if (validConfig(window.CHORE_FIREBASE_CONFIG)) localStorage.setItem(LS_CLOUD, JSON.stringify({ disabled: true }));
        await stopCloud();
        render();
      }
    }); break;
    case "export": guarded(() => exportBackup()); break;
    case "import": guarded(() => $("#importFile").click()); break;
    case "load-sample": guarded(async () => {
      if (await confirmDialog({ title: "Load sample data?", message: "This replaces the current board with the sample family.", confirmLabel: "Load Sample" })) {
        state = sampleState(); state.updatedAt = Date.now(); saveLocal(); scheduleCloudWrite(); render();
      }
    }); break;
    case "clear-all": guarded(async () => {
      if (await confirmDialog({ title: "Clear all data?", message: "This removes all kids, chores, points and history on every synced device. Export a backup first if you might need it.", confirmLabel: "Clear Everything", danger: true })) {
        const pin = state.settings.pin;
        state = emptyState(); state.settings.pin = pin; saveLocal(); scheduleCloudWrite(); render();
        toast("🧹 Board cleared");
      }
    }); break;
  }
});

document.addEventListener("change", (e) => {
  if (e.target && e.target.id === "importFile" && e.target.files && e.target.files[0]) {
    importBackup(e.target.files[0]);
    e.target.value = "";
  }
});

$("#prevDay").addEventListener("click", () => { ui.date = addDays(ui.date, -1); if (ui.view !== "board") ui.view = "board"; render(); });
$("#nextDay").addEventListener("click", () => { ui.date = addDays(ui.date, 1); if (ui.view !== "board") ui.view = "board"; render(); });
$("#dateLabel").addEventListener("click", () => { ui.date = todayKey(); ui.view = "board"; render(); });
$("#dateLabel").style.cursor = "pointer";
$("#dateLabel").title = "Jump to today";
$("#todayBtn").addEventListener("click", () => { ui.date = todayKey(); ui.view = "board"; render(); });
$("#skipDayBtn").addEventListener("click", () => guarded(() => skipDayDialog()));
$("#pendingBtn").addEventListener("click", () => openPendingApproval());
$("#lockBtn").addEventListener("click", () => toggleLock());
$("#themeBtn").addEventListener("click", () => { const cur = device.theme || state.settings.theme || "light"; device.theme = cur === "dark" ? "light" : "dark"; saveDevice(); render(); });
$("#syncPill").addEventListener("click", () => { ui.view = "settings"; render(); });

let lastDay = todayKey();
setInterval(() => {
  const t = todayKey();
  if (t !== lastDay) { if (ui.date === lastDay) ui.date = t; lastDay = t; render(); }
  else renderTopbar();
}, 30000);
let resizeTimer = null;
window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(render, 150); });
window.addEventListener("storage", (e) => {
  if (e.key === LS_STATE && !cloud.ref && e.newValue) {
    try { state = normalizeState(JSON.parse(e.newValue)); render(); } catch (err) { /* ignore */ }
  }
});

/* ---------------------------- Boot ---------------------------- */
async function boot() {
  loadDevice();
  ui.locked = !!device.locked;
  consumeSyncHash();
  state = loadLocal() || sampleState();
  if (!loadLocal()) saveLocal();
  render();
  const stored = readStoredCloudConfig();
  if (!(stored && stored.disabled)) await initCloud();
  else setSyncStatus("local");
  document.body.dataset.ready = "1";
}

// Expose a small API for automated testing
window.ChoreApp = {
  getState: () => clone(state),
  getUI: () => clone(ui),
  compliance: (kidId, from, to) => compliance(kidId, from, to),
  streak: (kidId) => streak(kidId),
  balance: (kidId) => balance(kidId),
  dayStats: (kidId, d) => dayStats(kidId, d),
  todayKey, addDays,
  cloudStatus: () => cloud.status,
};

boot().catch((e) => { console.error("Boot failed", e); });
