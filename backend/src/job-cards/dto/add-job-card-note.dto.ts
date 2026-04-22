import { IsString, MaxLength, MinLength } from 'class-validator';

export class AddJobCardNoteDto {
  @IsString()
  @MinLength(2)
  @MaxLength(2000)
  note!: string;
}

