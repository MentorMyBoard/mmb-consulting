'use client';

import { motion } from 'framer-motion';
import { fadeInUp, staggerContainer } from '@/lib/animations';
import { EventCard } from '@/components/events/EventCard';
import type { EventCardDTO } from '@/lib/types';

export function EventGrid({ events }: { events: EventCardDTO[] }) {
  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-80px' }}
      className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
    >
      {events.map((event) => (
        <motion.div key={event._id} variants={fadeInUp} className="h-full">
          <EventCard event={event} />
        </motion.div>
      ))}
    </motion.div>
  );
}
