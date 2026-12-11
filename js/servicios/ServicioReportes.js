import { Cita } from '../modelo/Cita.js';
import { MedicionReserva } from '../modelo/MedicionReserva.js';

/** Indicadores para el administrador (RF09) y resultados de la medición del tiempo de reserva (RNF01) */
export class ServicioReportes {
  constructor(repositorio) { this.repositorio = repositorio; }

  indicadores() {
    const citas = this.repositorio.citas;
    const contar = estado => citas.filter(c => c.estado === estado).length;
    const inasistencias = contar(Cita.ESTADOS.INASISTENCIA);
    return {
      total: citas.length,
      realizadas: contar(Cita.ESTADOS.REALIZADA),
      canceladas: contar(Cita.ESTADOS.CANCELADA),
      inasistencias,
      porcentajeInasistencia: citas.length ? Math.round(inasistencias * 100 / citas.length) : 0,
    };
  }

  serviciosMasSolicitados() {
    const conteo = {};
    this.repositorio.citas.filter(c => c.ocupaAgenda).forEach(c => { conteo[c.servicio] = (conteo[c.servicio] || 0) + 1; });
    return Object.entries(conteo).sort((a, b) => b[1] - a[1]);
  }

  registrarMedicion(datos) {
    const medicion = new MedicionReserva(datos);
    this.repositorio.mediciones.push(medicion);
    this.repositorio.guardar();
    return medicion;
  }

  resumenMediciones() {
    const lista = this.repositorio.mediciones;
    if (!lista.length) return { cantidad: 0, promedio: 0, maximo: 0, minimo: 0, cumplen: 0, porcentaje: 0, lista };
    const tiempos = lista.map(m => m.segundos);
    const cumplen = lista.filter(m => m.cumple).length;
    return {
      cantidad: lista.length,
      promedio: Math.round(tiempos.reduce((a, b) => a + b, 0) / lista.length),
      maximo: Math.max(...tiempos),
      minimo: Math.min(...tiempos),
      cumplen,
      porcentaje: Math.round(cumplen * 100 / lista.length),
      lista,
    };
  }

  /** CSV de las mediciones para anexarlo como evidencia */
  medicionesCSV() {
    const filas = [['participante', 'segundos', 'cumple_menos_de_3_min', 'dispositivo', 'fecha']];
    this.repositorio.mediciones.forEach(m => filas.push([m.participante, m.segundos, m.cumple ? 'si' : 'no', m.dispositivo, m.fecha]));
    return filas.map(f => f.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  }
}
