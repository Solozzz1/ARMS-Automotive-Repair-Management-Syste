import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class ResetPasswordTokenDto {
  @IsString()
  @MinLength(32)
  @MaxLength(128)
  @Matches(/^[a-fA-F0-9]+$/, {
    message: 'token must be a hexadecimal string',
  })
  token!: string;

  @IsString()
  @MinLength(8)
  newPassword!: string;
}
