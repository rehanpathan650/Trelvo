import { CheckCircle2 } from 'lucide-react';
import { Reveal } from '../../components/motion';
import { PageHero, CtaBand } from './shared';

const PHASES = [
  {
    title: 'Create an account',
    time: '1 minute',
    body: 'Sign up with your name, email and a password. We send a link to confirm your email address, which you need before submitting.',
    points: ['Free, no card required', 'Confirm your email from the link we send'],
  },
  {
    title: 'Build your profile',
    time: '5 minutes',
    body: 'Add your phone number, a short bio, the categories you work in, your skills and years of experience. Then set the area you cover.',
    points: [
      'Up to 5 categories and 15 skills',
      'Choose a service radius up to 100 km',
      'Progress saves automatically',
    ],
  },
  {
    title: 'Upload documents',
    time: '3 minutes',
    body: 'Add a clear profile photo, a government ID and an address proof. Certificates are optional. We check every file is what it claims to be.',
    points: ['JPG, PNG, WEBP or PDF up to 4 MB', 'Stored privately, never public links'],
  },
  {
    title: 'Submit and get reviewed',
    time: 'Usually under 48 hours',
    body: 'A reviewer reads your application. If something needs fixing, you get a note that says exactly what. Otherwise you are approved and live.',
    points: ['Email when the decision is made', 'Resubmit as many times as you need'],
  },
];

export default function HowItWorks() {
  return (
    <>
      <PageHero eyebrow="How it works" title="From sign-up to approved, step by step.">
        No interviews to book and no paperwork to post. Everything happens in your browser, and you always know what is
        left to do.
      </PageHero>
      <section className="container-x py-16">
        <ol className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {PHASES.map((p, i) => (
            <Reveal as="li" key={p.title} delay={i * 0.06} className="card p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-ink">
                  {i + 1}
                </span>
                <span className="text-sm text-muted">{p.time}</span>
              </div>
              <h2 className="mt-6 text-2xl">{p.title}</h2>
              <p className="mt-3 text-muted">{p.body}</p>
              <ul className="mt-6 space-y-2">
                {p.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ok" aria-hidden />
                    {pt}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </ol>
      </section>
      <CtaBand />
    </>
  );
}
