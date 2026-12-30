export default function LoadingSpinner({ label = 'Loading...', fullHeight = false }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3"
      style={{ padding: fullHeight ? '6rem 1rem' : '2.5rem 1rem', color: '#64748b' }}
      role="status"
      aria-live="polite"
    >
      <div className="spinner spinner-dark" style={{ width: 28, height: 28 }} />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
