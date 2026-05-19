import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { JOB_CARD_PRIORITIES } from '../job-card.types';

export class CreateJobCardDto {
  @Type(() => Number)
  @IsInt()
  customerId!: number;

  @Type(() => Number)
  @IsInt()
  vehicleId!: number;

  @Type(() => Number)
  @IsInt()
  branchId!: number;

  @IsOptional()
  @IsIn(JOB_CARD_PRIORITIES)
  priority?: (typeof JOB_CARD_PRIORITIES)[number];

  @IsString()
  @MinLength(3)
  @MaxLength(2000)
  complaint!: string;
}
