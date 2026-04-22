import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateTransferRequestDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  partId!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  sourceBranchId!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  destinationBranchId!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

