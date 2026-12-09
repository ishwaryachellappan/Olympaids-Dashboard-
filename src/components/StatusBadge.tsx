const styles = {
  Live: "bg-red-100 text-red-600",
  Scheduled: "bg-blue-100 text-blue-600",
  Completed: "bg-green-100 text-green-700",
};

export default function StatusBadge({
  status,
  label,
}: {
  status: keyof typeof styles;
  label?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}>
      {status === "Live" && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-600" />}
      {label ?? (status === "Live" ? "LIVE" : status)}
    </span>
  );
}