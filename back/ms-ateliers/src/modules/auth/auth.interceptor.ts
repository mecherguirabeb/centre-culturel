import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Response } from 'express';

@Injectable()
export class AuthInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      tap(() => {
        // Si l'utilisateur est connecté, s'assurer que le cookie est présent
        const token = request.cookies?.token || request.headers?.authorization;
        if (token && !request.cookies?.token) {
          response.cookie('token', token, {
            httpOnly: true,
            secure: false, // Mettre à true en production avec HTTPS
            sameSite: 'strict',
            maxAge: 24 * 60 * 60 * 1000 // 24 heures
          });
        }
      })
    );
  }
}
