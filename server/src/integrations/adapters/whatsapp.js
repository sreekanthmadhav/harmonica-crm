import { ChannelAdapter } from './base.js';

/**
 * WhatsApp Business Cloud API (Meta).
 * Note: messages to a customer who has not written to you in the last 24 h
 * must use a pre-approved template. This adapter sends plain text, which works
 * inside the 24 h window; add template support in sendTemplate() when the
 * templates are approved in WhatsApp Manager.
 */
export class WhatsAppCloudAdapter extends ChannelAdapter {
  constructor() {
    super({
      key: 'whatsapp_cloud',
      label: 'WhatsApp Business (Cloud API)',
      channel: 'whatsapp',
      docs: 'https://developers.facebook.com/docs/whatsapp/cloud-api',
    });
  }

  requiredEnv() {
    return ['WHATSAPP_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID'];
  }

  isConfigured() {
    return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
  }

  endpoint() {
    const v = process.env.WHATSAPP_API_VERSION || 'v21.0';
    return `https://graph.facebook.com/${v}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  }

  async post(payload) {
    const res = await fetch(this.endpoint(), {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', ...payload }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `WhatsApp API error ${res.status}`);
    return { providerMessageId: data?.messages?.[0]?.id };
  }

  async send({ to, body }) {
    const phone = String(to).replace(/[^\d]/g, '');
    return this.post({ to: phone, type: 'text', text: { preview_url: true, body } });
  }

  async sendTemplate({ to, template, language = 'en', components = [] }) {
    const phone = String(to).replace(/[^\d]/g, '');
    return this.post({ to: phone, type: 'template', template: { name: template, language: { code: language }, components } });
  }
}
