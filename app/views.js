// HomeLedger pages: each view is a function of the household state that returns
// the page's HTML. Every figure comes from state.js, every picture from
// charts.js. Nothing here fetches anything: the whole month is computed live
// from the numbers the household typed in.

import {
  CATEGORIES,
  KIND_LABELS,
  TEMPLATES,
  goalProgress,
  money,
  moneyShort,
  monthsToGoal,
  percent,
  plannedTotal,
  prettyDate,
  remainingAfterPlan,
  remainingAfterSpent,
  rulePercents,
  ruleSplit,
  spentByCategory,
  spentTotal,
} from './state.js';
import { PALETTE, barRow, donutChart, ruleSplitBar } from './charts.js';

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function categoryName(id) {
  const found = CATEGORIES.find((c) => c.id === id);
  return found ? found.name : id;
}

function chipFor(categoryId) {
  const found = CATEGORIES.find((c) => c.id === categoryId);
  const tone = found && found.kind === 'savings' ? 'blue' : found && found.kind === 'wants' ? 'amber' : '';
  return `<span class="chip ${tone}">${escapeHtml(categoryName(categoryId))}</span>`;
}

function pageHead(crumb, title, lede) {
  return `<div class="page-head">
    <div class="crumb">${escapeHtml(crumb)}</div>
    <h1>${escapeHtml(title)}</h1>
    <p class="lede">${lede}</p>
  </div>`;
}

function ruleVerdict(state) {
  const p = rulePercents(state);
  const lines = [];
  lines.push(
    p.needs <= 50
      ? `<span class="ok">Needs at ${Math.round(p.needs)}% — inside the 50% guide.</span>`
      : `<span class="off">Needs at ${Math.round(p.needs)}% — above the 50% guide; look at housing and food first.</span>`,
  );
  lines.push(
    p.wants <= 30
      ? `<span class="ok">Wants at ${Math.round(p.wants)}% — inside the 30% guide.</span>`
      : `<span class="off">Wants at ${Math.round(p.wants)}% — above the 30% guide; the fun money is the easiest to trim.</span>`,
  );
  lines.push(
    p.savings >= 20
      ? `<span class="ok">Savings at ${Math.round(p.savings)}% — at or above the 20% guide.</span>`
      : `<span class="off">Savings at ${Math.round(p.savings)}% — below the 20% guide; even $50 more a month moves it.</span>`,
  );
  return lines.map((l) => `<p class="rule-line">${l}</p>`).join('');
}

// ---- Dashboard ----

export function dashboard(state) {
  const planned = plannedTotal(state);
  const spent = spentTotal(state);
  const leftPlan = remainingAfterPlan(state);
  const leftSpent = remainingAfterSpent(state);
  const spentByCat = spentByCategory(state);
  const split = ruleSplit(state);
  const percents = rulePercents(state);

  const tiles = `<div class="grid grid-4">
    <div class="card tile">
      <div class="label">Monthly income</div>
      <div class="amount">${money(state.income)}</div>
      <div class="hint">After tax, for ${escapeHtml(state.month)}</div>
    </div>
    <div class="card tile">
      <div class="label">Planned spending</div>
      <div class="amount">${money(planned)}</div>
      <div class="hint">${percent((planned / state.income) * 100)} of income is spoken for</div>
    </div>
    <div class="card tile${spent > planned ? ' bad' : ''}">
      <div class="label">Spent so far</div>
      <div class="amount">${money(spent)}</div>
      <div class="hint">${state.expenses.length} expenses logged this month</div>
    </div>
    <div class="card tile${leftSpent >= 0 ? ' good' : ' bad'}">
      <div class="label">Left to spend</div>
      <div class="amount">${money(Math.max(0, leftSpent))}</div>
      <div class="hint">${leftSpent >= 0 ? 'On track for the month' : 'Over income — time to pause spending'}</div>
    </div>
  </div>`;

  const slices = CATEGORIES.filter((c) => c.id !== 'savings').map((c, i) => ({
    label: c.name,
    value: state.plan[c.id] || 0,
    color: PALETTE[i % PALETTE.length],
  }));
  const legend = slices
    .map(
      (s) =>
        `<li><span class="swatch" style="background:${s.color}"></span>${escapeHtml(s.label)}<span class="legend-amount">${money(s.value)}</span></li>`,
    )
    .join('');
  const donutCard = `<section class="card">
    <h2>Where the month goes</h2>
    <p class="sub">Planned spending by category, savings set aside first.</p>
    <div class="donut-wrap">
      ${donutChart(slices, 'a month', moneyShort(planned - (state.plan.savings || 0)))}
      <ul class="legend">${legend}</ul>
    </div>
    <div class="kv"><span>Set aside for savings</span><b>${money(state.plan.savings || 0)}</b></div>
    <div class="kv"><span>Left unplanned</span><b>${money(leftPlan)}</b></div>
  </section>`;

  const planVsSpent = CATEGORIES.map((c) => {
    const plan = state.plan[c.id] || 0;
    const got = spentByCat[c.id] || 0;
    const over = plan > 0 && got > plan;
    return barRow(c.name, `${money(got)} / ${money(plan)}`, plan > 0 ? (got / plan) * 100 : 0, over ? 'red' : '', over);
  }).join('');
  const spentCard = `<section class="card">
    <h2>Planned vs spent</h2>
    <p class="sub">What each category has used against its plan.</p>
    ${planVsSpent}
    <p class="rule-line" style="margin-top:12px">Bars turn red the moment a category passes its plan.</p>
  </section>`;

  const goalsSummary = state.goals
    .map((g) => {
      const pct = goalProgress(g);
      return `<div class="kv"><span>${escapeHtml(g.name)}</span><b>${money(g.saved)} of ${money(g.target)} · ${Math.round(pct)}%</b></div>`;
    })
    .join('');
  const recent = [...state.expenses]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 5)
    .map(
      (e) => `<li>
        <span class="exp-what">${escapeHtml(e.what)}<small>${prettyDate(e.date)}</small></span>
        ${chipFor(e.category)}
        <span class="exp-amount">${money(e.amount)}</span>
      </li>`,
    )
    .join('');

  return `${pageHead(
    'Dashboard',
    'Your month at a glance',
    `Income ${money(state.income)} for ${escapeHtml(state.month)}. The plan, the spending so far, and the goals — everything below is live, change a number anywhere and it all moves.`,
  )}
  ${tiles}
  <div class="grid grid-main" style="margin-top:16px">
    <div class="grid" style="gap:16px">
      ${donutCard}
      ${spentCard}
    </div>
    <div class="grid" style="gap:16px">
      <section class="card">
        <h2>The 50/30/20 check</h2>
        <p class="sub">Needs, wants and savings as a share of income.</p>
        ${ruleSplitBar(percents)}
        ${ruleVerdict(state)}
        <p style="margin-top:12px"><a class="btn btn-ghost btn-small" href="#/guide">How the rule works &rarr;</a></p>
      </section>
      <section class="card">
        <h2>Savings goals</h2>
        <p class="sub">Three goals, and how close each one is.</p>
        ${goalsSummary}
        <p style="margin-top:12px"><a class="btn btn-ghost btn-small" href="#/goals">Manage goals &rarr;</a></p>
      </section>
      <section class="card">
        <h2>Latest expenses</h2>
        <p class="sub">The five most recent things logged.</p>
        <ul class="expense-list">${recent}</ul>
        <p style="margin-top:12px"><a class="btn btn-ghost btn-small" href="#/expenses">Log an expense &rarr;</a></p>
      </section>
    </div>
  </div>
  <div class="callout good" style="margin-top:16px">
    <p><strong>Pay yourself first:</strong> ${money(state.plan.savings || 0)} of this month's income is already set aside for savings — ${percent(((state.plan.savings || 0) / state.income) * 100)} of income, against the 20% guide. The rest is planned, not guessed.</p>
  </div>`;
}

// The planner's live rule card, rebuilt in place while a slider moves so the
// totals follow the drag without replacing the slider itself.
export function ruleCardBody(state) {
  const percents = rulePercents(state);
  return `<h2>The 50/30/20 check</h2>
    <p class="sub">Live, from the plan above.</p>
    ${ruleSplitBar(percents)}
    ${ruleVerdict(state)}`;
}

// ---- Planner ----

export function planner(state) {
  const planned = plannedTotal(state);
  const left = remainingAfterPlan(state);

  const rows = CATEGORIES.map((c) => {
    const value = state.plan[c.id] || 0;
    return `<div class="plan-row">
      <div class="plan-name">${escapeHtml(c.name)}<small>${escapeHtml(c.hint)}</small></div>
      <input type="range" min="0" max="${Math.max(500, state.income)}" step="10" value="${value}" data-plan-slider="${c.id}" aria-label="${escapeHtml(c.name)} amount">
      <div class="plan-amount"><input type="number" min="0" step="10" value="${value}" data-plan="${c.id}" aria-label="${escapeHtml(c.name)} amount in dollars"></div>
    </div>`;
  }).join('');

  const templates = TEMPLATES.map(
    (t) => `<button type="button" class="template" data-template="${t.id}">
      <strong>${escapeHtml(t.name)}</strong>
      <span class="t-income">${money(t.income)} / month</span>
      <p>${escapeHtml(t.blurb)}</p>
      <span class="t-apply">Use this plan &rarr;</span>
    </button>`,
  ).join('');

  return `${pageHead(
    'Planner',
    'Plan the month',
    'Drag a slider or type an amount. Every total on this page — and on the dashboard — updates as you go.',
  )}
  <div class="grid grid-main">
    <section class="card">
      <h2>Monthly income</h2>
      <p class="sub">Take-home pay for the household, after tax.</p>
      <div class="field">
        <label for="income-input">Monthly income</label>
        <input type="number" id="income-input" min="0" step="50" value="${state.income}">
      </div>
      <h2 style="margin-top:20px">Where it goes</h2>
      <p class="sub">One row per category. The slider and the number box stay in step.</p>
      ${rows}
      <div class="plan-total">
        <span>Planned total</span>
        <span data-live="planned-total">${money(planned)}</span>
      </div>
      <div class="plan-total" style="border-top:0; padding-top:4px">
        <span class="left-over">Left unplanned: <b data-live="planned-left">${money(left)}</b></span>
        <span class="left-over">${left >= 0 ? 'Room to save or spend' : 'Over income — trim something'}</span>
      </div>
    </section>
    <div class="grid" style="gap:16px">
      <section class="card" data-live="rule">
        ${ruleCardBody(state)}
      </section>
      <section class="card">
        <h2>Start from a template</h2>
        <p class="sub">One click fills the whole plan for a household like yours.</p>
        <div class="template-grid" style="grid-template-columns:1fr 1fr">${templates}</div>
      </section>
      <div class="callout">
        <p><strong>A plan is a guess you can fix.</strong> Set the month in ten minutes, then check back weekly: the dashboard shows what each category has actually used.</p>
      </div>
    </div>
  </div>`;
}

// ---- Expenses ----

export function expenses(state) {
  const spent = spentTotal(state);
  const spentByCat = spentByCategory(state);
  const sorted = [...state.expenses].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const options = CATEGORIES.filter((c) => c.id !== 'savings')
    .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
    .join('');

  const rows = sorted
    .map(
      (e) => `<li>
        <span class="exp-what">${escapeHtml(e.what)}<small>${prettyDate(e.date)}</small></span>
        ${chipFor(e.category)}
        <span class="exp-amount">${money(e.amount)}</span>
        <button type="button" class="btn-danger" data-delete-expense="${e.id}">Remove</button>
      </li>`,
    )
    .join('');

  const byCat = CATEGORIES.filter((c) => c.id !== 'savings')
    .map((c) => {
      const got = spentByCat[c.id] || 0;
      const plan = state.plan[c.id] || 0;
      const over = plan > 0 && got > plan;
      return barRow(c.name, `${money(got)} of ${money(plan)}`, plan > 0 ? (got / plan) * 100 : 0, over ? 'red' : '', over);
    })
    .join('');

  return `${pageHead(
    'Expenses',
    'Expense log',
    `Every dollar out the door, in one list. ${money(spent)} logged so far this month across ${state.expenses.length} expenses.`,
  )}
  <div class="grid grid-main">
    <div class="grid" style="gap:16px">
      <section class="card">
        <h2>Log an expense</h2>
        <p class="sub">It lands in the list and in every total at once.</p>
        <form id="expense-form">
          <div class="field-row-3">
            <div class="field">
              <label for="exp-what">What was it?</label>
              <input type="text" id="exp-what" placeholder="e.g. Weekly shop — GreenMart" required maxlength="80">
            </div>
            <div class="field">
              <label for="exp-category">Category</label>
              <select id="exp-category">${options}</select>
            </div>
            <div class="field">
              <label for="exp-amount">Amount ($)</label>
              <input type="number" id="exp-amount" min="0.01" step="0.01" placeholder="0.00" required>
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label for="exp-date">Date</label>
              <input type="date" id="exp-date" value="2026-11-26">
            </div>
            <div class="field" style="display:flex; align-items:flex-end">
              <button type="submit" class="btn btn-primary" style="width:100%">Add expense</button>
            </div>
          </div>
        </form>
      </section>
      <section class="card">
        <h2>All expenses</h2>
        <p class="sub">Newest first. Removing one takes it out of every total.</p>
        ${sorted.length ? `<ul class="expense-list">${rows}</ul>` : '<p class="empty-note">Nothing logged yet — add your first expense above.</p>'}
      </section>
    </div>
    <div class="grid" style="gap:16px">
      <section class="card">
        <h2>Spending by category</h2>
        <p class="sub">Logged spending against each month's plan.</p>
        ${byCat}
      </section>
      <div class="callout">
        <p><strong>Log it the day it happens.</strong> A budget fails quietly when small spending goes unrecorded — the takeaway, the top-up, the parking meter. Thirty seconds here keeps the month honest.</p>
      </div>
    </div>
  </div>`;
}

// ---- Savings goals ----

export function goals(state) {
  const monthlySaving = state.plan.savings || 0;

  const cards = state.goals
    .map((g) => {
      const pct = goalProgress(g);
      const left = Math.max(0, g.target - g.saved);
      const months = monthsToGoal(g, monthlySaving);
      const eta =
        left <= 0
          ? 'Reached — time to celebrate, then set the next one.'
          : months === null
            ? 'Set a monthly savings amount in the planner to see a finish date.'
            : `About ${months} month${months === 1 ? '' : 's'} at the current savings rate.`;
      return `<div class="goal">
        <div class="goal-head">
          <h3>${escapeHtml(g.name)}</h3>
          <span class="goal-amount">${money(g.saved)} / ${money(g.target)}</span>
        </div>
        <div class="bar-track"><span class="bar-fill ${pct >= 100 ? '' : 'blue'}" style="display:block;width:${pct.toFixed(1)}%"></span></div>
        <div class="goal-meta">
          <span>${Math.round(pct)}% there · ${money(left)} to go</span>
          <span>${escapeHtml(eta)}</span>
        </div>
        <p style="font-size:14px;color:var(--muted);margin:8px 0 0">${escapeHtml(g.note || '')}</p>
        <div class="goal-actions">
          <input type="number" min="1" step="10" placeholder="Add $" data-funds-for="${g.id}" aria-label="Amount to add to ${escapeHtml(g.name)}">
          <button type="button" class="btn btn-primary btn-small" data-add-funds="${g.id}">Add funds</button>
          <button type="button" class="btn-danger" data-delete-goal="${g.id}">Remove goal</button>
        </div>
      </div>`;
    })
    .join('');

  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);

  return `${pageHead(
    'Savings goals',
    'Savings goals',
    `${money(totalSaved)} saved across ${state.goals.length} goals, of ${money(totalTarget)} aimed for. Add funds as you go — the finish dates move with your plan.`,
  )}
  <div class="grid grid-main">
    <section class="card">
      <h2>Your goals</h2>
      <p class="sub">Monthly savings in the plan: ${money(monthlySaving)}. Finish dates assume it stays steady.</p>
      ${state.goals.length ? cards : '<p class="empty-note">No goals yet — set the first one on the right.</p>'}
    </section>
    <div class="grid" style="gap:16px">
      <section class="card">
        <h2>Set a new goal</h2>
        <p class="sub">Name it, price it, and start chipping away.</p>
        <form id="goal-form">
          <div class="field">
            <label for="goal-name">Goal name</label>
            <input type="text" id="goal-name" placeholder="e.g. New washing machine" required maxlength="60">
          </div>
          <div class="field-row">
            <div class="field">
              <label for="goal-target">Target ($)</label>
              <input type="number" id="goal-target" min="1" step="10" placeholder="1000" required>
            </div>
            <div class="field">
              <label for="goal-saved">Saved so far ($)</label>
              <input type="number" id="goal-saved" min="0" step="10" placeholder="0" value="0">
            </div>
          </div>
          <div class="field">
            <label for="goal-note">Why it matters (optional)</label>
            <input type="text" id="goal-note" placeholder="e.g. The old one leaks" maxlength="120">
          </div>
          <button type="submit" class="btn btn-primary" style="width:100%">Add goal</button>
        </form>
      </section>
      <div class="callout good">
        <p><strong>Small and steady wins.</strong> ${money(monthlySaving)} a month is ${money(monthlySaving * 12)} a year — enough to finish the emergency fund and start the next goal without ever feeling the pinch.</p>
      </div>
    </div>
  </div>`;
}

// ---- 50/30/20 guide ----

export function guide(state) {
  const percents = rulePercents(state);
  const split = ruleSplit(state);
  const worked = {
    needs: state.income * 0.5,
    wants: state.income * 0.3,
    savings: state.income * 0.2,
  };

  const templates = TEMPLATES.map(
    (t) => `<button type="button" class="template" data-apply-template="${t.id}">
      <strong>${escapeHtml(t.name)}</strong>
      <span class="t-income">${money(t.income)} / month</span>
      <p>${escapeHtml(t.blurb)}</p>
      <span class="t-apply">Apply &amp; open planner &rarr;</span>
    </button>`,
  ).join('');

  return `${pageHead(
    'Guide',
    'The 50/30/20 rule, in plain words',
    'Split take-home pay three ways: half for needs, a third for wants, a fifth for savings and extra debt payments. It is a starting point, not a law — but a household that can see its split can fix it.',
  )}
  <div class="grid grid-main">
    <div class="grid" style="gap:16px">
      <section class="card">
        <h2>Your split right now</h2>
        <p class="sub">From the plan you have set, on ${money(state.income)} of income.</p>
        ${ruleSplitBar(percents)}
        ${ruleVerdict(state)}
        <div class="kv"><span>Needs — housing, food, transport, utilities, health</span><b>${money(split.needs)}</b></div>
        <div class="kv"><span>Wants — entertainment, personal, other</span><b>${money(split.wants)}</b></div>
        <div class="kv"><span>Savings &amp; debt — set aside before spending</span><b>${money(split.savings)}</b></div>
      </section>
      <section class="card">
        <h2>What each third means</h2>
        <div class="guide-rule">
          <div class="pct">50%</div>
          <div><h3>Needs — the must-pays</h3><p>Rent or mortgage, groceries, transport to work, power, water, phone, insurance, medicine. If needs run over half, the fix is usually housing or food — the two biggest lines.</p></div>
        </div>
        <div class="guide-rule">
          <div class="pct amber">30%</div>
          <div><h3>Wants — the life in the month</h3><p>Eating out, streaming, holidays, new clothes, hobbies. Wants are not waste — a budget with no fun in it is a budget nobody keeps. Keep them visible and capped.</p></div>
        </div>
        <div class="guide-rule">
          <div class="pct blue">20%</div>
          <div><h3>Savings &amp; extra debt — the future</h3><p>Emergency fund first, then goals, then extra payments on expensive debt. Move it the day pay lands, before the month can spend it.</p></div>
        </div>
      </section>
      <section class="card">
        <h2>Worked example on your income</h2>
        <p class="sub">If ${money(state.income)} followed the rule exactly, the month would look like this.</p>
        <div class="kv"><span>Needs — 50%</span><b>${money(worked.needs)}</b></div>
        <div class="kv"><span>Wants — 30%</span><b>${money(worked.wants)}</b></div>
        <div class="kv"><span>Savings — 20%</span><b>${money(worked.savings)}</b></div>
        <p class="rule-line" style="margin-top:10px">Your actual plan puts ${money(split.needs)} to needs, ${money(split.wants)} to wants and ${money(split.savings)} to savings — compare the two rows above to see where to adjust.</p>
      </section>
    </div>
    <div class="grid" style="gap:16px">
      <section class="card">
        <h2>Start from a household like yours</h2>
        <p class="sub">Applying a template fills the planner with a full plan you can then adjust.</p>
        <div class="template-grid" style="grid-template-columns:1fr 1fr">${templates}</div>
      </section>
      <section class="card">
        <h2>Five habits that make it stick</h2>
        <ol class="tips">
          <li><strong>Pay yourself first.</strong> Move savings on payday, not at month's end when it is gone.</li>
          <li><strong>Log spending the same day.</strong> A budget you update weekly is a budget you trust.</li>
          <li><strong>One category at a time.</strong> Fix the worst overspend first; the rest can wait a month.</li>
          <li><strong>Keep a small "other" pot.</strong> Life has a way of inventing expenses — plan for the surprise.</li>
          <li><strong>Review monthly, not daily.</strong> A bad day means nothing; a bad month is a signal.</li>
        </ol>
      </section>
      <div class="callout">
        <p><strong>Rent too high?</strong> If needs sit above 60% of income, no amount of coupon-cutting fixes the month — the lever is housing, a second income, or a cheaper city. The rule is honest about that.</p>
      </div>
    </div>
  </div>`;
}

export function notFound() {
  return `${pageHead(
    'Not found',
    'That page is not in the ledger',
    'The address points nowhere in this household.',
  )}
  <p><a class="btn btn-primary" href="#/">Back to the dashboard</a></p>`;
}
