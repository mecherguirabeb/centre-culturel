import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'centre_culturel_secret_key',
      signOptions: { 
        expiresIn: '1d',
        issuer: 'dose-art-api',
        audience: 'dose-art-app'
      },
    }),
  ],
  providers: [AuthService],
  exports: [AuthService, JwtModule],
})
export class JwtAuthModule {}
