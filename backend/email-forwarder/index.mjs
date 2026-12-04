// Forwards a message SES received (stored in S3) to FORWARD_TO.
//
// SES can only send from addresses on verified domains, so the forwarded copy comes from
// the address it was sent to (e.g. support@domain), with the sender's name kept and
// Reply-To pointing at them, so replying goes straight back to the original sender.
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

const s3 = new S3Client({});
const ses = new SESv2Client({});
const { BUCKET, PREFIX, FORWARD_TO, DOMAIN } = process.env;

/** Headers SES would reject or that would fail authentication once re-sent. */
const DROP = new Set(['return-path', 'sender', 'message-id', 'dkim-signature', 'reply-to', 'from']);

export const handler = async (event) => {
  for (const record of event.Records) {
    const mail = record.ses.mail;
    const verdicts = record.ses.receipt;
    if (verdicts.spamVerdict?.status === 'FAIL' || verdicts.virusVerdict?.status === 'FAIL') {
      console.log('Dropped spam or virus', mail.messageId);
      continue;
    }
    const obj = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: PREFIX + mail.messageId }));
    const raw = Buffer.from(await obj.Body.transformToByteArray());
    const recipient = mail.destination.find((d) => d.toLowerCase().endsWith('@' + DOMAIN)) ?? `support@${DOMAIN}`;
    await ses.send(new SendEmailCommand({
      FromEmailAddress: recipient,
      Destination: { ToAddresses: [FORWARD_TO] },
      Content: { Raw: { Data: rewrite(raw, recipient) } },
    }));
    console.log('Forwarded', mail.messageId);
  }
};

export function rewrite(raw, recipient) {
  // Headers are ASCII; latin1 keeps every body byte as-is.
  const text = raw.toString('latin1');
  const split = text.search(/\r?\n\r?\n/);
  const head = split < 0 ? text : text.slice(0, split);
  const body = split < 0 ? '' : text.slice(split);
  const nl = head.includes('\r\n') ? '\r\n' : '\n';

  // Unfolded header entries, each with its original (folded) lines.
  const entries = [];
  for (const line of head.split(/\r?\n/)) {
    if (/^[ \t]/.test(line) && entries.length) entries[entries.length - 1].lines.push(line);
    else entries.push({ name: line.slice(0, line.indexOf(':')).trim().toLowerCase(), lines: [line] });
  }
  const value = (name) => {
    const e = entries.find((x) => x.name === name);
    return e ? e.lines.join(' ').slice(e.lines[0].indexOf(':') + 1).replace(/\s+/g, ' ').trim() : '';
  };

  const from = value('from');
  const replyTo = value('reply-to') || from;
  const name = (from.match(/^\s*"?([^"<]*?)"?\s*</)?.[1] || from.replace(/[<>]/g, '')).replace(/"/g, '').trim();

  const kept = entries.filter((e) => e.name && !DROP.has(e.name)).map((e) => e.lines.join(nl));
  // An RFC 2047 encoded name (=?UTF-8?...?=) can't sit inside quotes.
  const display = name.includes('=?') ? name : `"${name} via ${recipient}"`;
  kept.unshift(`From: ${display} <${recipient}>`);
  if (replyTo) kept.unshift(`Reply-To: ${replyTo}`);
  return Buffer.from(kept.join(nl) + body, 'latin1');
}
