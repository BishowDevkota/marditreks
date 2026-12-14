import { sendEmail, ADMIN_EMAIL } from "@/lib/mailer";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export type TravelerInfo = {
  fullName: string;
  email: string;
  phone: string;
  nationality: string;
  emergencyContact?: string | null;
  age?: number | null;
};

export type AddonInfo = {
  title: string;
  qty: number;
  pricePerUnit: number;
};

export async function sendBookingReceivedEmail({
  name,
  email,
  trekTitle,
  startDate,
  bookingId,
}: {
  name: string;
  email: string;
  trekTitle: string;
  startDate: string;
  bookingId: string;
}) {
  await sendEmail({
    to: email,
    subject: `We received your ${trekTitle} booking request`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;line-height:1.65;color:#334155;">
        <h2 style="color:#0f766e;">Your booking request has been received</h2>
        <p>Hello ${escapeHtml(name)},</p>
        <p>Thank you for choosing Mardi Treks. Your booking details have been sent to our team successfully.</p>
        <div style="margin:20px 0;padding:16px;border-radius:10px;background:#f0fdfa;">
          <strong>${escapeHtml(trekTitle)}</strong><br />
          Preferred start date: ${escapeHtml(startDate)}<br />
          Reference: ${escapeHtml(bookingId)}
        </div>
        <p>We will review the details and respond within 24 hours. Your booking is pending until our team confirms it.</p>
        <p style="margin-top:28px;">Warm regards,<br /><strong>Mardi Treks</strong></p>
      </div>
    `,
  });
}

export async function sendBookingNotification({
  customerName,
  customerEmail,
  trekTitle,
  startDate,
  travelers,
  groupSize,
  totalPrice,
  amountPaid = 0,
  addons,
  specialRequests,
}: {
  customerName: string;
  customerEmail: string;
  trekTitle: string;
  startDate: string;
  travelers: TravelerInfo[];
  groupSize: number;
  totalPrice: number;
  /** Paid so far. A newly submitted booking is always 0. */
  amountPaid?: number;
  addons?: AddonInfo[];
  specialRequests?: string | null;
}) {
  const balanceDue = Math.max(0, totalPrice - amountPaid);
  const addonsRows = addons && addons.length > 0
    ? addons.map((a) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee;">${escapeHtml(a.title)} &times; ${a.qty}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right;">+$${(a.qty * a.pricePerUnit).toLocaleString()}</td></tr>`).join("")
    : "";

  const travelerRows = travelers.map((t, i) => `
    <tr><td style="padding:8px;border-bottom:1px solid #eee;font-weight:600;color:#1e293b;" colspan="2">Traveler ${i + 1}</td></tr>
    <tr><td style="padding:4px 8px;color:#64748b;width:120px;">Name</td><td style="padding:4px 8px;">${escapeHtml(t.fullName)}</td></tr>
    <tr><td style="padding:4px 8px;color:#64748b;">Email</td><td style="padding:4px 8px;">${escapeHtml(t.email)}</td></tr>
    <tr><td style="padding:4px 8px;color:#64748b;">Phone</td><td style="padding:4px 8px;">${escapeHtml(t.phone)}</td></tr>
    <tr><td style="padding:4px 8px;color:#64748b;">Nationality</td><td style="padding:4px 8px;">${escapeHtml(t.nationality)}</td></tr>
    <tr><td style="padding:4px 8px;color:#64748b;">Emergency Contact</td><td style="padding:4px 8px;">${t.emergencyContact ? escapeHtml(t.emergencyContact) : "N/A"}</td></tr>
    <tr><td style="padding:4px 8px;color:#64748b;">Age</td><td style="padding:4px 8px;">${t.age ?? "N/A"}</td></tr>
  `).join("");

  try {
    await sendEmail({
      to: ADMIN_EMAIL,
      subject: `[New Booking] ${trekTitle} - ${customerName}`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#0d9488;">New Booking Received</h2>
          <table style="width:100%;border-collapse:collapse;margin-top:12px;">
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;width:120px;">Customer</td><td style="padding:8px;">${escapeHtml(customerName)}</td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Email</td><td style="padding:8px;">${escapeHtml(customerEmail)}</td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Trek</td><td style="padding:8px;">${escapeHtml(trekTitle)}</td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Start Date</td><td style="padding:8px;">${escapeHtml(startDate)}</td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Travelers</td><td style="padding:8px;">${groupSize}</td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Total Price</td><td style="padding:8px;"><strong>$${totalPrice.toLocaleString()}</strong></td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Amount Paid</td><td style="padding:8px;">$${amountPaid.toLocaleString()}</td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Balance Due</td><td style="padding:8px;color:#b45309;"><strong>$${balanceDue.toLocaleString()}</strong></td></tr>
          </table>
          ${addonsRows ? `
          <h3 style="color:#0d9488;margin-top:20px;">Add-ons</h3>
          <table style="width:100%;border-collapse:collapse;">
            ${addonsRows}
          </table>
          ` : ""}
          ${specialRequests ? `
          <h3 style="color:#0d9488;margin-top:20px;">Special Requests</h3>
          <p style="color:#334155;background:#fef3c7;padding:12px;border-radius:8px;">${escapeHtml(specialRequests)}</p>
          ` : ""}
          <h3 style="color:#0d9488;margin-top:20px;">Traveler Details</h3>
          <table style="width:100%;border-collapse:collapse;">
            ${travelerRows}
          </table>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;" />
          <p style="font-size:12px;color:#64748b;">Sent from Mardi Treks booking system</p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Failed to send booking notification email:", error);
    throw error;
  }
}

export async function sendContactEmail({
  name,
  email,
  subject,
  message,
}: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  try {
    await sendEmail({
      replyTo: email,
      to: ADMIN_EMAIL,
      subject: `[Mardi Treks Contact] ${escapeHtml(subject)}`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#fe4100;">New Contact Form Message</h2>
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Name</td><td style="padding:8px;">${escapeHtml(name)}</td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Email</td><td style="padding:8px;">${escapeHtml(email)}</td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Subject</td><td style="padding:8px;">${escapeHtml(subject)}</td></tr>
          </table>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;" />
          <p style="color:#334155;line-height:1.6;">${escapeHtml(message)}</p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;" />
          <p style="font-size:12px;color:#64748b;">Sent from Mardi Treks contact form</p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Failed to send contact email:", error);
    throw error;
  }
}

export async function sendFixDepartureContactEmail({
  name,
  email,
  phone,
  numberOfPersons,
  trekTitle,
  startDate,
  note,
}: {
  name: string;
  email: string;
  phone: string;
  numberOfPersons: number;
  trekTitle: string;
  startDate: string;
  note?: string;
}) {
  try {
    await sendEmail({
      replyTo: email,
      to: ADMIN_EMAIL,
      subject: `[Mardi Treks Fixed Departure] ${escapeHtml(trekTitle)} - ${escapeHtml(startDate)}`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#fe4100;">New Fixed Departure Interest</h2>
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Name</td><td style="padding:8px;">${escapeHtml(name)}</td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Email</td><td style="padding:8px;">${escapeHtml(email)}</td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Phone</td><td style="padding:8px;">${escapeHtml(phone)}</td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Number of Persons</td><td style="padding:8px;">${numberOfPersons}</td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Trek</td><td style="padding:8px;">${escapeHtml(trekTitle)}</td></tr>
            <tr><td style="padding:8px;font-weight:bold;color:#46576a;">Start Date</td><td style="padding:8px;">${escapeHtml(startDate)}</td></tr>
          </table>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;" />
          <p style="color:#334155;line-height:1.6;white-space:pre-wrap;">${escapeHtml(note || "")}</p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0;" />
          <p style="font-size:12px;color:#64748b;">Sent from the Fixed Departures page</p>
        </div>
      `,
    });
  } catch (error) {
    console.error("Failed to send fix departure contact email:", error);
    throw error;
  }
}
