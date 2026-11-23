import { IsEnum, IsOptional, IsString, IsBoolean } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { TaskStatus } from '@labo/shared';

export class UpdateTaskDto {
  @ApiProperty({ enum: TaskStatus }) @IsEnum(TaskStatus) status: TaskStatus;
  @ApiProperty({ required: false }) @IsString() @IsOptional() qc_note?: string;
  @ApiProperty({ required: false }) @IsBoolean() @IsOptional() qc_passed?: boolean;
}
