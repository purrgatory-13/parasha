import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // Обработка ошибок авторизации
      if (error.status === 401) {
        // Если это не запрос на логин/регистрацию, перенаправляем на страницу входа
        if (!req.url.includes('/auth/login') && !req.url.includes('/auth/register')) {
          router.navigate(['/login']);
        }
      }

      // Пробрасываем ошибку дальше для обработки в компонентах
      return throwError(() => error);
    })
  );
};

