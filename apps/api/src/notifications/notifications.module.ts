import { Module } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';
import { WebhookService } from './webhook.service';

@Module({
  providers: [NotificationsGateway, WebhookService],
  exports: [NotificationsGateway, WebhookService],
})
export class NotificationsModule {}
