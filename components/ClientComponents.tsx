'use client';
import dynamic from 'next/dynamic';
import PromoPopup from '@/components/PromoPopup';
import type { PublicPopupDTO } from '@/lib/types';

const WhatsAppButton = dynamic(() => import('@/components/WhatsAppButton'), { ssr: false });

export function ClientComponents({ initialPopups }: { initialPopups: PublicPopupDTO[] }) {
  return (
    <>
      <WhatsAppButton />
      {/* Not lazy-loaded like the WhatsApp button — it carries server-fetched
          data and needs to be part of the initial render so it's visible immediately. */}
      <PromoPopup initialPopups={initialPopups} />
    </>
  );
}
