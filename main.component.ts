import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ApiService, PointDTO, PointResponseDTO } from '../services/api.service';

interface Result {
  x: string; // Храним как строку для точности (BigDecimal-подобное поведение)
  y: string; // Храним как строку для точности (BigDecimal-подобное поведение)
  r: number;
  hit: boolean;
  timestamp: Date;
}

interface Notification {
  id: number;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
}

@Component({
  selector: 'app-main',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './main.component.html',
  styleUrl: './main.component.css'
})
export class MainComponent implements OnInit {
  // Значения для координаты X (checkbox) - множественный выбор
  xValues: number[] = [-3, -2, -1, 0, 1, 2, 3, 4, 5];
  selectedX: number[] = [];
  
  // Значение для координаты Y (text input) - храним как строку для точности
  yValue: string | null = null;
  yInput: string = '';
  
  // Значения для радиуса R (checkbox) - множественный выбор
  rValues: number[] = [-3, -2, -1, 0, 1, 2, 3, 4, 5];
  selectedR: number[] = [];
  
  // Результаты проверок
  results: Result[] = [];
  
  // Пагинация
  currentPage: number = 1;
  itemsPerPage: number = 8;
  
  // Уведомления
  notifications: Notification[] = [];
  private notificationIdCounter = 0;
  
  // SVG размеры
  svgSize = 500; // Увеличен размер графика
  graphRange = 6; // Диапазон отображения графика
  get scale(): number {
    // пикселей на единицу (для диапазона -6..6 = 12 единиц)
    return this.svgSize / (this.graphRange * 2);
  }

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    this.loadAllPoints();
  }

  private loadAllPoints() {
    this.apiService.getAllPoints().subscribe({
      next: (points: PointResponseDTO[]) => {
        this.results = points.map(p => ({
          x: p.x,
          y: p.y,
          r: parseFloat(p.r),
          hit: p.hit,
          timestamp: new Date(p.checkTime)
        }));
        // Сбрасываем на первую страницу при загрузке
        this.currentPage = 1;
      },
      error: (error) => {
        if (error.status === 401) {
          this.showNotification('Сессия истекла. Выполните вход снова', 'error');
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 2000);
        } else {
          this.showNotification('Ошибка загрузки данных', 'error');
        }
      }
    });
  }
  
  // Показать уведомление
  showNotification(message: string, type: 'info' | 'warning' | 'error' | 'success' = 'info') {
    const notification: Notification = {
      id: this.notificationIdCounter++,
      message: message,
      type: type
    };
    
    this.notifications.push(notification);
    
    // Автоматически удалить через 2.5 секунды
    setTimeout(() => {
      this.removeNotification(notification.id);
    }, 2500);
  }
  
  // Удалить уведомление
  removeNotification(id: number) {
    this.notifications = this.notifications.filter(n => n.id !== id);
  }

  onXChange(value: number, event: Event) {
    const checkbox = event.target as HTMLInputElement;
    if (checkbox.checked) {
      if (!this.selectedX.includes(value)) {
        this.selectedX.push(value);
      }
    } else {
      this.selectedX = this.selectedX.filter(x => x !== value);
    }
  }

  onYChange() {
    // Убираем пробелы
    const trimmed = this.yInput.trim();
    
    // Проверяем, что это валидное число в диапазоне [-5, 5]
    const num = parseFloat(trimmed);
    if (trimmed !== '' && !isNaN(num) && num >= -5 && num <= 5 && isFinite(num)) {
      // Сохраняем как строку для точности (BigDecimal-подобное поведение) - БЕЗ округления
      this.yValue = trimmed;
    } else {
      this.yValue = null;
    }
  }
  
  // Округлить число до 3 знаков после запятой в большую по модулю сторону (только для клика по графику)
  private roundTo3Decimals(value: number): string {
    // Округляем в большую по модулю сторону
    let rounded: number;
    if (value >= 0) {
      // Для положительных чисел округляем вверх
      rounded = Math.ceil(value * 1000) / 1000;
    } else {
      // Для отрицательных чисел округляем вниз (что больше по модулю)
      rounded = Math.floor(value * 1000) / 1000;
    }
    // Форматируем с фиксированным количеством знаков и убираем лишние нули
    const fixed = rounded.toFixed(3);
    return fixed.replace(/\.?0+$/, '');
  }
  
  // Функция для форматирования числа без научной нотации
  formatNumber(value: string | number): string {
    if (typeof value === 'string') {
      // Если это строка, проверяем на научную нотацию и конвертируем если нужно
      if (value.includes('e') || value.includes('E')) {
        const num = parseFloat(value);
        return this.formatNumberFromFloat(num);
      }
      // Возвращаем строку как есть (уже в правильном формате)
      return value;
    }
    
    // Если это число, конвертируем в строку без научной нотации
    return this.formatNumberFromFloat(value);
  }
  
  // Вспомогательная функция для форматирования числа из float
  private formatNumberFromFloat(num: number): string {
    // Используем toFixed с большим количеством знаков для точности
    // Затем убираем лишние нули в конце
    if (!isFinite(num)) {
      return num.toString();
    }
    
    // Для очень маленьких или очень больших чисел используем специальную обработку
    if (Math.abs(num) < 1e-6 && num !== 0) {
      // Для очень маленьких чисел
      const fixed = num.toFixed(20);
      return fixed.replace(/\.?0+$/, '');
    }
    
    if (Math.abs(num) >= 1e15) {
      // Для очень больших чисел
      const fixed = num.toFixed(0);
      return fixed;
    }
    
    // Для обычных чисел используем toFixed с достаточным количеством знаков
    // и убираем лишние нули
    const fixed = num.toFixed(20);
    return fixed.replace(/\.?0+$/, '');
  }
  
  // Конвертировать строку Y в число для вычислений
  private yToNumber(yStr: string): number {
    return parseFloat(yStr);
  }
  
  // Проверка, выбран ли X
  isXSelected(x: number): boolean {
    return this.selectedX.includes(x);
  }

  onRChange(value: number, event: Event) {
    const checkbox = event.target as HTMLInputElement;
    if (checkbox.checked) {
      if (!this.selectedR.includes(value)) {
        this.selectedR.push(value);
      }
    } else {
      this.selectedR = this.selectedR.filter(r => r !== value);
    }
    // Сбрасываем на первую страницу при изменении фильтра
    this.currentPage = 1;
  }

  onSubmit() {
    if (this.selectedX.length > 0 && this.yValue !== null && this.selectedR.length > 0) {
      // Создаем массив точек для отправки на сервер
      const pointsToSend: PointDTO[] = [];
      
      // Перебираем все комбинации X и R
      for (const x of this.selectedX) {
        for (const r of this.selectedR) {
          pointsToSend.push({
            x: x.toString(),
            y: this.yValue,
            r: r.toString(),
            click: false
          });
        }
      }
      
      // Отправляем точки на сервер
      this.apiService.addPoints(pointsToSend).subscribe({
        next: (response: PointResponseDTO[]) => {
          // Преобразуем ответ сервера в формат Result
          const newResults: Result[] = response.map(p => ({
            x: p.x,
            y: p.y,
            r: parseFloat(p.r),
            hit: p.hit,
            timestamp: new Date(p.checkTime)
          }));
          
          // Добавляем новые результаты в начало списка
          this.results.unshift(...newResults);
          // Сбрасываем на первую страницу при добавлении новых результатов
          this.currentPage = 1;
          this.showNotification(`Добавлено ${newResults.length} точек`, 'success');
        },
        error: (error) => {
          if (error.status === 401) {
            this.showNotification('Сессия истекла. Выполните вход снова', 'error');
            setTimeout(() => {
              this.router.navigate(['/login']);
            }, 2000);
          } else if (error.status === 400) {
            this.showNotification('Ошибка валидации данных', 'error');
          } else {
            this.showNotification('Ошибка при отправке точек', 'error');
          }
        }
      });
    }
  }

  // Точное сравнение строковых чисел (BigDecimal-подобное)
  private compareBigDecimal(a: string, b: string): number {
    // Убираем пробелы
    const aTrimmed = a.trim();
    const bTrimmed = b.trim();
    
    // Определяем знаки
    const aNegative = aTrimmed.startsWith('-');
    const bNegative = bTrimmed.startsWith('-');
    
    // Если знаки разные
    if (aNegative && !bNegative) return -1; // a < b
    if (!aNegative && bNegative) return 1;  // a > b
    
    // Убираем знаки для сравнения
    const aAbs = aNegative ? aTrimmed.substring(1) : aTrimmed;
    const bAbs = bNegative ? bTrimmed.substring(1) : bTrimmed;
    
    // Находим позиции точки
    const aDotIndex = aAbs.indexOf('.');
    const bDotIndex = bAbs.indexOf('.');
    
    // Извлекаем целые и дробные части
    const aInt = aDotIndex === -1 ? aAbs : aAbs.substring(0, aDotIndex);
    const aFrac = aDotIndex === -1 ? '' : aAbs.substring(aDotIndex + 1);
    const bInt = bDotIndex === -1 ? bAbs : bAbs.substring(0, bDotIndex);
    const bFrac = bDotIndex === -1 ? '' : bAbs.substring(bDotIndex + 1);
    
    // Сравниваем целые части
    const intCompare = this.compareIntegerStrings(aInt, bInt);
    if (intCompare !== 0) {
      return aNegative ? -intCompare : intCompare;
    }
    
    // Если целые части равны, сравниваем дробные
    const fracCompare = this.compareFractionStrings(aFrac, bFrac);
    return aNegative ? -fracCompare : fracCompare;
  }
  
  // Сравнение целых чисел как строк
  private compareIntegerStrings(a: string, b: string): number {
    // Убираем ведущие нули
    const aClean = a.replace(/^0+/, '') || '0';
    const bClean = b.replace(/^0+/, '') || '0';
    
    if (aClean.length !== bClean.length) {
      return aClean.length > bClean.length ? 1 : -1;
    }
    
    return aClean.localeCompare(bClean);
  }
  
  // Сравнение дробных частей как строк
  private compareFractionStrings(a: string, b: string): number {
    // Дополняем нулями до одинаковой длины
    const maxLen = Math.max(a.length, b.length);
    const aPadded = a.padEnd(maxLen, '0');
    const bPadded = b.padEnd(maxLen, '0');
    
    return aPadded.localeCompare(bPadded);
  }
  
  // Инвертировать строковое число (умножить на -1)
  private negateString(numStr: string): string {
    const trimmed = numStr.trim();
    if (trimmed.startsWith('-')) {
      return trimmed.substring(1) || '0';
    } else if (trimmed === '0' || trimmed === '0.0' || trimmed === '0.00') {
      return '0';
    } else {
      return '-' + trimmed;
    }
  }
  
  // Функция проверки попадания точки в область с точным сравнением строк (BigDecimal)
  private checkHitPrecise(xStr: string, yStr: string, r: number): boolean {
    if (r <= 0) return false;
    
    const rStr = r.toString();
    const rHalfStr = (r / 2).toString();
    const negRStr = (-r).toString();
    const negRHalfStr = (-r / 2).toString();
    const zeroStr = '0';
    
    // 1 четверть (x>=0, y>0): четверть окружности с центром в (0,0) и радиусом R/2
    if (this.compareBigDecimal(xStr, zeroStr) >= 0 && this.compareBigDecimal(yStr, zeroStr) > 0) {
      // Для окружности используем числовое вычисление, но точное сравнение границ
      const x = parseFloat(xStr);
      const y = parseFloat(yStr);
      const distanceSquared = x * x + y * y;
      const radiusSquared = (r / 2) * (r / 2);
      // Точное сравнение границы: точка попадает если расстояние <= радиуса
      // Для границы используем точное сравнение
      const distanceStr = distanceSquared.toString();
      const radiusStr = radiusSquared.toString();
      return this.compareBigDecimal(distanceStr, radiusStr) <= 0;
    }
    
    // 2 четверть (x<0, y>0): пусто
    if (this.compareBigDecimal(xStr, zeroStr) < 0 && this.compareBigDecimal(yStr, zeroStr) > 0) {
      return false;
    }
    
    // 3 четверть (x<0, y<=0): треугольник по точкам (-R, 0), (0, -R/2), (0, 0)
    if (this.compareBigDecimal(xStr, zeroStr) < 0 && this.compareBigDecimal(yStr, zeroStr) <= 0) {
      // Проверка диапазонов используя точное строковое сравнение
      if (this.compareBigDecimal(xStr, negRStr) < 0 || 
          this.compareBigDecimal(xStr, zeroStr) > 0 ||
          this.compareBigDecimal(yStr, negRHalfStr) < 0 ||
          this.compareBigDecimal(yStr, zeroStr) > 0) {
        return false;
      }
      
      // Специальная обработка для точек на оси X (y=0)
      if (this.compareBigDecimal(yStr, zeroStr) === 0) {
        // На оси X все точки от -R до 0 попадают в треугольник
        return this.compareBigDecimal(xStr, negRStr) >= 0 && 
               this.compareBigDecimal(xStr, zeroStr) <= 0;
      }
      
      // Для остальных точек проверяем, что точка выше или на прямой
      // Прямая от (-R, 0) до (0, -R/2): y = -(x + R) / 2
      // Точка должна быть выше или на прямой: y >= -(x + R) / 2
      // Эквивалентно: 2y >= -(x + R) или 2y + x + R >= 0
      // Используем числовое вычисление для прямой, но точное сравнение границ
      const x = parseFloat(xStr);
      const y = parseFloat(yStr);
      const lineValue = y * 2 + x + r; // 2y + x + R
      const lineBound = 0;
      const lineValueStr = lineValue.toString();
      const lineBoundStr = lineBound.toString();
      return this.compareBigDecimal(lineValueStr, lineBoundStr) >= 0;
    }
    
    // 4 четверть (x>=0, y<=0): квадрат с левым верхним углом в (0,0), размером R x R
    // В математических координатах: от (0,0) до (R, -R)
    if (this.compareBigDecimal(xStr, zeroStr) >= 0 && this.compareBigDecimal(yStr, zeroStr) <= 0) {
      // Точное сравнение границ используя строковое сравнение
      const xInRange = this.compareBigDecimal(xStr, zeroStr) >= 0 && 
                       this.compareBigDecimal(xStr, rStr) <= 0;
      const yInRange = this.compareBigDecimal(yStr, negRStr) >= 0 && 
                       this.compareBigDecimal(yStr, zeroStr) <= 0;
      return xInRange && yInRange;
    }
    
    return false;
  }
  
  // Старая функция для обратной совместимости (если используется где-то еще)
  private checkHit(x: number, y: number, r: number): boolean {
    return this.checkHitPrecise(x.toString(), y.toString(), r);
  }
  
  // Получить отфильтрованные результаты по выбранным R
  getFilteredResults(): Result[] {
    if (this.selectedR.length === 0) {
      return [];
    }
    return this.results.filter(result => this.selectedR.includes(result.r));
  }
  
  // Получить пагинированные результаты
  getPaginatedResults(): Result[] {
    const filtered = this.getFilteredResults();
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    return filtered.slice(startIndex, endIndex);
  }
  
  // Получить общее количество страниц
  getTotalPages(): number {
    const filtered = this.getFilteredResults();
    return Math.max(1, Math.ceil(filtered.length / this.itemsPerPage));
  }
  
  // Перейти на страницу
  goToPage(page: number): void {
    const totalPages = this.getTotalPages();
    if (page >= 1 && page <= totalPages) {
      this.currentPage = page;
    }
  }
  
  // Перейти на предыдущую страницу
  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }
  
  // Перейти на следующую страницу
  nextPage(): void {
    const totalPages = this.getTotalPages();
    if (this.currentPage < totalPages) {
      this.currentPage++;
    }
  }
  
  // Получить порядковый номер записи (учитывая что новые записи вверху)
  getRecordNumber(index: number): number {
    const filtered = this.getFilteredResults();
    const totalResults = filtered.length;
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    // Номер = общее количество - индекс в общем списке
    return totalResults - (startIndex + index);
  }
  
  // Получить массив номеров страниц для отображения
  getPageNumbers(): number[] {
    const totalPages = this.getTotalPages();
    const pages: number[] = [];
    const maxVisible = 5; // Максимум видимых страниц
    
    if (totalPages <= maxVisible) {
      // Если страниц мало, показываем все
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Если страниц много, показываем умно
      if (this.currentPage <= 3) {
        // В начале
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push(-1); // Разделитель
        pages.push(totalPages);
      } else if (this.currentPage >= totalPages - 2) {
        // В конце
        pages.push(1);
        pages.push(-1); // Разделитель
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        // В середине
        pages.push(1);
        pages.push(-1); // Разделитель
        for (let i = this.currentPage - 1; i <= this.currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push(-1); // Разделитель
        pages.push(totalPages);
      }
    }
    
    return pages;
  }
  
  // Проверка, выбран ли радиус
  isRSelected(r: number): boolean {
    return this.selectedR.includes(r);
  }
  
  // Получить абсолютное значение радиуса для отрисовки
  getAbsR(r: number): number {
    return Math.abs(r);
  }
  
  // Проверить, нужно ли инвертировать координаты для отрисовки
  shouldInvert(r: number): boolean {
    return r < 0;
  }
  
  // Очистить историю результатов
  clearResults() {
    this.apiService.clearHistory().subscribe({
      next: () => {
        this.results = [];
        this.currentPage = 1;
        this.showNotification('История очищена', 'success');
      },
      error: (error) => {
        if (error.status === 401) {
          this.showNotification('Сессия истекла. Выполните вход снова', 'error');
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 2000);
        } else {
          this.showNotification('Ошибка при очистке истории', 'error');
        }
      }
    });
  }

  onCanvasClick(event: MouseEvent) {
    // Проверяем, выбран ли хотя бы один радиус
    if (this.selectedR.length === 0) {
      this.showNotification('Надо выбрать R', 'warning');
      return;
    }
    
    // Если не выбран X, это не критично - используем точные координаты клика
    
    const svg = event.currentTarget as SVGSVGElement;
    
    // Получаем координаты клика относительно SVG элемента
    let pointX: number, pointY: number;
    
    // Используем SVG API для точного преобразования координат (учитывает viewBox и масштабирование)
    if (svg.createSVGPoint && svg.getScreenCTM) {
      try {
        const svgPoint = svg.createSVGPoint();
        svgPoint.x = event.clientX;
        svgPoint.y = event.clientY;
        const ctm = svg.getScreenCTM();
        if (ctm) {
          const point = svgPoint.matrixTransform(ctm.inverse());
          pointX = point.x;
          pointY = point.y;
        } else {
          // Fallback: используем относительные координаты
          const rect = svg.getBoundingClientRect();
          const scaleX = this.svgSize / rect.width;
          const scaleY = this.svgSize / rect.height;
          pointX = (event.clientX - rect.left) * scaleX;
          pointY = (event.clientY - rect.top) * scaleY;
        }
      } catch (e) {
        // Fallback: используем относительные координаты
        const rect = svg.getBoundingClientRect();
        const scaleX = this.svgSize / rect.width;
        const scaleY = this.svgSize / rect.height;
        pointX = (event.clientX - rect.left) * scaleX;
        pointY = (event.clientY - rect.top) * scaleY;
      }
    } else {
      // Fallback: используем относительные координаты
      const rect = svg.getBoundingClientRect();
      const scaleX = this.svgSize / rect.width;
      const scaleY = this.svgSize / rect.height;
      pointX = (event.clientX - rect.left) * scaleX;
      pointY = (event.clientY - rect.top) * scaleY;
    }
    
    // Преобразуем координаты SVG в математические координаты
    // Центр SVG находится в (svgSize/2, svgSize/2)
    // Y инвертирован (в SVG Y растет вниз, в математике - вверх)
    const x = (pointX - this.svgSize / 2) / this.scale;
    const y = (this.svgSize / 2 - pointY) / this.scale;
    
    // Ограничиваем координаты диапазоном [-5, 5] (для валидации)
    const clampedX = Math.max(-5, Math.min(5, x));
    const clampedY = Math.max(-5, Math.min(5, y));
    
    // Округляем до 3 знаков после запятой в большую по модулю сторону (ТОЛЬКО при клике по графику)
    const xStr = this.roundTo3Decimals(clampedX);
    const yStr = this.roundTo3Decimals(clampedY);
    
    // Создаем точки для отправки на сервер
    const pointsToSend: PointDTO[] = [];
    
    for (const r of this.selectedR) {
      pointsToSend.push({
        x: xStr,
        y: yStr,
        r: r.toString(),
        click: true
      });
    }
    
    // Отправляем точки на сервер
    this.apiService.addPoints(pointsToSend).subscribe({
      next: (response: PointResponseDTO[]) => {
        // Преобразуем ответ сервера в формат Result
        const newResults: Result[] = response.map(p => ({
          x: p.x,
          y: p.y,
          r: parseFloat(p.r),
          hit: p.hit,
          timestamp: new Date(p.checkTime)
        }));
        
        // Добавляем новые результаты в начало списка
        this.results.unshift(...newResults);
        // Сбрасываем на первую страницу при добавлении новых результатов
        this.currentPage = 1;
        this.showNotification(`Добавлено ${newResults.length} точек`, 'success');
      },
      error: (error) => {
        if (error.status === 401) {
          this.showNotification('Сессия истекла. Выполните вход снова', 'error');
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 2000);
        } else if (error.status === 400) {
          this.showNotification('Ошибка валидации данных', 'error');
        } else {
          this.showNotification('Ошибка при отправке точек', 'error');
        }
      }
    });
  }

  logout() {
    this.apiService.logout().subscribe({
      next: () => {
        this.router.navigate(['/login']);
      },
      error: () => {
        // Даже если ошибка, все равно переходим на логин
        this.router.navigate(['/login']);
      }
    });
  }

  // Координаты для SVG
  get svgViewBox() {
    return `0 0 ${this.svgSize} ${this.svgSize}`;
  }

  // Преобразование координат для SVG
  svgX(x: number | string): number {
    const xNum = typeof x === 'string' ? parseFloat(x) : x;
    return this.svgSize / 2 + xNum * this.scale;
  }

  svgY(y: number | string): number {
    const yNum = typeof y === 'string' ? parseFloat(y) : y;
    return this.svgSize / 2 - yNum * this.scale;
  }
  
  // Получить массив значений для подписей осей
  getAxisLabels(): number[] {
    const labels: number[] = [];
    for (let i = -this.graphRange; i <= this.graphRange; i++) {
      if (i !== 0) {
        labels.push(i);
      }
    }
    return labels;
  }
}

