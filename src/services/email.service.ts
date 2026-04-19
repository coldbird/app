import { Resend } from "resend";
import { AUTH_ROUTES } from "@/lib/constants";
import { BANK_DETAILS, COMPANY } from "@/lib/constants";
import type { BillingPaymentDetailsEmailData } from "@/types/billing.types";

const resend = new Resend(process.env.AUTH_RESEND_KEY);
/* v8 ignore next 2 -- env vars always set at runtime */
const fromEmail = process.env.RESEND_FROM_EMAIL ?? "";
const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";

// ─── Email Result Type ──────────────────────────────────────────────────────

interface EmailResult {
  readonly success: boolean;
  readonly error?: string;
}

interface SendEmailOptions {
  readonly to: string;
  readonly subject: string;
  readonly html: string;
  readonly errorMessage: string;
  readonly replyTo?: string;
}

// ─── Template Builder (SRP: one place for all HTML layout) ──────────────────

function buildEmailHtml(options: {
  heading: string;
  body: string;
  ctaText: string;
  ctaUrl: string;
  footnote: string;
}): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>${options.heading}</h2>
      <p>${options.body}</p>
      <a href="${options.ctaUrl}"
         style="display: inline-block; padding: 12px 24px; background-color: #0f172a; color: #ffffff; text-decoration: none; border-radius: 6px; margin: 16px 0;">
        ${options.ctaText}
      </a>
      <p style="color: #6b7280; font-size: 14px;">
        ${options.footnote}
      </p>
    </div>
  `;
}

// ─── Send Helper (DRY: single try/catch wrapper) ────────────────────────────

async function sendEmail(
  options: SendEmailOptions,
): Promise<EmailResult> {
  try {
    await resend.emails.send({
      from: fromEmail,
      to: options.to,
      subject: options.subject,
      html: options.html,
      ...(options.replyTo ? { replyTo: options.replyTo } : {}),
    });
    return { success: true };
  } catch {
    return { success: false, error: options.errorMessage };
  }
}

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

function formatDiscount(listedPrice: number, discountedPrice: number): string {
  if (listedPrice <= 0 || discountedPrice >= listedPrice) return "No discount";
  const percent = Math.round(((listedPrice - discountedPrice) / listedPrice) * 100);
  return `${percent}% off`;
}

function hasDiscountedPricing(data: BillingPaymentDetailsEmailData): boolean {
  return data.providers.some((provider) => provider.discountedPrice !== null);
}

function buildSection(title: string, content: string): string {
  return `
    <div style="margin: 20px 0; padding: 16px; border: 1px solid #e5e7eb; border-radius: 10px; background: #ffffff;">
      <h3 style="margin: 0 0 12px; font-size: 15px; color: #111827;">${title}</h3>
      ${content}
    </div>
  `;
}

function buildProviderPricingRows(data: BillingPaymentDetailsEmailData): string {
  const showDiscountedPricing = hasDiscountedPricing(data);

  return data.providers
    .map(
      (provider) => `
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${provider.provider}</td>
          <td style="padding: 10px; border-bottom: 1px solid #e5e7eb; text-align: right;">${formatCurrency(provider.listedPrice, data.currency)}</td>
          ${showDiscountedPricing ? `<td style="padding: 10px; border-bottom: 1px solid #e5e7eb; text-align: right;">${provider.discountedPrice === null ? "-" : formatCurrency(provider.discountedPrice, data.currency)}</td>` : ""}
          <td style="padding: 10px; border-bottom: 1px solid #e5e7eb; text-align: right;">${provider.discountedPrice === null ? "-" : formatDiscount(provider.listedPrice, provider.discountedPrice)}</td>
        </tr>
      `,
    )
    .join("");
}

function buildBillingPaymentDetailsHtml(data: BillingPaymentDetailsEmailData): string {
  const showDiscountedPricing = hasDiscountedPricing(data);
  const taxSection = data.tax.shouldApply && data.tax.label
    ? buildSection(
        "Tax details",
        `<p style="margin: 0; color: #374151; font-size: 14px;">${data.tax.label} applies because the billing country is India.</p>`,
      )
    : "";

  const vaText = data.virtualAssistant.enabled
    ? `
        <p style="margin: 0 0 8px; color: #374151; font-size: 14px;">${data.virtualAssistant.count} VA(s) at ${formatCurrency(data.virtualAssistant.rate, data.currency)} per ${data.virtualAssistant.rateType.toLowerCase()}.</p>
        <p style="margin: 0; color: #111827; font-size: 14px; font-weight: 600;">Monthly cost: ${formatCurrency(data.virtualAssistant.monthlyCost, data.currency)}</p>
      `
    : `<p style="margin: 0; color: #374151; font-size: 14px;">Virtual assistant billing is not enabled.</p>`;

  const placementText = data.placementTesting.enabled
    ? `
        <p style="margin: 0 0 8px; color: #374151; font-size: 14px;">${data.placementTesting.mailboxCount} mailbox(es) at ${formatCurrency(data.placementTesting.ratePerMailbox, data.currency)} per mailbox per month.</p>
        <p style="margin: 0; color: #111827; font-size: 14px; font-weight: 600;">Monthly cost: ${formatCurrency(data.placementTesting.monthlyCost, data.currency)}</p>
      `
    : `<p style="margin: 0; color: #374151; font-size: 14px;">Placement testing billing is not enabled.</p>`;

  return `
    <div style="font-family: Arial, sans-serif; max-width: 760px; margin: 0 auto; background: #f8fafc; padding: 24px; color: #111827;">
      <div style="margin-bottom: 24px;">
        <h2 style="margin: 0 0 8px; font-size: 24px;">Payment Details</h2>
        <p style="margin: 0; color: #4b5563; font-size: 14px;">Please find your current billing details and our bank information below.</p>
      </div>

      ${buildSection(
        "Our details",
        `
          <p style="margin: 0 0 6px; font-size: 14px;"><strong>${COMPANY.name}</strong></p>
          <p style="margin: 0 0 6px; font-size: 14px; color: #374151;">${COMPANY.address}</p>
          <p style="margin: 0; font-size: 14px; color: #374151;">Email: ${COMPANY.email}</p>
        `,
      )}

      ${buildSection(
        "Your details",
        `
          <p style="margin: 0 0 6px; font-size: 14px;"><strong>${data.customerName}</strong></p>
          <p style="margin: 0 0 6px; font-size: 14px; color: #374151;">${data.customerAddress}</p>
          <p style="margin: 0; font-size: 14px; color: #374151;">Email: ${data.customerEmail}</p>
        `,
      )}

      ${buildSection(
        "Billing cycle",
        `<p style="margin: 0; color: #374151; font-size: 14px;">Your billing cycle runs monthly on day <strong>${data.billingCycleDay}</strong>.</p>`,
      )}

      ${taxSection}

      ${buildSection(
        "Provider pricing",
        `
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <thead>
              <tr style="background: #f3f4f6;">
                <th style="padding: 10px; text-align: left; border-bottom: 1px solid #d1d5db;">Provider</th>
                <th style="padding: 10px; text-align: right; border-bottom: 1px solid #d1d5db;">Listed pricing</th>
                ${showDiscountedPricing ? '<th style="padding: 10px; text-align: right; border-bottom: 1px solid #d1d5db;">Discounted pricing</th>' : ""}
                <th style="padding: 10px; text-align: right; border-bottom: 1px solid #d1d5db;">Discount</th>
              </tr>
            </thead>
            <tbody>
              ${buildProviderPricingRows(data)}
            </tbody>
          </table>
        `,
      )}

      ${buildSection("Virtual assistant", vaText)}

      ${buildSection("Placement testing", placementText)}

      ${buildSection(
        "Bank details",
        `
          <p style="margin: 0 0 10px; font-size: 14px; color: #374151;">Please add these bank details to your online banking beneficiary list because invoices are going to be manual. We do this because online internet payment charges apply.</p>
          <p style="margin: 0 0 6px; font-size: 14px;"><strong>Account name:</strong> ${BANK_DETAILS.accountName}</p>
          <p style="margin: 0 0 6px; font-size: 14px;"><strong>Bank:</strong> ${BANK_DETAILS.bankName}</p>
          <p style="margin: 0 0 6px; font-size: 14px;"><strong>Branch:</strong> ${BANK_DETAILS.branchName}</p>
          <p style="margin: 0 0 6px; font-size: 14px;"><strong>Account number:</strong> ${BANK_DETAILS.accountNumber}</p>
          <p style="margin: 0 0 6px; font-size: 14px;"><strong>IFSC:</strong> ${BANK_DETAILS.ifscCode}</p>
          <p style="margin: 0; font-size: 14px;"><strong>SWIFT:</strong> ${BANK_DETAILS.swiftCode}</p>
        `,
      )}

      ${buildSection(
        "Confirmation and support",
        `
          <p style="margin: 0 0 8px; font-size: 14px; color: #374151;">Please reply to <strong>soni+coldbirds@elitale.com</strong> with <strong>confirm</strong> once these payment details are accepted.</p>
          <p style="margin: 0 0 8px; font-size: 14px; color: #374151;">If you have any inquiry or need any detail changed, reply here or reach out on WhatsApp and the team will clarify the payment details.</p>
          <p style="margin: 0; font-size: 14px; color: #374151;">If adding the bank beneficiary is a problem, please reach out to the team and we can send you a payment link instead. Additional charges will apply for payment-link processing.</p>
        `,
      )}
    </div>
  `;
}

// ─── Public API ─────────────────────────────────────────────────────────────

export async function sendVerificationEmail(
  email: string,
  token: string,
): Promise<EmailResult> {
  const verifyLink = `${appUrl}${AUTH_ROUTES.VERIFY_EMAIL}?token=${token}`;

  return sendEmail(
    {
      to: email,
      subject: "Verify your email address",
      html: buildEmailHtml({
      heading: "Verify your email",
      body: "Thank you for signing up! Please click the link below to verify your email address:",
      ctaText: "Verify Email",
      ctaUrl: verifyLink,
      footnote:
        "This link will expire in 1 hour. If you didn't create an account, you can safely ignore this email.",
      }),
      errorMessage: "Failed to send verification email.",
    },
  );
}

export async function sendWelcomeEmail(
  email: string,
  name: string | null,
): Promise<EmailResult> {
  const loginLink = `${appUrl}${AUTH_ROUTES.LOGIN}`;
  const displayName = name || "there";

  return sendEmail(
    {
      to: email,
      subject: "Welcome to coldBirds! 🐦",
      html: buildEmailHtml({
      heading: `Welcome aboard, ${displayName}!`,
      body: "Your email has been verified and your account is all set. We're excited to have you.",
      ctaText: "Go to coldBirds",
      ctaUrl: loginLink,
      footnote:
        "If you have any questions, just reply to this email. We're happy to help!",
      }),
      errorMessage: "Failed to send welcome email.",
    },
  );
}

export async function sendPasswordResetEmail(
  email: string,
  token: string,
): Promise<EmailResult> {
  const resetLink = `${appUrl}${AUTH_ROUTES.RESET_PASSWORD}?token=${token}`;

  return sendEmail(
    {
      to: email,
      subject: "Reset your password",
      html: buildEmailHtml({
      heading: "Reset your password",
      body: "You requested a password reset. Click the link below to set a new password:",
      ctaText: "Reset Password",
      ctaUrl: resetLink,
      footnote:
        "This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.",
      }),
      errorMessage: "Failed to send password reset email.",
    },
  );
}

export async function sendPasswordResetConfirmationEmail(
  email: string,
): Promise<EmailResult> {
  const loginLink = `${appUrl}${AUTH_ROUTES.LOGIN}`;

  return sendEmail(
    {
      to: email,
      subject: "Your password has been reset",
      html: buildEmailHtml({
      heading: "Password reset successful",
      body: "Your password has been successfully changed. You can now sign in with your new password.",
      ctaText: "Sign In",
      ctaUrl: loginLink,
      footnote:
        "If you didn't make this change, please reset your password immediately or contact support.",
      }),
      errorMessage: "Failed to send password reset confirmation email.",
    },
  );
}

export async function sendDnsEditOtpEmail(
  email: string,
  code: string,
  domainName: string,
): Promise<EmailResult> {
  const dashboardLink = `${appUrl}/dashboard/domains`;

  return sendEmail(
    {
      to: email,
      subject: `DNS Edit Verification Code — ${domainName}`,
      html: buildEmailHtml({
      heading: "DNS Edit Verification Code",
      body: `You requested to edit DNS records for <strong>${domainName}</strong>.<br /><br />` +
        `<strong style="color: #dc2626;">⚠️ Warning:</strong> Editing DNS records can break email delivery, website routing, and other critical services. ` +
        `Only proceed if you understand the risks and know exactly what you are changing.<br /><br />` +
        `Your verification code is:<br />` +
        `<div style="font-size: 32px; letter-spacing: 8px; font-weight: bold; text-align: center; margin: 16px 0; padding: 16px; background: #f1f5f9; border-radius: 8px;">${code}</div>`,
      ctaText: "Go to Dashboard",
      ctaUrl: dashboardLink,
      footnote:
        "This code expires in 60 minutes. If you did not request this, you can safely ignore this email.",
      }),
      errorMessage: "Failed to send DNS edit verification email.",
    },
  );
}

export async function sendEmailChangeOtpEmail(
  newEmail: string,
  code: string,
): Promise<EmailResult> {
  const dashboardLink = `${appUrl}/dashboard/account`;

  return sendEmail(
    {
      to: newEmail,
      subject: "Your email change verification code",
      html: buildEmailHtml({
      heading: "Email Change Verification Code",
      body: `You requested to change your email address. Use the code below to confirm this change:<br /><br />` +
        `<div style="font-size: 32px; letter-spacing: 8px; font-weight: bold; text-align: center; margin: 16px 0; padding: 16px; background: #f1f5f9; border-radius: 8px;">${code}</div>`,
      ctaText: "Go to Account Settings",
      ctaUrl: dashboardLink,
      footnote:
        "This code expires in 10 minutes. If you didn't request this change, you can safely ignore this email.",
      }),
      errorMessage: "Failed to send email change verification email.",
    },
  );
}

export async function sendBillingPaymentDetailsEmail(
  email: string,
  data: BillingPaymentDetailsEmailData,
): Promise<EmailResult> {
  return sendEmail({
    to: email,
    subject: `Payment Details for ${COMPANY.name}`,
    html: buildBillingPaymentDetailsHtml(data),
    replyTo: "soni+coldbirds@elitale.com",
    errorMessage: "Failed to send billing payment details email.",
  });
}
