import Link from 'next/link';
import { FiArrowRight } from 'react-icons/fi';
import { money } from '@/lib/format';

export default function CategoryCard({ category, href }) {
  return (
    <article className="card-soft group flex h-full flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
      <div className="relative h-44 overflow-hidden bg-base-200">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={category.image} alt={category.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
        {category.pricePerKg != null && (
          <span className="badge absolute right-3 top-3 border-0 bg-white/95 font-semibold text-primary shadow">{money(category.pricePerKg)}/kg</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold text-neutral">{category.name}</h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-base-content/70">{category.description}</p>
        <Link href={href || `/waste-categories?c=${category.slug}`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
          Learn more <FiArrowRight className="transition group-hover:translate-x-1" />
        </Link>
      </div>
    </article>
  );
}
