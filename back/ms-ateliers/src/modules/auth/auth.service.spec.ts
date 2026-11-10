import { describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  it('should return a JWT token for valid credentials', async () => {
    const jwtService = {
      sign: vi.fn().mockReturnValue('test-jwt-token'),
    };

    const service = new AuthService(jwtService as any);
    const result = await service.login({ email: 'admin@centre.fr', password: 'admin123' });

    expect(jwtService.sign).toHaveBeenCalledWith({
      sub: 'admin@centre.fr',
      email: 'admin@centre.fr',
    });
    expect(result).toMatchObject({
      access_token: 'test-jwt-token',
      user: {
        email: 'admin@centre.fr',
      },
    });
  });
});
