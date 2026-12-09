import { Routes } from '@angular/router';
import { GestionCredenciales } from './componentes/gestion-credenciales/gestion-credenciales';
import { Credenciales } from './componentes/credenciales/credenciales';
import { Niveles } from './componentes/niveles/niveles';
import { BitacoraComponent } from './componentes/bitacora/bitacora';
import { CrearAlumno } from './componentes/crearalumnos/crearalumnos';
import { EditarAlumno } from './componentes/editaralumno/editaralumno';
import { ListaPersonal } from './componentes/lista-personal/lista-personal';
import { ListaMaestros } from './componentes/lista-maestros/lista-maestros';
import { CredencialPersonal } from './componentes/credencial-personal/credencial-personal';
import { CredencialMaestro } from './componentes/credencial-maestro/credencial-maestro';

export const routes: Routes = [
  { path: '', redirectTo: 'inicio', pathMatch: 'full' },

  { path: 'inicio', component: GestionCredenciales },

  { path: 'credencial/:matricula', component: Credenciales },

  { path: 'niveles', component: Niveles },

  { path: 'bitacora', component: BitacoraComponent },

  { path: 'crearalumnos', component: CrearAlumno },

  { path: 'editaralumno/:id', component: EditarAlumno },

  { path: 'maestros', component: ListaMaestros },

  { path: 'maestros/credencial/:id', component: CredencialMaestro },

  { path: 'personal', component: ListaPersonal, data: { modo: 'personal' } },

  { path: 'personal/credencial/:id', component: CredencialPersonal },

  { path: '**', redirectTo: 'inicio' }
];