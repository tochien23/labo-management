import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { Material } from './entities/material.entity';
import { StockTransaction } from './entities/stock-transaction.entity';
import { CreateMaterialDto } from './dto/create-material.dto';
import { StockTransactionDto } from './dto/stock-transaction.dto';
import { StockTransactionType, OrderType, METAL_BOM, NON_METAL_BOM } from '@labo/shared';

@Injectable()
export class StockService {
  constructor(
    @InjectRepository(Material) private materialRepo: Repository<Material>,
    @InjectRepository(StockTransaction) private txRepo: Repository<StockTransaction>,
    @InjectQueue('stock-alerts') private stockAlertQueue: Queue,
  ) {}

  findAllMaterials() {
    return this.materialRepo.find({ where: { is_active: true }, order: { name: 'ASC' } });
  }

  async findOneMaterial(id: string) {
    const m = await this.materialRepo.findOne({ where: { id } });
    if (!m) throw new NotFoundException('Không tìm thấy vật liệu');
    return m;
  }

  createMaterial(dto: CreateMaterialDto) {
    return this.materialRepo.save(this.materialRepo.create(dto));
  }

  async createTransaction(dto: StockTransactionDto, userId: string) {
    const material = await this.findOneMaterial(dto.material_id);
    const qtyBefore = Number(material.quantity);
    let qtyAfter: number;

    if (dto.type === StockTransactionType.IN) {
      qtyAfter = qtyBefore + Number(dto.quantity);
    } else if (dto.type === StockTransactionType.OUT) {
      if (qtyBefore < Number(dto.quantity)) {
        throw new BadRequestException(
          `Số lượng tồn kho không đủ (Hiện còn: ${qtyBefore} ${material.unit}, yêu cầu: ${dto.quantity} ${material.unit})`,
        );
      }
      qtyAfter = qtyBefore - Number(dto.quantity);
    } else {
      qtyAfter = Number(dto.quantity);
    }

    material.quantity = Number(qtyAfter.toFixed(3));
    await this.materialRepo.save(material);

    const tx = this.txRepo.create({
      ...dto,
      created_by_id: userId,
      quantity_before: qtyBefore,
      quantity_after: material.quantity,
    });
    const saved = await this.txRepo.save(tx);

    try {
      await this.stockAlertQueue.add('check-threshold', { materialId: material.id });
    } catch (e) {
      console.warn('BullMQ stock-alerts check warning:', (e as Error).message);
    }

    return saved;
  }

  // Tự động xuất kho theo định mức nguyên vật liệu (BOM) khi sản xuất đơn hàng
  async deductMaterialsForOrder(orderCode: string, orderType: OrderType, unitsCount: number, userId: string) {
    const bom = orderType === OrderType.METAL ? METAL_BOM : NON_METAL_BOM;
    const count = Math.max(1, unitsCount || 1);
    const results: any[] = [];

    for (const item of bom) {
      const material = await this.materialRepo.findOne({ where: { sku: item.sku, is_active: true } });
      if (!material) continue;

      const qtyNeeded = Number((item.standard_qty_per_unit * count).toFixed(3));
      const qtyBefore = Number(material.quantity);
      const qtyAfter = Math.max(0, Number((qtyBefore - qtyNeeded).toFixed(3)));

      material.quantity = qtyAfter;
      await this.materialRepo.save(material);

      const tx = this.txRepo.create({
        material_id: material.id,
        created_by_id: userId,
        type: StockTransactionType.OUT,
        quantity: qtyNeeded,
        reference: orderCode,
        note: `Xuất tự động theo định mức đơn ${orderCode} (${count} răng)`,
        quantity_before: qtyBefore,
        quantity_after: qtyAfter,
      });
      const savedTx = await this.txRepo.save(tx);
      results.push(savedTx);

      try {
        await this.stockAlertQueue.add('check-threshold', { materialId: material.id });
      } catch (e) {}
    }

    return { success: true, deducted_items: results };
  }

  async getTransactionHistory(materialId: string) {
    return this.txRepo.find({
      where: { material_id: materialId },
      relations: ['created_by', 'material'],
      order: { created_at: 'DESC' },
      take: 100,
    });
  }

  async getAllTransactions(filters?: { type?: StockTransactionType; from?: string; to?: string }) {
    const qb = this.txRepo.createQueryBuilder('tx')
      .leftJoinAndSelect('tx.material', 'material')
      .leftJoinAndSelect('tx.created_by', 'user')
      .orderBy('tx.created_at', 'DESC');

    if (filters?.type) {
      qb.andWhere('tx.type = :type', { type: filters.type });
    }
    if (filters?.from && filters?.to) {
      qb.andWhere('tx.created_at BETWEEN :from AND :to', {
        from: new Date(filters.from),
        to: new Date(filters.to),
      });
    }

    return qb.take(200).getMany();
  }

  async getLowStockMaterials() {
    return this.materialRepo
      .createQueryBuilder('m')
      .where('m.quantity <= m.min_threshold')
      .andWhere('m.is_active = true')
      .orderBy('(m.quantity / NULLIF(m.min_threshold, 0))', 'ASC')
      .getMany();
  }
}
