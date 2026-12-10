export interface Maestro {
  id_maestro: number;
  clave: string;
  num_empleado: string;
  nombre: string;
  cedula_fiscal: string;
  puesto: string;
  especialidad: string;
  departamento: string;
  sede: string;
  nivel: string;
  fotografia: string;
  telefono_emergencia: string;
  activo: boolean;
}

export type CreateMaestro = Omit<Maestro, 'id_maestro'>;