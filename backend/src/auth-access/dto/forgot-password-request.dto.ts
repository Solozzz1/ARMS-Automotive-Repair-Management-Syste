import { IsString, MaxLength, MinLength } from 'class-validator';

export class ForgotPasswordRequestDto {
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  loginId!: string;
}
