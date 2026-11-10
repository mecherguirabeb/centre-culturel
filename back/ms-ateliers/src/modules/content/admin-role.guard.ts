import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class AdminRoleGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const role = request.user?.role;
    const user = request.user;

    console.log('AdminRoleGuard - Vérification du rôle');
    console.log('Utilisateur:', user);
    console.log('Rôle:', role);

    if (role !== 'admin') {
      console.error('Rôle incorrect:', role);
      throw new ForbiddenException('Acces reserve a l administrateur');
    }

    console.log('Rôle admin vérifié avec succès');
    return true;
  }
}
