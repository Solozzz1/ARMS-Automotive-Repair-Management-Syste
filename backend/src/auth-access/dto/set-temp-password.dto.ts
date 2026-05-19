import { IsOptional, IsString, MinLength } from 'class-validator';

/** Admin-set temporary password; omit to use ARMS_DEFAULT_TEMP_PASSWORD from env. */
export class SetTempPasswordDto {
  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;
}
