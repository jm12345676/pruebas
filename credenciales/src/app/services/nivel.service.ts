import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CreateNivel, Nivel } from '../models/nivel';

@Injectable({ providedIn: 'root' })
export class NivelService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/Niveles`;

  getAll(): Observable<Nivel[]> {
    return this.http.get<Nivel[]>(this.url);
  }

  getById(id: number): Observable<Nivel> {
    return this.http.get<Nivel>(`${this.url}/${id}`);
  }

  create(nivel: CreateNivel): Observable<Nivel> {
    return this.http.post<Nivel>(this.url, nivel);
  }

  update(id: number, nivel: CreateNivel): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, nivel);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
