import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Alumno, CreateAlumno } from '../models/alumno';

@Injectable({ providedIn: 'root' })
export class AlumnoService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/Alumnos`;

  getAll(): Observable<Alumno[]> {
    return this.http.get<Alumno[]>(this.url);
  }

  getById(id: number): Observable<Alumno> {
    return this.http.get<Alumno>(`${this.url}/${id}`);
  }

  create(alumno: CreateAlumno): Observable<Alumno> {
    return this.http.post<Alumno>(this.url, alumno);
  }

  update(id: number, alumno: CreateAlumno): Observable<void> {
    return this.http.put<void>(`${this.url}/${id}`, alumno);
  }

  darDeBaja(id: number, motivo: string): Observable<Alumno> {
    return this.http.patch<Alumno>(`${this.url}/${id}/baja`, { motivo_baja: motivo });
  }

  reactivar(id: number): Observable<Alumno> {
    return this.http.patch<Alumno>(`${this.url}/${id}/reactivar`, {});
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
