const DAY_MS = 24 * 60 * 60 * 1000;

// These feeds sync once a day, so two days means at least one full run was missed.
const STALE_AFTER_MS = 2 * DAY_MS;

interface Props {
  /** ISO time of the last successful sync. Nothing renders when absent or recent. */
  updatedAt?: string;
}

/** Page-level warning that a daily feed has stopped updating. */
export function StaleDataNotice({ updatedAt }: Props) {
  if (!updatedAt) return null;
  const ageMs = Date.now() - new Date(updatedAt).getTime();
  if (!(ageMs > STALE_AFTER_MS)) return null;

  const date = new Date(updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return (
    <div role="status" className="mb-4 rounded-lg border border-warn/30 bg-warn/10 px-3 py-2 text-sm text-warn">
      <strong className="font-semibold">Out of date.</strong> Last updated {date} ({Math.round(ageMs / DAY_MS)} days
      ago), so recent matches may be missing.
    </div>
  );
}
