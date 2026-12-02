export interface Escuela {
  id_escuela: number;
  nombre: string;
  direccion: string;
}

export type CreateEscuela = Omit<Escuela, 'id_escuela'>;
