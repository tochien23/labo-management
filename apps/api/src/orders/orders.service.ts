import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from './entities/order.entity';
import { ProductionTask } from '../production/entities/production-task.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { OrderStatus, METAL_TEMPLATE, NON_METAL_TEMPLATE, MIXED_TEMPLATE, OrderType } from '@labo/shared';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private orderRepo: Repository<Order>,
    @InjectRepository(ProductionTask) private taskRepo: Repository<ProductionTask>,
    private notificationsGateway: NotificationsGateway,
  ) {}

  async getNextOrderCode(): Promise<{ next_code: string }> {
    const now = new Date();
    const yyMMdd = now.toISOString().slice(2, 10).replace(/-/g, '');
    const prefix = `ORD-${yyMMdd}-`;

    const latestOrder = await this.orderRepo.createQueryBuilder('order')
      .where('order.order_code LIKE :prefix', { prefix: `${prefix}%` })
      .orderBy('order.order_code', 'DESC')
      .getOne();

    let nextSeq = 1;
    if (latestOrder && latestOrder.order_code) {
      const parts = latestOrder.order_code.split('-');
      const lastSeq = parseInt(parts[parts.length - 1], 10);
      if (!isNaN(lastSeq)) {
        nextSeq = lastSeq + 1;
      }
    }

    return { next_code: `${prefix}${String(nextSeq).padStart(3, '0')}` };
  }

  async create(dto: CreateOrderDto, managerId: string) {
    const template =
      dto.type === OrderType.MIXED
        ? MIXED_TEMPLATE
        : dto.type === OrderType.METAL
        ? METAL_TEMPLATE
        : NON_METAL_TEMPLATE;

    const codeObj = await this.getNextOrderCode();
    const orderCode = dto.order_code?.trim() || codeObj.next_code;

    // Đảm bảo product_details cũng chứa doctor_name và patient_name để tương thích
    const productDetails = {
      ...(dto.product_details || {}),
      doctor_name: dto.doctor_name || dto.product_details?.doctor_name || '',
      patient_name: dto.patient_name || dto.product_details?.patient_name || '',
    };

    const order = this.orderRepo.create({
      ...dto,
      order_code: orderCode,
      product_details: productDetails,
      assigned_manager_id: managerId,
      production_template_snapshot: template as any,
    });
    const savedOrder = await this.orderRepo.save(order);

    const tasks = template.steps.map((step) =>
      this.taskRepo.create({
        order_id: savedOrder.id,
        step_name: step.name,
        step_order: step.order,
        requires_qc: step.qc,
        status: 'PENDING' as any,
      }),
    );
    await this.taskRepo.save(tasks);
    this.notificationsGateway.emitDashboardUpdate({ event: 'order_created', orderId: savedOrder.id });
    return this.findOne(savedOrder.id);
  }

  findAll(filters?: { status?: OrderStatus }) {
    const qb = this.orderRepo.createQueryBuilder('order')
      .leftJoinAndSelect('order.customer', 'customer')
      .leftJoinAndSelect('order.assigned_manager', 'manager')
      .leftJoinAndSelect('order.tasks', 'tasks')
      .leftJoinAndSelect('tasks.assigned_to', 'assigned_to')
      .orderBy('order.created_at', 'DESC');
    if (filters?.status) qb.where('order.status = :status', { status: filters.status });
    return qb.getMany();
  }

  async findOne(id: string) {
    const order = await this.orderRepo.findOne({
      where: { id },
      relations: ['customer', 'assigned_manager', 'tasks', 'tasks.assigned_to'],
    });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
    return order;
  }

  async update(id: string, dto: UpdateOrderDto) {
    const order = await this.findOne(id);

    if (dto.doctor_name !== undefined) order.doctor_name = dto.doctor_name;
    if (dto.patient_name !== undefined) order.patient_name = dto.patient_name;
    if (dto.deadline !== undefined) order.deadline = dto.deadline ? (new Date(dto.deadline) as any) : null;
    if (dto.customer_id !== undefined) order.customer_id = dto.customer_id;
    if (dto.type !== undefined) order.type = dto.type;
    if (dto.status !== undefined) order.status = dto.status;
    if (dto.notes !== undefined) order.notes = dto.notes;

    if (dto.product_details || dto.doctor_name !== undefined || dto.patient_name !== undefined) {
      order.product_details = {
        ...(order.product_details || {}),
        ...(dto.product_details || {}),
        doctor_name: order.doctor_name,
        patient_name: order.patient_name,
      };
    }

    await this.orderRepo.save(order);
    const refreshed = await this.findOne(id);
    this.notificationsGateway.emitOrderUpdate(id, { event: 'order_updated', order: refreshed });
    return refreshed;
  }

  async remove(id: string) {
    const order = await this.findOne(id);
    await this.taskRepo.delete({ order_id: id });
    await this.orderRepo.remove(order);
    this.notificationsGateway.emitDashboardUpdate({ event: 'order_deleted', orderId: id });
    return { success: true, message: `Đã xóa đơn hàng ${order.order_code}` };
  }

  async cancel(id: string) {
    const order = await this.findOne(id);
    order.status = OrderStatus.CANCELLED;
    return this.orderRepo.save(order);
  }

  // Dữ liệu in phiếu giao nhận & phiếu theo dõi sản xuất (Dental Work Ticket)
  async getPrintSlip(id: string) {
    const order = await this.findOne(id);
    return {
      order_code: order.order_code,
      doctor_name: order.doctor_name || order.product_details?.doctor_name,
      patient_name: order.patient_name || order.product_details?.patient_name,
      created_at: order.created_at,
      deadline: order.deadline,
      customer: {
        name: order.customer.name,
        clinic_name: order.customer.clinic_name,
        phone: order.customer.phone,
        address: order.customer.address,
      },
      product: {
        type: order.type === OrderType.METAL
          ? 'Phục hình Kim loại'
          : order.type === OrderType.MIXED
          ? 'Hỗn hợp (Kim loại + Toàn sứ)'
          : 'Phục hình Toàn sứ / Không kim loại',
        details: order.product_details,
        total_price: order.total_price,
        notes: order.notes,
      },
      production_workflow: order.tasks?.map((t) => ({
        step_order: t.step_order,
        step_name: t.step_name,
        assigned_to: t.assigned_to?.full_name || 'Chưa giao',
        status: t.status,
        qc_required: t.requires_qc,
        qc_passed: t.qc_passed,
      })),
    };
  }
}
