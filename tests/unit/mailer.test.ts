import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sendMail = vi.hoisted(() => vi.fn());
const verify = vi.hoisted(() => vi.fn());
const createTransport = vi.hoisted(() => vi.fn(() => ({ sendMail, verify })));
vi.mock("nodemailer", () => ({ default: { createTransport } }));

const SMTP_ENV = {
  SMTP_HOST: "smtp.example.com",
  SMTP_PORT: "587",
  SMTP_USER: "bookings@example.com",
  SMTP_PASS: "app-password",
  SMTP_FROM: "Mardi Treks <info@example.com>",
  ADMIN_EMAIL: "team@example.com",
};

// lib/mailer reads the environment when it loads and keeps one transport,
// so every test loads a fresh copy after setting the environment.
async function loadMailer(env: Partial<typeof SMTP_ENV> = SMTP_ENV) {
  for (const key of Object.keys(SMTP_ENV)) vi.stubEnv(key, "");
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  vi.resetModules();
  return import("@/lib/mailer");
}

beforeEach(() => {
  sendMail.mockReset().mockResolvedValue({ messageId: "<generated@example.com>" });
  verify.mockReset().mockResolvedValue(true);
  createTransport.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("SMTP mailer", () => {
  it("refuses to send when SMTP is not configured", async () => {
    const mailer = await loadMailer({});
    expect(mailer.isSmtpConfigured()).toBe(false);
    await expect(
      mailer.sendEmail({ to: "guest@example.com", subject: "Hi", html: "<p>Hi</p>" })
    ).rejects.toThrow(/SMTP is not configured/);
    expect(createTransport).not.toHaveBeenCalled();
  });

  it("uses STARTTLS on port 587 and TLS on port 465", async () => {
    let mailer = await loadMailer();
    await mailer.sendEmail({ to: "guest@example.com", subject: "Hi", html: "<p>Hi</p>" });
    expect(createTransport).toHaveBeenLastCalledWith(
      expect.objectContaining({
        host: "smtp.example.com",
        port: 587,
        secure: false,
        requireTLS: true,
        auth: { user: "bookings@example.com", pass: "app-password" },
      })
    );

    mailer = await loadMailer({ ...SMTP_ENV, SMTP_PORT: "465" });
    await mailer.sendEmail({ to: "guest@example.com", subject: "Hi", html: "<p>Hi</p>" });
    expect(createTransport).toHaveBeenLastCalledWith(
      expect.objectContaining({ port: 465, secure: true, requireTLS: false })
    );
  });

  it("sends from SMTP_FROM, falling back to SMTP_USER", async () => {
    let mailer = await loadMailer();
    expect(mailer.EMAIL_FROM).toBe("Mardi Treks <info@example.com>");
    expect(mailer.ADMIN_EMAIL).toBe("team@example.com");

    mailer = await loadMailer({ ...SMTP_ENV, SMTP_FROM: "", ADMIN_EMAIL: "" });
    expect(mailer.EMAIL_FROM).toContain("<bookings@example.com>");
    expect(mailer.ADMIN_EMAIL).toBe("bookings@example.com");
  });

  it("passes reply threading headers as nodemailer options", async () => {
    const mailer = await loadMailer();
    const result = await mailer.sendEmail({
      to: "guest@example.com",
      subject: "Re: Your trek",
      html: "<p>Thanks</p>",
      replyTo: "team@example.com",
      headers: {
        "Message-ID": "<crm-1@example.com>",
        "In-Reply-To": "<parent@example.com>",
        References: "<parent@example.com>",
        "X-Custom": "1",
      },
    });

    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "Mardi Treks <info@example.com>",
        to: "guest@example.com",
        replyTo: "team@example.com",
        messageId: "<crm-1@example.com>",
        inReplyTo: "<parent@example.com>",
        references: "<parent@example.com>",
        headers: { "X-Custom": "1" },
      })
    );
    expect(result).toEqual({ id: "<generated@example.com>" });
  });

  it("puts new Message-IDs on the sender's domain", async () => {
    const mailer = await loadMailer();
    expect(mailer.newMessageId("crm")).toMatch(/^<crm-\d+-[a-z0-9]+@example\.com>$/);
  });

  it("checks the connection by logging in without sending", async () => {
    const mailer = await loadMailer();
    await expect(mailer.verifySmtpConnection()).resolves.toEqual({
      provider: "smtp",
      from: "Mardi Treks <info@example.com>",
    });
    expect(verify).toHaveBeenCalledOnce();
    expect(sendMail).not.toHaveBeenCalled();
  });
});
