import PageHero from '@/components/PageHero';

export default function LegalPage({ title, updated, sections }) {
  return (
    <>
      <PageHero eyebrow="Legal" title={title} text={`Last updated: ${updated}`} />
      <section className="section">
        <div className="container-x max-w-3xl space-y-8">
          {sections.map(([h, p]) => (
            <div key={h}>
              <h2 className="text-xl font-semibold text-neutral">{h}</h2>
              <p className="mt-2 leading-relaxed text-base-content/75">{p}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
