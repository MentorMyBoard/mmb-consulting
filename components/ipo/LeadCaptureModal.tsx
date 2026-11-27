'use client';

import { useState } from 'react';
import { ipoLeadSchema } from '@/lib/validations';
import { useModalDialog } from '@/components/ui/useModalDialog';

type FormState = {
  name: string;
  email: string;
  phone: string;
  company: string;
  role: string;
  website: string; // honeypot
};

const FIELDS: { key: Exclude<keyof FormState, 'website'>; label: string; type: string; required: boolean; autoComplete: string }[] = [
  { key: 'name', label: 'Full name', type: 'text', required: true, autoComplete: 'name' },
  { key: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email' },
  { key: 'phone', label: 'Phone', type: 'tel', required: true, autoComplete: 'tel' },
  { key: 'company', label: 'Company', type: 'text', required: false, autoComplete: 'organization' },
  { key: 'role', label: 'Role', type: 'text', required: false, autoComplete: 'organization-title' },
];

export function LeadCaptureModal({
  onClose,
  onSubmitted,
}: {
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const [form, setForm] = useState<FormState>({ name: '', email: '', phone: '', company: '', role: '', website: '' });
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const panelRef = useModalDialog<HTMLDivElement>(onClose);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);

    const result = ipoLeadSchema.safeParse(form);
    if (!result.success) {
      setErrors(result.error.issues.map((issue) => issue.message));
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/ipo-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result.data),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrors([json.error || 'Something went wrong. Please try again.']);
        return;
      }
      setDone(true);
      onSubmitted();
    } catch {
      setErrors(['Network error — please try again.']);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lead-capture-title"
        className="relative bg-white rounded-sm shadow-2xl w-full max-w-md max-h-[calc(100vh-2rem)] overflow-y-auto p-6 md:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 transition-colors"
        >
          ×
        </button>

        {done ? (
          <div className="text-center py-6">
            <h3 id="lead-capture-title" className="font-serif text-2xl text-slate-900 mb-2">Thank you.</h3>
            <p className="text-slate-600 text-sm">Carry on with the quiz — your details are saved.</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 bg-[#1C1A6E] text-white text-sm uppercase tracking-wider px-6 py-3"
            >
              Continue
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <h3 id="lead-capture-title" className="font-serif text-2xl text-slate-900 mb-1">Before you continue</h3>
            <p className="text-slate-600 text-sm mb-5">
              Share your details to unlock the quiz — so we can follow up on your IPO readiness
              journey.
            </p>

            {errors.length > 0 && (
              <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm rounded p-3 mb-4 space-y-1">
                {errors.map((msg, i) => (
                  <div key={i}>{msg}</div>
                ))}
              </div>
            )}

            {/* Honeypot — hidden from people, left empty by them */}
            <div aria-hidden="true" className="absolute -left-[10000px] w-px h-px overflow-hidden">
              <label htmlFor="lead-website">Leave this field empty</label>
              <input
                id="lead-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
              />
            </div>

            <div className="space-y-3">
              {FIELDS.map((field) => (
                <div key={field.key}>
                  <label htmlFor={`lead-${field.key}`} className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                    {field.label}
                    {field.required ? <span className="text-red-600"> *</span> : <span className="font-normal normal-case tracking-normal text-slate-500"> (optional)</span>}
                  </label>
                  <input
                    id={`lead-${field.key}`}
                    type={field.type}
                    required={field.required}
                    autoComplete={field.autoComplete}
                    value={form[field.key]}
                    onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 w-full bg-[#1C1A6E] text-white text-sm uppercase tracking-wider px-6 py-3 disabled:opacity-60"
            >
              {submitting ? 'Submitting…' : 'Submit & Continue'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
