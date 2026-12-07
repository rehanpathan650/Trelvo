import Accordion from '../../components/ui/Accordion';
import { Reveal } from '../../components/motion';
import { PageHero, CtaBand } from './shared';

export const FAQS = [
  {
    question: 'Does it cost anything to apply?',
    answer: 'No. Applying and getting verified is free. You never pay to be reviewed.',
  },
  {
    question: 'How long does the review take?',
    answer:
      'Most applications are decided within 48 hours of submission. If a reviewer needs something from you, they leave a written note on your application and we email you.',
  },
  {
    question: 'Which documents do I need?',
    answer:
      'A government photo ID (Aadhaar, PAN, Voter ID or Passport) and an address proof no older than three months, such as a utility bill or rent agreement. Trade certificates are optional but help. Files can be JPG, PNG, WEBP or PDF, up to 4 MB each.',
  },
  {
    question: 'Who can see my documents?',
    answer:
      'Only you and the reviewer handling your application. Files are stored privately, are never public links, and every time an admin opens one it is written to an audit log.',
  },
  {
    question: 'Can I edit my profile after submitting?',
    answer:
      'Yes, while your application is in review or if it needs changes. Once approved, profile changes go through support so customers always see verified information.',
  },
  {
    question: 'What happens if my application is not approved?',
    answer:
      'You will see a note explaining why, and your profile opens up for editing again. Fix what was asked and resubmit. There is no limit on how many times you can try.',
  },
  {
    question: 'Can I offer more than one service?',
    answer: 'Yes. Pick up to five categories and list the specific skills you offer in each.',
  },
  {
    question: 'How do I delete my account?',
    answer:
      'From Settings in your dashboard. Deleting your account removes your profile, your uploaded documents and every active session straight away.',
  },
];

export default function Faq() {
  return (
    <>
      <PageHero eyebrow="FAQ" title="Answers, before you ask.">
        Can not find what you are looking for? Write to us from the contact page and a person will reply.
      </PageHero>
      <section className="container-x max-w-3xl py-16">
        <Reveal>
          <Accordion items={FAQS} />
        </Reveal>
      </section>
      <CtaBand />
    </>
  );
}
