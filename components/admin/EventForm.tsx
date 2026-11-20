'use client';

import { useState } from 'react';
import { eventSchema, eventUpdateSchema } from '@/lib/validations';
import { driveImageUrl, eventDateToInput, slugify, youtubeId, youtubeThumbnailUrl } from '@/lib/eventUtils';
import type { EventDTO } from '@/lib/types';

type FormState = {
  title: string;
  category: string;
  eventDate: string;
  location: string;
  coverImage: string;
  shortDescription: string;
  overview: string;
  highlights: string;
  photos: string;
  videos: string;
  published: boolean;
};

function initialState(event: EventDTO | null): FormState {
  return {
    title: event?.title ?? '',
    category: event?.category ?? '',
    eventDate: event ? eventDateToInput(event.eventDate) : '',
    location: event?.location ?? '',
    coverImage: event?.coverImage ?? '',
    shortDescription: event?.shortDescription ?? '',
    overview: event?.overview ?? '',
    highlights: event?.highlights.join('\n') ?? '',
    photos: event?.photos.join('\n') ?? '',
    videos: event?.videos.join('\n') ?? '',
    published: event?.published ?? true,
  };
}

/** Textarea → one trimmed entry per non-empty line. */
function lines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

const labelClass = 'block text-xs uppercase tracking-wide font-semibold text-slate-600 mb-1';
const inputClass = 'w-full border border-slate-300 rounded px-3 py-2 text-sm';
const hintClass = 'text-xs text-slate-500 mt-1';

export function EventForm({
  event,
  onSaved,
  onCancel,
}: {
  event: EventDTO | null;
  onSaved: (event: EventDTO) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<FormState>(() => initialState(event));
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const isEdit = !!event;
  const photoLinks = lines(form.photos);
  const videoLinks = lines(form.videos);
  const coverPreview = form.coverImage ? driveImageUrl(form.coverImage, 600) : null;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors([]);

    const payload = {
      title: form.title,
      category: form.category,
      eventDate: form.eventDate,
      location: form.location,
      coverImage: form.coverImage,
      shortDescription: form.shortDescription,
      overview: form.overview,
      highlights: lines(form.highlights),
      photos: photoLinks,
      videos: videoLinks,
      published: form.published,
    };

    const schema = isEdit ? eventUpdateSchema : eventSchema;
    const result = schema.safeParse(payload);
    if (!result.success) {
      setErrors(result.error.issues.map((issue) => issue.message));
      return;
    }

    setSubmitting(true);
    try {
      const url = isEdit ? `/api/admin/events/${event!._id}` : '/api/admin/events';
      const res = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result.data),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrors([json.error || 'Something went wrong while saving.']);
        return;
      }
      onSaved(json.event as EventDTO);
    } catch {
      setErrors(['Network error — please try again.']);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded p-6 space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-serif text-slate-900">{isEdit ? 'Edit Event' : 'Add Event'}</h2>
        {form.title && (
          <p className="text-xs text-slate-500">
            Page address: <span className="font-mono text-slate-700">/events/{slugify(form.title)}</span>
          </p>
        )}
      </div>

      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded p-3 space-y-1">
          {errors.map((msg, i) => (
            <div key={i}>{msg}</div>
          ))}
        </div>
      )}

      <div>
        <label htmlFor="event-title" className={labelClass}>Event name</label>
        <input
          id="event-title"
          type="text"
          value={form.title}
          onChange={(e) => set('title', e.target.value)}
          placeholder="e.g. Independent Directors Summit 2026"
          className={inputClass}
        />
        {isEdit && form.title !== event!.title && (
          <p className="text-xs text-amber-700 mt-1">
            Renaming changes the page address. Links shared with the old name will stop working.
          </p>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div>
          <label htmlFor="event-date" className={labelClass}>Event date</label>
          <input
            id="event-date"
            type="date"
            value={form.eventDate}
            onChange={(e) => set('eventDate', e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="event-category" className={labelClass}>Format (optional)</label>
          <input
            id="event-category"
            type="text"
            value={form.category}
            onChange={(e) => set('category', e.target.value)}
            placeholder="Summit, Workshop, Roundtable…"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="event-location" className={labelClass}>Location (optional)</label>
          <input
            id="event-location"
            type="text"
            value={form.location}
            onChange={(e) => set('location', e.target.value)}
            placeholder="e.g. Taj Lands End, Mumbai"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="event-short" className={labelClass}>Short description</label>
        <textarea
          id="event-short"
          rows={2}
          maxLength={300}
          value={form.shortDescription}
          onChange={(e) => set('shortDescription', e.target.value)}
          placeholder="One or two sentences shown on the event card and under the page title."
          className={inputClass}
        />
        <p className={hintClass}>{form.shortDescription.length} / 300</p>
      </div>

      <div>
        <label htmlFor="event-overview" className={labelClass}>What we did</label>
        <textarea
          id="event-overview"
          rows={8}
          value={form.overview}
          onChange={(e) => set('overview', e.target.value)}
          placeholder="The full story of the event. Leave a blank line between paragraphs."
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="event-highlights" className={labelClass}>Success story highlights (one per line)</label>
        <textarea
          id="event-highlights"
          rows={5}
          value={form.highlights}
          onChange={(e) => set('highlights', e.target.value)}
          placeholder={'150+ | Directors and CXOs attended\n12 | Listed companies represented\nLaunched the Board Evaluation Toolkit'}
          className={`${inputClass} font-mono`}
        />
        <p className={hintClass}>
          Write <span className="font-mono">number | description</span> to show a big statistic, or plain text for an
          achievement.
        </p>
      </div>

      <div className="border-t border-slate-200 pt-6 space-y-6">
        <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded p-3">
          <strong className="text-slate-700">Photos come from Google Drive.</strong> For each photo: open it in Drive →
          Share → General access: <em>Anyone with the link</em> → Copy link. Paste one photo link per line. Folder links
          won&apos;t work. Previews appear below so you can check each link before saving.
        </p>

        <div>
          <label htmlFor="event-cover" className={labelClass}>Cover image — Google Drive link (optional)</label>
          <input
            id="event-cover"
            type="url"
            value={form.coverImage}
            onChange={(e) => set('coverImage', e.target.value)}
            placeholder="https://drive.google.com/file/d/…/view?usp=sharing"
            className={inputClass}
          />
          <p className={hintClass}>Used on the card and behind the page title. If empty, the first photo is used.</p>
          {coverPreview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coverPreview} alt="Cover preview" className="mt-2 h-28 rounded border border-slate-200 object-cover" />
          )}
        </div>

        <div>
          <label htmlFor="event-photos" className={labelClass}>Photos — Google Drive links (one per line)</label>
          <textarea
            id="event-photos"
            rows={5}
            value={form.photos}
            onChange={(e) => set('photos', e.target.value)}
            placeholder="https://drive.google.com/file/d/…/view?usp=sharing"
            className={`${inputClass} font-mono text-xs`}
          />
          {photoLinks.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {photoLinks.map((link, i) => {
                const src = driveImageUrl(link, 200);
                return src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={i}
                    src={src}
                    alt={`Photo ${i + 1} preview`}
                    title={`Line ${i + 1}`}
                    className="h-16 w-16 rounded border border-slate-200 object-cover bg-slate-100"
                  />
                ) : (
                  <span
                    key={i}
                    className="h-16 w-16 rounded border border-red-300 bg-red-50 text-[10px] text-red-700 flex items-center justify-center text-center p-1"
                  >
                    Line {i + 1}: not a file link
                  </span>
                );
              })}
            </div>
          )}
          <p className={hintClass}>A broken preview usually means the photo is not shared as &ldquo;Anyone with the link&rdquo;.</p>
        </div>

        <div>
          <label htmlFor="event-videos" className={labelClass}>Videos — YouTube links (one per line)</label>
          <textarea
            id="event-videos"
            rows={3}
            value={form.videos}
            onChange={(e) => set('videos', e.target.value)}
            placeholder="https://www.youtube.com/watch?v=…"
            className={`${inputClass} font-mono text-xs`}
          />
          {videoLinks.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {videoLinks.map((link, i) => {
                const id = youtubeId(link);
                return id ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={i}
                    src={youtubeThumbnailUrl(id)}
                    alt={`Video ${i + 1} preview`}
                    className="h-16 w-28 rounded border border-slate-200 object-cover"
                  />
                ) : (
                  <span
                    key={i}
                    className="h-16 w-28 rounded border border-red-300 bg-red-50 text-[10px] text-red-700 flex items-center justify-center text-center p-1"
                  >
                    Line {i + 1}: not a YouTube link
                  </span>
                );
              })}
            </div>
          )}
          <p className={hintClass}>Unlisted YouTube videos work too, so they don&apos;t need to be public on your channel.</p>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.published} onChange={(e) => set('published', e.target.checked)} />
        Published (visible on the public Events page)
      </label>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="bg-slate-900 text-white text-sm px-5 py-2 rounded disabled:opacity-60"
        >
          {submitting ? 'Saving…' : 'Save Event'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="border border-slate-300 text-slate-700 text-sm px-5 py-2 rounded"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
