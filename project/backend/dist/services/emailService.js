"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendBookingConfirmationEmail = sendBookingConfirmationEmail;
const nodemailer_1 = __importDefault(require("nodemailer"));
const handlebars_1 = __importDefault(require("handlebars"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const env_1 = require("../config/env");
const logger_1 = require("../utils/logger");
const TEMPLATE_PATH = path_1.default.resolve(__dirname, '../templates/bookingConfirmation.hbs');
let cachedTemplate = null;
function getCompiledTemplate() {
    if (cachedTemplate)
        return cachedTemplate;
    if (!fs_1.default.existsSync(TEMPLATE_PATH)) {
        throw new Error(`Email template not found at ${TEMPLATE_PATH}`);
    }
    const source = fs_1.default.readFileSync(TEMPLATE_PATH, 'utf-8');
    cachedTemplate = handlebars_1.default.compile(source);
    return cachedTemplate;
}
const transporter = nodemailer_1.default.createTransport({
    host: env_1.env.SMTP_HOST,
    port: env_1.env.SMTP_PORT,
    secure: env_1.env.SMTP_PORT === 465,
    auth: {
        user: env_1.env.SMTP_USER,
        pass: env_1.env.SMTP_PASS,
    },
});
async function sendBookingConfirmationEmail(to, data) {
    const template = getCompiledTemplate();
    const html = template(data);
    const mailOptions = {
        from: `"Movie Booking" <${env_1.env.SMTP_FROM}>`,
        to,
        subject: `🎬 Booking Confirmed — ${data.movieTitle}`,
        html,
    };
    logger_1.logger.info(`[EmailService] Sending booking confirmation to ${to} for booking ${data.bookingId}`);
    const info = await transporter.sendMail(mailOptions);
    logger_1.logger.info(`[EmailService] Email sent to ${to} — messageId: ${info.messageId}`);
}
exports.default = sendBookingConfirmationEmail;
//# sourceMappingURL=emailService.js.map