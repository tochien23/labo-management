import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@ApiTags('Customers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('customers')
export class CustomersController {
  constructor(private service: CustomersService) {}

  @ApiOperation({ summary: 'Danh sách phòng khám / khách hàng' })
  @Get() findAll() { return this.service.findAll(); }

  @ApiOperation({ summary: 'Chi tiết khách hàng' })
  @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }

  @ApiOperation({ summary: 'Tạo mới khách hàng' })
  @Post() create(@Body() dto: CreateCustomerDto) { return this.service.create(dto); }

  @ApiOperation({ summary: 'Import hàng loạt khách hàng từ nội dung CSV' })
  @Post('import-csv')
  importCsv(@Body() body: { csv: string }) {
    return this.service.importFromCsv(body.csv);
  }

  @ApiOperation({ summary: 'Cập nhật thông tin khách hàng' })
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateCustomerDto) {
    return this.service.update(id, dto);
  }

  @ApiOperation({ summary: 'Xóa phòng khám' })
  @Delete(':id') remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
