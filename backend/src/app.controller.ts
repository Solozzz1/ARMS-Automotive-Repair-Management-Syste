import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { Public } from './auth-access/public.decorator';

@Controller({ version: '1' })
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @Public()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  @Public()
  getHealth(): { status: string; service: string } {
    return { status: 'ok', service: 'arms-api' };
  }

  @Get('implementation-baseline')
  @Public()
  getImplementationBaseline() {
    return this.appService.getImplementationBaseline();
  }
}
