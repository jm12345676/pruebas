export const TIPOS_PERSONAL = [
  'Maestro',
  'Administrativo',
  'Intendente',
  'Directivo',
  'Prefectura',
  'Mantenimiento'
] as const;

export type TipoPersonal = (typeof TIPOS_PERSONAL)[number];

export interface Personal {
  id_personal: number;
  clave: string;
  num_empleado: string;
  nombre: string;
  cedula_fiscal: string;
  tipo_personal: TipoPersonal;
  puesto: string;
  especialidad: string;
  departamento: string;
  sede: string;
  nivel: string;
  fotografia: string;
  telefono_emergencia: string;
  activo: boolean;
}

export type CreatePersonal = Omit<Personal, 'id_personal'>;