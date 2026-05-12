import { IsIn, IsOptional } from 'class-validator';
import { PART_TRANSFER_STATUSES, type PartTransferStatus } from '../inventory-parts.types';

export class ListTransfersQueryDto {
  @IsOptional()
  @IsIn([...PART_TRANSFER_STATUSES])
  status?: PartTransferStatus;
}
