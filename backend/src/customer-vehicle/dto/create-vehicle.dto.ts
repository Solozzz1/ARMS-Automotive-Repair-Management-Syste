import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  Max,
  MinLength,
} from 'class-validator';

export class CreateVehicleDto {
  @Type(() => Number)
  @IsInt()
  customerId!: number;

  @Type(() => Number)
  @IsInt()
  branchId!: number;

  @IsString()
  @MinLength(1)
  @MaxLength(32)
  @Matches(/^[A-Za-z0-9\- ]+$/, {
    message:
      'registrationPlate must be alphanumeric (spaces and hyphens allowed)',
  })
  registrationPlate!: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value.trim() === ''
        ? undefined
        : value
      : undefined,
  )
  @IsString()
  @MaxLength(17)
  @Matches(/^[A-HJ-NPR-Z0-9]{1,17}$/i, {
    message: 'vin must be valid VIN characters when provided',
  })
  vin?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  make!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  model!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1900)
  @Max(2100)
  year?: number;
}
