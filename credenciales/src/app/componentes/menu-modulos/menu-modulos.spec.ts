import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { MenuModulos } from './menu-modulos';

@Component({
  standalone: true,
  template: ''
})
class TestRoute {}

describe('MenuModulos', () => {
  let componente: MenuModulos;
  let fixture: ComponentFixture<MenuModulos>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MenuModulos],
      providers: [
        provideRouter([
          { path: 'inicio', component: TestRoute },
          { path: 'maestros', component: TestRoute },
          { path: 'personal', component: TestRoute }
        ])
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    await router.navigateByUrl('/personal');
    fixture = TestBed.createComponent(MenuModulos);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('muestra las páginas al abrir el desplegable y navega al seleccionarlas', async () => {
    const boton = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(boton.textContent).toContain('Personal');

    boton.click();
    fixture.detectChanges();

    const enlaces = fixture.nativeElement.querySelectorAll('nav a');
    expect(enlaces.length).toBe(3);

    const enlaceMaestros = fixture.nativeElement.querySelector('a[href="/maestros"]') as HTMLAnchorElement;
    enlaceMaestros.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe('/maestros');
    expect(componente.abierto()).toBe(false);
  });
});
