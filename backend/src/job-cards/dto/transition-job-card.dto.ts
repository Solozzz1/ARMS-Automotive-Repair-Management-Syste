import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { JOB_CARD_STATUSES } from '../job-card.types';

export class TransitionJobCardDto {
  @IsIn(JOB_CARD_STATUSES)
  toStatus!: (typeof JOB_CARD_STATUSES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(400)
  comment?: string;
}

