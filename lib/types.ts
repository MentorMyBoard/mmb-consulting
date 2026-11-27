import type { PopupPosition } from '@/models/Popup';

export type { PopupPosition };

/** Client-side shape of a Popup document after JSON serialization. */
export interface PopupDTO {
  _id: string;
  label: string;
  imageData: string;
  orientation: 'portrait' | 'landscape';
  width: number;
  height: number;
  position: PopupPosition;
  buttonText?: string;
  buttonUrl?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Popup as sent to the public site: the image is a separate cached URL
 * instead of base64 data, so it does not bloat the homepage HTML.
 */
export interface PublicPopupDTO extends Omit<PopupDTO, "imageData" | "createdAt"> {
  imageUrl: string;
}

/** Client-side shape of an Event document after JSON serialization. */
export interface EventDTO {
  _id: string;
  title: string;
  slug: string;
  category?: string;
  eventDate: string;
  location?: string;
  coverImage?: string;
  shortDescription: string;
  overview: string;
  highlights: string[];
  photos: string[];
  videos: string[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Event plus its review summary, as shown on the /events cards. */
export interface EventCardDTO extends Pick<
  EventDTO,
  '_id' | 'title' | 'slug' | 'category' | 'eventDate' | 'location' | 'coverImage' | 'shortDescription' | 'photos'
> {
  reviewCount: number;
  averageRating: number | null;
}

export interface EventReviewDTO {
  _id: string;
  name: string;
  rating: number;
  comment: string;
  createdAt: string;
}

/** Admin moderation row — a review plus the event it belongs to. */
export interface AdminEventReviewDTO extends EventReviewDTO {
  event: { _id: string; title: string; slug: string } | null;
}

/** Client-side shape of an IpoLead document after JSON serialization. */
export interface IpoLeadDTO {
  _id: string;
  name: string;
  email: string;
  phone: string;
  company?: string;
  role?: string;
  createdAt: string;
}
