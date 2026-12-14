import test from 'node:test';
import assert from 'node:assert/strict';
import { ObtenerMetricasKdsUseCase } from '../../src/application/use-cases/ObtenerMetricasKdsUseCase.js';
import { ValidationError } from '../../src/domain/exceptions/DomainErrors.js';

const AHORA = new Date('2026-12-05T12:00:00');

function haceMinutos(minutos) {
  return new Date(AHORA.getTime() - minutos * 60000);
}

function crearCasoDeUso(filas) {
  const detalleCuentaService = {
    async getKdsItems() {
      return filas;
    }
  };
  return new ObtenerMetricasKdsUseCase({ detalleCuentaService });
}

test('Métricas KDS - Sin pedidos activos todo da 0', async () => {
  const casoDeUso = crearCasoDeUso([]);

  const metricas = await casoDeUso.execute({ umbralDemoraMinutos: 15, fechaReferencia: AHORA });

  assert.deepEqual(metricas, {
    totalActivas: 0,
    porEstado: { recibidos: 0, preparacion: 0, listos: 0 },
    tiempoPromedioEsperaMin: 0,
    tiempoMaximoEsperaMin: 0,
    demoradasCount: 0,
    porcentajeDemoradas: 0
  });
});

test('Métricas KDS - Calcula conteos, promedio, máximo y porcentaje de demoras', async () => {
  const casoDeUso = crearCasoDeUso([
    { id: 1, cuenta_id: 1, plato_id: 1, estado: 'Enviado a Cocina', hora_envio: haceMinutos(5) },
    { id: 2, cuenta_id: 1, plato_id: 2, estado: 'En Preparación', hora_envio: haceMinutos(20) },
    { id: 3, cuenta_id: 2, plato_id: 3, estado: 'En Preparación', hora_envio: haceMinutos(10) },
    { id: 4, cuenta_id: 2, plato_id: 4, estado: 'Listo para Servir', hora_envio: haceMinutos(25) }
  ]);

  const metricas = await casoDeUso.execute({ umbralDemoraMinutos: 15, fechaReferencia: AHORA });

  assert.equal(metricas.totalActivas, 4);
  assert.deepEqual(metricas.porEstado, { recibidos: 1, preparacion: 2, listos: 1 });
  assert.equal(metricas.tiempoPromedioEsperaMin, 15);
  assert.equal(metricas.tiempoMaximoEsperaMin, 25);
  assert.equal(metricas.demoradasCount, 2);
  assert.equal(metricas.porcentajeDemoradas, 50);
});

test('Métricas KDS - Rechaza umbrales inválidos', async () => {
  const casoDeUso = crearCasoDeUso([]);

  for (const umbral of [0, -10, 'abc', 2.5]) {
    await assert.rejects(
      () => casoDeUso.execute({ umbralDemoraMinutos: umbral }),
      ValidationError
    );
  }
});
