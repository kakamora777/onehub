export function StatusBadge({ status }: { status: string }) {
  const className = /approved|complete|success|healthy|ok|verified/i.test(status)
    ? "status-green"
    : /pending|progress|draft|sample/i.test(status)
      ? "status-amber"
      : /reject|cancel|failed|error|unavailable/i.test(status)
        ? "status-rose"
        : "status-neutral";
  return (
    <span className={`status-badge ${className}`}>
      <span />
      {status}
    </span>
  );
}
