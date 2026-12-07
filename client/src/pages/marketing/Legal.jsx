import { PageHero } from './shared';

const UPDATED = '1 December 2026';

function LegalPage({ eyebrow, title, intro, children }) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title}>
        {intro}
      </PageHero>
      <article className="container-x prose-legal max-w-3xl py-12">
        <p className="!mt-0 text-sm">Last updated {UPDATED}</p>
        {children}
      </article>
    </>
  );
}

export function Privacy() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Privacy policy"
      intro="What we collect, why, and what you can do about it. Written to be read."
    >
      <h2>What we collect</h2>
      <p>
        Your account details (name, email, password hash), the profile you build, and the documents you upload for
        verification. We also keep basic security logs: sign-in times, IP addresses and the devices you are signed in
        on.
      </p>
      <h2>Why we collect it</h2>
      <p>
        To verify that you are who you say you are and that you can do the work you list. Security logs exist to protect
        your account.
      </p>
      <h2>Who can see it</h2>
      <ul>
        <li>Your documents: only you and the reviewer handling your application. Every view by staff is logged.</li>
        <li>Your public profile, once approved: customers looking for services in your area.</li>
        <li>We do not sell personal data.</li>
      </ul>
      <h2>How long we keep it</h2>
      <p>
        For as long as your account exists. Delete your account from Settings and your profile, documents and sessions
        are removed immediately. Audit records of reviews are kept for compliance.
      </p>
      <h2>Your rights</h2>
      <p>
        You can view and edit your data in your dashboard, download your documents, and delete your account at any time.
        Write to support for anything else.
      </p>
    </LegalPage>
  );
}

export function Terms() {
  return (
    <LegalPage
      eyebrow="Terms"
      title="Terms of service"
      intro="The agreement between you and Trelvo when you use the platform."
    >
      <h2>Your account</h2>
      <p>You must give accurate information and keep your password safe. One account per person.</p>
      <h2>Verification</h2>
      <p>
        Submitting documents that are forged or belong to someone else ends your account permanently and may be reported
        to the authorities.
      </p>
      <h2>Reviews and decisions</h2>
      <p>
        We review every application in good faith and explain decisions that need changes. We may decline applications
        that do not meet our standards.
      </p>
      <h2>Ending the agreement</h2>
      <p>You can delete your account at any time from Settings. We may suspend accounts that break these terms.</p>
    </LegalPage>
  );
}

export function Security() {
  return (
    <LegalPage
      eyebrow="Security"
      title="How we protect your data"
      intro="A plain summary of the safeguards behind Trelvo."
    >
      <h2>Accounts</h2>
      <ul>
        <li>Passwords are hashed with bcrypt and never stored or logged in readable form.</li>
        <li>
          Sessions use short-lived tokens in secure, httpOnly cookies. Refresh tokens rotate on every use, and a reused
          token ends the session.
        </li>
        <li>You can see every signed-in device and sign any of them out from Settings.</li>
        <li>Repeated failed sign-ins temporarily lock the account. Admin accounts can turn on two-factor sign-in.</li>
      </ul>
      <h2>Documents</h2>
      <ul>
        <li>
          Each upload is checked byte by byte to confirm it is really an image or PDF, and can be virus scanned before
          it is stored.
        </li>
        <li>Files get random names, are never served from a public URL, and are only sent to you or your reviewer.</li>
      </ul>
      <h2>Reporting a problem</h2>
      <p>
        Found a vulnerability? Write to security@trelvo.app. We do not take legal action against good-faith research.
      </p>
    </LegalPage>
  );
}
