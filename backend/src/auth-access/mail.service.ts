import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly log = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  isConfigured(): boolean {
    return Boolean(this.config.get<string>('ARMS_SMTP_HOST')?.trim());
  }

  async sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
    const host = this.config.get<string>('ARMS_SMTP_HOST')?.trim();
    if (!host) {
      throw new ServiceUnavailableException(
        'Outbound email is not configured. Set ARMS_SMTP_HOST (and related SMTP variables) in .env.',
      );
    }
    const port = parseInt(
      this.config.get<string>('ARMS_SMTP_PORT') ?? '587',
      10,
    );
    const secure =
      this.config.get<string>('ARMS_SMTP_SECURE')?.trim().toLowerCase() ===
      'true';
    const user = this.config.get<string>('ARMS_SMTP_USER')?.trim() ?? '';
    const pass = this.config.get<string>('ARMS_SMTP_PASS') ?? '';
    const from =
      this.config.get<string>('ARMS_MAIL_FROM')?.trim() || 'noreply@arms.local';

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user ? { user, pass } : undefined,
    });

    const subject = 'ARMS password reset';
    const text = `Reset your ARMS password by opening this link (valid for a limited time):\n\n${resetUrl}\n`;
    const html = `<p>Reset your ARMS password using the link below (valid for a limited time).</p><p><a href="${resetUrl}">${resetUrl}</a></p>`;

    await transporter.sendMail({ from, to, subject, text, html });
    this.log.log(`Password reset email queued for ${to}`);
  }

  async sendLowStockDigest(
    to: string,
    lines: string[],
    branchLabel: string,
  ): Promise<void> {
    const host = this.config.get<string>('ARMS_SMTP_HOST')?.trim();
    if (!host) {
      throw new ServiceUnavailableException(
        'Outbound email is not configured. Set ARMS_SMTP_HOST (and related SMTP variables) in .env.',
      );
    }
    const enabled =
      this.config.get<string>('ARMS_LOW_STOCK_EMAIL_ENABLED')?.trim() === 'true';
    if (!enabled) {
      throw new ServiceUnavailableException(
        'Low-stock email is disabled. Set ARMS_LOW_STOCK_EMAIL_ENABLED=true in .env.',
      );
    }
    const port = parseInt(
      this.config.get<string>('ARMS_SMTP_PORT') ?? '587',
      10,
    );
    const secure =
      this.config.get<string>('ARMS_SMTP_SECURE')?.trim().toLowerCase() ===
      'true';
    const user = this.config.get<string>('ARMS_SMTP_USER')?.trim() ?? '';
    const pass = this.config.get<string>('ARMS_SMTP_PASS') ?? '';
    const from =
      this.config.get<string>('ARMS_MAIL_FROM')?.trim() || 'noreply@arms.local';

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user ? { user, pass } : undefined,
    });

    const subject = `ARMS low stock (${branchLabel})`;
    const text = [
      `Low stock snapshot for ${branchLabel}:`,
      '',
      ...lines,
      '',
      '— ARMS inventory',
    ].join('\n');
    const html = `<p>Low stock snapshot for <strong>${escapeHtml(
      branchLabel,
    )}</strong></p><ul>${lines
      .map((l) => `<li>${escapeHtml(l)}</li>`)
      .join('')}</ul>`;

    await transporter.sendMail({ from, to, subject, text, html });
    this.log.log(`Low stock digest sent to ${to}`);
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
