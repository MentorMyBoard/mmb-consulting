import { connectToDatabase } from '@/lib/mongodb';
import { Popup } from '@/models/Popup';
import type { PublicPopupDTO } from '@/lib/types';

/**
 * Active popups for the public site. Used by both the homepage (SSR) and /api/popups.
 *
 * The base64 image stays in the database and is served by
 * /popup-image/[id]; `?v=` changes whenever the popup is edited, so the
 * image can be cached for a year and still update immediately.
 */
export async function getActivePopups(): Promise<PublicPopupDTO[]> {
  try {
    await connectToDatabase();
    const docs = await Popup.find({ active: true })
      .sort({ createdAt: -1 })
      .select('-imageData -createdAt -__v')
      .lean();
    return docs.map((d) => {
      const id = String(d._id);
      const version = new Date(d.updatedAt).getTime();
      return {
        _id: id,
        label: d.label,
        orientation: d.orientation,
        width: d.width,
        height: d.height,
        position: d.position,
        buttonText: d.buttonText,
        buttonUrl: d.buttonUrl,
        active: d.active,
        updatedAt: new Date(d.updatedAt).toISOString(),
        imageUrl: `/popup-image/${id}?v=${version}`,
      };
    });
  } catch (err) {
    console.error('[popups] failed to load active popups:', err);
    return [];
  }
}
