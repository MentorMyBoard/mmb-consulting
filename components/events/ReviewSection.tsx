'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { eventReviewSchema } from '@/lib/validations';
import { StarDisplay, STAR_PATH } from '@/components/events/StarDisplay';
import type { EventReviewDTO } from '@/lib/types';

const RATING_WORDS = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
const PAGE_SIZE = 6;

type FormState = { name: string; rating: number; comment: string; website: string };
const INITIAL_FORM: FormState = { name: '', rating: 0, comment: '', website: '' };

export function ReviewSection({ slug, initialReviews }: { slug: string; initialReviews: EventReviewDTO[] }) {
  const [reviews, setReviews] = useState<EventReviewDTO[]>(initialReviews);
  const [shown, setShown] = useState(PAGE_SIZE);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [hoverRating, setHoverRating] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const summary = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    for (const r of reviews) counts[r.rating - 1]++;
    const total = reviews.length;
    const average = total ? reviews.reduce((sum, r) => sum + r.rating, 0) / total : 0;
    return { counts, total, average };
  }, [reviews]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    setErrors([]);

    const result = eventReviewSchema.safeParse(form);
    if (!result.success) {
      setErrors(result.error.issues.map((issue) => issue.message));
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(slug)}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result.data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setErrors([json.error || 'Your review could not be posted. Please try again.']);
        return;
      }
      if (json.review) setReviews((prev) => [json.review as EventReviewDTO, ...prev]);
      setForm(INITIAL_FORM);
      toast.success('Thank you — your experience is now posted.');
    } catch {
      setErrors(['Unable to reach the server. Check your connection and try again.']);
    } finally {
      setSubmitting(false);
    }
  }

  const activeRating = hoverRating || form.rating;

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      {/* Summary */}
      <div className="lg:col-span-5">
        <div className="glass facet relative overflow-hidden p-8 md:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-on-surface-variant">Attendee rating</p>
          {summary.total > 0 ? (
            <>
              <div className="mt-4 flex items-end gap-4">
                <span className="font-serif text-7xl leading-none text-primary tabular-nums">
                  {summary.average.toFixed(1)}
                </span>
                <div className="pb-2">
                  <StarDisplay rating={summary.average} size={20} />
                  <p className="mt-1 text-sm text-on-surface-variant">
                    {summary.total} {summary.total === 1 ? 'experience' : 'experiences'} shared
                  </p>
                </div>
              </div>
              <ul className="mt-8 space-y-2.5">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = summary.counts[star - 1];
                  const pct = summary.total ? (count / summary.total) * 100 : 0;
                  return (
                    <li key={star} className="flex items-center gap-3 text-sm">
                      <span className="w-14 shrink-0 text-on-surface-variant tabular-nums">{star} star</span>
                      <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-outline-variant/60">
                        <span
                          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-secondary to-amber-300"
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="w-8 shrink-0 text-right text-on-surface-variant tabular-nums">{count}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <p className="mt-4 font-serif text-2xl leading-snug text-primary">
              No experiences yet. Attended this event? Be the first to share how it went.
            </p>
          )}
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} noValidate className="glass facet relative space-y-6 p-8 md:p-10 lg:col-span-7">
        <div>
          <h3 className="font-serif text-2xl text-primary">Share your experience</h3>
          <p className="mt-1 text-sm text-on-surface-variant">Your name and review will appear publicly on this page.</p>
        </div>

        {/* Honeypot — visually hidden but not display:none (bots skip the latter) */}
        <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
          <label htmlFor="review-website">Leave this field empty</label>
          <input
            id="review-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
          />
        </div>

        <fieldset>
          <legend className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-on-surface-variant">
            Your rating
          </legend>
          <div className="flex flex-wrap items-center gap-4" onMouseLeave={() => setHoverRating(0)}>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <label
                  key={star}
                  onMouseEnter={() => setHoverRating(star)}
                  className="cursor-pointer rounded p-0.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-secondary"
                >
                  <input
                    type="radio"
                    name="review-rating"
                    value={star}
                    checked={form.rating === star}
                    onChange={() => setForm((f) => ({ ...f, rating: star }))}
                    className="sr-only"
                  />
                  <span className="sr-only">
                    {star} {star === 1 ? 'star' : 'stars'} — {RATING_WORDS[star - 1]}
                  </span>
                  <svg
                    viewBox="0 0 24 24"
                    width={34}
                    height={34}
                    aria-hidden="true"
                    className={`transition-all duration-200 ${
                      star <= activeRating ? 'scale-110 text-secondary drop-shadow-[0_2px_6px_rgb(249_159_27/0.5)]' : 'text-slate-300'
                    }`}
                  >
                    <path d={STAR_PATH} fill="currentColor" />
                  </svg>
                </label>
              ))}
            </div>
            <span className="min-w-[6rem] text-sm font-medium text-primary" aria-live="polite">
              {activeRating ? RATING_WORDS[activeRating - 1] : 'Tap a star'}
            </span>
          </div>
        </fieldset>

        <div>
          <label htmlFor="review-name" className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-on-surface-variant">
            Your name
          </label>
          <input
            id="review-name"
            type="text"
            autoComplete="name"
            maxLength={80}
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className="w-full border-0 border-b-2 border-outline-variant bg-transparent py-2 text-lg outline-none transition-colors focus:border-secondary focus:ring-0"
          />
        </div>

        <div>
          <label htmlFor="review-comment" className="mb-2 block text-xs font-semibold uppercase tracking-[0.18em] text-on-surface-variant">
            Your experience
          </label>
          <textarea
            id="review-comment"
            rows={4}
            maxLength={1000}
            value={form.comment}
            onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
            placeholder="What stood out for you?"
            className="w-full resize-none border-0 border-b-2 border-outline-variant bg-transparent py-2 text-lg outline-none transition-colors focus:border-secondary focus:ring-0"
          />
          <p className="mt-1 text-right text-xs text-on-surface-variant tabular-nums">{form.comment.length} / 1000</p>
        </div>

        {errors.length > 0 && (
          <div className="space-y-1 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
            {errors.map((msg, i) => (
              <p key={i}>{msg}</p>
            ))}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="group flex w-full items-center justify-center gap-3 bg-primary py-4 text-sm uppercase tracking-[0.2em] text-on-primary transition-all duration-300 hover:bg-secondary hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Posting…' : 'Post my experience'}
          {!submitting && (
            <span className="material-symbols-outlined text-sm transition-transform group-hover:translate-x-1.5" aria-hidden="true">
              arrow_forward
            </span>
          )}
        </button>
      </form>

      {/* List */}
      {reviews.length > 0 && (
        <div className="lg:col-span-12">
          <ul className="grid gap-6 md:grid-cols-2">
            <AnimatePresence initial={false}>
              {reviews.slice(0, shown).map((review) => (
                <motion.li
                  key={review._id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass facet-sm flex flex-col gap-4 p-7 transition-transform duration-500 hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-indigo-700 font-serif text-lg text-white"
                        aria-hidden="true"
                      >
                        {review.name.trim().charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-primary">{review.name}</p>
                        <p className="text-xs text-on-surface-variant">
                          {new Date(review.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                    </div>
                    <StarDisplay rating={review.rating} size={15} />
                  </div>
                  <p className="whitespace-pre-line font-light leading-relaxed text-on-surface">{review.comment}</p>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {reviews.length > shown && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => setShown((n) => n + PAGE_SIZE)}
                className="border border-primary/30 px-8 py-3 text-xs uppercase tracking-[0.2em] text-primary transition-colors hover:border-secondary hover:bg-secondary/10"
              >
                Show more experiences
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
