import { Controller, Get } from '@nestjs/common';
import { RoadmapService } from './roadmap.service';
import { Public } from '../auth-access/public.decorator';

@Controller({ path: 'roadmap', version: '1' })
export class RoadmapController {
  constructor(private readonly roadmapService: RoadmapService) {}

  @Get('modules')
  @Public()
  getModuleStatus() {
    return this.roadmapService.getImplementationStatus();
  }
}
