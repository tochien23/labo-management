import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Order } from '../orders/entities/order.entity';
import { ProductionTask } from '../production/entities/production-task.entity';
import { StockTransaction } from '../stock/entities/stock-transaction.entity';
import { Material } from '../stock/entities/material.entity';
import { OrderStatus, TaskStatus, OrderType, METAL_BOM, NON_METAL_BOM } from '@labo/shared';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Order) private orderRepo: Repository<Order>,
    @InjectRepository(ProductionTask) private taskRepo: Repository<ProductionTask>,
    @InjectRepository(StockTransaction) private txRepo: Repository<StockTransaction>,
    @InjectRepository(Material) private materialRepo: Repository<Material>,
  ) {}

  async getOrderReport(from: Date, to: Date) {
    const orders = await this.orderRepo.find({
      where: { created_at: Between(from, to) },
      relations: ['customer', 'tasks'],
    });

    const total = orders.length;
    const done = orders.filter((o) => o.status === OrderStatus.DONE).length;
    const cancelled = orders.filter((o) => o.status === OrderStatus.CANCELLED).length;
    const inProgress = orders.filter((o) => o.status === OrderStatus.IN_PROGRESS).length;

    // Doanh thu từ các đơn hoàn thành
    const revenue = orders
      .filter((o) => o.status === OrderStatus.DONE)
      .reduce((sum, o) => sum + Number(o.total_price || 0), 0);

    // Tính tỷ lệ giao hàng đúng hạn (On-Time Delivery Rate)
    const completedOrders = orders.filter((o) => o.status === OrderStatus.DONE);
    const onTimeCount = completedOrders.filter((o) => {
      if (!o.deadline) return true;
      return new Date(o.updated_at) <= new Date(o.deadline);
    }).length;
    const onTimeRate = completedOrders.length ? Math.round((onTimeCount / completedOrders.length) * 100) : 100;

    // Tính tỷ lệ lỗi chất lượng (QC Rejection Rate)
    const allTasks = orders.flatMap((o) => o.tasks || []);
    const qcTasks = allTasks.filter((t) => t.requires_qc);
    const rejectedQcTasks = qcTasks.filter((t) => t.qc_passed === false);
    const qcRejectionRate = qcTasks.length ? Number(((rejectedQcTasks.length / qcTasks.length) * 100).toFixed(1)) : 0;

    return {
      total,
      done,
      cancelled,
      inProgress,
      revenue,
      onTimeRate,
      qcRejectionRate,
      qcCheckedCount: qcTasks.length,
      orders,
    };
  }

  async getTechnicianReport(from: Date, to: Date) {
    const tasks = await this.taskRepo
      .createQueryBuilder('task')
      .leftJoinAndSelect('task.assigned_to', 'user')
      .where('task.completed_at BETWEEN :from AND :to', { from, to })
      .getMany();

    const byTech: Record<string, any> = {};
    for (const task of tasks) {
      if (!task.assigned_to) continue;
      const uid = task.assigned_to.id;
      if (!byTech[uid]) {
        byTech[uid] = {
          user: task.assigned_to,
          task_count: 0,
          total_duration_minutes: 0,
        };
      }
      byTech[uid].task_count++;
      if (task.started_at && task.completed_at) {
        const duration = (new Date(task.completed_at).getTime() - new Date(task.started_at).getTime()) / 60000;
        byTech[uid].total_duration_minutes += Math.max(1, duration);
      }
    }

    return Object.values(byTech).map((t: any) => ({
      ...t,
      avg_duration_min: t.task_count ? Math.round(t.total_duration_minutes / t.task_count) : 0,
    }));
  }

  async getFinancialReport(from: Date, to: Date) {
    const orders = await this.orderRepo.find({
      where: { created_at: Between(from, to) },
      relations: ['tasks'],
    });

    const completed = orders.filter((o) => o.status === OrderStatus.DONE);
    const totalRevenue = completed.reduce((sum, o) => sum + Number(o.total_price || 0), 0);

    // Tính chi phí nguyên vật liệu ước tính theo định mức BOM
    const materials = await this.materialRepo.find({ where: { is_active: true } });
    const priceMap = new Map(materials.map((m) => [m.sku, Number(m.unit_price)]));

    let totalMaterialCost = 0;
    for (const o of completed) {
      const teethCount = o.product_details?.teeth_numbers?.length || 1;
      const bom = o.type === OrderType.METAL ? METAL_BOM : NON_METAL_BOM;
      for (const item of bom) {
        const unitPrice = priceMap.get(item.sku) || 0;
        totalMaterialCost += item.standard_qty_per_unit * teethCount * unitPrice;
      }
    }

    totalMaterialCost = Math.round(totalMaterialCost);
    const grossProfit = totalRevenue - totalMaterialCost;
    const profitMargin = totalRevenue ? Number(((grossProfit / totalRevenue) * 100).toFixed(1)) : 0;

    return {
      total_orders_completed: completed.length,
      revenue: totalRevenue,
      material_cost: totalMaterialCost,
      gross_profit: grossProfit,
      profit_margin_percent: profitMargin,
    };
  }

  async getStockReport() {
    const materials = await this.materialRepo.find({ where: { is_active: true } });
    const lowStock = materials.filter((m) => Number(m.quantity) <= Number(m.min_threshold));
    const totalValue = materials.reduce((sum, m) => sum + Number(m.quantity) * Number(m.unit_price), 0);
    return {
      total_materials: materials.length,
      low_stock_count: lowStock.length,
      total_value: Math.round(totalValue),
      low_stock: lowStock,
      materials,
    };
  }

  // Xuất file CSV báo cáo đơn hàng
  async exportOrdersCsv(from: Date, to: Date): Promise<string> {
    const { orders } = await this.getOrderReport(from, to);
    const headers = 'Mã đơn hàng,Khách hàng,Loại phục hình,Trạng thái,Số lượng răng,Tổng tiền (VNĐ),Ngày tạo\n';
    const rows = orders.map((o) => {
      const teeth = o.product_details?.teeth_numbers?.length || 1;
      const typeStr = o.type === OrderType.METAL ? 'Kim loại' : 'Toàn sứ';
      return `"${o.order_code}","${o.customer?.name || ''}","${typeStr}","${o.status}","${teeth}","${o.total_price || 0}","${new Date(o.created_at).toISOString().slice(0, 10)}"`;
    });
    return '\uFEFF' + headers + rows.join('\n'); // UTF-8 BOM for Excel support
  }
}
