<script setup lang="ts">
import { groupEventsByDate } from '../utils/groupEventsByDate';
import type { Event } from '../../server/scrapers/types';

interface EventsPayload {
  scrapedAt: string | null;
  events: Event[];
}

const { data } = await useFetch<EventsPayload>('/api/events');

const groups = computed(() => groupEventsByDate(data.value?.events ?? []));
const scrapedAt = computed(() => data.value?.scrapedAt ?? null);

function formatGroupDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function venueLabel(venue: Event['venue']): string {
  return venue === 'regency-live' ? 'Regency Live' : 'The Pageant';
}
</script>

<template>
  <main>
    <h1>Upcoming Shows</h1>
    <p v-if="scrapedAt" class="last-updated">
      Last updated {{ new Date(scrapedAt).toLocaleString() }}
    </p>
    <p v-if="groups.length === 0">No events available yet.</p>
    <section v-for="group in groups" :key="group.date">
      <h2>{{ formatGroupDate(group.date) }}</h2>
      <ul>
        <li v-for="event in group.events" :key="event.id">
          <strong>{{ event.title }}</strong> — {{ venueLabel(event.venue) }}
          <span v-if="event.doorsTime || event.showTime">
            (Doors {{ event.doorsTime }}<span v-if="event.showTime"> / Show {{ event.showTime }}</span>)
          </span>
          <span v-if="event.status"> — {{ event.status }}</span>
          <a :href="event.ticketUrl" target="_blank" rel="noopener">Tickets</a>
        </li>
      </ul>
    </section>
  </main>
</template>
