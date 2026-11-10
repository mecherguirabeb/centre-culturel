import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

type AuthUser = {
  userId: string;
  email: string;
  role: string;
};

@Injectable()
export class AuthService {
  private readonly users: Record<string, { password: string; email: string; role: string }> = {
    admin: { password: 'admin123', email: 'admin@centre.fr', role: 'admin' },
  };

  constructor(private readonly jwtService: JwtService) {}

  async validateUser(identifier: string, password: string): Promise<AuthUser | null> {
    const key = identifier.trim().toLowerCase();
    const entry = Object.entries(this.users).find(
      ([username, user]) => username === key || user.email.toLowerCase() === key,
    );
    const found = entry?.[1];

    if (!found || found.password !== password) {
      return null;
    }

    return {
      userId: entry![0],
      email: found.email,
      role: found.role,
    };
  }

  signToken(user: AuthUser) {
    return this.jwtService.sign({
      sub: user.userId,
      email: user.email,
      role: user.role,
    });
  }

  async login(payload: { email?: string; username?: string; password: string }) {
    const identity = (payload.username ?? payload.email ?? '').trim();
    const user = await this.validateUser(identity, payload.password);

    if (!user) {
      return {
        message: 'Identifiants invalides',
        access_token: null,
      };
    }

    return {
      access_token: this.signToken(user),
      user: {
        id: user.userId,
        email: user.email,
        role: user.role,
      },
    };
  }
}
