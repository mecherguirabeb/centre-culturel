import { Controller, Get, Post, Body, Req, Res, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service.js';
import type { Response } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() body: { email?: string; username?: string; password: string }, @Res({ passthrough: true }) response: Response) {
    const result = await this.authService.login(body);
    if (result.access_token) {
      response.cookie('token', result.access_token, {
        httpOnly: true,
        secure: false, // Mettre à true en production avec HTTPS
        sameSite: 'strict',
        maxAge: 24 * 60 * 60 * 1000 // 24 heures
      });
    }
    return result;
  }

  @UseGuards(AuthGuard('local'))
  @Post('login/local')
  async loginLocal(@Req() req: any, @Res({ passthrough: true }) response: Response) {
    const token = this.authService.signToken(req.user);

    response.cookie('token', token, {
      httpOnly: true,
      secure: false, // Mettre à true en production avec HTTPS
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000 // 24 heures
    });

    return {
      access_token: token,
      user: {
        id: req.user.userId,
        email: req.user.email,
        role: req.user.role,
      },
    };
  }

  @UseGuards(AuthGuard('jwt'))
  @Get('profile')
  getProfile(@Req() req: any) {
    return req.user;
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie('token', {
      httpOnly: true,
      secure: false, // Mettre à true en production avec HTTPS
      sameSite: 'strict'
    });
    return { message: 'Déconnexion réussie' };
  }
}
