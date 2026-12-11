'use client';

import { useEffect, useRef, useState } from 'react';
import { CONTACT_CATEGORIES } from '@/types/database';

export function ContactForm() {
  const startedAtRef = useRef<number>(0);
  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<string>(CONTACT_CATEGORIES[0]);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          category,
          subject,
          message,
          website,
          startedAt: startedAtRef.current,
        }),
      });

      const json = (await res.json()) as { ok: boolean; message?: string; error?: string };

      if (!res.ok || !json.ok) {
        setFeedback({
          type: 'error',
          text: json.error || 'Could not send your message. Please try again.',
        });
      } else {
        setFeedback({
          type: 'success',
          text: json.message || 'Thank you. Your message has been sent successfully.',
        });
        setName('');
        setEmail('');
        setPhone('');
        setCategory(CONTACT_CATEGORIES[0]);
        setSubject('');
        setMessage('');
        startedAtRef.current = Date.now();
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Network error while sending your message. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="block text-sm font-semibold text-[#0B1F3A]">
            Full Name <span className="text-[#0D7A5F]">*</span>
          </label>
          <input
            id="contact-name"
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="contact-email" className="block text-sm font-semibold text-[#0B1F3A]">
            Email Address <span className="text-[#0D7A5F]">*</span>
          </label>
          <input
            id="contact-email"
            type="email"
            required
            maxLength={180}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-phone" className="block text-sm font-semibold text-[#0B1F3A]">
            Mobile Number (Optional)
          </label>
          <input
            id="contact-phone"
            type="tel"
            maxLength={30}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 ..."
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="contact-category" className="block text-sm font-semibold text-[#0B1F3A]">
            Category <span className="text-[#0D7A5F]">*</span>
          </label>
          <select
            id="contact-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
          >
            {CONTACT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className="block text-sm font-semibold text-[#0B1F3A]">
          Subject <span className="text-[#0D7A5F]">*</span>
        </label>
        <input
          id="contact-subject"
          type="text"
          required
          minLength={2}
          maxLength={200}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="e.g., Pharmacology question, NORCET study material query"
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-sm font-semibold text-[#0B1F3A]">
          Message <span className="text-[#0D7A5F]">*</span>
        </label>
        <textarea
          id="contact-message"
          required
          minLength={10}
          maxLength={4000}
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your nursing subject doubt, study material query, or feedback..."
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D7A5F] focus:outline-none"
        />
      </div>

      {feedback ? (
        <div
          role="status"
          className={`rounded-lg border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-[#BFE3D8] bg-[#EDF7F4] text-[#095C47]'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center justify-center rounded-lg bg-[#0D7A5F] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#095C47] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? 'Sending Message...' : 'Send Message'}
      </button>
    </form>
  );
}
