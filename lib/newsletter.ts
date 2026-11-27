import { connectToDatabase } from '@/lib/mongodb';
import { Newsletter } from '@/models/Newsletter';
import { isValidUnsubscribeToken } from '@/lib/unsubscribe';

/**
 * Unsubscribe `email` if `token` is its valid signed token.
 * Returns false for a bad link; an unknown address counts as done.
 */
export async function unsubscribeEmail(email: string, token: string): Promise<boolean> {
  if (!email || !token || !isValidUnsubscribeToken(email, token)) return false;
  await connectToDatabase();
  await Newsletter.updateOne(
    { email: email.trim().toLowerCase() },
    { $set: { unsubscribed: true, unsubscribedAt: new Date() } },
  );
  return true;
}
