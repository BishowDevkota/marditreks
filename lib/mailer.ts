import nodemailer, { type Transporter } from "nodemailer";
import { SITE_NAME } from "@/lib/seo";

// Every outbound email (booking, contact form, CRM, admin bulk mail) goes
// through one SMTP account, configured in the environment:
//
//   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS  the mail server and its login
//   SMTP_FROM    sender, e.g. "Mardi Treks <info@marditreks.com>"
//   ADMIN_EMAIL  inbox that receives booking alerts and contact messages
//
// Gmail only sends as SMTP_USER or as an address added under Settings ->
// Accounts -> "Send mail as"; any other SMTP_FROM is rewritten to SMTP_USER.

/** The sender for every email, unless a caller passes its own. */
export const EMAIL_FROM =
  process.env.SMTP_FROM ||
  (process.env.SMTP_USER ? `"${SITE_NAME}" <${process.env.SMTP_USER}>` : "");

/** The team inbox for booking alerts and contact-form messages. */
export const ADMIN_EMAIL =
  process.env.ADMIN_EMAIL || process.env.SMTP_USER || "info@marditreks.com";

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (!transporter) {
    if (!isSmtpConfigured()) {
      throw new Error(
        "SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS."
      );
    }
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      // 465 is TLS from the first byte; 587 starts plain and must upgrade
      // with STARTTLS before the password is sent.
      secure: port === 465,
      requireTLS: port === 587,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      // A stalled mail server must not hold a serverless function open.
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }
  return transporter;
}

/** A new Message-ID on the sender's own domain, for threading CRM replies. */
export function newMessageId(prefix: string): string {
  const domain = /@([^\s>]+)/.exec(EMAIL_FROM)?.[1] ?? "marditreks.com";
  return `<${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@${domain}>`;
}

type SendEmailArgs = {
  to: string | string[];
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
  headers?: Record<string, string>;
};

/**
 * Low-level send helper used by every email module. Throws on failure so
 * callers can log/retry. Returns the message's Message-ID.
 */
export async function sendEmail({
  to,
  subject,
  html,
  from = EMAIL_FROM,
  replyTo,
  headers = {},
}: SendEmailArgs): Promise<{ id: string | null }> {
  // Threading headers go through nodemailer's own options, so it uses them
  // instead of generating a second Message-ID.
  const {
    "Message-ID": messageId,
    "In-Reply-To": inReplyTo,
    References: references,
    ...otherHeaders
  } = headers;

  const info = await getTransporter().sendMail({
    from,
    to,
    subject,
    html,
    replyTo,
    messageId,
    inReplyTo,
    references,
    headers: otherHeaders,
  });

  return { id: info.messageId ?? null };
}

/** Log in to the SMTP server without sending anything. Throws on failure. */
export async function verifySmtpConnection() {
  await getTransporter().verify();
  return { provider: "smtp", from: EMAIL_FROM };
}
