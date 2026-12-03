/* Be Cap Studio · Ropa (playeras y sudaderas)
   Aquí se editan colores, tallas, técnicas y precios sin tocar el resto del código.

   PRECIOS: mientras un precio sea null, el simulador muestra "Precio por definir"
   y el cliente cotiza por WhatsApp. Cuando Be Cap pase precios, solo cambia null por el número:
     prendas.playera.precio = 180          → precio de la playera lisa (por pieza)
     prendas.playera.extraTalla = {XXL:20} → cargo extra por talla (opcional)
     prendas.playera.zonas[0].precio = {dtf:60}  → precio de estampar esa zona con DTF (por pieza)

   BORDADO: para activarlo más adelante, cambia activa:false por activa:true en "tecnicas"
   y agrega su precio en cada zona, por ejemplo precio:{dtf:60, bordado:90}.
*/
window.BECAP_ROPA = {
  whatsapp: '527712884753',
  tallas: ['S', 'M', 'L', 'XL', 'XXL'],
  tecnicas: [
    { id: 'dtf', nombre: 'Estampado DTF', desc: 'Impresión a todo color: logos, fotos y degradados', activa: true },
    { id: 'bordado', nombre: 'Bordado', desc: 'Próximamente', activa: false }
  ],
  prendas: {
    playera: {
      nombre: 'Playera',
      desc: 'Manga corta · cuello redondo',
      precio: null,
      extraTalla: {},
      specs: ['Tallas S a XXL', 'Cuello redondo', 'Manga corta', '12 colores'],
      colores: [
        { n: 'Negro', hex: '#1b1b1a' },
        { n: 'Verde olivo', hex: '#5f5a43' },
        { n: 'Arena', hex: '#e2d5c2' },
        { n: 'Rojo', hex: '#b01220' },
        { n: 'Café', hex: '#45302a' },
        { n: 'Gris jaspe', hex: '#aaa7a3', jaspe: true },
        { n: 'Lila', hex: '#b5a7cf' },
        { n: 'Verde militar', hex: '#6d7444' },
        { n: 'Marino', hex: '#1e2738' },
        { n: 'Verde bosque', hex: '#41412f' },
        { n: 'Marfil', hex: '#ede7dc' },
        { n: 'Blanco', hex: '#f8f7f4' }
      ],
      zonas: [
        { id: 'frente', nombre: 'Frente', vista: 'front', cm: [28, 35], precio: { dtf: null } },
        { id: 'pecho', nombre: 'Pecho izquierdo', vista: 'front', cm: [9, 9], precio: { dtf: null } },
        { id: 'espalda', nombre: 'Espalda', vista: 'back', cm: [30, 40], precio: { dtf: null } },
        { id: 'nuca', nombre: 'Nuca', vista: 'back', cm: [8, 4], precio: { dtf: null } }
      ]
    },
    sudadera: {
      nombre: 'Sudadera',
      desc: 'Con gorro y bolsa canguro',
      precio: null,
      extraTalla: {},
      specs: ['Tallas S a XXL', 'Con gorro', 'Bolsa canguro', '9 colores'],
      colores: [
        { n: 'Negro', hex: '#181818' },
        { n: 'Marino', hex: '#161e2d' },
        { n: 'Rojo', hex: '#a8121b' },
        { n: 'Rosa', hex: '#efb2b3' },
        { n: 'Beige', hex: '#dccab3' },
        { n: 'Royal', hex: '#123c95' },
        { n: 'Blanco', hex: '#f4f2ef' },
        { n: 'Gris jaspe', hex: '#a3a09a', jaspe: true },
        { n: 'Lila', hex: '#ab96c8' }
      ],
      zonas: [
        { id: 'frente', nombre: 'Frente', vista: 'front', cm: [25, 25], precio: { dtf: null } },
        { id: 'pecho', nombre: 'Pecho izquierdo', vista: 'front', cm: [9, 9], precio: { dtf: null } },
        { id: 'espalda', nombre: 'Espalda', vista: 'back', cm: [30, 34], precio: { dtf: null } }
      ]
    }
  }
};
