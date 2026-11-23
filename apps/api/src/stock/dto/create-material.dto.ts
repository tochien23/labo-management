import { IsString, IsNumber, IsOptional, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateMaterialDto {
  @ApiProperty() @IsString() name: string;
  @ApiProperty() @IsString() sku: string;
  @ApiProperty({ required: false, default: 'cái' }) @IsString() @IsOptional() unit?: string;
  @ApiProperty({ required: false }) @IsNumber() @IsOptional() @Min(0) min_threshold?: number;
  @ApiProperty({ required: false }) @IsNumber() @IsOptional() unit_price?: number;
  @ApiProperty({ required: false }) @IsString() @IsOptional() supplier?: string;
}
