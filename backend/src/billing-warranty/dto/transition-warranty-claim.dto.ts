import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class TransitionWarrantyClaimDto {
  @IsIn(['under_review', 'approved', 'rejected', 'withdrawn'])
  toStatus!: 'under_review' | 'approved' | 'rejected' | 'withdrawn';

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  rejectionReason?: string;
}
