// HomeLedger charts: small SVG builders, no library. Every chart is drawn from
// the household's own figures, so the pictures always match the numbers.

export const PALETTE = [
  '#14532f', '#1f6f4a', '#4d9e6d', '#c97b12', '#e8a13a',
  '#2563eb', '#7aa8f0', '#8a6d3b', '#b3261e',
];

function polar(cx, cy, r, angleDeg) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

function arcPath(cx, cy, rOuter, rInner, startAngle, endAngle) {
  const [x1, y1] = polar(cx, cy, rOuter, startAngle);
  const [x2, y2] = polar(cx, cy, rOuter, endAngle);
  const [x3, y3] = polar(cx, cy, rInner, endAngle);
  const [x4, y4] = polar(cx, cy, rInner, startAngle);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `L ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
    'Z',
  ].join(' ');
}

// A donut of the planned month. slices: [{label, value, color}].
// Returns an SVG string with a hole in the middle for the total.
export function donutChart(slices, totalLabel, totalValue) {
  const size = 190;
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = 88;
  const rInner = 56;
  const total = slices.reduce((s, x) => s + x.value, 0);
  let angle = 0;
  const parts = slices
    .filter((s) => s.value > 0)
    .map((s) => {
      const share = total > 0 ? (s.value / total) * 360 : 0;
      const start = angle;
      angle += share;
      if (share >= 359.9) {
        return `<circle cx="${cx}" cy="${cy}" r="${(rOuter + rInner) / 2}" fill="${s.color}" stroke="#fff" stroke-width="2" fill-opacity="0.95" />`;
      }
      return `<path d="${arcPath(cx, cy, rOuter, rInner, start, angle)}" fill="${s.color}" stroke="#fff" stroke-width="2" />`;
    })
    .join('');
  const hole = total === 0
    ? `<circle cx="${cx}" cy="${cy}" r="${rInner}" fill="#f6f4ee" />`
    : '';
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Planned spending by category">
    ${hole}${parts}
    <text x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="13" fill="#6f7d75">Planned</text>
    <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="19" font-weight="800" fill="#1d2b25">${totalValue}</text>
    <text x="${cx}" y="${cy + 34}" text-anchor="middle" font-size="11.5" fill="#6f7d75">${totalLabel}</text>
  </svg>`;
}

// One horizontal bar row: label, a track filled to the share, and a value.
export function barRow(name, valueText, share, tone, over) {
  const width = Math.max(0, Math.min(100, share));
  const fillClass = tone === 'red' ? 'red' : tone === 'amber' ? 'amber' : tone === 'blue' ? 'blue' : '';
  return `<div class="bar-row${over ? ' over' : ''}">
    <span class="bar-name">${name}</span>
    <span class="bar-track"><span class="bar-fill ${fillClass}" style="display:block;width:${width.toFixed(1)}%"></span></span>
    <span class="bar-value">${valueText}</span>
  </div>`;
}

// The 50/30/20 split as three joined blocks, with the household's own
// percentages labelled inside each one.
export function ruleSplitBar(percents) {
  const clamp = (n) => Math.max(0, Math.min(100, n));
  return `<div class="split" role="img" aria-label="Needs ${Math.round(percents.needs)} percent, wants ${Math.round(percents.wants)} percent, savings ${Math.round(percents.savings)} percent">
    <div class="needs" style="flex:${clamp(percents.needs)} 1 0"><strong>${Math.round(percents.needs)}%</strong><span>Needs · aim 50%</span></div>
    <div class="wants" style="flex:${clamp(percents.wants)} 1 0"><strong>${Math.round(percents.wants)}%</strong><span>Wants · aim 30%</span></div>
    <div class="save" style="flex:${clamp(percents.savings)} 1 0"><strong>${Math.round(percents.savings)}%</strong><span>Savings · aim 20%</span></div>
  </div>`;
}
