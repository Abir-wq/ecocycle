import { Suspense } from 'react';
import { getPublic } from '@/lib/server-api';
import PageHero from '@/components/PageHero';
import CategoriesBrowser from './CategoriesBrowser';
import { GridSkeleton } from '@/components/ui/Skeletons';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Waste Categories' };

export default async function WasteCategoriesPage() {
  const categories = await getPublic('/api/categories', []);
  return (
    <>
      <PageHero eyebrow="Waste categories" title="What can we collect from you?" text="All categories currently accepted for pickup, with examples and per-kilogram collection prices." />
      <section className="section">
        <div className="container-x">
          {categories.length === 0 ? (
            <p className="rounded-2xl bg-base-200 p-8 text-center text-base-content/60">No active categories are available right now.</p>
          ) : (
            <Suspense fallback={<GridSkeleton />}>
              <CategoriesBrowser categories={categories} />
            </Suspense>
          )}
        </div>
      </section>
    </>
  );
}
