import nodemailer from 'nodemailer';
import handlebars from 'handlebars';
import fs from 'fs';
import path from 'path';
import { env } from '../config/env';
import { logger } from '../utils/logger';

/**
 * Booking data passed to the Handlebars template.
 */
export interface BookingEmailData {
  bookingId: string;
  paymentId: string;
  customerName: string;
  movieTitle: string;
  theatreName: string;
  screenNumber: number;
  showDate: string; // formatted e.g. "12 Jan 2025"
  showTime: string; // formatted e.g. "7:30 PM"
  seatNumbers: string[];
  totalAmount: number;
  posterUrl?: string | null;
}

const TEMPLATE_PATH = path.resolve(__dirname, '../templates/bookingConfirmation.hbs');

let cachedTemplate: handlebars.TemplateDelegate | null = null;

/**
 * Reads and compiles the Handlebars template once, then caches it.
 */
function getCompiledTemplate(): handlebars.TemplateDelegate {
  if (cachedTemplate) return cachedTemplate;

  if (!fs.existsSync(TEMPLATE_PATH)) {
    throw new Error(`Email template not found at ${TEMPLATE_PATH}`);
  }

  const source = fs.readFileSync(TEMPLATE_PATH, 'utf-8');
  cachedTemplate = handlebars.compile(source);
  return cachedTemplate;
}

/**
 * Nodemailer transporter (reusable across sends).
 */
const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465, // true for 465, false for 587
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
});

/**
 * Sends a booking confirmation email.
 * Throws on failure so the BullMQ worker can retry.
 */
export async function sendBookingConfirmationEmail(
  to: string,
  data: BookingEmailData
): Promise<void> {
  const template = getCompiledTemplate();
  const html = template(data);

  const mailOptions = {
    from: `"Movie Booking" <${env.SMTP_FROM}>`,
    to,
    subject: `🎬 Booking Confirmed — ${data.movieTitle}`,
    html,
  };

  logger.info(`[EmailService] Sending booking confirmation to ${to} for booking ${data.bookingId}`);

  const info = await transporter.sendMail(mailOptions);

  logger.info(`[EmailService] Email sent to ${to} — messageId: ${info.messageId}`);
}

export default sendBookingConfirmationEmail;
