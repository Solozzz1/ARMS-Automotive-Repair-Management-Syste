import { Type } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { JOB_CARD_STATUSES } from '../job-card.types';

export class TransitionJobCardDto {
  @IsIn(JOB_CARD_STATUSES)
  toStatus!: (typeof JOB_CARD_STATUSES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(400)
  comment?: string;

  /** When transitioning to completed, optional billable labor hours for invoicing. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1000)
  billedLaborHours?: number;
}
