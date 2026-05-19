import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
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

  /** Optional recovery email for password-reset links. */
  @IsOptional()
  @Transform(({ value }) =>
    value === '' || value === null || value === undefined
      ? undefined
      : String(value).trim(),
  )
  @IsEmail()
  passwordResetEmail?: string;
}
