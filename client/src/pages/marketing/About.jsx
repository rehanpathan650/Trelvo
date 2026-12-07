import { Reveal } from '../../components/motion';
import { PageHero, CtaBand, SectionHeading } from './shared';

const VALUES = [
  { title: 'Respect people’s time', body: 'A clear checklist, saved progress and a decision in days, not weeks.' },
  { title: 'Explain every “no”', body: 'A rejection without a reason is useless. Ours always come with one.' },
  {
    title: 'Guard what we are trusted with',
    body: 'IDs and addresses are sensitive. We store as little as we can and log every access.',
  },
];

export default function About() {
  return (
    <>
      <PageHero eyebrow="About" title="We think good work should be easy to find.">
        Skilled people lose bookings because customers cannot tell who to trust. Trelvo fixes the first half of that
        problem: a fair, fast way to get verified.
      </PageHero>
      <section className="container-x grid gap-12 py-20 lg:grid-cols-2">
        <Reveal>
          <SectionHeading title="Why the name?" />
          <p className="mt-4 text-lg text-muted">
            It does not mean anything, which is the point. We wanted a word that belongs to the people who use it, and
            not to a single trade or city.
          </p>
        </Reveal>
        <div className="space-y-6">
          {VALUES.map((v, i) => (
            <Reveal key={v.title} delay={i * 0.06} className="border-l-2 border-accent pl-5">
              <h3 className="text-lg">{v.title}</h3>
              <p className="mt-1 text-muted">{v.body}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <CtaBand />
    </>
  );
}
