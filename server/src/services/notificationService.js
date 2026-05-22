import nodemailer from 'nodemailer';

const sanitizePhone = (phone) => phone.replace(/\D/g, '');

export const generateWhatsAppLink = (phone, text) =>
  `https://wa.me/${sanitizePhone(phone)}?text=${encodeURIComponent(text)}`;

const getTransporter = () => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

export const sendWhatsAppMessage = async ({ phone, message }) => ({
  provider: 'whatsapp-link',
  phone: sanitizePhone(phone),
  message,
  link: generateWhatsAppLink(phone, message),
});

export const sendSMS = async ({ phone, message }) => ({
  provider: 'sms-placeholder',
  status: 'not-configured',
  phone: sanitizePhone(phone),
  message,
});

export const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = getTransporter();

  if (!to) {
    return { provider: 'email', status: 'skipped-no-recipient' };
  }

  if (!transporter) {
    return { provider: 'email', status: 'not-configured' };
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    html,
    text,
  });

  return { provider: 'email', status: 'sent' };
};
