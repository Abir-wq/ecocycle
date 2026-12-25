import Link from 'next/link';
import Logo from '@/components/Logo';

export default function ErrorScreen({ code, title, message, children }) {
  return (
    <div className="bg-leaf-pattern flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <Logo className="mb-10" />
      <p className="font-display text-7xl font-extrabold text-primary/80 md:text-8xl">{code}</p>
      <h1 className="mt-4 text-2xl font-bold text-neutral md:text-3xl">{title}</h1>
      <p className="mt-3 max-w-md text-base-content/70">{message}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {children || (
          <>
            <Link href="/" className="btn btn-primary">Go home</Link>
            <Link href="/waste-categories" className="btn btn-ghost">Browse categories</Link>
          </>
        )}
      </div>
    </div>
  );
}
