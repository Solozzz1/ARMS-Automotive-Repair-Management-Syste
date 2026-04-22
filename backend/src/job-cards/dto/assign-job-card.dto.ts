import { IsString, MaxLength, MinLength } from 'class-validator';

export class AssignJobCardDto {
  @IsString()
  @MinLength(2)
  @MaxLength(64)
  technicianId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(24)
  bayNumber!: string;
}

