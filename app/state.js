// HomeLedger state: the household's figures, kept in one place. Everything the
// site shows comes from here. The state loads from the browser's own storage
// when it can and falls back to the demo household below when it cannot.
// Nothing is ever sent anywhere: there is no network code in this site.

export const CATEGORIES = [
  { id: 'housing', name: 'Housing', kind: 'needs', hint: 'Rent or mortgage, insurance' },
  { id: 'food', name: 'Food & groceries', kind: 'needs', hint: 'Supermarket, school lunches' },
  { id: 'transport', name: 'Transport', kind: 'needs', hint: 'Fuel, fares, car upkeep' },
  { id: 'utilities', name: 'Utilities', kind: 'needs', hint: 'Power, water, internet, phone' },
  { id: 'health', name: 'Health', kind: 'needs', hint: 'Doctor, dentist, prescriptions' },
  { id: 'entertainment', name: 'Entertainment', kind: 'wants', hint: 'Streaming, eating out, games' },
  { id: 'personal', name: 'Personal', kind: 'wants', hint: 'Clothes, haircuts, gifts' },
  { id: 'other', name: 'Other', kind: 'wants', hint: 'Anything that fits nowhere else' },
  { id: 'savings', name: 'Savings', kind: 'savings', hint: 'Moved aside before spending' },
];

export const KIND_LABELS = {
  needs: 'Needs',
  wants: 'Wants',
  savings: 'Savings & debt',
};

// A demo household, so every tool works the moment the page opens.
export function demoState() {
  return {
    income: 5400,
    plan: {
      housing: 1650,
      food: 720,
      transport: 380,
      utilities: 260,
      health: 220,
      entertainment: 240,
      personal: 180,
      other: 150,
      savings: 900,
    },
    expenses: [
      { id: 'e1', what: 'Weekly shop — GreenMart', category: 'food', amount: 168.40, date: '2026-11-24' },
      { id: 'e2', what: 'Mortgage payment', category: 'housing', amount: 1650.00, date: '2026-11-01' },
      { id: 'e3', what: 'Petrol — Shell station', category: 'transport', amount: 62.50, date: '2026-11-23' },
      { id: 'e4', what: 'Electricity bill', category: 'utilities', amount: 148.20, date: '2026-11-18' },
      { id: 'e5', what: 'Cinema — family night', category: 'entertainment', amount: 54.00, date: '2026-11-21' },
      { id: 'e6', what: 'Weekly shop — GreenMart', category: 'food', amount: 154.75, date: '2026-11-17' },
      { id: 'e7', what: 'Dentist check-up', category: 'health', amount: 85.00, date: '2026-11-14' },
      { id: 'e8', what: 'Internet + mobile', category: 'utilities', amount: 96.00, date: '2026-11-10' },
      { id: 'e9', what: 'New school shoes', category: 'personal', amount: 74.90, date: '2026-11-12' },
      { id: 'e10', what: 'Takeaway Friday', category: 'entertainment', amount: 38.60, date: '2026-11-20' },
      { id: 'e11', what: 'Bus passes', category: 'transport', amount: 96.00, date: '2026-11-03' },
      { id: 'e12', what: 'Weekly shop — GreenMart', category: 'food', amount: 141.30, date: '2026-11-10' },
    ],
    goals: [
      { id: 'g1', name: 'Emergency fund', target: 6000, saved: 3850, note: 'Three months of essentials, for the unexpected.' },
      { id: 'g2', name: 'Family holiday', target: 2400, saved: 960, note: 'A week by the coast next summer.' },
      { id: 'g3', name: 'Car down payment', target: 8000, saved: 1200, note: 'Replace the old hatchback in 2027.' },
    ],
    month: 'November 2026',
  };
}

// Four starting points for households of different shapes. Each one sets the
// income and every planned category at once.
export const TEMPLATES = [
  {
    id: 'single',
    name: 'Living alone',
    blurb: 'One income, one bedroom, tight but comfortable.',
    income: 3200,
    plan: { housing: 1050, food: 380, transport: 240, utilities: 170, health: 120, entertainment: 160, personal: 140, other: 90, savings: 500 },
  },
  {
    id: 'couple',
    name: 'Couple, no kids',
    blurb: 'Two incomes, one shared pot, room to save.',
    income: 5400,
    plan: { housing: 1650, food: 720, transport: 380, utilities: 260, health: 220, entertainment: 240, personal: 180, other: 150, savings: 900 },
  },
  {
    id: 'family',
    name: 'Family of four',
    blurb: 'Two adults, two kids, and a calendar full of school runs.',
    income: 6800,
    plan: { housing: 1950, food: 1150, transport: 520, utilities: 330, health: 340, entertainment: 260, personal: 260, other: 190, savings: 1000 },
  },
  {
    id: 'student',
    name: 'Student flatshare',
    blurb: 'Part-time work, shared rent, every dollar watched.',
    income: 1400,
    plan: { housing: 520, food: 260, transport: 90, utilities: 80, health: 40, entertainment: 70, personal: 60, other: 40, savings: 120 },
  },
];

const STORAGE_KEY = 'homeledger-state-v1';

let memoryState = null;

export function loadState() {
  if (memoryState) return memoryState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.income === 'number' && parsed.plan) {
        memoryState = parsed;
        return memoryState;
      }
    }
  } catch {
    // Storage unavailable or unreadable: the demo figures carry on in memory.
  }
  memoryState = demoState();
  return memoryState;
}

export function saveState(state) {
  memoryState = state;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode or blocked storage: keep the state in memory only.
  }
}

export function resetState() {
  memoryState = demoState();
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
  return memoryState;
}

export function applyTemplate(state, templateId) {
  const found = TEMPLATES.find((t) => t.id === templateId);
  if (!found) return state;
  const next = structuredClone(state);
  next.income = found.income;
  next.plan = { ...found.plan };
  return next;
}

// ---- arithmetic: every figure the site shows comes through these ----

export function plannedTotal(state) {
  return CATEGORIES.reduce((sum, c) => sum + amountOf(state.plan[c.id]), 0);
}

export function spentByCategory(state) {
  const out = {};
  for (const c of CATEGORIES) out[c.id] = 0;
  for (const e of state.expenses) {
    if (out[e.category] !== undefined) out[e.category] += e.amount;
  }
  return out;
}

export function spentTotal(state) {
  return state.expenses.reduce((sum, e) => sum + e.amount, 0);
}

export function remainingAfterPlan(state) {
  return state.income - plannedTotal(state);
}

export function remainingAfterSpent(state) {
  return state.income - spentTotal(state);
}

// Needs / wants / savings split of the plan, for the 50/30/20 rule.
export function ruleSplit(state) {
  const split = { needs: 0, wants: 0, savings: 0 };
  for (const c of CATEGORIES) split[c.kind] += amountOf(state.plan[c.id]);
  return split;
}

export function rulePercents(state) {
  const split = ruleSplit(state);
  const income = state.income || 1;
  return {
    needs: (split.needs / income) * 100,
    wants: (split.wants / income) * 100,
    savings: (split.savings / income) * 100,
  };
}

export function goalProgress(goal) {
  if (!goal.target) return 0;
  return Math.min(100, (goal.saved / goal.target) * 100);
}

export function monthsToGoal(goal, monthlySaving) {
  if (monthlySaving <= 0) return null;
  const left = goal.target - goal.saved;
  if (left <= 0) return 0;
  return Math.ceil(left / monthlySaving);
}

export function amountOf(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function money(value) {
  return '$' + amountOf(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function moneyShort(value) {
  const n = amountOf(value);
  if (n >= 1000) return '$' + (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + 'k';
  return '$' + n.toFixed(0);
}

export function percent(value) {
  return Math.round(value) + '%';
}

export function uid(prefix) {
  return prefix + Date.now().toString(36) + Math.floor(Math.random() * 10000).toString(36);
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function prettyDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (!y || !m || !d) return iso;
  return `${months[m - 1]} ${d}, ${y}`;
}
