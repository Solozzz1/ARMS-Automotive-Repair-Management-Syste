import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PART_TRANSFER_STATUSES } from '../inventory-parts.types';

const TRANSITION_STATUSES = PART_TRANSFER_STATUSES.filter(
  (s) => s !== 'requested',
);

export class TransitionTransferDto {
  @IsIn(TRANSITION_STATUSES)
  toStatus!: (typeof TRANSITION_STATUSES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
