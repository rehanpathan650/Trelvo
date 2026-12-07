import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Mail } from 'lucide-react';
import { api, errorMessage, fieldErrors } from '../../lib/api';
import { Input, Textarea, Select } from '../../components/ui/Field';
import Button from '../../components/ui/Button';
import { PageHero } from './shared';

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Tell us your name').max(80),
  email: z.string().trim().email('Enter a valid email address'),
  topic: z.enum(['providers', 'partnerships', 'support', 'other']),
  message: z.string().trim().min(20, 'Tell us a little more (20 characters or more)').max(2000),
  website: z.string().optional(),
});

export function ContactForm({ onSent }) {
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(contactSchema), defaultValues: { topic: 'providers', website: '' } });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await api.post('/contact', values);
      onSent();
    } catch (err) {
      const fields = fieldErrors(err);
      Object.entries(fields).forEach(([k, message]) => setError(k, { message }));
      if (!Object.keys(fields).length) setServerError(errorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Input label="Your name" autoComplete="name" required {...register('name')} error={errors.name?.message} />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          required
          {...register('email')}
          error={errors.email?.message}
        />
      </div>
      <Select label="What is it about?" {...register('topic')}>
        <option value="providers">Applying as a provider</option>
        <option value="support">Help with my account</option>
        <option value="partnerships">Partnerships</option>
        <option value="other">Something else</option>
      </Select>
      <Textarea
        label="Message"
        rows={6}
        maxLength={2000}
        required
        value={watch('message') ?? ''}
        {...register('message')}
        error={errors.message?.message}
      />
      {/* Honeypot: hidden from people and screen readers, tempting to bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>
      {serverError && (
        <p role="alert" className="text-sm text-bad">
          {serverError}
        </p>
      )}
      <Button type="submit" loading={isSubmitting} size="lg">
        Send message
      </Button>
    </form>
  );
}

export default function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <>
      <PageHero eyebrow="Contact" title="Talk to a person.">
        Questions about applying, your account or working with us. We reply within one working day.
      </PageHero>
      <section className="container-x grid gap-12 py-16 lg:grid-cols-[1.5fr_1fr]">
        <div className="card p-6 sm:p-8">
          {sent ? (
            <div className="py-10 text-center" role="status">
              <CheckCircle2 className="mx-auto h-10 w-10 text-ok" aria-hidden />
              <h2 className="mt-4 text-2xl">Message sent</h2>
              <p className="mt-2 text-muted">Thanks for writing. We will get back to you within one working day.</p>
              <Button variant="secondary" className="mt-6" onClick={() => setSent(false)}>
                Send another
              </Button>
            </div>
          ) : (
            <ContactForm onSent={() => setSent(true)} />
          )}
        </div>
        <aside className="space-y-8">
          <div>
            <h2 className="text-lg">Already applied?</h2>
            <p className="mt-2 text-muted">
              Your dashboard shows the live status of your application and any notes from the reviewer.
            </p>
          </div>
          <div>
            <h2 className="text-lg">Email</h2>
            <p className="mt-2 flex items-center gap-2 text-muted">
              <Mail className="h-4 w-4" aria-hidden /> support@trelvo.app
            </p>
          </div>
        </aside>
      </section>
    </>
  );
}
