// Tipos de plan. Cómo se escriben: server/planes/index.js. Todo lo que hay aquí se comprueba con scripts/inventos/planes.mjs.
const varios = (c) => (c.personas ?? 0) > 1 || (c.gente?.length ?? 0) > 1;

export default [
  {
    id: 'viaje', nombre: 'Viaje', icono: '🧳',
    para: 'irse unos días a algún sitio, por placer o por trabajo: una escapada, unas vacaciones, un viaje con amigos',
    comun: { destino: {}, salida: {}, vuelta: {}, dias: {}, gente: {}, personas: {}, presupuesto: {} },
    importa: ['salida', 'destino', 'presupuesto'],
    herramientas: [
      { id: 'cuenta_atras_vacaciones' },
      { id: 'itinerario', datos: { dias: 1 } },
      { id: 'maleta', datos: { dias: 1 } },
      { id: 'presupuesto_viaje', datos: { tope: 0, dias: 1 } },
      { id: 'gastos_viaje', si: varios },
      { id: 'reservas_viaje' },
    ],
    mas: ['documentos_viaje', 'sitios_por_visitar', 'reparto_habitaciones', 'gasolina_viaje', 'coche_a_punto', 'turnos_conducir', 'frases_idiomas', 'dia_de_playa', 'diario_viaje', 'gastos_viaje'],
  },
  {
    id: 'camping', nombre: 'Camping', icono: '⛺',
    para: 'ir de camping o en furgoneta: tienda, bungaló, dormir al aire libre',
    comun: { destino: {}, salida: {}, vuelta: {}, dias: {}, gente: {}, personas: {}, presupuesto: {} },
    importa: ['salida', 'destino'],
    herramientas: [
      { id: 'cuenta_atras_vacaciones' },
      { id: 'lista_camping' },
      { id: 'coche_a_punto' },
      { id: 'lista_compra', nombre: 'Comida para el camping' },
      { id: 'gastos_viaje', si: varios },
      { id: 'presupuesto_viaje', si: (c) => !varios(c), datos: { tope: 0, dias: 1 } },
      { id: 'itinerario', datos: { dias: 1 } },
    ],
    mas: ['turnos_conducir', 'gasolina_viaje', 'ruta_senderismo', 'dia_de_playa', 'quien_trae_que', 'presupuesto_viaje', 'gastos_viaje'],
  },
  {
    id: 'camino', nombre: 'Camino de Santiago', icono: '🥾',
    para: 'hacer el Camino de Santiago a pie',
    comun: { salida: { etiqueta: 'Empiezas', pregunta: '¿Qué día empiezas a andar?' }, vuelta: {}, dias: {}, gente: {}, personas: {}, presupuesto: {} },
    importa: ['salida', 'presupuesto'],
    herramientas: [
      { id: 'camino_santiago' },
      { id: 'cuenta_atras_vacaciones', datos: { motivo: 'el Camino' } },
      { id: 'lista_marcar', nombre: 'La mochila', datos: { titulo_: 'La mochila', cosas: ['Botas ya usadas', 'Calcetines sin costuras', 'Credencial del peregrino', 'Saco de dormir ligero', 'Chubasquero', 'Chanclas para la ducha', 'Agujas, gasas y vaselina para los pies', 'Crema solar y gorra', 'Toalla que seque rápido', 'DNI y tarjeta sanitaria', 'Batería para el móvil', 'Bastones'].map((que) => ({ que })) } },
      { id: 'diario_entrenos', nombre: 'Entrenar para el Camino', datos: { deportes: ['Andar', 'Subir cuestas', 'Bici', 'Gimnasio'] } },
      { id: 'reservas_viaje', nombre: 'Albergues y billetes' },
      { id: 'gastos_viaje', si: varios },
      { id: 'presupuesto_viaje', datos: { tope: 0, dias: 1, destino: 'Santiago' }, une: { destino: null } },
    ],
    mas: ['ruta_senderismo', 'diario_viaje', 'gastos_viaje'],
  },
];
