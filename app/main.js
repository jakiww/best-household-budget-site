// HomeLedger's wiring: hash routes, one render, and the events that keep every
// number live. The pages themselves live in views.js; this file only decides
// which one is on screen and what happens when the household touches a control.
//
//   #/            dashboard — the month at a glance
//   #/planner     monthly planner — income, sliders, templates
//   #/expenses    expense log — add and remove spending
//   #/goals       savings goals — add funds, set new goals
//   #/guide       the 50/30/20 rule, worked on your own figures
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import {
  amountOf,
  applyTemplate,
  loadState,
  money,
  plannedTotal,
  remainingAfterPlan,
  saveState,
  todayISO,
  uid,
} from './state.js';
import { dashboard, expenses, goals, guide, notFound, planner, ruleCardBody } from './views.js';

const app = document.getElementById('app');
const navLinks = [...document.querySelectorAll('.site-nav a')];

let state = loadState();

const PAGES = {
  '': { view: dashboard, title: 'HomeLedger — Household Budget Planner' },
  planner: { view: planner, title: 'Planner | HomeLedger' },
  expenses: { view: expenses, title: 'Expenses | HomeLedger' },
  goals: { view: goals, title: 'Savings goals | HomeLedger' },
  guide: { view: guide, title: '50/30/20 guide | HomeLedger' },
};

function currentRoute() {
  const hash = window.location.hash || '#/';
  const route = hash.replace(/^#\/?/, '').split('/')[0];
  return PAGES[route] ? route : 'missing';
}

function render() {
  window.__shotReady = false;
  const route = currentRoute();
  const page = PAGES[route];
  document.title = page ? page.title : 'Not found | HomeLedger';
  app.innerHTML = page ? page.view(state) : notFound();
  for (const link of navLinks) {
    if (link.dataset.route === route) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

// A plan slider and its number box describe the same category: keep them in
// step while the household drags or types, and refresh every total once the
// change settles.
function syncPlanPair(changed) {
  const id = changed.dataset.plan || changed.dataset.planSlider;
  const value = amountOf(changed.value);
  const mate = changed.dataset.plan
    ? app.querySelector(`[data-plan-slider="${id}"]`)
    : app.querySelector(`[data-plan="${id}"]`);
  if (mate) mate.value = value;
  return { id, value };
}

// While a slider is dragged, refresh just the planner's totals and rule card
// in place: rebuilding the whole page would replace the slider mid-drag.
function refreshPlannerLive() {
  const total = app.querySelector('[data-live="planned-total"]');
  if (total) total.textContent = money(plannedTotal(state));
  const left = app.querySelector('[data-live="planned-left"]');
  if (left) left.textContent = money(remainingAfterPlan(state));
  const rule = app.querySelector('[data-live="rule"]');
  if (rule) rule.innerHTML = ruleCardBody(state);
}

app.addEventListener('input', (event) => {
  const target = event.target;
  if (target.matches('[data-plan], [data-plan-slider]')) {
    const { id, value } = syncPlanPair(target);
    state.plan[id] = value;
    saveState(state);
    refreshPlannerLive();
  }
  if (target.id === 'income-input') {
    state.income = amountOf(target.value);
    saveState(state);
    refreshPlannerLive();
  }
});

app.addEventListener('change', (event) => {
  const target = event.target;
  if (target.matches('[data-plan], [data-plan-slider]')) {
    const { id, value } = syncPlanPair(target);
    state.plan[id] = value;
    saveState(state);
    render();
  }
  if (target.id === 'income-input') {
    state.income = amountOf(target.value);
    saveState(state);
    render();
  }
});

app.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  const templateId = button.dataset.template || button.dataset.applyTemplate;
  if (templateId) {
    state = applyTemplate(state, templateId);
    saveState(state);
    if (button.dataset.applyTemplate) window.location.hash = '#/planner';
    else render();
    return;
  }

  if (button.dataset.deleteExpense) {
    state.expenses = state.expenses.filter((e) => e.id !== button.dataset.deleteExpense);
    saveState(state);
    render();
    return;
  }

  if (button.dataset.deleteGoal) {
    state.goals = state.goals.filter((g) => g.id !== button.dataset.deleteGoal);
    saveState(state);
    render();
    return;
  }

  if (button.dataset.addFunds) {
    const input = app.querySelector(`[data-funds-for="${button.dataset.addFunds}"]`);
    const amount = input ? amountOf(input.value) : 0;
    if (amount > 0) {
      const goal = state.goals.find((g) => g.id === button.dataset.addFunds);
      if (goal) {
        goal.saved = Math.round((goal.saved + amount) * 100) / 100;
        saveState(state);
        render();
      }
    }
  }
});

app.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;

  if (form.id === 'expense-form') {
    const what = document.getElementById('exp-what').value.trim();
    const category = document.getElementById('exp-category').value;
    const amount = amountOf(document.getElementById('exp-amount').value);
    const date = document.getElementById('exp-date').value || todayISO();
    if (!what || amount <= 0) return;
    state.expenses.unshift({
      id: uid('e'),
      what,
      category,
      amount: Math.round(amount * 100) / 100,
      date,
    });
    saveState(state);
    render();
    return;
  }

  if (form.id === 'goal-form') {
    const name = document.getElementById('goal-name').value.trim();
    const target = amountOf(document.getElementById('goal-target').value);
    const saved = amountOf(document.getElementById('goal-saved').value);
    const note = document.getElementById('goal-note').value.trim();
    if (!name || target <= 0) return;
    state.goals.push({ id: uid('g'), name, target, saved, note });
    saveState(state);
    render();
  }
});

window.addEventListener('hashchange', render);
render();
