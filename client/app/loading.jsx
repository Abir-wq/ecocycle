export default function Loading() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex flex-col items-center gap-3">
        <span className="loading loading-ring loading-lg text-primary" />
        <p className="text-sm text-base-content/60">Loading EcoCycle…</p>
      </div>
    </div>
  );
}
