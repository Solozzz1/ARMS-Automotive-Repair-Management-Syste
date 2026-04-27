import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import { ARMS_ROLE_VALUES, type ArmsRole } from '../auth-types';

export class UpdateArmsUserDto {
  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;

  @IsOptional()
  @IsString()
  @IsIn([...ARMS_ROLE_VALUES])
  role?: ArmsRole;

  @IsOptional()
  @IsInt()
  @Min(1)
  branchId?: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
