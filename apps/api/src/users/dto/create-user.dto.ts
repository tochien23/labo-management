import { IsEmail, IsEnum, IsString, MinLength, IsArray, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@labo/shared';

export class CreateUserDto {
  @ApiProperty() @IsString() full_name: string;
  @ApiProperty() @IsEmail() email: string;
  @ApiProperty() @IsString() @MinLength(6) password: string;
  @ApiProperty({ enum: UserRole }) @IsEnum(UserRole) role: UserRole;
  @ApiProperty({ required: false, type: [String] })
  @IsArray() @IsOptional() specializations?: string[];
}
