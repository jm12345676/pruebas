import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Bitacora, CreateBitacora } from '../models/bitacora';

@Injectable({ providedIn: 'root' })
export class BitacoraService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/Bitacoras`;

  getAll(): Observable<Bitacora[]> {
    return this.http.get<Bitacora[]>(this.url);
  }

  getById(id: number): Observable<Bitacora> {
    return this.http.get<Bitacora>(`${this.url}/${id}`);
  }

  create(bitacora: CreateBitacora): Observable<Bitacora> {
    return this.http.post<Bitacora>(this.url, bitacora);
  }

  update(id: number, bitacora: CreateBitacora): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, bitacora);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
