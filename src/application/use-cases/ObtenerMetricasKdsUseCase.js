import { Solicitud, ESTADOS_SOLICITUD } from '../../domain/entities/Solicitud.js';
import { ValidationError } from '../../domain/exceptions/DomainErrors.js';

export class ObtenerMetricasKdsUseCase {
  constructor({ detalleCuentaService } = {}) {
    if (!detalleCuentaService) {
      throw new ValidationError('ObtenerMetricasKdsUseCase necesita detalleCuentaService.');
    }
    this.detalleCuentaService = detalleCuentaService;
  }

  async execute({ umbralDemoraMinutos = 15, fechaReferencia = new Date() } = {}) {
    const umbral = Number(umbralDemoraMinutos);
    if (!Number.isInteger(umbral) || umbral <= 0) {
      throw new ValidationError('El umbral debe ser un número entero mayor a 0.');
    }

    const filas = await this.detalleCuentaService.getKdsItems([
      ESTADOS_SOLICITUD.ENVIADO_A_COCINA,
      ESTADOS_SOLICITUD.EN_PREPARACION,
      ESTADOS_SOLICITUD.LISTO_PARA_SERVIR
    ]);
    const solicitudes = filas.map(fila => new Solicitud(fila));

    let recibidos = 0;
    let preparacion = 0;
    let listos = 0;
    let sumaEspera = 0;
    let maximaEspera = 0;
    let demoradas = 0;

    for (const solicitud of solicitudes) {
      if (solicitud.estado === ESTADOS_SOLICITUD.ENVIADO_A_COCINA) {
        recibidos += 1;
      } else if (solicitud.estado === ESTADOS_SOLICITUD.EN_PREPARACION) {
        preparacion += 1;
      } else if (solicitud.estado === ESTADOS_SOLICITUD.LISTO_PARA_SERVIR) {
        listos += 1;
      }

      const espera = solicitud.calcularTiempoEsperaMinutos(fechaReferencia);
      sumaEspera += espera;
      if (espera > maximaEspera) {
        maximaEspera = espera;
      }

      if (solicitud.esDemorado(umbral, fechaReferencia)) {
        demoradas += 1;
      }
    }

    const total = solicitudes.length;
    let promedio = 0;
    let porcentaje = 0;
    if (total > 0) {
      promedio = Math.round(sumaEspera / total);
      porcentaje = Math.round((demoradas / total) * 100);
    }

    return {
      totalActivas: total,
      porEstado: { recibidos, preparacion, listos },
      tiempoPromedioEsperaMin: promedio,
      tiempoMaximoEsperaMin: maximaEspera,
      demoradasCount: demoradas,
      porcentajeDemoradas: porcentaje
    };
  }
}

export default ObtenerMetricasKdsUseCase;
