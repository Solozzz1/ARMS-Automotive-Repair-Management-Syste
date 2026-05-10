import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import { AuthAccessService } from './auth-access.service';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordRequestDto } from './dto/forgot-password-request.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordTokenDto } from './dto/reset-password-token.dto';
import { Public } from './public.decorator';
import type { RequestWithAuth } from './request-with-auth';

@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly authAccessService: AuthAccessService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authAccessService.login(dto);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() dto: ForgotPasswordRequestDto) {
    return this.authAccessService.requestPasswordResetByLoginId(dto.loginId);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() dto: ResetPasswordTokenDto) {
    return this.authAccessService.completePasswordResetWithToken(
      dto.token,
      dto.newPassword,
    );
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  changePassword(
    @Req() request: RequestWithAuth,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authAccessService.changeOwnPassword(request.authContext!, dto);
  }
}
