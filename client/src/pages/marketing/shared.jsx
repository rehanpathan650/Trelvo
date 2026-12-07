import { useDocumentTitle } from '../../components/layout/PageHeader';
import { Reveal } from '../../components/motion';
import Button from '../../components/ui/Button';
import { cn } from '../../lib/utils';

export function PageHero({ eyebrow, title, children, className }) {
  useDocumentTitle(eyebrow);
  return (
    <section className={cn('border-b border-line', className)}>
      <div className="container-x py-16 sm:py-20">
        <Reveal>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1 className="mt-3 max-w-3xl text-4xl sm:text-5xl">{title}</h1>
          {children && <p className="mt-5 max-w-2xl text-lg text-muted">{children}</p>}
        </Reveal>
      </div>
    </section>
  );
}

export function SectionHeading({ eyebrow, title, children, center }) {
  return (
    <div className={cn('max-w-2xl', center && 'mx-auto text-center')}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="mt-3 text-3xl sm:text-4xl">{title}</h2>
      {children && <p className="mt-4 text-lg text-muted">{children}</p>}
    </div>
  );
}

export function CtaBand() {
  return (
    <section className="container-x py-20">
      <Reveal className="relative overflow-hidden rounded-2xl bg-ink px-6 py-14 text-center sm:px-12">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.07]" aria-hidden />
        <h2 className="relative mx-auto max-w-xl text-3xl text-paper sm:text-4xl">Ready when you are.</h2>
        <p className="relative mx-auto mt-4 max-w-md text-paper/70">
          The application takes about ten minutes. Save as you go and come back any time.
        </p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <Button to="/register" size="lg">
            Start your application
          </Button>
          <Button to="/how-it-works" size="lg" variant="ghost" className="text-paper hover:bg-paper/10">
            See how it works
          </Button>
        </div>
      </Reveal>
    </section>
  );
}
