const CAMPAIGN_QUERY_KEYS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  'utm_source_platform', 'utm_creative_format', 'utm_marketing_tactic',
  'gclid', 'dclid', 'fbclid', 'msclkid', 'ttclid', 'twclid', 'wbraid', 'gbraid', '_gl', 'li_fat_id',
]);

/** Preserve local queries and recognised campaign parameters on PRAG shop handoffs. */
export function redirectTarget(destination: string, origin: string, search: string): URL {
  const target = new URL(destination, origin);
  const sameOrigin = target.origin === new URL(origin).origin;
  const shopHandoff = target.origin === 'https://shop.prag.global';
  const configuredKeys = new Set(target.searchParams.keys());
  for (const [key, value] of new URLSearchParams(search)) {
    if (!configuredKeys.has(key) && (sameOrigin || (shopHandoff && CAMPAIGN_QUERY_KEYS.has(key)))) {
      target.searchParams.append(key, value);
    }
  }
  return target;
}
