// Reads speed-budget.json and checks it against the profile's rules:
// exactly three keys, and no value looser than the required one.
import { readFileSync } from 'node:fs';

const REQUIRED = {
  performance_score_min: { value: 90, stricter: 'higher', max: 100 },
  size_grid_shift_px_max: { value: 0, stricter: 'lower', min: 0 },
  size_button_min_px: { value: 44, stricter: 'higher' },
};

export function loadBudget(path = new URL('../speed-budget.json', import.meta.url)) {
  const budget = JSON.parse(readFileSync(path, 'utf8'));
  const keys = Object.keys(budget);
  const problems = [];
  for (const k of Object.keys(REQUIRED)) if (!(k in budget)) problems.push(`missing key ${k}`);
  for (const k of keys) if (!(k in REQUIRED)) problems.push(`key not allowed: ${k}`);
  for (const [k, rule] of Object.entries(REQUIRED)) {
    const v = budget[k];
    if (!Number.isInteger(v)) { problems.push(`${k} must be an integer`); continue; }
    if (rule.stricter === 'higher' && v < rule.value) problems.push(`${k}=${v} is looser than ${rule.value}`);
    if (rule.stricter === 'lower' && v > rule.value) problems.push(`${k}=${v} is looser than ${rule.value}`);
    if (rule.max !== undefined && v > rule.max) problems.push(`${k}=${v} is above ${rule.max}`);
    if (rule.min !== undefined && v < rule.min) problems.push(`${k}=${v} is below ${rule.min}`);
  }
  if (problems.length) throw new Error('speed-budget.json is not valid: ' + problems.join('; '));
  return budget;
}
