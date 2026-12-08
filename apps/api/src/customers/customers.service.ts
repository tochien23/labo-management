import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from '../database/entities/customer.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomersService {
  constructor(@InjectRepository(Customer) private repo: Repository<Customer>) {}

  findAll() { return this.repo.find({ order: { name: 'ASC' } }); }

  async findOne(id: string) {
    const c = await this.repo.findOne({ where: { id } });
    if (!c) throw new NotFoundException('Không tìm thấy khách hàng');
    return c;
  }

  create(dto: CreateCustomerDto) { return this.repo.save(this.repo.create(dto)); }

  async update(id: string, dto: UpdateCustomerDto) {
    const c = await this.findOne(id);
    Object.assign(c, dto);
    return this.repo.save(c);
  }

  async remove(id: string) {
    const c = await this.repo.findOne({ where: { id }, relations: ['orders'] });
    if (!c) throw new NotFoundException('Không tìm thấy phòng khám');
    const orderCount = c.orders?.length || 0;
    if (orderCount > 0) {
      throw new BadRequestException(
        `Không thể xóa phòng khám "${c.clinic_name || c.name}" vì đang có ${orderCount} đơn hàng liên kết trong hệ thống. Vui lòng chuyển hoặc xóa các đơn hàng trước.`
      );
    }
    await this.repo.remove(c);
    return { success: true, message: `Đã xóa phòng khám "${c.clinic_name || c.name}" thành công` };
  }

  // Import danh sách khách hàng / phòng khám từ nội dung CSV
  async importFromCsv(csvContent: string): Promise<{ importedCount: number; customers: Customer[] }> {
    const lines = csvContent
      .replace(/^\uFEFF/, '') // Strip BOM
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length <= 1) return { importedCount: 0, customers: [] };

    // Header expected: Tên,Phòng khám,SĐT,Email,Địa chỉ
    const imported: Customer[] = [];
    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(',').map((p) => p.replace(/^"|"$/g, '').trim());
      if (!parts[0]) continue;

      const customerData: CreateCustomerDto = {
        name: parts[0],
        clinic_name: parts[1] || undefined,
        phone: parts[2] || undefined,
        email: parts[3] || undefined,
        address: parts[4] || undefined,
      };

      const existing = await this.repo.findOne({ where: { name: customerData.name } });
      if (!existing) {
        const saved = await this.repo.save(this.repo.create(customerData));
        imported.push(saved);
      }
    }

    return { importedCount: imported.length, customers: imported };
  }
}
