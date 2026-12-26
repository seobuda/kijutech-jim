// Ejemplo de categoría. Cómo se escribe una herramienta: docs/inventos/almacen.md
import { EJEMPLOS } from '../taller-guia.js';

export const titulo = 'Viajes';
export const icono = '🧳';
export default [
  {
    id: 'gastos_viaje',
    pide: [
      'Somos Ana, Luis y Marta de viaje: apunta lo que paga cada uno y dinos quién debe a quién',
      'Reparte los gastos del viaje entre los cuatro', 'Cuentas del fin de semana con los amigos', 'Quién tiene que pagar a quién',
      'Divide los gastos del grupo', 'Llévanos las cuentas de las vacaciones', 'Un bote para el viaje, que cada uno ponga lo suyo', 'Como Splitwise',
    ],
    para: 'Gastos que paga cada persona de un grupo y quién debe a quién. No sirve para una sola persona ni para dividir una única cuenta.',
    ajusta: { gente: 'quiénes son: [{"nombre":"Ana"}]' },
    invento: EJEMPLOS[0].invento,
    pruebas: [
      {
        con: { gente: ['Eva', 'Iker'] },
        lee: ['Eva', 'Iker', { no: 'Marta' }],
        pasos: [{ envia: 'Apuntar', valores: { que: 'Hotel', euros: 90, paga: 'Eva' } }, { lee: ['90 €', '45 €', 'Iker le da a Eva'] }, { quita: 'Hotel' }, { lee: ['Nadie debe nada'] }],
      },
    ],
  },
];
