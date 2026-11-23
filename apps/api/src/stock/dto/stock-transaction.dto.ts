import { IsEnum, IsUUID, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { StockTransactionType } from '@labo/shared';

export class StockTransactionDto {
  @ApiProperty() @IsUUID() material_id: string;
  @ApiProperty({ enum: StockTransactionType }) @IsEnum(StockTransactionType) type: StockTransactionType;
  @ApiProperty() @IsNumber() @Min(0.001) quantity: number;
  @ApiProperty({ required: false }) @IsString() @IsOptional() reference?: string;
  @ApiProperty({ required: false }) @IsString() @IsOptional() note?: string;
}
