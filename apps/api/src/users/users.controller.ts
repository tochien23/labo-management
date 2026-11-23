import { Controller, Get, Post, Patch, Param, Body, UseGuards, Delete } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '@labo/shared';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @ApiOperation({ summary: 'Danh sách nhân viên (Manager only)' })
  @Roles(UserRole.MANAGER)
  @Get()
  findAll() { return this.usersService.findAll(); }

  @Roles(UserRole.MANAGER)
  @Get(':id')
  findOne(@Param('id') id: string) { return this.usersService.findOne(id); }

  @Roles(UserRole.MANAGER)
  @Post()
  create(@Body() dto: CreateUserDto) { return this.usersService.create(dto); }

  @Roles(UserRole.MANAGER)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  @Roles(UserRole.MANAGER)
  @Delete(':id')
  deactivate(@Param('id') id: string) { return this.usersService.deactivate(id); }
}
