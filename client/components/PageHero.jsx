export default function PageHero({ eyebrow, title, text }) {
  return (
    <section className="bg-leaf-pattern border-b border-base-300">
      <div className="container-x py-14 text-center md:py-20">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-extrabold text-neutral md:text-5xl">{title}</h1>
        {text && <p className="mx-auto mt-4 max-w-2xl text-lg text-base-content/70">{text}</p>}
      </div>
    </section>
  );
}
