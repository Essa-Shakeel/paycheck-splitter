// UI wiring for Paycheck Splitter.
import { $, money, num, pct, readForm, onInput, kpis, table, rowEditor, ready } from './ui.js';
import { donutChart } from './chart.js';
import { splitPaycheck } from './calc.js';

const PRESETS = {
  '5030': [['Needs', 'percent', 50], ['Wants', 'percent', 30], ['Savings', 'percent', 20]],
  '7210': [['Spending', 'percent', 70], ['Savings', 'percent', 20], ['Debt payoff', 'percent', 10]],
};
const DEFAULTS = [
  { name: 'Rent', type: 'fixed', amount: 530.77 },
  { name: 'Rogers phone and internet', type: 'fixed', amount: 39.23 },
  { name: 'Enbridge gas', type: 'fixed', amount: 58.4 },
  { name: 'Groceries and gas', type: 'percent', amount: 40 },
  { name: 'Dining and fun', type: 'percent', amount: 15 },
  { name: 'TFSA at Wealthsimple', type: 'percent', amount: 25 },
  { name: 'Emergency fund', type: 'percent', amount: 20 },
];
const preset = (key) => PRESETS[key].map(([name, type, amount]) => ({ name, type, amount }));

const form = $('#inputs');
const editor = rowEditor($('#buckets'), {
  columns: [
    { key: 'name', label: 'Bucket', type: 'text', placeholder: 'e.g. Rent' },
    { key: 'type', label: 'Type', type: 'select', options: [['fixed', 'Fixed $ per paycheck'], ['percent', '% of what is left']] },
    { key: 'amount', label: 'Amount', type: 'number', min: 0 },
  ],
  rows: DEFAULTS,
  blank: { name: '', type: 'fixed', amount: 0 },
  addLabel: '+ Add bucket',
  onChange: () => render(),
});

$('#preset-5030').addEventListener('click', () => editor.set(preset('5030')));
$('#preset-7210').addEventListener('click', () => editor.set(preset('7210')));

function render() {
  const f = readForm(form);
  const r = splitPaycheck(f.net, f.freq, editor.get());
  const rows = r.leftover > 0
    ? [...r.rows, { name: 'Unallocated', type: 'none', perPaycheck: r.leftover, monthly: r.leftover * r.periods / 12, yearly: r.leftover * r.periods }]
    : r.rows;

  kpis($('#kpis'), [
    { label: 'Fixed bills per paycheck', value: money(r.fixedTotal) },
    { label: 'Left to split', value: money(r.remainder), tone: 'main' },
    { label: 'Unallocated per paycheck', value: money(r.leftover), tone: r.leftover > 0 ? 'warn' : 'good' },
    { label: 'Paychecks a year', value: num(r.periods) },
  ]);

  $('#verdict').className = r.warning ? 'note warn' : 'note';
  $('#verdict').textContent = r.warning
    || (r.leftover > 0 ? `${money(r.leftover)} of each paycheck has no bucket yet.` : 'Every dollar of each paycheck has a bucket.');

  table($('#table'), ['Bucket', 'Share of pay', 'Per paycheck', 'Per month', 'Per year'],
    rows.map((x) => [x.name, pct(r.net ? x.perPaycheck / r.net : 0, 1), money(x.perPaycheck), money(x.monthly), money(x.yearly)]),
    { num: [1, 2, 3, 4] });

  donutChart($('#chart'), {
    labels: rows.map((x) => x.name),
    data: rows.map((x) => x.perPaycheck),
    y: (v) => money(v),
  });
}

onInput(form, render);
render();
ready();
