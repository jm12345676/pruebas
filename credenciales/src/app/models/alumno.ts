export type EstatusAlumno = 'Activo' | 'Baja';

export interface Alumno {
  id_alumno: number;
  fotografia: string;
  nombre: string;
  apellido_paterno: string;
  apellido_materno: string;
  nombre_completo?: string;
  matricula: string;
  numero_emergencia: string;
  id_escuela: number;
  nombre_escuela?: string;
  id_nivel: number;
  nombre_nivel?: string;
  estatus: EstatusAlumno;
  fecha_baja?: string | null;
  motivo_baja?: string | null;
  vigencia?: string | null;
}

export type CreateAlumno = Omit<
  Alumno,
  | 'id_alumno'
  | 'nombre_completo'
  | 'nombre_escuela'
  | 'nombre_nivel'
  | 'estatus'
  | 'fecha_baja'
  | 'motivo_baja'
>;
