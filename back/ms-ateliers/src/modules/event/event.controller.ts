import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { EventService } from './event.service.js';

@Controller('events')
export class EventController {
  constructor(private readonly eventService: EventService) {}

  @Get()
  listEvents() {
    return this.eventService.listEvents();
  }

  @Get(':id')
  getEvent(@Param('id') id: string) {
    return this.eventService.getEvent(Number(id));
  }

  @Post(':id/register')
  register(@Param('id') id: string, @Body() body: any) {
    return this.eventService.register(Number(id), body);
  }
}
