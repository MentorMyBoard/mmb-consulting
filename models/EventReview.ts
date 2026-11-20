/**
 * Visitor experiences posted on an event page — a 1–5 star rating plus a
 * short comment. Published immediately; admins can remove any review from
 * /admin/events.
 */
import mongoose, { Schema, type Model, type Document } from 'mongoose';

export interface IEventReview extends Document {
  event: mongoose.Types.ObjectId;
  name: string;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

const EventReviewSchema = new Schema<IEventReview>(
  {
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);

EventReviewSchema.index({ event: 1, createdAt: -1 });
EventReviewSchema.index({ createdAt: -1 });

export const EventReview: Model<IEventReview> =
  mongoose.models.EventReview || mongoose.model<IEventReview>('EventReview', EventReviewSchema);
