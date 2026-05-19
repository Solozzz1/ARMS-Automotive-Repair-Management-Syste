import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import type { Response } from 'express';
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
  getHealth() {
    return this.appService.getHealth();
  }

  /**
   * Readiness: return 503 when the database is unavailable (for load balancers / orchestrators).
   * Liveness-style checks should use GET /health.
   */
  @Get('health/ready')
  @Public()
  async getHealthReady(@Res({ passthrough: true }) res: Response) {
    const h = await this.appService.getHealth();
    if (h.status !== 'ok' || h.database !== 'ok') {
      res.status(HttpStatus.SERVICE_UNAVAILABLE);
    }
    return h;
  }

  @Get('implementation-baseline')
  @Public()
  getImplementationBaseline() {
    return this.appService.getImplementationBaseline();
  }
}
