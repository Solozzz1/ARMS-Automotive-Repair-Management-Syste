import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class UpsertStockDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  partId!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  quantityOnHand!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  reorderLevel!: number;
}

