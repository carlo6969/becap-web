/* =====================================================================
   BE CAP STUDIO · LISTA DE PRECIOS
   Para cambiar un precio, edita solo el número y guarda el archivo.
   Todos los precios son en pesos mexicanos, por pieza (por gorra).
   ===================================================================== */
window.BECAP_PRECIOS = {

  // Tipo de entrega de las gorras personalizadas.
  // urgentePor: 'pedido' = el cargo se cobra una vez por pedido; 'gorra' = se cobra por cada gorra.
  entrega: {
    normalDias:  15,        // días después de confirmar el pedido (sin costo)
    urgenteDias: 5,         // días después de confirmar el pedido
    urgente:     60,        // cargo extra de la entrega urgente
    urgentePor:  'pedido'
  },

  // Precio de la gorra lisa (sin personalizar), por modelo.
  // Si lo dejas en 0, la cotización dice "precio de la gorra por confirmar".
  gorra: {
    'algodon-1':   200,   // Algodón 1 tono
    'algodon-2':   200,   // Algodón 2 tonos
    'deslavado-1': 200,   // Deslavado 1 tono
    'deslavado-2': 200    // Deslavado 2 tonos
  },

  // Texto (nombre o frase) en cualquier zona: frente, laterales o atrás.
  texto: {
    bordado3d: 38,
    bordado2d: 38,
    parche:    38,
    dtf:       38
  },

  // Logo (imagen que sube el cliente) en cualquier zona, según la técnica.
  logo: {
    bordado3d: 205,
    bordado2d: 185,
    parche:    205,
    dtf:       40
  }

};
