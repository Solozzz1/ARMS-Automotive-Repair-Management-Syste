import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { Roles } from '../auth-access/roles.decorator';
import type { RequestWithAuth } from '../auth-access/request-with-auth';
import { AddJobCardNoteDto } from './dto/add-job-card-note.dto';
import { AssignJobCardDto } from './dto/assign-job-card.dto';
import { CreateJobCardDto } from './dto/create-job-card.dto';
import { TransitionJobCardDto } from './dto/transition-job-card.dto';
import {
  JOB_CARD_READ_ROLES,
  JOB_CARD_TRANSITION_ROLES,
  JOB_CARD_WRITE_ROLES,
} from './job-card.roles';
import { JobCardsService } from './job-cards.service';

@Controller({ path: 'job-cards', version: '1' })
export class JobCardsController {
  constructor(private readonly jobCardsService: JobCardsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(...JOB_CARD_WRITE_ROLES)
  create(@Body() dto: CreateJobCardDto, @Req() req: RequestWithAuth) {
    return this.jobCardsService.create(dto, req.authContext!);
  }

  @Get('search')
  @Roles(...JOB_CARD_READ_ROLES)
  search(@Query('q') q: string, @Req() req: RequestWithAuth) {
    return this.jobCardsService.search(q ?? '', req.authContext!);
  }

  @Get('customer/:customerId')
  @Roles(...JOB_CARD_READ_ROLES)
  findByCustomer(
    @Param('customerId', ParseIntPipe) customerId: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.jobCardsService.findByCustomer(customerId, req.authContext!);
  }

  @Get('vehicle/:vehicleId')
  @Roles(...JOB_CARD_READ_ROLES)
  findByVehicle(
    @Param('vehicleId', ParseIntPipe) vehicleId: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.jobCardsService.findByVehicle(vehicleId, req.authContext!);
  }

  @Post(':id/assign')
  @Roles(...JOB_CARD_WRITE_ROLES)
  assign(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignJobCardDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.jobCardsService.assign(id, dto, req.authContext!);
  }

  @Post(':id/transition')
  @Roles(...JOB_CARD_TRANSITION_ROLES)
  transition(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: TransitionJobCardDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.jobCardsService.transition(id, dto, req.authContext!);
  }

  @Post(':id/notes')
  @Roles(...JOB_CARD_TRANSITION_ROLES)
  addNote(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddJobCardNoteDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.jobCardsService.addNote(id, dto, req.authContext!);
  }

  @Get(':id')
  @Roles(...JOB_CARD_READ_ROLES)
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: RequestWithAuth,
  ) {
    return this.jobCardsService.findOne(id, req.authContext!);
  }
}
