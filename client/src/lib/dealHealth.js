/**
 * Stage colours, the same everywhere (deal page, pipeline cards):
 *   green  = stage passed with its checklist complete
 *   amber  = stage passed with checklist items missing
 *   blue   = current stage, next step dated and not overdue
 *   red    = current stage with no next step, or the next step is overdue
 *   grey   = not reached yet, or skipped (e.g. Site survey straight to Proposal sent)
 */
export const HEALTH = {
  done: { color: '#059669', bg: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-300', label: 'Done' },
  missed: { color: '#d97706', bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-300', label: 'Items missing' },
  current: { color: '#2563eb', bg: 'bg-blue-600', text: 'text-white', border: 'border-blue-600', label: 'On track' },
  late: { color: '#dc2626', bg: 'bg-red-600', text: 'text-white', border: 'border-red-600', label: 'Needs a next step' },
  todo: { color: '#d4d4d4', bg: 'bg-white', text: 'text-neutral-500', border: 'border-neutral-200', label: 'Not yet' },
  skipped: { color: '#d4d4d4', bg: 'bg-neutral-50', text: 'text-neutral-400', border: 'border-dashed border-neutral-300', label: 'Skipped' },
};

export const isClosed = (deal) => ['won', 'lost'].includes(deal?.stage);

/** Is the deal's next step missing or overdue? */
export function nextStepLate(deal, now = Date.now()) {
  if (isClosed(deal)) return false;
  return !deal.nextStepAt || new Date(deal.nextStepAt).getTime() < now;
}

export function checklistProgress(deal, stage) {
  const items = stage?.checklist || [];
  const ticks = deal?.checks?.[stage?.key] || {};
  const done = items.filter((i) => ticks[i.key]).length;
  return { done, total: items.length, complete: done === items.length };
}

/** One entry per open stage with its state, for the stepper. */
export function stageStates(deal, stages) {
  const open = stages.filter((s) => !['won', 'lost'].includes(s.key));
  const visited = new Set((deal.stageHistory || []).map((h) => h.stage));
  visited.add(deal.stage);
  const idx = open.findIndex((s) => s.key === deal.stage);
  const passedAll = deal.stage === 'won';
  return open.map((s, i) => {
    const p = checklistProgress(deal, s);
    let state = 'todo';
    if (s.key === deal.stage) state = nextStepLate(deal) ? 'late' : 'current';
    else if (passedAll || (idx >= 0 && i < idx) || (deal.stage === 'lost' && visited.has(s.key))) {
      if (!visited.has(s.key) && !p.done) state = 'skipped';
      else state = p.complete ? 'done' : 'missed';
    }
    return { ...s, ...p, state };
  });
}

/** Card colour on the pipeline board. */
export function dealHealth(deal, stages) {
  if (deal.stage === 'won') return 'done';
  if (deal.stage === 'lost') return 'todo';
  if (nextStepLate(deal)) return 'late';
  const passed = stageStates(deal, stages).some((s) => s.state === 'missed');
  return passed ? 'missed' : 'current';
}
