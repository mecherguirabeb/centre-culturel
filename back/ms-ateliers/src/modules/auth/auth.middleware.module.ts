import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { AuthMiddleware } from './auth.middleware.js';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'centre_culturel_secret_key',
      signOptions: { expiresIn: '1d' },
    }),
  ],
  providers: [AuthService, AuthMiddleware],
})
export class AuthMiddlewareModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(AuthMiddleware)
      .forRoutes('admin'); // Appliquer le middleware à toutes les routes admin
  }
}
