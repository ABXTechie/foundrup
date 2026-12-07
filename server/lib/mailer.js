// TEST MODE ONLY: every email goes to the sender's own inbox, never to the founder.
// - Gmail (app password) if configured -> lands in your real inbox.
// - Otherwise Ethereal (nodemailer's free fake SMTP) -> returns a preview link.
import nodemailer from 'nodemailer';

let transporterPromise;

async function getTransport() {
  if (transporterPromise) return transporterPromise;
  transporterPromise = (async () => {
    // MAIL_TRANSPORT=json: nothing leaves the machine (used by the test suite and offline demos).
    if (process.env.MAIL_TRANSPORT === 'json') {
      return { kind: 'json', from: 'test@foundrup.local', inbox: 'test@foundrup.local', t: nodemailer.createTransport({ jsonTransport: true }) };
    }
    if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
      return {
        kind: 'gmail',
        from: process.env.GMAIL_USER,
        inbox: process.env.TEST_INBOX || process.env.GMAIL_USER,
        t: nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD } }),
      };
    }
    const acc = await nodemailer.createTestAccount();
    return {
      kind: 'ethereal',
      from: acc.user,
      inbox: acc.user,
      t: nodemailer.createTransport({ host: acc.smtp.host, port: acc.smtp.port, secure: acc.smtp.secure, auth: { user: acc.user, pass: acc.pass } }),
    };
  })().catch((e) => {
    transporterPromise = null;
    throw e;
  });
  return transporterPromise;
}

export const mailMode = () => (process.env.MAIL_TRANSPORT === 'json' ? 'json' : process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD ? 'gmail' : 'ethereal');

export async function sendTestEmail({ fromName, replyTo, intendedTo, founderName, subject, body }) {
  const { kind, from, inbox, t } = await getTransport();
  const banner = `[FoundrUp TEST SEND] In real use this would go to ${founderName}${intendedTo ? ` <${intendedTo}>` : ''}.\n${'-'.repeat(60)}\n\n`;
  const info = await t.sendMail({
    from: `"${(fromName || 'FoundrUp').replace(/"/g, '')} via FoundrUp" <${from}>`,
    to: inbox,
    replyTo: replyTo || undefined,
    subject: `[TEST] ${subject}`,
    text: banner + body,
  });
  return { kind, deliveredTo: kind === 'gmail' ? inbox : kind === 'json' ? 'local log (no email sent)' : 'Ethereal test inbox', messageId: info.messageId, previewUrl: kind === 'ethereal' ? nodemailer.getTestMessageUrl(info) : null };
}
