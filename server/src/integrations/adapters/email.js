import nodemailer from 'nodemailer';
import { ChannelAdapter } from './base.js';

export class SmtpEmailAdapter extends ChannelAdapter {
  constructor() {
    super({ key: 'smtp', label: 'Email (SMTP)', channel: 'email', docs: 'https://nodemailer.com/smtp/' });
    this.transport = null;
  }

  requiredEnv() {
    return ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM'];
  }

  isConfigured() {
    return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  }

  getTransport() {
    if (!this.transport) {
      const port = Number(process.env.SMTP_PORT || 587);
      this.transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });
    }
    return this.transport;
  }

  async send({ to, subject, body, attachments = [] }) {
    const files = [];
    if (attachments.length) {
      const { Attachment } = await import('../../models/index.js');
      const docs = await Attachment.find({ _id: { $in: attachments.map((a) => a.attachment) } }).select('+data name type');
      for (const d of docs) files.push({ filename: d.name, content: d.data, contentType: d.type });
    }
    const info = await this.getTransport().sendMail({
      attachments: files,
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject: subject || 'Harmonica Energy',
      text: body,
      html: body.replace(/\n/g, '<br/>'),
    });
    return { providerMessageId: info.messageId };
  }
}
