import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductionTask } from './entities/production-task.entity';
import { Order } from '../orders/entities/order.entity';
import { User } from '../database/entities/user.entity';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { TaskStatus, OrderStatus, UserRole } from '@labo/shared';
import { UpdateTaskDto } from './dto/update-task.dto';
import { AssignTaskDto } from './dto/assign-task.dto';

@Injectable()
export class ProductionService {
  constructor(
    @InjectRepository(ProductionTask) private taskRepo: Repository<ProductionTask>,
    @InjectRepository(Order) private orderRepo: Repository<Order>,
    @InjectRepository(User) private userRepo: Repository<User>,
    private notificationsGateway: NotificationsGateway,
  ) {}

  findByOrder(orderId: string) {
    return this.taskRepo.find({
      where: { order_id: orderId },
      relations: ['assigned_to'],
      order: { step_order: 'ASC' },
    });
  }

  async findMyTasks(userId: string) {
    return this.taskRepo.find({
      where: { assigned_to_id: userId },
      relations: ['order', 'order.customer'],
      order: { order: { deadline: 'ASC' } },
    });
  }

  async assignTask(taskId: string, dto: AssignTaskDto) {
    const task = await this.taskRepo.findOne({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Không tìm thấy task');
    task.assigned_to_id = dto.user_id;
    const saved = await this.taskRepo.save(task);

    this.notificationsGateway.emitOrderUpdate(task.order_id, {
      event: 'task_assigned',
      taskId,
      assigned_to_id: dto.user_id,
    });
    return saved;
  }

  async updateTaskStatus(taskId: string, dto: UpdateTaskDto, userId: string) {
    const task = await this.taskRepo.findOne({
      where: { id: taskId },
      relations: ['order'],
    });
    if (!task) throw new NotFoundException('Không tìm thấy task');

    // Enforce sequential order: previous task must be DONE
    if (task.step_order > 1 && dto.status === TaskStatus.IN_PROGRESS) {
      const prevTask = await this.taskRepo.findOne({
        where: { order_id: task.order_id, step_order: task.step_order - 1 },
      });
      if (prevTask && prevTask.status !== TaskStatus.DONE) {
        throw new BadRequestException('Bước trước chưa hoàn thành');
      }
    }

    Object.assign(task, dto);
    if (dto.status === TaskStatus.IN_PROGRESS && !task.started_at) {
      task.started_at = new Date();
    }
    if (dto.status === TaskStatus.DONE) {
      task.completed_at = new Date();
      await this.checkAndUpdateOrderStatus(task.order_id);
    }

    const saved = await this.taskRepo.save(task);
    this.notificationsGateway.emitOrderUpdate(task.order_id, {
      event: 'task_updated',
      taskId,
      status: saved.status,
    });
    return saved;
  }

  // Luồng hoàn trả QC: Khi QC không đạt, ghi nhận lỗi và mở lại bước làm lại
  async qcReject(taskId: string, reason: string, returnToStepOrder?: number) {
    const currentTask = await this.taskRepo.findOne({ where: { id: taskId } });
    if (!currentTask) throw new NotFoundException('Không tìm thấy công đoạn');

    currentTask.qc_passed = false;
    currentTask.qc_note = `LỖI QC: ${reason}`;
    currentTask.status = TaskStatus.BLOCKED;
    await this.taskRepo.save(currentTask);

    // Mở lại bước cần làm lại (hoặc chính bước trước đó)
    const targetStep = returnToStepOrder || Math.max(1, currentTask.step_order - 1);
    const prevTask = await this.taskRepo.findOne({
      where: { order_id: currentTask.order_id, step_order: targetStep },
    });
    if (prevTask) {
      prevTask.status = TaskStatus.IN_PROGRESS;
      prevTask.qc_note = `Cần làm lại do lỗi tại ${currentTask.step_name}: ${reason}`;
      await this.taskRepo.save(prevTask);
    }

    this.notificationsGateway.emitOrderUpdate(currentTask.order_id, {
      event: 'qc_rejected',
      currentTaskId: taskId,
      reworkStepOrder: targetStep,
      reason,
    });

    return { success: true, message: 'Đã hoàn trả công đoạn để xử lý lại', currentTask, reworkedTask: prevTask };
  }

  // Gợi ý kỹ thuật viên phù hợp dựa theo tên công đoạn và chuyên môn
  async recommendTechnicians(stepName: string) {
    const technicians = await this.userRepo.find({
      where: { role: UserRole.TECHNICIAN, is_active: true },
      relations: ['tasks'],
    });

    return technicians.map((tech) => {
      // Đếm số task đang thực hiện (workload)
      const activeTasks = tech.tasks?.filter((t) => t.status === TaskStatus.IN_PROGRESS).length || 0;
      const isSpecialist = tech.specializations?.some((s) => stepName.toLowerCase().includes(s.toLowerCase()));
      return {
        id: tech.id,
        full_name: tech.full_name,
        specializations: tech.specializations,
        active_tasks_count: activeTasks,
        recommended: isSpecialist && activeTasks < 5,
      };
    }).sort((a, b) => (b.recommended ? 1 : 0) - (a.recommended ? 1 : 0) || a.active_tasks_count - b.active_tasks_count);
  }

  private async checkAndUpdateOrderStatus(orderId: string) {
    const tasks = await this.taskRepo.find({ where: { order_id: orderId } });
    const allDone = tasks.every((t) => t.status === TaskStatus.DONE);
    if (allDone) {
      await this.orderRepo.update(orderId, { status: OrderStatus.DONE });
    } else {
      const anyInProgress = tasks.some((t) => t.status === TaskStatus.IN_PROGRESS);
      if (anyInProgress) {
        await this.orderRepo.update(orderId, { status: OrderStatus.IN_PROGRESS });
      }
    }
  }
}
