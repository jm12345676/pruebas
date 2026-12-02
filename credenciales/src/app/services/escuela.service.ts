import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CreateEscuela, Escuela } from '../models/escuela';

@Injectable({ providedIn: 'root' })
export class EscuelaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/Escuelas`;

  getAll(): Observable<Escuela[]> {
    return this.http.get<Escuela[]>(this.url);
  }

  getById(id: number): Observable<Escuela> {
    return this.http.get<Escuela>(`${this.url}/${id}`);
  }

  create(escuela: CreateEscuela): Observable<Escuela> {
    return this.http.post<Escuela>(this.url, escuela);
  }

  update(id: number, escuela: CreateEscuela): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, escuela);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
