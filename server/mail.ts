import nodemailer from "nodemailer";

// Configure your email service here
// Option 1: Gmail (requires app-specific password)
// Option 2: Other SMTP services (Mailtrap, SendGrid, etc.)

let transporter: nodemailer.Transporter | null = null;

function initializeMailer() {
  if (transporter) {
    return transporter;
  }

  // Get email configuration from environment variables
  const emailProvider = process.env.EMAIL_PROVIDER || "gmail";
  const emailFrom = process.env.EMAIL_FROM;
  const emailPassword = process.env.EMAIL_PASSWORD;
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT;

  if (!emailFrom || !emailPassword) {
    throw new Error("EMAIL_FROM and EMAIL_PASSWORD environment variables are required");
  }

  if (emailProvider === "gmail") {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: emailFrom,
        pass: emailPassword, // Use app-specific password for Gmail
      },
    });
  } else if (emailProvider === "smtp") {
    if (!smtpHost || !smtpPort) {
      throw new Error("SMTP_HOST and SMTP_PORT are required for SMTP provider");
    }
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: parseInt(smtpPort),
      secure: true,
      auth: {
        user: emailFrom,
        pass: emailPassword,
      },
    });
  } else {
    throw new Error(`Unknown email provider: ${emailProvider}`);
  }

  return transporter;
}

export async function sendOtpEmail(email: string, otp: string): Promise<void> {
  try {
    const mailer = initializeMailer();
    const emailFrom = process.env.EMAIL_FROM;

    const mailOptions = {
      from: emailFrom,
      to: email,
      subject: "Heritage Tree - Password Reset OTP",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Password Reset Request</h2>
          <p style="color: #666;">We received a request to reset your password. Use the OTP below to proceed:</p>
          <div style="background-color: #f0f0f0; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
            <p style="font-size: 32px; font-weight: bold; color: #007bff; letter-spacing: 2px; margin: 0;">
              ${otp}
            </p>
          </div>
          <p style="color: #666;">
            <strong>Important:</strong> This OTP will expire in 15 minutes. If you didn't request this, please ignore this email.
          </p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; font-size: 12px; text-align: center;">
            Heritage Tree &copy; 2026 - All rights reserved
          </p>
        </div>
      `,
      text: `Your password reset OTP is: ${otp}\n\nThis OTP will expire in 15 minutes.`,
    };

    await mailer.sendMail(mailOptions);
    console.log(`✓ OTP email sent to ${email}`);
  } catch (error) {
    console.error("Failed to send OTP email:", error);
    throw new Error("Failed to send OTP email. Please try again later.");
  }
}
