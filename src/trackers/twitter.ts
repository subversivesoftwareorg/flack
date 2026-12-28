import type { TrackerDefinition, TrackerMatch, FakeRequest, FloodConfig } from '@/types';
import { createTracker, extractUrlParam } from './base-tracker';
import { generatePageData, generateSessionData } from '@/generators';
import { randomInt, randomChoice, generateUUID } from '@/utils/random';

export const twitterPixel: TrackerDefinition = createTracker({
  id: 'twitter',
  name: 'Twitter/X Pixel',
  patterns: [
    {
      // Legacy (/i/adsct) and universal website tag (/1/i/adsct) beacons, plus the
      // adsctp form-beacon variants. Only analytics.twitter.com is declared in the
      // manifest, so the tag's t.co and analytics.x.com beacons are not covered.
      domains: ['analytics.twitter.com'],
      pathPatterns: [/^(?:\/1)?\/i\/adsctp?$/],
      methods: ['GET', 'POST'],
    },
  ],

  parseOriginal(url: string): Record<string, string | undefined> {
    return {
      pixelId: extractUrlParam(url, 'txn_id'),
      events: extractUrlParam(url, 'events'),
      pageUrl: extractUrlParam(url, 'tw_document_href'),
    };
  },

  generateFakeRequest(match: TrackerMatch, _config: FloodConfig): FakeRequest {
    const page = generatePageData();
    const session = generateSessionData();

    const pixelId = match.parsedData.pixelId || generateTwitterPixelId();

    const events = ['pageview', 'purchase', 'signup', 'download', 'add_to_cart'];
    const event = randomChoice(events);
    const isPurchase = event === 'purchase';

    const params = new URLSearchParams({
      txn_id: pixelId,
      p_id: 'Twitter',
      p_user_id: '0',
      type: 'javascript',
      version: '2.3.30',
      integration: 'advertiser',
      events: JSON.stringify([[event, {}]]),
      event_id: generateUUID(),
      tw_sale_amount: isPurchase ? randomInt(10, 500).toString() : '0',
      tw_order_quantity: isPurchase ? randomInt(1, 5).toString() : '0',
      tw_iframe_status: '0',
      tw_document_href: page.url,
      tw_document_referrer: page.referrer,
      tw_session_count: session.sessionCount.toString(),
      tw_session_start: session.sessionStart.toString(),
    });

    return {
      url: `https://analytics.twitter.com/1/i/adsct?${params.toString()}`,
      method: 'GET',
    };
  },
});

function generateTwitterPixelId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let id = '';
  for (let i = 0; i < 5; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}
