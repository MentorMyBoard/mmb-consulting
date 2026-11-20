'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { EventForm } from '@/components/admin/EventForm';
import { formatEventDate } from '@/lib/eventUtils';
import type { AdminEventReviewDTO, EventDTO } from '@/lib/types';

export function EventManager({
  initialEvents,
  initialReviews,
}: {
  initialEvents: EventDTO[];
  initialReviews: AdminEventReviewDTO[];
}) {
  const [events, setEvents] = useState<EventDTO[]>(initialEvents);
  const [reviews, setReviews] = useState<AdminEventReviewDTO[]>(initialReviews);
  const [editing, setEditing] = useState<'new' | EventDTO | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const reviewCounts = reviews.reduce<Record<string, number>>((acc, r) => {
    if (r.event) acc[r.event._id] = (acc[r.event._id] ?? 0) + 1;
    return acc;
  }, {});

  function handleSaved(saved: EventDTO) {
    setEvents((prev) => {
      const exists = prev.some((e) => e._id === saved._id);
      const next = exists ? prev.map((e) => (e._id === saved._id ? saved : e)) : [saved, ...prev];
      return next.sort((a, b) => b.eventDate.localeCompare(a.eventDate));
    });
    setReviews((prev) =>
      prev.map((r) => (r.event?._id === saved._id ? { ...r, event: { ...r.event, title: saved.title, slug: saved.slug } } : r)),
    );
    setEditing(null);
    toast.success('Event saved.');
  }

  async function togglePublished(event: EventDTO) {
    setBusyId(event._id);
    try {
      const res = await fetch(`/api/admin/events/${event._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: !event.published }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || 'Failed to update event.');
        return;
      }
      setEvents((prev) => prev.map((e) => (e._id === event._id ? json.event : e)));
      toast.success(json.event.published ? 'Event is now published.' : 'Event is now hidden.');
    } catch {
      toast.error('Network error — please try again.');
    } finally {
      setBusyId(null);
    }
  }

  async function deleteEvent(event: EventDTO) {
    const count = reviewCounts[event._id] ?? 0;
    const extra = count ? ` and its ${count} review${count === 1 ? '' : 's'}` : '';
    if (!window.confirm(`Delete "${event.title}"${extra}? This can't be undone.`)) return;

    setBusyId(event._id);
    try {
      const res = await fetch(`/api/admin/events/${event._id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || 'Failed to delete event.');
        return;
      }
      setEvents((prev) => prev.filter((e) => e._id !== event._id));
      setReviews((prev) => prev.filter((r) => r.event?._id !== event._id));
      toast.success('Event deleted.');
    } catch {
      toast.error('Network error — please try again.');
    } finally {
      setBusyId(null);
    }
  }

  async function deleteReview(review: AdminEventReviewDTO) {
    if (!window.confirm(`Delete the review by "${review.name}"? This can't be undone.`)) return;

    setBusyId(review._id);
    try {
      const res = await fetch(`/api/admin/event-reviews/${review._id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error || 'Failed to delete review.');
        return;
      }
      setReviews((prev) => prev.filter((r) => r._id !== review._id));
      toast.success('Review deleted.');
    } catch {
      toast.error('Network error — please try again.');
    } finally {
      setBusyId(null);
    }
  }

  if (editing) {
    return (
      <EventForm
        key={editing === 'new' ? 'new' : editing._id}
        event={editing === 'new' ? null : editing}
        onSaved={handleSaved}
        onCancel={() => setEditing(null)}
      />
    );
  }

  return (
    <div className="space-y-12">
      <div>
        <div className="mb-6">
          <button onClick={() => setEditing('new')} className="bg-slate-900 text-white text-sm px-5 py-2 rounded">
            + Add Event
          </button>
        </div>

        {events.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded p-8 text-center text-slate-500">
            No events yet. Click &ldquo;Add Event&rdquo; to create the first one.
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <Th>Date</Th>
                    <Th>Event</Th>
                    <Th>Media</Th>
                    <Th>Reviews</Th>
                    <Th>Status</Th>
                    <Th>Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => (
                    <tr key={event._id} className="border-t border-slate-100 align-top">
                      <Td>
                        <span className="whitespace-nowrap">{formatEventDate(event.eventDate)}</span>
                      </Td>
                      <Td>
                        <div className="font-medium text-slate-900">{event.title}</div>
                        <div className="text-xs text-slate-500 font-mono">/events/{event.slug}</div>
                      </Td>
                      <Td>
                        <span className="whitespace-nowrap">
                          {event.photos.length} photos · {event.videos.length} videos
                        </span>
                      </Td>
                      <Td>{reviewCounts[event._id] ?? 0}</Td>
                      <Td>
                        <span
                          className={`inline-block px-2 py-1 text-xs rounded ${
                            event.published ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {event.published ? 'published' : 'hidden'}
                        </span>
                      </Td>
                      <Td>
                        <div className="flex flex-wrap gap-2">
                          {event.published && (
                            <a
                              href={`/events/${event.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-slate-600 hover:underline text-xs"
                            >
                              View
                            </a>
                          )}
                          <button onClick={() => setEditing(event)} className="text-blue-600 hover:underline text-xs">
                            Edit
                          </button>
                          <button
                            onClick={() => togglePublished(event)}
                            disabled={busyId === event._id}
                            className="text-slate-600 hover:underline text-xs disabled:opacity-50"
                          >
                            {event.published ? 'Hide' : 'Publish'}
                          </button>
                          <button
                            onClick={() => deleteEvent(event)}
                            disabled={busyId === event._id}
                            className="text-red-600 hover:underline text-xs disabled:opacity-50"
                          >
                            Delete
                          </button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div>
        <h2 className="text-xl font-serif text-slate-900 mb-1">Attendee reviews</h2>
        <p className="text-slate-600 text-sm mb-4">
          Posted by visitors on event pages and shown immediately. Delete anything inappropriate.
        </p>
        {reviews.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded p-8 text-center text-slate-500">No reviews yet.</div>
        ) : (
          <div className="bg-white border border-slate-200 rounded overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <Th>Date</Th>
                    <Th>Event</Th>
                    <Th>Name</Th>
                    <Th>Rating</Th>
                    <Th>Review</Th>
                    <Th>Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((review) => (
                    <tr key={review._id} className="border-t border-slate-100 align-top">
                      <Td>
                        <span className="whitespace-nowrap">
                          {new Date(review.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                        </span>
                      </Td>
                      <Td>{review.event?.title ?? '—'}</Td>
                      <Td>
                        <span className="font-medium text-slate-900">{review.name}</span>
                      </Td>
                      <Td>
                        <span className="whitespace-nowrap text-amber-600" aria-label={`${review.rating} out of 5`}>
                          {'★'.repeat(review.rating)}
                          <span className="text-slate-300">{'★'.repeat(5 - review.rating)}</span>
                        </span>
                      </Td>
                      <Td>
                        <p className="max-w-md whitespace-pre-line">{review.comment}</p>
                      </Td>
                      <Td>
                        <button
                          onClick={() => deleteReview(review)}
                          disabled={busyId === review._id}
                          className="text-red-600 hover:underline text-xs disabled:opacity-50"
                        >
                          {busyId === review._id ? 'Deleting…' : 'Delete'}
                        </button>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="text-left px-4 py-3 text-xs uppercase tracking-wide font-semibold">{children}</th>;
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-4 py-3 text-slate-700">{children}</td>;
}
