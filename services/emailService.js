import nodemailer from 'nodemailer';

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  const host = process.env.EMAIL_HOST || process.env.SMTP_HOST;
  const port = Number(process.env.EMAIL_PORT || process.env.SMTP_PORT || 587);
  const user = process.env.EMAIL_USER || process.env.SMTP_USER;
  const pass = process.env.EMAIL_PASSWORD || process.env.SMTP_PASS;

  if (host && user && pass) {
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }
  return transporter;
};

export const sendEmail = async ({ to, subject, html, text }) => {
  const client = getTransporter();
  if (!client) {
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[Email Dev Log] To: ${to} | Subject: ${subject}`);
    }
    return { delivered: false, devLogged: true };
  }
  await client.sendMail({
    from: process.env.EMAIL_FROM || 'concierge@giftora.ai',
    to,
    subject,
    text,
    html,
  });
  return { delivered: true };
};
