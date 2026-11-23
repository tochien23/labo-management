import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

export interface WebhookPayload {
  event: 'order.created' | 'order.status_updated' | 'order.completed' | 'stock.low_alert';
  timestamp: string;
  data: Record<string, any>;
}

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);

  constructor(private configService: ConfigService) {}

  // Tạo chữ ký HMAC-SHA256 để hệ thống bên ngoài (CRM / Kế toán) xác thực nguồn gửi
  generateSignature(payload: string, secret: string): string {
    return crypto.createHmac('sha256', secret).update(payload).digest('hex');
  }

  // Bắn webhook sự kiện ra hệ thống bên ngoài
  async sendWebhook(payload: WebhookPayload, targetUrl?: string): Promise<{ success: boolean; signature: string }> {
    const url = targetUrl || this.configService.get<string>('WEBHOOK_TARGET_URL');
    const secret = this.configService.get<string>('WEBHOOK_SECRET', 'labo-webhook-secret-key');
    const bodyStr = JSON.stringify(payload);
    const signature = this.generateSignature(bodyStr, secret);

    this.logger.log(`[Webhook Outbound] Event: ${payload.event} -> ${url || 'No URL configured'}`);

    if (!url) {
      // Mock mode / Dev mode
      return { success: true, signature };
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Labo-Signature': signature,
          'X-Labo-Event': payload.event,
        },
        body: bodyStr,
      });
      return { success: response.ok, signature };
    } catch (error) {
      this.logger.error(`[Webhook Error] Failed to send webhook: ${(error as Error).message}`);
      return { success: false, signature };
    }
  }
}

