/**
 * Every channel adapter implements this shape. Add a new provider (Twilio,
 * Gupshup, Interakt, SendGrid, Amazon SES, ...) by subclassing and registering it
 * in integrations/index.js. Nothing else in the app needs to change.
 */
export class ChannelAdapter {
  /** @param {{key:string,label:string,channel:string,docs?:string}} meta */
  constructor(meta) {
    Object.assign(this, meta);
  }

  /** true when the env vars it needs are present */
  isConfigured() {
    return false;
  }

  /** Which env vars the adapter reads (shown on the Integrations page). */
  requiredEnv() {
    return [];
  }

  /**
   * Send a direct message.
   * @param {{to:string, subject?:string, body:string}} message
   * @returns {Promise<{providerMessageId?:string}>}
   */
  // eslint-disable-next-line no-unused-vars
  async send(message) {
    throw new Error(`${this.label}: send() not implemented`);
  }

  /**
   * Publish a public post (social channels only).
   * @param {{text:string, mediaUrl?:string, link?:string}} post
   */
  // eslint-disable-next-line no-unused-vars
  async publish(post) {
    throw new Error(`${this.label}: publishing is not supported`);
  }

  status() {
    return {
      key: this.key,
      label: this.label,
      channel: this.channel,
      configured: this.isConfigured(),
      mode: this.isConfigured() ? 'live' : 'simulated',
      requiredEnv: this.requiredEnv(),
      canSend: this.canSend !== false,
      canPublish: Boolean(this.canPublish),
      docs: this.docs,
    };
  }
}
