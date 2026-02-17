import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { ApiService } from '../services/api.service';

export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const apiService = inject(ApiService);
  
  // Проверяем валидность токена через легкий запрос
  // Используем getHistoryPage с минимальными параметрами для проверки авторизации
  return new Promise<boolean>((resolve) => {
    apiService.getHistoryPage(1, 1).subscribe({
      next: () => {
        resolve(true);
      },
      error: (error) => {
        // Если 401 или другая ошибка - редирект на логин
        if (error.status === 401 || error.status === 0) {
          router.navigate(['/login']);
        }
        resolve(false);
      }
    });
  });
};

