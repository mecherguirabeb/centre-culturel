import { Module } from '@nestjs/common';
import { WorkshopController } from './workshop.controller.js';
import { WorkshopService } from './workshop.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { JwtModule } from '@nestjs/jwt';
import { ContentModule } from '../content/content.module.js';

@Module({
  imports: [
    AuthModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'centre_culturel_secret_key',
      signOptions: { expiresIn: '1d' },
    }),
    ContentModule,
  ],
  controllers: [
    WorkshopController,
  ],
  providers: [
    WorkshopService,
  ],
  exports: [
    WorkshopService,
  ],
})
export class WorkshopModule {}
