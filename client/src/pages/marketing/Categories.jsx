import { Reveal } from '../../components/motion';
import Skeleton from '../../components/ui/Skeleton';
import { useMeta } from '../../hooks/queries';
import { PageHero, CtaBand } from './shared';

export default function Categories() {
  const { data, isLoading } = useMeta();
  return (
    <>
      <PageHero eyebrow="Categories" title="Fourteen trades, and counting.">
        Pick up to five when you apply. Most providers start with the one they are best known for and add more later.
      </PageHero>
      <section className="container-x py-16">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 9 }, (_, i) => <Skeleton key={i} className="h-28" />)
            : data?.categories.map((c, i) => (
                <Reveal as="li" key={c.value} delay={(i % 6) * 0.04} className="card p-6">
                  <h2 className="text-lg">{c.label}</h2>
                  <p className="mt-2 text-muted">{c.description}</p>
                </Reveal>
              ))}
        </ul>
      </section>
      <CtaBand />
    </>
  );
}
