import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { AuditGovernanceService } from '../audit-governance/audit-governance.service';
import { AuthAccessService } from './auth-access.service';
import { CreateArmsUserDto } from './dto/create-arms-user.dto';
import { SetTempPasswordDto } from './dto/set-temp-password.dto';
import { UpdateArmsUserDto } from './dto/update-arms-user.dto';
import type { RequestWithAuth } from './request-with-auth';
import { Roles } from './roles.decorator';

@Controller({ path: 'auth-access/admin/users', version: '1' })
export class ArmsUsersAdminController {
  constructor(
    private readonly authAccessService: AuthAccessService,
    private readonly auditGovernanceService: AuditGovernanceService,
  ) {}

  @Get()
  @Roles('admin', 'system_supervisor')
  list(
    @Req() request: RequestWithAuth,
    @Query('branchId') branchIdRaw?: string,
  ) {
    return this.authAccessService.listArmsUsers(
      request.authContext!,
      this.parseOptionalBranchId(branchIdRaw),
    );
  }

  @Get(':id')
  @Roles('admin', 'system_supervisor')
  getOne(
    @Req() request: RequestWithAuth,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.authAccessService.getArmsUser(request.authContext!, id);
  }

  @Post()
  @Roles('admin', 'system_supervisor')
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Req() request: RequestWithAuth,
    @Body() dto: CreateArmsUserDto,
  ) {
    const auth = request.authContext!;
    const created = await this.authAccessService.createArmsUser(auth, dto);
    await this.auditGovernanceService.recordEvent({
      eventType: 'arms_user_created',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `auth-access/admin/users/${created.id}`,
      details: JSON.stringify({
        loginId: created.loginId,
        role: created.role,
        branchId: created.branchId,
      }),
    });
    return created;
  }

  @Post(':id/set-temp-password')
  @Roles('admin', 'system_supervisor')
  @HttpCode(HttpStatus.OK)
  async setTempPassword(
    @Req() request: RequestWithAuth,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SetTempPasswordDto,
  ) {
    const auth = request.authContext!;
    const result = await this.authAccessService.adminSetTempPassword(
      auth,
      id,
      dto.password,
    );
    await this.auditGovernanceService.recordEvent({
      eventType: 'arms_user_temp_password_set',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `auth-access/admin/users/${id}`,
      details: JSON.stringify({ usedEnvDefault: dto.password == null }),
    });
    return result;
  }

  @Post(':id/send-password-reset')
  @Roles('admin', 'system_supervisor')
  @HttpCode(HttpStatus.OK)
  async sendPasswordReset(
    @Req() request: RequestWithAuth,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const auth = request.authContext!;
    const result = await this.authAccessService.adminSendPasswordResetEmail(
      auth,
      id,
    );
    await this.auditGovernanceService.recordEvent({
      eventType: 'arms_user_password_reset_email_sent',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `auth-access/admin/users/${id}`,
      details: JSON.stringify({}),
    });
    return result;
  }

  @Patch(':id')
  @Roles('admin', 'system_supervisor')
  async update(
    @Req() request: RequestWithAuth,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateArmsUserDto,
  ) {
    const auth = request.authContext!;
    const updated = await this.authAccessService.updateArmsUser(auth, id, dto);
    await this.auditGovernanceService.recordEvent({
      eventType: 'arms_user_updated',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `auth-access/admin/users/${id}`,
      details: JSON.stringify({
        role: updated.role,
        branchId: updated.branchId,
        active: updated.active,
        passwordRotated: dto.password != null,
      }),
    });
    return updated;
  }

  @Delete(':id')
  @Roles('admin', 'system_supervisor')
  @HttpCode(HttpStatus.OK)
  async delete(
    @Req() request: RequestWithAuth,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const auth = request.authContext!;
    const removed = await this.authAccessService.deleteArmsUser(auth, id);
    await this.auditGovernanceService.recordEvent({
      eventType: 'arms_user_deleted',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `auth-access/admin/users/${id}`,
      details: JSON.stringify({ loginId: removed.loginId }),
    });
    return removed;
  }

  private parseOptionalBranchId(raw: string | undefined): number | undefined {
    if (raw == null || raw === '') {
      return undefined;
    }
    const n = Number.parseInt(raw, 10);
    if (!Number.isFinite(n) || n < 1) {
      throw new BadRequestException('branchId must be a positive integer.');
    }
    return n;
  }
}
