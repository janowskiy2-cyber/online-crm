const STORAGE_KEY = 'crm_pinned_deals';

export function getPinnedDealIds(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function togglePinnedDealId(dealId: string): Set<string> {
  const next = getPinnedDealIds();
  if (next.has(dealId)) {
    next.delete(dealId);
  } else {
    next.add(dealId);
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next)));
    window.dispatchEvent(new CustomEvent('crm:pins-changed', { detail: { dealId, pinned: next.has(dealId) } }));
  } catch {}
  return next;
}
