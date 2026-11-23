import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../database/entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private userRepo: Repository<User>) {}

  async findAll() {
    return this.userRepo.find({ select: ['id', 'full_name', 'email', 'role', 'specializations', 'is_active', 'created_at'] });
  }

  async findOne(id: string) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');
    return user;
  }

  async create(dto: CreateUserDto) {
    const existing = await this.userRepo.findOne({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email đã tồn tại');
    const password_hash = await bcrypt.hash(dto.password, 10);
    const user = this.userRepo.create({ ...dto, password_hash });
    return this.userRepo.save(user);
  }

  async update(id: string, dto: UpdateUserDto) {
    const user = await this.findOne(id);
    if (dto.email && dto.email !== user.email) {
      const existing = await this.userRepo.findOne({ where: { email: dto.email } });
      if (existing && existing.id !== id) {
        throw new ConflictException('Email đã tồn tại');
      }
    }
    if (dto.password && dto.password.trim()) {
      user.password_hash = await bcrypt.hash(dto.password, 10);
    }
    delete (dto as any).password;
    Object.assign(user, dto);
    return this.userRepo.save(user);
  }

  async deactivate(id: string) {
    const user = await this.findOne(id);
    try {
      await this.userRepo.delete(id);
      return { success: true, message: 'Đã xóa người dùng thành công' };
    } catch {
      user.is_active = false;
      await this.userRepo.save(user);
      return { success: true, message: 'Người dùng đã có dữ liệu liên quan nên đã được vô hiệu hóa' };
    }
  }
}
