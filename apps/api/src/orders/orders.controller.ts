import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards, Request, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiQuery, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole, OrderStatus } from '@labo/shared';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders')
export class OrdersController {
  constructor(private service: OrdersService) {}

  @ApiOperation({ summary: 'Lấy danh sách đơn hàng' })
  @Get()
  @ApiQuery({ name: 'status', enum: OrderStatus, required: false })
  findAll(@Query('status') status?: OrderStatus) {
    return this.service.findAll({ status });
  }

  @ApiOperation({ summary: 'Lấy mã đơn hàng tiếp theo dự kiến' })
  @Get('next-code')
  getNextCode() {
    return this.service.getNextOrderCode();
  }

  @ApiOperation({ summary: 'Chi tiết đơn hàng' })
  @Get(':id')
  findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @ApiOperation({ summary: 'Dữ liệu in phiếu theo dõi labo / giao nhận' })
  @Get(':id/print')
  getPrintSlip(@Param('id') id: string) {
    return this.service.getPrintSlip(id);
  }

  @ApiOperation({ summary: 'Tạo đơn hàng mới' })
  @Roles(UserRole.MANAGER, UserRole.RECEPTIONIST)
  @Post()
  create(@Body() dto: CreateOrderDto, @Request() req) {
    return this.service.create(dto, req.user.id);
  }

  @ApiOperation({ summary: 'Cập nhật đơn hàng' })
  @Roles(UserRole.MANAGER, UserRole.RECEPTIONIST)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateOrderDto) {
    return this.service.update(id, dto);
  }

  @ApiOperation({ summary: 'Xóa đơn hàng' })
  @Roles(UserRole.MANAGER, UserRole.RECEPTIONIST)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
