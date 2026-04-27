import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ARMS_ROLE_VALUES, type ArmsRole } from '../auth-types';

export class CreateArmsUserDto {
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  loginId!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @IsIn([...ARMS_ROLE_VALUES])
  role!: ArmsRole;

  @IsInt()
  @Min(1)
  branchId!: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
