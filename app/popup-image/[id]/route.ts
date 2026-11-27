/**
 * GET /popup-image/[id]?v=<version>
 * Public — the image for one active promo popup, decoded from the base64
 * data URI stored on the document. The URL carries the popup's last-edited
 * time, so responses are cached for a year. (Outside /api/ because
 * next.config.js marks every /api/ response as uncacheable.)
 */
import { NextResponse, type NextRequest } from 'next/server';
import { isValidObjectId } from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import { Popup } from '@/models/Popup';

export const runtime = 'nodejs';

const DATA_URI = /^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/s;

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) return new NextResponse('Not found', { status: 404 });

  try {
    await connectToDatabase();
    const popup = await Popup.findOne({ _id: id, active: true }).select('imageData').lean();
    const match = popup?.imageData.match(DATA_URI);
    if (!match) return new NextResponse('Not found', { status: 404 });

    const bytes = Buffer.from(match[2], 'base64');
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'Content-Type': match[1] === 'image/jpg' ? 'image/jpeg' : match[1],
        'Content-Length': String(bytes.length),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    console.error('[popups] failed to serve popup image:', err);
    return new NextResponse('Error', { status: 500 });
  }
}
