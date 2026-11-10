import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthModule } from '../auth/auth.module.js';
import { AdminRoleGuard } from '../content/admin-role.guard.js';
import { MediaController } from './media.controller.js';
import { MediaService } from './media.service.js';

@Module({
  imports: [
    AuthModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'centre_culturel_secret_key',
      signOptions: { expiresIn: '1d' },
    }),
  ],
  controllers: [MediaController],
  providers: [MediaService, AdminRoleGuard],
  exports: [MediaService],
})
export class MediaModule {}
