import Logo from '@/components/Logo';

export default function AuthCard({ title, subtitle, children }) {
  return (
    <section className="bg-leaf-pattern flex min-h-[calc(100vh-72px)] items-center py-12">
      <div className="container-x grid max-w-5xl items-stretch overflow-hidden rounded-3xl border border-base-300 bg-base-100 p-0 shadow-xl lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between bg-gradient-to-br from-emerald-700 to-teal-800 p-10 text-white lg:flex">
          <Logo light />
          <div>
            <h2 className="text-3xl font-bold">Turn your waste into a resource.</h2>
            <p className="mt-3 text-emerald-50/80">Doorstep pickups, fair per-kg pricing and a recycling report for every request.</p>
          </div>
          <ul className="space-y-2 text-sm text-emerald-50/90">
            <li>✓ Track every pickup in real time</li>
            <li>✓ Pay securely after collection</li>
            <li>✓ See how much was recycled</li>
          </ul>
        </div>
        <div className="p-6 sm:p-10">
          <h1 className="text-2xl font-bold text-neutral sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-base-content/60">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </section>
  );
}
