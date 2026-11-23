import { Controller, Get, Post, Param, Body, UseGuards, Request, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole, StockTransactionType, OrderType } from '@labo/shared';
import { StockService } from './stock.service';
import { CreateMaterialDto } from './dto/create-material.dto';
import { StockTransactionDto } from './dto/stock-transaction.dto';

@ApiTags('Stock')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('stock')
export class StockController {
  constructor(private service: StockService) {}

  @ApiOperation({ summary: 'Danh sách tồn kho nguyên vật liệu' })
  @Get('materials')
  findAllMaterials() { return this.service.findAllMaterials(); }

  @ApiOperation({ summary: 'Danh sách vật liệu dưới ngưỡng tối thiểu' })
  @Get('materials/low-stock')
  getLowStock() { return this.service.getLowStockMaterials(); }

  @ApiOperation({ summary: 'Toàn bộ nhật ký giao dịch xuất/nhập kho' })
  @Get('transactions')
  @ApiQuery({ name: 'type', enum: StockTransactionType, required: false })
  @ApiQuery({ name: 'from', required: false })
  @ApiQuery({ name: 'to', required: false })
  getAllTransactions(
    @Query('type') type?: StockTransactionType,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.service.getAllTransactions({ type, from, to });
  }

  @ApiOperation({ summary: 'Chi tiết một loại vật liệu' })
  @Get('materials/:id')
  findOne(@Param('id') id: string) { return this.service.findOneMaterial(id); }

  @ApiOperation({ summary: 'Thêm mới nguyên vật liệu vào danh mục' })
  @Roles(UserRole.MANAGER)
  @Post('materials')
  createMaterial(@Body() dto: CreateMaterialDto) { return this.service.createMaterial(dto); }

  @ApiOperation({ summary: 'Lịch sử giao dịch của một vật liệu cụ thể' })
  @Get('materials/:id/transactions')
  getHistory(@Param('id') id: string) { return this.service.getTransactionHistory(id); }

  @ApiOperation({ summary: 'Tạo giao dịch Nhập / Xuất / Kiểm kê kho' })
  @Post('transactions')
  createTransaction(@Body() dto: StockTransactionDto, @Request() req) {
    return this.service.createTransaction(dto, req.user.id);
  }

  @ApiOperation({ summary: 'Tự động trừ kho theo định mức BOM của đơn hàng' })
  @Roles(UserRole.MANAGER, UserRole.TECHNICIAN)
  @Post('deduct-for-order')
  deductForOrder(
    @Body() body: { orderCode: string; orderType: OrderType; unitsCount: number },
    @Request() req,
  ) {
    return this.service.deductMaterialsForOrder(body.orderCode, body.orderType, body.unitsCount, req.user.id);
  }
}
