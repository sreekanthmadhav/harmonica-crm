import { ChannelAdapter } from './base.js';

/** LinkedIn company-page posts (Posts API). DMs are not available through the public API. */
export class LinkedInAdapter extends ChannelAdapter {
  constructor() {
    super({
      key: 'linkedin',
      label: 'LinkedIn company page',
      channel: 'linkedin',
      canSend: false,
      canPublish: true,
      docs: 'https://learn.microsoft.com/linkedin/marketing/community-management/shares/posts-api',
    });
  }

  requiredEnv() {
    return ['LINKEDIN_ACCESS_TOKEN', 'LINKEDIN_ORG_URN'];
  }

  isConfigured() {
    return Boolean(process.env.LINKEDIN_ACCESS_TOKEN && process.env.LINKEDIN_ORG_URN);
  }

  async publish({ text }) {
    const res = await fetch('https://api.linkedin.com/rest/posts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.LINKEDIN_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        'LinkedIn-Version': '202411',
        'X-Restli-Protocol-Version': '2.0.0',
      },
      body: JSON.stringify({
        author: process.env.LINKEDIN_ORG_URN,
        commentary: text,
        visibility: 'PUBLIC',
        distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
        lifecycleState: 'PUBLISHED',
      }),
    });
    if (!res.ok) throw new Error(`LinkedIn API error ${res.status}: ${await res.text()}`);
    return { providerMessageId: res.headers.get('x-restli-id') };
  }
}

/** Facebook page posts via the Graph API (Instagram needs a media container flow; add when needed). */
export class MetaPageAdapter extends ChannelAdapter {
  constructor(channel = 'facebook') {
    super({
      key: channel === 'instagram' ? 'instagram' : 'facebook_page',
      label: channel === 'instagram' ? 'Instagram business' : 'Facebook page',
      channel,
      canSend: false,
      canPublish: true,
      docs: 'https://developers.facebook.com/docs/pages-api/posts',
    });
  }

  requiredEnv() {
    return ['META_PAGE_ID', 'META_PAGE_TOKEN'];
  }

  isConfigured() {
    return this.channel === 'facebook' && Boolean(process.env.META_PAGE_ID && process.env.META_PAGE_TOKEN);
  }

  async publish({ text, link }) {
    const url = `https://graph.facebook.com/v21.0/${process.env.META_PAGE_ID}/feed`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, link, access_token: process.env.META_PAGE_TOKEN }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `Graph API error ${res.status}`);
    return { providerMessageId: data.id };
  }
}
