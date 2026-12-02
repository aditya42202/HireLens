const nodemailer = require('nodemailer');

const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASSWORD =
  process.env.EMAIL_PASSWORD || process.env.EMAIL_PASS;
const EMAIL_PORT = Number(process.env.EMAIL_PORT) || 465;

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: EMAIL_PORT,
  secure: EMAIL_PORT === 465,

  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASSWORD,
  },

  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
});

const sendEmail = async (options) => {
  if (!EMAIL_USER || !EMAIL_PASSWORD) {
    throw new Error(
      'EMAIL_USER or EMAIL_PASSWORD is missing'
    );
  }

  try {
    const info = await transporter.sendMail({
      from: `"HireLens" <${EMAIL_USER}>`,
      to: options.email,
      subject: options.subject,
      html: options.message,
    });

    console.log(
      `Email sent successfully to ${options.email}`
    );

    console.log(`Message ID: ${info.messageId}`);

    return true;
  } catch (error) {
    console.error(
      'Email sending failed:',
      error.message || error
    );

    throw error;
  }
};

const verifyEmailConfig = async () => {
  try {
    await transporter.verify();

    console.log(
      'SMTP connection verified successfully'
    );

    return true;
  } catch (error) {
    console.error(
      'SMTP connection failed:',
      error.message || error
    );

    return false;
  }
};

module.exports = {
  sendEmail,
  verifyEmailConfig,
};