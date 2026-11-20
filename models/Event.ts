/**
 * Events & success stories, managed from /admin/events.
 *
 * Media is stored as links only — photos as Google Drive file links and
 * videos as YouTube links — so documents stay tiny and pages stay fast.
 * `slug` is derived from the title and is the public URL: /events/<slug>.
 */
import mongoose, { Schema, type Model, type Document } from 'mongoose';

export interface IEvent extends Document {
  title: string;
  slug: string;
  category?: string;
  eventDate: Date;
  location?: string;
  coverImage?: string;
  shortDescription: string;
  overview: string;
  highlights: string[];
  photos: string[];
  videos: string[];
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const EventSchema = new Schema<IEvent>(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 90, unique: true },
    category: { type: String, trim: true, maxlength: 60 },
    eventDate: { type: Date, required: true },
    location: { type: String, trim: true, maxlength: 150 },
    coverImage: { type: String, trim: true, maxlength: 500 },
    shortDescription: { type: String, required: true, trim: true, maxlength: 300 },
    overview: { type: String, required: true, trim: true, maxlength: 8000 },
    highlights: { type: [String], default: [] },
    photos: { type: [String], default: [] },
    videos: { type: [String], default: [] },
    published: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

EventSchema.index({ published: 1, eventDate: -1 });

export const Event: Model<IEvent> =
  mongoose.models.Event || mongoose.model<IEvent>('Event', EventSchema);
