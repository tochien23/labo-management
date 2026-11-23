import { PartialType } from '@nestjs/swagger';
import { CreateOrderDto } from './create-order.dto';
import { IsEnum, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { OrderStatus } from '@labo/shared';

export class UpdateOrderDto extends PartialType(CreateOrderDto) {
  @ApiProperty({ enum: OrderStatus, required: false })
  @IsEnum(OrderStatus) @IsOptional() status?: OrderStatus;
  @ApiProperty({ required: false }) @IsOptional() assigned_manager_id?: string;
}
