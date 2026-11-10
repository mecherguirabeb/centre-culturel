import { Module } from '@nestjs/common';
import { StorageController } from './storage.controller.js';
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
    StorageController,
  ],
  providers: [],
  exports: [],
})
export class StorageModule {}
