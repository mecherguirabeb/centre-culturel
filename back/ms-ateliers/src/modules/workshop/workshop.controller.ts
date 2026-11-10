import { Controller, Get, Post, Body, Param, Delete } from '@nestjs/common';
import { WorkshopService } from './workshop.service.js';

@Controller('workshops')
export class WorkshopController {
  constructor(private readonly workshopService: WorkshopService) {}

  @Get()
  listWorkshops() {
    return this.workshopService.listWorkshops();
  }

  @Get('formateurs')
  getFormateurs() {
    return this.workshopService.getFormateurs();
  }

  @Get(':id')
  getWorkshop(@Param('id') id: string) {
    return this.workshopService.getWorkshop(Number(id));
  }

  @Post(':id/register')
  register(@Param('id') id: string, @Body() body: any) {
    return this.workshopService.register(Number(id), body);
  }

  @Delete(':id/registration/:registrationId')
  deleteRegistration(
    @Param('id') id: string,
    @Param('registrationId') registrationId: string
  ) {
    return this.workshopService.deleteRegistration(Number(id), Number(registrationId));
  }
}
