import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  login: string = '';
  password: string = '';
  isLoading: boolean = false;
  errorMessage: string = '';

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  onSubmit() {
    if (!this.login || !this.password) {
      this.errorMessage = 'Заполните все поля';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.apiService.login(this.login, this.password).subscribe({
      next: () => {
        this.isLoading = false;
        this.router.navigate(['/main']);
      },
      error: (error) => {
        this.isLoading = false;
        if (error.status === 401) {
          this.errorMessage = 'Неверный логин или пароль';
        } else if (error.status === 0) {
          this.errorMessage = 'Ошибка подключения к серверу';
        } else {
          this.errorMessage = 'Ошибка при входе. Попробуйте еще раз';
        }
      }
    });
  }

  onRegister() {
    if (!this.login || !this.password) {
      this.errorMessage = 'Заполните все поля';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.apiService.register(this.login, this.password).subscribe({
      next: () => {
        this.isLoading = false;
        this.showSuccessMessage('Регистрация успешна! Выполняется вход...');
        // После успешной регистрации автоматически входим
        setTimeout(() => {
          this.onSubmit();
        }, 1000);
      },
      error: (error) => {
        this.isLoading = false;
        if (error.status === 409) {
          this.errorMessage = 'Логин уже занят';
        } else if (error.status === 0) {
          this.errorMessage = 'Ошибка подключения к серверу';
        } else {
          this.errorMessage = 'Ошибка при регистрации. Попробуйте еще раз';
        }
      }
    });
  }

  private showSuccessMessage(message: string) {
    this.errorMessage = '';
    // Можно добавить визуальное уведомление об успехе
    console.log(message);
  }
}

