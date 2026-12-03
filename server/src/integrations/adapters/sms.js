import { ChannelAdapter } from './base.js';

/** Placeholder for an Indian DLT-registered SMS gateway (MSG91, Gupshup, Twilio...). */
export class SmsAdapter extends ChannelAdapter {
  constructor() {
    super({ key: 'sms', label: 'SMS gateway', channel: 'sms' });
  }

  requiredEnv() {
    return ['SMS_PROVIDER', 'SMS_API_KEY', 'SMS_SENDER_ID'];
  }

  isConfigured() {
    return false; // implement send() for your provider, then return true when its env vars are set
  }
}
