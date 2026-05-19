import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateIf,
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

  /** Set recovery email, or null to clear. */
  @IsOptional()
  @Transform(({ value }) => {
    if (value === '') return null;
    if (value === null || value === undefined) return undefined;
    return String(value).trim();
  })
  @ValidateIf((o: UpdateArmsUserDto) => o.passwordResetEmail != null)
  @IsEmail()
  passwordResetEmail?: string | null;
}
