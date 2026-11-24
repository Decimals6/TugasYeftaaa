import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../auth.service';

export const authGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // 1. Cek apakah user sudah login
  if (!authService.isLoggedIn()) {
    return router.parseUrl('/login');
  }

  const currentUser = authService.getCurrentUser();
  if (!currentUser) {
    return router.parseUrl('/login');
  }

  const getJamaahHomeUrl = () =>
    currentUser.ibadah_type === 'umrah' ? '/umroh' : '/home';

  // 2. Cek kesesuaian role
  const expectedRoles: string[] = route.data?.['roles'];
  if (expectedRoles && !expectedRoles.includes(currentUser.role)) {
    if (currentUser.role === 'admin') {
      return router.parseUrl('/admin');
    } else if (
      currentUser.role === 'leader' ||
      currentUser.role === 'ketua_kloter' ||
      currentUser.role === 'ketua_rombongan' ||
      currentUser.role === 'ketua_regu'
    ) {
      return router.parseUrl('/leader');
    } else {
      return router.parseUrl(getJamaahHomeUrl());
    }
  }

  // 3. Cek kesesuaian jenis ibadah khusus untuk role jamaah
  const expectedIbadahType: 'haji' | 'umrah' | undefined = route.data?.['ibadahType'];
  if (expectedIbadahType && currentUser.role === 'jamaah') {
    const userIbadah = currentUser.ibadah_type || 'haji';
    if (userIbadah !== expectedIbadahType) {
      return router.parseUrl(getJamaahHomeUrl());
    }
  }

  return true;
};
