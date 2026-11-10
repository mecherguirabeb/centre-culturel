import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Vérifier si le token est présent dans les cookies ou dans l'en-tête Authorization
    const cookies = req.cookies || {};
    const token = cookies['token'] || req.headers['authorization'];

    if (token) {
      // Si le token est dans l'en-tête Authorization, l'extraire
      const bearerToken = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
      req.headers['authorization'] = bearerToken;
    }

    next();
  }
}
