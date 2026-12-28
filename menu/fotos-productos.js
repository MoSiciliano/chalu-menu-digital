'use strict';

// Replace an illustrative entry with an individual photo using the same product key.
const productPhotos = (() => {
  function photo(src, alt, position = 'center', illustrative = true) {
    return { src: 'assets/' + src, alt, position, illustrative };
  }

  const croissants = photo('medialunas.webp', 'Vitrina de croissants dorados de Chálu');
  const hojaldre = photo('v5/laminado_06_croissants_colores.webp', 'Croissants de colores en una bandeja', 'center 47%');
  const trenza = photo('v5/laminado_01_trenza_pastelera_y_ddl_ref.webp', 'Trenza con crema pastelera y dulce de leche', 'center 57%');
  const roll = photo('v5/laminado_02_roll_pistacho.webp', 'Rolls de pistacho de Chálu sobre una tabla de madera', 'center 45%', false);
  const fosforitos = photo('editorial/mostrador-fosforitos.webp', 'Fosforitos hojaldrados con jamón y queso', 'center 82%', false);
  const croissantJYQ = photo('v5/laminado_03_croissant_jyq.webp', 'Croissant de jamón y queso de Chálu en un plato', 'center 84%', false);
  const tostado = photo('editorial/tostado-mesa.webp', 'Sándwich tostado servido en un plato', 'center 69%');
  const caprese = photo('editorial/sandwich-caprese.webp', 'Detalle de un sándwich con tomates y pesto', 'center 55%');
  const toston = photo('editorial/toston-palta.webp', 'Tostón de Chálu con palta', 'center 60%');
  const almuerzo = photo('editorial/mesa-almuerzos.webp', 'Plato de Chálu con hojas verdes y huevo', 'center 46%');
  const dulce = photo('editorial/dulce-frutos-mesa.webp', 'Plato dulce con frutos rojos y helado', 'center 53%');

  return {
    laminados: {
      croissant: croissants,
      'medialuna-xl': croissants,
      'danesa-con-pastelera-y-frutas': trenza,
      'pan-de-chocolate': hojaldre,
      'roll-de-pistacho-con-pastelera': roll,
      'roll-de-frambuesa-con-pastelera': hojaldre,
      'croissant-con-pastelera': trenza,
      'croissant-con-dulce-de-leche': trenza,
      'croissant-con-nutella': croissants
    },
    'salado-de-mostrador': {
      'scon-de-queso': tostado,
      chipa: { ...fosforitos, illustrative: true },
      'fosforito-con-jyq': fosforitos,
      'scon-con-jyq': tostado,
      'croissant-con-jyq': croissantJYQ
    },
    'dulce-de-cocina': {
      tostadas: tostado,
      'bowl-de-yogurt': dulce,
      'french-toast': dulce,
      'cookie-con-helado': dulce
    },
    almuerzos: {
      'wrap-caesar': caprese,
      'wrap-veggie': caprese,
      'ensalada-caesar': almuerzo,
      'ensalada-tibia': almuerzo,
      'club-sandwich': tostado
    },
    'de-cocina': {
      'sandwich-prensado': tostado,
      'medialuna-prensada': photo('editorial/medialuna-prensada.webp', 'Medialuna prensada de Chálu', 'center 38%'),
      'chipa-prensado': tostado,
      'tostado-gratinado': tostado,
      'tostado-clasico': photo('v5/salado_03_tostado_jyq_con_exprimido.webp', 'Tostado servido con exprimido', 'center 75%'),
      'tostado-caprese': caprese,
      ciabatta: caprese,
      'toston-de-palta': toston,
      'toston-vegano': toston,
      'super-bowl': almuerzo
    }
  };
})();
