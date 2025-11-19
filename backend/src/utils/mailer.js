const nodemailer = require('nodemailer');

let transporterPromise = null;

async function getTransporter() {
  // If explicit SMTP credentials provided, use them.
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    return transporter;
  }

  // Otherwise, create an Ethereal test account for local development (previewable URL)
  if (!transporterPromise) {
    transporterPromise = (async () => {
      const testAccount = await nodemailer.createTestAccount();
      const t = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: { user: testAccount.user, pass: testAccount.pass },
      });
      console.warn('Using Ethereal test SMTP account for outgoing email. Preview URLs will be logged.');
      return { transporter: t, testAccount };
    })();
  }

  return transporterPromise;
}

async function sendCopyEmail(to, subject, html, text) {
  if (!to) throw new Error('No recipient provided');

  const from = process.env.FROM_EMAIL || process.env.SMTP_USER || 'no-reply@example.com';

  const result = await getTransporter();

  // If result is the simple transporter (when SMTP creds present) it will be a transporter object.
  let transporter;
  let testAccount = null;
  if (result && result.transporter) {
    transporter = result.transporter;
    testAccount = result.testAccount;
  } else {
    transporter = result;
  }

  const msg = {
    from,
    to,
    subject,
    text: text || '',
    html: html || '',
  };

  const info = await transporter.sendMail(msg);

  // If using Ethereal, log preview URL for developer to inspect
  try {
    if (nodemailer.getTestMessageUrl && info) {
      const preview = nodemailer.getTestMessageUrl(info);
      if (preview) console.warn('Preview email at:', preview);
    }
  } catch (e) {
    // ignore
  }

  return info;
}

module.exports = { sendCopyEmail };
