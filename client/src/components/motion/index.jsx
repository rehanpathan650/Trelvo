import { useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

const ease = [0.22, 1, 0.36, 1];

export function PageTransition({ children, className }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease }}
    >
      {children}
    </motion.div>
  );
}

// Fades children in as they scroll into view.
export function Reveal({ children, delay = 0, y = 24, className, as = 'div' }) {
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease }}
    >
      {children}
    </Comp>
  );
}

export const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } },
  item: {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { duration: 0.45, ease } },
  },
};

// Splits a line into words and rolls each one up from behind a mask.
// `text` can contain *asterisks* to mark words drawn in the accent colour.
export function SplitHeadline({ text, className, delay = 0.1, as: Tag = 'h1' }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();

  useGSAP(
    () => {
      if (reduce) return;
      gsap.from(ref.current.querySelectorAll('[data-word]'), {
        yPercent: 100,
        opacity: 0,
        duration: 0.9,
        ease: 'expo.out',
        stagger: 0.07,
        delay,
      });
    },
    { scope: ref, dependencies: [text, reduce] },
  );

  const words = text.split(' ');

  return (
    <Tag ref={ref} className={className} aria-label={text.replaceAll('*', '')}>
      {words.map((w, i) => {
        const em = w.startsWith('*') && w.endsWith('*');
        const clean = w.replaceAll('*', '');
        return (
          <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.2em] -mb-[0.2em] align-bottom">
            <span data-word className={`inline-block will-change-transform ${em ? 'text-accent' : ''}`}>
              {clean}
            </span>
            {i < words.length - 1 && ' '}
          </span>
        );
      })}
    </Tag>
  );
}

// Animated number. GSAP tweens a plain object and we write to textContent,
// so React doesn't re-render 60 times a second.
export function CountUp({ value = 0, duration = 1.4, decimals = 0, suffix = '', className }) {
  const ref = useRef(null);
  const last = useRef(0);

  useGSAP(
    () => {
      const obj = { n: last.current };
      gsap.to(obj, {
        n: value,
        duration,
        ease: 'power3.out',
        onUpdate: () => {
          if (ref.current) ref.current.textContent = `${obj.n.toFixed(decimals)}${suffix}`;
        },
        onComplete: () => {
          last.current = value;
        },
      });
    },
    { dependencies: [value] },
  );

  return (
    <span ref={ref} className={className}>
      {`${(0).toFixed(decimals)}${suffix}`}
    </span>
  );
}
