import { Module } from '@nestjs/common';
import { AdminContentController } from './admin-content.controller.js';
import { PublicContentController } from './public-content.controller.js';
import { SiteContentService } from './site-content.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    AuthModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'centre_culturel_secret_key',
      signOptions: { expiresIn: '1d' },
    }),
  ],
  controllers: [
    AdminContentController,
    PublicContentController,
  ],
  providers: [
    SiteContentService,
  ],
  exports: [
    SiteContentService,
  ],
})
export class ContentModule {}
