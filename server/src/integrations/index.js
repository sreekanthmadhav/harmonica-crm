import { SmtpEmailAdapter } from './adapters/email.js';
import { WhatsAppCloudAdapter } from './adapters/whatsapp.js';
import { SmsAdapter } from './adapters/sms.js';
import { LinkedInAdapter, MetaPageAdapter } from './adapters/social.js';

/**
 * Channel -> adapter registry. To switch provider (e.g. WhatsApp via Gupshup
 * instead of Meta Cloud API) register a different adapter for the channel.
 */
const registry = new Map();
export function registerAdapter(adapter) {
  registry.set(adapter.channel, adapter);
}

registerAdapter(new SmtpEmailAdapter());
registerAdapter(new WhatsAppCloudAdapter());
registerAdapter(new SmsAdapter());
registerAdapter(new LinkedInAdapter());
registerAdapter(new MetaPageAdapter('facebook'));
registerAdapter(new MetaPageAdapter('instagram'));

export function getAdapter(channel) {
  return registry.get(channel);
}

export function listIntegrations() {
  return [...registry.values()].map((a) => a.status());
}

/**
 * Deliver a message through its channel. When the adapter is not configured
 * the message is recorded as sent in "simulated" mode so the whole follow-up
 * flow can be demoed and tested before real credentials exist.
 */
export async function deliver(message) {
  const adapter = getAdapter(message.channel);
  if (!adapter) throw new Error(`No adapter for channel ${message.channel}`);
  if (!adapter.isConfigured()) {
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[simulated ${message.channel}] to=${message.to} subject=${message.subject || ''}`);
    }
    return { provider: adapter.key, simulated: true, providerMessageId: `sim_${Date.now()}` };
  }
  if (adapter.canSend === false) throw new Error(`${adapter.label} cannot send direct messages`);
  const res = await adapter.send(message);
  return { provider: adapter.key, simulated: false, ...res };
}

export async function publish(channel, post) {
  const adapter = getAdapter(channel);
  if (!adapter?.canPublish) throw new Error(`Channel ${channel} cannot publish posts`);
  if (!adapter.isConfigured()) return { provider: adapter.key, simulated: true, providerMessageId: `sim_${Date.now()}` };
  const res = await adapter.publish(post);
  return { provider: adapter.key, simulated: false, ...res };
}
