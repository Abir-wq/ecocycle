import { getPublic } from '@/lib/server-api';
import { Hero, ImpactStrip, CategoriesSection, WhyChooseUs, HowItWorks, Awareness, AssistantCta, Faq } from '@/components/home/Sections';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [categories, impact] = await Promise.all([getPublic('/api/categories', []), getPublic('/api/impact', null)]);
  return (
    <>
      <Hero />
      <ImpactStrip impact={impact} />
      <CategoriesSection categories={categories} />
      <WhyChooseUs />
      <HowItWorks />
      <Awareness />
      <AssistantCta />
      <Faq />
    </>
  );
}
