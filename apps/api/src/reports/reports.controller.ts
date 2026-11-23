import { Controller, Get, Query, UseGuards, Res } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@labo/shared';
import { ReportsService } from './reports.service';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.MANAGER)
@Controller('reports')
export class ReportsController {
  constructor(private service: ReportsService) {}

  @ApiOperation({ summary: 'Báo cáo sản lượng & tỷ lệ QC' })
  @Get('orders')
  getOrderReport(@Query('from') from: string, @Query('to') to: string) {
    return this.service.getOrderReport(new Date(from), new Date(to));
  }

  @ApiOperation({ summary: 'Báo cáo năng suất kỹ thuật viên' })
  @Get('technicians')
  getTechnicianReport(@Query('from') from: string, @Query('to') to: string) {
    return this.service.getTechnicianReport(new Date(from), new Date(to));
  }

  @ApiOperation({ summary: 'Báo cáo tài chính & chi phí vật liệu (BOM)' })
  @Get('financial')
  getFinancialReport(@Query('from') from: string, @Query('to') to: string) {
    return this.service.getFinancialReport(new Date(from), new Date(to));
  }

  @ApiOperation({ summary: 'Báo cáo tổng giá trị kho vật liệu' })
  @Get('stock')
  getStockReport() {
    return this.service.getStockReport();
  }

  @ApiOperation({ summary: 'Xuất file CSV báo cáo đơn hàng (Excel UTF-8)' })
  @Get('export/orders-csv')
  async exportOrdersCsv(
    @Query('from') from: string,
    @Query('to') to: string,
    @Res() res: Response,
  ) {
    const csv = await this.service.exportOrdersCsv(new Date(from), new Date(to));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="bao-cao-don-hang-${from}-${to}.csv"`);
    res.send(csv);
  }
}
