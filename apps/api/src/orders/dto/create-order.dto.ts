import { IsEnum, IsUUID, IsOptional, IsDateString, IsNumber, IsObject, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { OrderType } from '@labo/shared';

export class CreateOrderDto {
  @ApiProperty({ required: false }) @IsString() @IsOptional() order_code?: string;
  @ApiProperty() @IsUUID() customer_id: string;
  @ApiProperty({ enum: OrderType }) @IsEnum(OrderType) type: OrderType;
  @ApiProperty({ required: false }) @IsString() @IsOptional() doctor_name?: string;
  @ApiProperty({ required: false }) @IsString() @IsOptional() patient_name?: string;
  @ApiProperty({ required: false }) @IsDateString() @IsOptional() deadline?: string;
  @ApiProperty({ required: false }) @IsObject() @IsOptional() product_details?: Record<string, any>;
  @ApiProperty({ required: false }) @IsNumber() @IsOptional() total_price?: number;
  @ApiProperty({ required: false }) @IsString() @IsOptional() notes?: string;
}
