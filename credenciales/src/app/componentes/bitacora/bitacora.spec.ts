import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { BitacoraService } from '../../services/bitacora.service';
import { BitacoraComponent } from './bitacora';

describe('Bitacora', () => {
  let component: BitacoraComponent;
  let fixture: ComponentFixture<BitacoraComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BitacoraComponent],
      providers: [{
        provide: BitacoraService,
        useValue: { getAll: () => of([]) }
      }, provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(BitacoraComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
