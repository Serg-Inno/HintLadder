import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { EventCandidate, EventFeed } from '../../src/shared/types';
import { checkSafetyPolicy } from '../../src/server/pipeline/safety.ts';

const SHARED_SECRET = process.env.EVENT_FEED_SECRET || 'hint_ladder_dev_secret_key_2026';

// Curated list of official, safe upcoming event & pop culture candidates
const SAMPLE_CANDIDATES: Omit<EventCandidate, 'id' | 'fetchedAt' | 'safetyFlags'>[] = [
  {
    title: 'James Webb Space Telescope',
    kind: 'science',
    category: 'Science',
    date: '2026-12-01',
    facts: [
      'The most powerful infrared space observatory ever built.',
      'Operates around Lagrange Point 2 a million miles from Earth.',
      'Features an iconic gold-plated beryllium hexagonal mirror array.',
      'Observes the earliest stars and atmospheres of distant exoplanets.',
    ],
    popularity: 0.95,
    sourceName: 'Space Exploration News',
    sourceUrl: 'https://science.nasa.gov',
  },
  {
    title: 'Super Mario Odyssey',
    kind: 'release',
    category: 'Game',
    date: '2026-12-02',
    facts: [
      'Critically acclaimed sandbox 3D platformer game.',
      'Features a sentient cap that lets you capture and control objects.',
      'Travels across diverse kingdoms in an airship powered by Power Moons.',
      'Created by Nintendo for their hybrid gaming console.',
    ],
    popularity: 0.92,
    sourceName: 'Official Gaming Database',
    sourceUrl: 'https://nintendo.com',
  },
  {
    title: 'The Lord of the Rings',
    kind: 'release',
    category: 'Movie',
    date: '2026-12-03',
    facts: [
      'Epic fantasy cinematic trilogy directed by Peter Jackson.',
      'Follows a hobbit journeying to Mount Doom to destroy a ring.',
      'Filmed across the dramatic landscapes of New Zealand.',
      'Won seventeen Academy Awards including Best Picture.',
    ],
    popularity: 0.94,
    sourceName: 'Film Archives Database',
    sourceUrl: 'https://imdb.com',
  },
  {
    title: 'World Cup Final',
    kind: 'sports',
    category: 'Sport',
    date: '2026-12-04',
    facts: [
      'The pinnacle global championship match in association football.',
      'Contested every four years by national member teams.',
      'Watched by over one billion viewers across the globe.',
      'Winners hoist the iconic solid eighteen-carat gold trophy.',
    ],
    popularity: 0.98,
    sourceName: 'Global Sports Data',
    sourceUrl: 'https://fifa.com',
  },
  {
    title: 'Smart Glasses',
    kind: 'release',
    category: 'Tech',
    date: '2026-12-05',
    facts: [
      'Wearable computing eyewear displaying digital augmented reality.',
      'Equipped with micro-projectors, audio speakers, and camera sensors.',
      'Allows hands-free navigation, messaging, and translation.',
      'The next frontier in personal wearable consumer electronics.',
    ],
    popularity: 0.88,
    sourceName: 'Tech Announcements Feed',
    sourceUrl: 'https://techcrunch.com',
  },
];

export const generateEventFeed = (isDryRun: boolean = false): EventFeed => {
  const now = Date.now();
  const expiresAt = now + 7 * 86400000; // 7 days validity

  const candidates: EventCandidate[] = [];

  for (const sample of SAMPLE_CANDIDATES) {
    // 1. Safety check title and facts
    const titleSafety = checkSafetyPolicy(sample.title);
    const factsSafety = sample.facts.map((f) => checkSafetyPolicy(f));

    const isSafe = titleSafety.isSafe && factsSafety.every((s) => s.isSafe);
    if (!isSafe) {
      console.warn(`[Ingest] Dropping unsafe candidate: ${sample.title}`);
      continue;
    }

    const id = `event_${sample.kind}_${crypto
      .createHash('sha256')
      .update(sample.title + sample.date)
      .digest('hex')
      .substring(0, 10)}`;

    candidates.push({
      ...sample,
      id,
      safetyFlags: [],
      fetchedAt: now,
    });
  }

  // Sort by popularity descending
  candidates.sort((a, b) => b.popularity - a.popularity);

  // Compute HMAC signature over candidates payload
  const payloadToSign = JSON.stringify({
    version: 1,
    generatedAt: now,
    expiresAt,
    candidates,
  });

  const signature = crypto
    .createHmac('sha256', SHARED_SECRET)
    .update(payloadToSign)
    .digest('hex');

  const feed: EventFeed = {
    version: 1,
    generatedAt: now,
    expiresAt,
    candidates,
    signature,
  };

  if (!isDryRun) {
    const outputPath = path.resolve(process.cwd(), 'events.json');
    fs.writeFileSync(outputPath, JSON.stringify(feed, null, 2), 'utf-8');
    console.log(`[Ingest] Successfully wrote ${candidates.length} events to ${outputPath}`);
  } else {
    console.log(`[Ingest:Dry] Generated ${candidates.length} candidates (Signature: ${signature.substring(0, 8)}...)`);
  }

  return feed;
};

// Check if run directly
const args = process.argv.slice(2);
const isDry = args.includes('--dry');
generateEventFeed(isDry);
