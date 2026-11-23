import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';
import { User } from './entities/user.entity';
import { Customer } from './entities/customer.entity';
import { Material } from '../stock/entities/material.entity';
import { UserRole } from '@labo/shared';

dotenv.config();

const dbType = process.env.DATABASE_TYPE || 'postgres';

const AppDataSource = new DataSource(
  dbType === 'sqlite'
    ? {
        type: 'sqlite',
        database: process.env.DATABASE_SQLITE_FILE || 'labo.sqlite',
        entities: [__dirname + '/../**/*.entity.ts'],
        synchronize: true,
      }
    : {
        type: 'postgres',
        host: process.env.DATABASE_HOST || 'localhost',
        port: Number(process.env.DATABASE_PORT) || 5432,
        username: process.env.DATABASE_USER || 'labo',
        password: process.env.DATABASE_PASSWORD || 'labo_pass',
        database: process.env.DATABASE_NAME || 'labo_db',
        entities: [__dirname + '/../**/*.entity.ts'],
        synchronize: true,
      },
);

async function seed() {
  await AppDataSource.initialize();
  console.log(`🌱 Seeding database (${dbType})...`);

  // Users
  const userRepo = AppDataSource.getRepository(User);
  const usersData = [
    { full_name: 'Nguyễn Quản Lý', email: 'manager@labo.vn', password: 'Manager@123', role: UserRole.MANAGER, specializations: [] },
    { full_name: 'Trần Kỹ Thuật 1', email: 'tech1@labo.vn', password: 'Tech@123', role: UserRole.TECHNICIAN, specializations: ['Kim loại', 'Đắp sứ'] },
    { full_name: 'Lê Kỹ Thuật 2', email: 'tech2@labo.vn', password: 'Tech@123', role: UserRole.TECHNICIAN, specializations: ['CAD/CAM', 'Không kim loại'] },
    { full_name: 'Phạm Lễ Tân', email: 'receptionist@labo.vn', password: 'Recept@123', role: UserRole.RECEPTIONIST, specializations: [] },
    { full_name: 'Hoàng Kỹ Thuật 3', email: 'tech3@labo.vn', password: 'Tech@123', role: UserRole.TECHNICIAN, specializations: ['Đúc kim loại'] },
  ];

  for (const u of usersData) {
    const exists = await userRepo.findOne({ where: { email: u.email } });
    if (!exists) {
      const password_hash = await bcrypt.hash(u.password, 10);
      await userRepo.save(userRepo.create({ ...u, password_hash }));
      console.log(`  ✅ User: ${u.email}`);
    }
  }

  // Customers
  const custRepo = AppDataSource.getRepository(Customer);
  const customers = [
    { name: 'Phòng khám Nha Khoa Sài Gòn', phone: '028-1234-5678', clinic_name: 'Nha Khoa Sài Gòn', address: 'Q1, TP.HCM' },
    { name: 'Nha khoa Thái Dương', phone: '028-8765-4321', clinic_name: 'Nha Khoa Thái Dương', address: 'Q7, TP.HCM' },
    { name: 'Phòng khám Dr. Hùng', phone: '0901-234-567', clinic_name: 'Dr. Hùng Dental', address: 'Bình Thạnh, TP.HCM' },
  ];
  for (const c of customers) {
    const exists = await custRepo.findOne({ where: { name: c.name } });
    if (!exists) {
      await custRepo.save(custRepo.create(c));
      console.log(`  ✅ Customer: ${c.name}`);
    }
  }

  // Materials
  const matRepo = AppDataSource.getRepository(Material);
  const materials = [
    { name: 'Sáp nha khoa', sku: 'WAX-001', unit: 'kg', quantity: 5, min_threshold: 1, unit_price: 250000, supplier: 'Công ty TNHH Vật tư Nha khoa' },
    { name: 'Bột thạch cao', sku: 'GYP-001', unit: 'kg', quantity: 20, min_threshold: 5, unit_price: 85000, supplier: 'Công ty TNHH Vật tư Nha khoa' },
    { name: 'Hợp kim Cobalt-Chrome', sku: 'ALY-001', unit: 'g', quantity: 500, min_threshold: 100, unit_price: 1200, supplier: 'Nhập khẩu Đức' },
    { name: 'Bột sứ Vita', sku: 'CER-001', unit: 'g', quantity: 300, min_threshold: 50, unit_price: 3500, supplier: 'Vita Zahnfabrik' },
    { name: 'Khối sứ Zirconia', sku: 'ZIR-001', unit: 'khối', quantity: 10, min_threshold: 3, unit_price: 450000, supplier: 'Ivoclar Vivadent' },
    { name: 'Dung dịch tẩy rửa', sku: 'CLN-001', unit: 'lít', quantity: 2, min_threshold: 0.5, unit_price: 180000, supplier: 'Nội địa' },
  ];
  for (const m of materials) {
    const exists = await matRepo.findOne({ where: { sku: m.sku } });
    if (!exists) {
      await matRepo.save(matRepo.create(m));
      console.log(`  ✅ Material: ${m.name}`);
    }
  }

  console.log('✅ Seed hoàn tất!');
  await AppDataSource.destroy();
}

seed().catch((err) => { console.error('❌ Seed thất bại:', err); process.exit(1); });
