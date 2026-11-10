import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ActivityService } from './activity.service.js';

@Controller('activities')
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get()
  listActivities() {
    return this.activityService.listActivities();
  }

  @Get(':id')
  getActivity(@Param('id') id: string) {
    return this.activityService.getActivity(Number(id));
  }

  @Post(':id/register')
  register(@Param('id') id: string, @Body() body: any) {
    return this.activityService.register(Number(id), body);
  }
}
