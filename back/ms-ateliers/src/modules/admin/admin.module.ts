import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';
import { SiteContentService } from '../content/site-content.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { JwtModule } from '@nestjs/jwt';
import { ContentModule } from '../content/content.module.js';

@Module({
  imports: [
    AuthModule,
    ContentModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'centre_culturel_secret_key',
      signOptions: { expiresIn: '1d' },
    }),
  ],
  controllers: [
    AdminController,
  ],
  providers: [
    {
      provide: AdminService,
      useFactory: (siteContent: SiteContentService) => {
        console.log('Création du AdminService avec SiteContentService');
        return new AdminService(siteContent);
      },
      inject: [SiteContentService],
    },
    SiteContentService,
  ],
  exports: [
    AdminService,
    SiteContentService,
  ],
})
export class AdminModule {}
