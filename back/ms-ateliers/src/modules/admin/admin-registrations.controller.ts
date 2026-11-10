import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AdminRoleGuard } from '../content/admin-role.guard.js';
import { AdminRegistrationsService } from './admin-registrations.service.js';

@Controller('admin/registrations')
@UseGuards(AuthGuard('jwt'), AdminRoleGuard)
export class AdminRegistrationsController {
  constructor(private readonly registrations: AdminRegistrationsService) {}

  @Get()
  list(@Query('target') target = 'all', @Query('refId') refId?: string) {
    return this.registrations.list(target, refId);
  }

  @Patch(':target/:id')
  update(@Param('target') target: string, @Param('id') id: string, @Body() body: any) {
    return this.registrations.update(target, Number(id), body);
  }

  @Delete(':target/:id')
  remove(@Param('target') target: string, @Param('id') id: string) {
    return this.registrations.remove(target, Number(id));
  }
}
