import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PointDTO {
  x: string;
  y: string;
  r: string;
  click: boolean;
}

export interface PointResponseDTO {
  x: string;
  y: string;
  r: string;
  hit: boolean;
  checkTime: string;
  executionTime: number;
}

export interface UserDTO {
  login: string;
  password: string;
}

export interface MessageDTO {
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = 'http://localhost:6260/WebLab4-0.0.1/api';

  constructor(private http: HttpClient) {}

  // Auth endpoints
  login(login: string, password: string): Observable<MessageDTO> {
    const userDTO: UserDTO = { login, password };
    return this.http.post<MessageDTO>(`${this.apiUrl}/auth/login`, userDTO, {
      withCredentials: true
    });
  }

  register(login: string, password: string): Observable<MessageDTO> {
    const userDTO: UserDTO = { login, password };
    return this.http.post<MessageDTO>(`${this.apiUrl}/auth/register`, userDTO, {
      withCredentials: true
    });
  }

  logout(): Observable<MessageDTO> {
    return this.http.post<MessageDTO>(`${this.apiUrl}/auth/logout`, {}, {
      withCredentials: true
    });
  }

  // Points endpoints
  addPoints(points: PointDTO[]): Observable<PointResponseDTO[]> {
    return this.http.post<PointResponseDTO[]>(`${this.apiUrl}/points`, points, {
      withCredentials: true
    });
  }

  getHistoryPage(page: number = 1, size: number = 8): Observable<PointResponseDTO[]> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    
    return this.http.get<PointResponseDTO[]>(`${this.apiUrl}/points`, {
      params,
      withCredentials: true
    });
  }

  getAllPoints(): Observable<PointResponseDTO[]> {
    return this.http.get<PointResponseDTO[]>(`${this.apiUrl}/points/all`, {
      withCredentials: true
    });
  }

  clearHistory(): Observable<MessageDTO> {
    return this.http.delete<MessageDTO>(`${this.apiUrl}/points`, {
      withCredentials: true
    });
  }
}

