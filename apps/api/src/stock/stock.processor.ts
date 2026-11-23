import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Material } from './entities/material.entity';
import { NotificationsGateway } from '../notifications/notifications.gateway';

@Processor('stock-alerts')
export class StockProcessor {
  constructor(
    @InjectRepository(Material) private materialRepo: Repository<Material>,
    private notificationsGateway: NotificationsGateway,
  ) {}

  @Process('check-threshold')
  async handleCheckThreshold(job: Job<{ materialId: string }>) {
    const material = await this.materialRepo.findOne({ where: { id: job.data.materialId } });
    if (!material) return;

    if (Number(material.quantity) <= Number(material.min_threshold)) {
      this.notificationsGateway.emitStockAlert({
        type: 'LOW_STOCK',
        material: { id: material.id, name: material.name, quantity: material.quantity, unit: material.unit, min_threshold: material.min_threshold },
        message: `Cảnh báo: ${material.name} còn ${material.quantity} ${material.unit} (ngưỡng tối thiểu: ${material.min_threshold})`,
        timestamp: new Date(),
      });
    }
  }
}
