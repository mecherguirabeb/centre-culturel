import { Module } from '@nestjs/common';
import { AuthInterceptor } from './auth.interceptor.js';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'centre_culturel_secret_key',
      signOptions: { expiresIn: '1d' },
    }),
  ],
  providers: [AuthInterceptor],
  exports: [AuthInterceptor],
})
export class AuthInterceptorModule {}
