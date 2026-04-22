import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthAccessService } from './auth-access.service';
import { LoginDto } from './dto/login.dto';
import { Public } from './public.decorator';

@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly authAccessService: AuthAccessService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authAccessService.login(dto);
  }
}
