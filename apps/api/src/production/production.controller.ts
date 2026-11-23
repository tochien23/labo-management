import { Controller, Get, Patch, Post, Param, Body, UseGuards, Request, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@labo/shared';
import { ProductionService } from './production.service';
import { UpdateTaskDto } from './dto/update-task.dto';
import { AssignTaskDto } from './dto/assign-task.dto';

@ApiTags('Production')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('production')
export class ProductionController {
  constructor(private service: ProductionService) {}

  @ApiOperation({ summary: 'Lấy các công đoạn của đơn hàng' })
  @Get('orders/:orderId/tasks')
  findByOrder(@Param('orderId') orderId: string) {
    return this.service.findByOrder(orderId);
  }

  @ApiOperation({ summary: 'Công việc được giao cho KTV hiện tại' })
  @Get('my-tasks')
  findMyTasks(@Request() req) {
    return this.service.findMyTasks(req.user.id);
  }

  @ApiOperation({ summary: 'Gợi ý KTV phù hợp theo chuyên môn' })
  @Get('recommend-technicians')
  recommendTechnicians(@Query('stepName') stepName: string) {
    return this.service.recommendTechnicians(stepName || '');
  }

  @ApiOperation({ summary: 'Phân công KTV cho công đoạn' })
  @Roles(UserRole.MANAGER)
  @Patch('tasks/:id/assign')
  assignTask(@Param('id') id: string, @Body() dto: AssignTaskDto) {
    return this.service.assignTask(id, dto);
  }

  @ApiOperation({ summary: 'Cập nhật trạng thái công đoạn' })
  @Patch('tasks/:id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateTaskDto, @Request() req) {
    return this.service.updateTaskStatus(id, dto, req.user.id);
  }

  @ApiOperation({ summary: 'Từ chối QC và hoàn trả công đoạn làm lại' })
  @Post('tasks/:id/qc-reject')
  qcReject(
    @Param('id') id: string,
    @Body() body: { reason: string; returnToStepOrder?: number },
  ) {
    return this.service.qcReject(id, body.reason, body.returnToStepOrder);
  }
}
