#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Genera /home/claude/seed/contenido-chalu.json a partir del contenido transcrito
de /home/claude/chalu-v35-original/.

Los precios se escriben acá EXACTAMENTE como figuran en el archivo original
(string formateado) y la conversion a centavos la hace cents()/sizes().
Asi el JSON nunca tiene un numero tipeado a mano.

Reglas aplicadas (ver informe-extraccion.md):
- Precio en centavos, entero. Sin precio real -> null + precioPendiente true.
- Nada inventado. Dato ausente -> null.
- origen obligatorio por producto.
- Conflicto de PRECIO entre archivos -> gana index.html.
- Texto que chalu-editorial.js reescribe en runtime -> gana el texto renderizado
  (es lo que lee el cliente). Ambas versiones quedan en el informe.
- esFotoReal sale del flag `illustrative` de fotos-productos.js (invertido).
"""

import json
import re
import os

SALIDA = '/home/claude/seed/contenido-chalu.json'


def cents(precio_str):
    """'$7.600' -> 760000. Devuelve int."""
    if precio_str is None:
        return None
    m = re.fullmatch(r'\$([\d.]+)', precio_str.strip())
    if not m:
        raise ValueError('precio no reconocido: %r' % precio_str)
    entero = int(m.group(1).replace('.', ''))
    return entero * 100


def precios(unico=None, S=None, M=None, L=None):
    return {
        'unico': cents(unico),
        'S': cents(S),
        'M': cents(M),
        'L': cents(L),
    }


SIN_PRECIO = {'unico': None, 'S': None, 'M': None, 'L': None}

# --------------------------------------------------------------------------
# Fotos de fotos-productos.js (src ya con el prefijo 'assets/' que agrega photo()).
# esFotoReal = not illustrative
# --------------------------------------------------------------------------
def foto(archivo, alt, posicion, es_real):
    return {
        'archivo': archivo,
        'alt': alt,
        'esFotoReal': es_real,
        'posicion': posicion,
    }


F_CROISSANTS = lambda: foto('assets/medialunas.webp',
                            'Vitrina de croissants dorados de Chálu', 'center', False)
F_HOJALDRE = lambda: foto('assets/v5/laminado_06_croissants_colores.webp',
                          'Croissants de colores en una bandeja', 'center 47%', False)
F_TRENZA = lambda: foto('assets/v5/laminado_01_trenza_pastelera_y_ddl_ref.webp',
                        'Trenza con crema pastelera y dulce de leche', 'center 57%', False)
F_ROLL = lambda: foto('assets/v5/laminado_02_roll_pistacho.webp',
                      'Rolls de pistacho de Chálu sobre una tabla de madera', 'center 45%', True)
F_FOSFORITOS = lambda: foto('assets/editorial/mostrador-fosforitos.webp',
                            'Fosforitos hojaldrados con jamón y queso', 'center 82%', True)
F_FOSFORITOS_ILUS = lambda: foto('assets/editorial/mostrador-fosforitos.webp',
                                 'Fosforitos hojaldrados con jamón y queso', 'center 82%', False)
F_CROISSANT_JYQ = lambda: foto('assets/v5/laminado_03_croissant_jyq.webp',
                               'Croissant de jamón y queso de Chálu en un plato', 'center 84%', True)
F_TOSTADO = lambda: foto('assets/editorial/tostado-mesa.webp',
                         'Sándwich tostado servido en un plato', 'center 69%', False)
F_CAPRESE = lambda: foto('assets/editorial/sandwich-caprese.webp',
                         'Detalle de un sándwich con tomates y pesto', 'center 55%', False)
F_TOSTON = lambda: foto('assets/editorial/toston-palta.webp',
                        'Tostón de Chálu con palta', 'center 60%', False)
F_ALMUERZO = lambda: foto('assets/editorial/mesa-almuerzos.webp',
                          'Plato de Chálu con hojas verdes y huevo', 'center 46%', False)
F_DULCE = lambda: foto('assets/editorial/dulce-frutos-mesa.webp',
                       'Plato dulce con frutos rojos y helado', 'center 53%', False)
F_MEDIALUNA_PRENSADA = lambda: foto('assets/editorial/medialuna-prensada.webp',
                                    'Medialuna prensada de Chálu', 'center 38%', False)
F_TOSTADO_EXPRIMIDO = lambda: foto('assets/v5/salado_03_tostado_jyq_con_exprimido.webp',
                                   'Tostado servido con exprimido', 'center 75%', False)


def prod(nombre, orden, origen, descripcion=None, pr=None, pendiente=False,
         disponibilidad='siempre', dias=None, nota=None, ft=None,
         sin_etiquetar=None):
    return {
        'nombre': nombre,
        'descripcion': descripcion,
        'orden': orden,
        'precios': pr if pr is not None else dict(SIN_PRECIO),
        'preciosSinEtiquetar': sin_etiquetar,
        'precioPendiente': pendiente,
        'disponibilidad': disponibilidad,
        'diasDisponibles': dias,
        'notaDisponibilidad': nota,
        'foto': ft,
        'origen': origen,
    }


# ==========================================================================
# CATEGORIAS
# ==========================================================================
categorias = []


def cat(nombre, slug, recorrido, grupo, aviso, productos):
    categorias.append({
        'nombre': nombre,
        'slug': slug,
        'recorrido': recorrido,
        'grupo': grupo,
        'orden': len(categorias) + 1,
        'avisoDisponibilidad': aviso,
        'productos': productos,
    })


BEB = 'para_tomar_algo'
COM = 'para_comer'
CMB = 'combos'

# --- 1. Café -------------------------------------------------------------
# Unica categoria cuyo dato vive solo en menu-data.js (no esta en index.html).
cat('Café', 'cafe', BEB, None, None, [
    prod('Espresso', 1, 'menu-data.js:2 cafe[0]',
         descripcion='Un shot de café, corto e intenso.',
         sin_etiquetar=[cents('$4.300'), cents('$4.800')]),
    prod('Americano', 2, 'menu-data.js:3 cafe[1]',
         descripcion='Solo café.', pr=precios(M='$5.000', L='$5.300')),
    prod('Cortado', 3, 'menu-data.js:4 cafe[2]',
         descripcion='Con leche texturizada.',
         pr=precios(S='$4.900', M='$6.000', L='$6.200')),
    prod('Flat white', 4, 'menu-data.js:5 cafe[3]',
         descripcion='Más café que leche.', pr=precios(M='$6.000', L='$6.200')),
    prod('Cappuccino', 5, 'menu-data.js:6 cafe[4] (nombre renderizado por carta.js:78/79)',
         descripcion='Mitad y mitad.', pr=precios(M='$5.500', L='$6.100'),
         ft={'archivo': 'assets/cappuccino.webp',
             'alt': 'Cappuccino de Chálu en taza roja',
             'esFotoReal': None,
             'posicion': None}),
    prod('Latte', 6, 'menu-data.js:7 cafe[5]',
         descripcion='Más leche que café.', pr=precios(L='$6.000')),
    prod('Mocaccino', 7, 'menu-data.js:8 cafe[6]',
         descripcion='Capu con ganache de chocolate.',
         pr=precios(M='$5.600', L='$6.200')),
])

# --- 2. Especiales -------------------------------------------------------
# Precio de index.html; descripcion de menu-data.js (chalu-editorial.js:119-131
# la inyecta en la lista visible). Precios coinciden en ambos archivos.
_esp = 'index.html:46 #especiales .beverage-list63 li:nth-child(%d) + menu-data.js:%d especiales[%d]'
cat('Especiales', 'especiales', BEB, 'Más bebidas.', 'Tamaño L', [
    prod('Caramel Latte', 1, _esp % (1, 12, 0),
         'Almíbar de caramelo casero y vainilla.', precios(unico='$7.600')),
    prod('Capu de Avellanas', 2, _esp % (2, 13, 1),
         'Almíbar de avellanas casero y avellanas tostadas.', precios(unico='$7.600')),
    prod('Nutelatte', 3, _esp % (3, 14, 2),
         'Nutella, almíbar de avellanas y crema.', precios(unico='$7.600')),
    prod('Latte Pistacho', 4, _esp % (4, 15, 3),
         'Pasta de pistachos casera.', precios(unico='$7.600')),
])

# --- 3. Sin café ---------------------------------------------------------
_sc = 'index.html:46 #sin-cafe .beverage-list63 li:nth-child(%d) + menu-data.js:%d sinCafe[%d]'
cat('Sin café', 'sin-cafe', BEB, 'Más bebidas.', 'Chocochalu: fría o caliente.', [
    prod('Chocochalu', 1, _sc % (1, 19, 0),
         'Fría o caliente, con ganache de chocolate.', precios(unico='$7.500')),
    prod('Limonada', 2, _sc % (2, 20, 1), 'Limón y menta.', precios(unico='$6.000')),
    prod('Pink Limonada', 3, _sc % (3, 21, 2),
         'Limón, menta y flor de jamaica.', precios(unico='$6.000')),
    prod('Limonada de Frutos Rojos', 4, _sc % (4, 22, 3),
         'Limón, menta y frutos rojos.', precios(unico='$6.000')),
    prod('Exprimido de Naranjas', 5, _sc % (5, 23, 4),
         'Fruta natural, exprimida todos los días.', precios(unico='$6.000')),
    prod('Smoothie Maracuyá', 6, _sc % (6, 24, 5),
         'Naranja, mango y maracuyá.', precios(unico='$8.000')),
    prod('Smoothie Frutos Rojos', 7, _sc % (7, 25, 6),
         'Naranja, frutos rojos y banana.', precios(unico='$8.000')),
    prod('Licuados', 8, _sc % (8, 26, 7),
         'Banana, durazno o frutilla, con agua, leche o jugo de naranjas.',
         precios(unico='$8.000')),
    # menu-data.js trae descripcion '' -> null, no se inventa texto.
    prod('Agua o Gaseosa', 9, _sc % (9, 27, 8), None, precios(unico='$4.300')),
])

# --- 4. Té ---------------------------------------------------------------
# Nota: el HTML dice 'Fríos o calientes.' y chalu-editorial.js:110 lo reemplaza
# por el aside 'Puede ser frío o caliente.' -> gana el texto renderizado.
_te = 'index.html:46 #te .beverage-list63 li:nth-child(%d) + menu-data.js:%d te[%d]'
cat('Té', 'te', BEB, 'Más bebidas.', 'Puede ser frío o caliente.', [
    prod('Matcha Latte', 1, _te % (1, 31, 0),
         'Matcha japonés de grado ceremonial con leche texturizada.',
         precios(unico='$7.500')),
    prod('Frutas de la Patagonia', 2, _te % (2, 32, 1),
         'Té negro, rosa mosqueta, frutos rojos y cascaritas de naranja.',
         precios(unico='$5.000')),
    prod('Chai Latte', 3, _te % (3, 33, 2),
         'Té negro especiado con leche texturizada.', precios(unico='$5.000')),
    prod('Blend de Chocolate y Naranja', 4, _te % (4, 34, 3),
         'Té negro, chocolate, naranja y miel.', precios(unico='$5.000')),
    prod('Ananá y Coco', 5, _te % (5, 35, 4),
         'Té verde con ananá y coco.', precios(unico='$5.000')),
    prod('Té Verde', 6, _te % (6, 36, 5), None, precios(unico='$5.000')),
    prod('Té Negro', 7, _te % (7, 37, 6), None, precios(unico='$5.000')),
    prod('Té Hibiscus', 8, _te % (8, 38, 7), None, precios(unico='$5.000')),
])

# --- 5. De temporada -----------------------------------------------------
# 'Strawbery' en el HTML; chalu-editorial.js:129 lo corrige a 'Strawberry' en
# pantalla -> se guarda el nombre renderizado.
# La nota del HTML ('Una imagen de nuestros sabores. Tamaño L.') la pisa
# chalu-editorial.js:132 con 'Tamaño L'.
_tp = 'index.html:46 #season-host .beverage-list63 li:nth-child(%d) + menu-data.js:%d temporada[%d]'
cat('De temporada.', 'temporada', BEB, None, 'Tamaño L', [
    prod('Latte de Lavanda', 1, _tp % (1, 42, 0),
         'Almíbar de lavanda casero y cold foam de lavanda.', precios(unico='$8.000')),
    prod('Latte de Chocotorta', 2, _tp % (2, 43, 1),
         'Crema de chocotorta y Chocolina.', precios(unico='$8.000')),
    prod('Strawberry Matcha', 3, _tp % (3, 44, 2) + ' (nombre corregido por chalu-editorial.js:129)',
         'Matcha con reducción y cold foam de frutillas.', precios(unico='$8.000')),
    prod('Strawberry Milkshake', 4, _tp % (4, 45, 3) + ' (nombre corregido por chalu-editorial.js:129)',
         'Batido de frutillas con helado y crema.', precios(unico='$9.000')),
    prod('Dulce de Leche Milkshake', 5, _tp % (5, 46, 4),
         'Batido de dulce de leche granizado con helado y crema.', precios(unico='$9.000')),
])

# --- 6. Combos / Desayunos ----------------------------------------------
# Los 7 items tienen precio propio, asi que van como productos de categoria.
# El horario y la inclusion de bebida son de la categoria.
_des = 'index.html:46 #desayunos .food-list62 li:nth-child(%d)'
cat('Combos / Desayunos', 'desayunos', CMB, None,
    '7:30 a 11 hs. Incluyen bebida (Latte, Capu o Chocochalu) + mini exprimido.', [
        prod('Tostón de Palta', 1, _des % 1, None, precios(unico='$17.000')),
        prod('Medialuna XL', 2, _des % 2, None, precios(unico='$9.000')),
        prod('Tostado Clásico', 3, _des % 3, None, precios(unico='$15.000')),
        prod('Yogurt', 4, _des % 4 + ' + chalu-editorial.js:81 (descripción)',
             'Con fruta de estación.', precios(unico='$14.000')),
        prod('Super Bowl', 5, _des % 5 + ' + chalu-editorial.js:82 (descripción)',
             'Tostada de masa madre, huevos revueltos, tomates cherry, palta, '
             'panceta crocante y rúcula.', precios(unico='$19.000')),
        prod('Chipá', 6, _des % 6, None, precios(unico='$8.900')),
        prod('Croissant con JYQ', 7, _des % 7, None, precios(unico='$11.500')),
    ])

# --- 7. Cookies ----------------------------------------------------------
# chalu-editorial.js:86 renombra el h2 de la seccion a 'Pastelería' y :89
# reemplaza el aviso de disponibilidad. Se guarda lo renderizado.
AVISO_PASTELERIA = ('La producción cambia todos los días. Consultá en la vitrina '
                    'la selección de hoy y los especiales del fin de semana.')
cat('Cookies', 'cookies', COM, 'Pastelería', AVISO_PASTELERIA, [
    prod('Clásica', 1, 'index.html:93 #cookies li#cookie-clasica', None, precios(unico='$5.200')),
    prod('Brownie', 2, 'index.html:93 #cookies li#cookie-brownie', None, precios(unico='$5.200')),
    prod('Pistachos con centro de crema de pistachos', 3,
         'index.html:93 #cookies li#cookie-pistachos', None, precios(unico='$6.800')),
    prod('Red velvet con centro de queso crema', 4,
         'index.html:93 #cookies li#cookie-red-velvet', None, precios(unico='$6.300')),
])

# --- 8. Tortas -----------------------------------------------------------
# h3 del HTML: 'Tortas y porciones'; chalu-editorial.js:90 lo renombra a 'Tortas'.
# Los 6 precios son el centinela 'Precio pendiente'.
# Fotos: carrusel de index.html:97-102, pareado por data-variety.
# data-illustrative presente -> esFotoReal false.
_tor = 'index.html:114 #tortas .food-list62 li[data-tortas-variety="%s"]'
_torf = ' + index.html:%d #tortas-fotos li[data-variety="%s"] (foto)'
cat('Tortas', 'tortas', COM, 'Pastelería',
    'La selección cambia cada día; consultá la vitrina.', [
        prod('Húmeda de pistachos', 1,
             (_tor % 'Húmeda de pistachos') + (_torf % (98, 'Húmeda de pistachos')),
             None, None, pendiente=True, disponibilidad='variable_stock',
             ft=foto('assets/editorial/tortas-capas-cacao.webp',
                     'Porción de torta con capas oscuras y relleno cremoso',
                     '50% 77%', False)),
        prod('Matilda', 2,
             (_tor % 'Matilda') + (_torf % (97, 'Matilda')),
             None, None, pendiente=True, disponibilidad='variable_stock',
             ft=foto('assets/matilda.webp',
                     'Matilda, porción de chocolate en capas sobre un plato azul',
                     '53% 76%', True)),
        prod('Carrot cake', 3,
             (_tor % 'Carrot cake') + (_torf % (99, 'Carrot cake')),
             None, None, pendiente=True, disponibilidad='variable_stock',
             ft=foto('assets/editorial/tortas-frutos-rojos.webp',
                     'Porción de cheesecake con cubierta de frutos rojos',
                     '48% 53%', False)),
        prod('Red velvet', 4,
             (_tor % 'Red velvet') + (_torf % (100, 'Red velvet')),
             None, None, pendiente=True, disponibilidad='variable_stock',
             ft=foto('assets/torta-frutos.webp',
                     'Porción de cheesecake con frutos rojos en un plato',
                     '55% 59%', False)),
        prod('Amanda', 5,
             (_tor % 'Amanda') + (_torf % (101, 'Amanda')),
             None, None, pendiente=True, disponibilidad='variable_stock',
             ft=foto('assets/editorial/tortas-capas-cacao.webp',
                     'Porción de torta con capas oscuras y relleno cremoso',
                     '50% 77%', False)),
        prod('Banoffee', 6,
             (_tor % 'Banoffee') + (_torf % (102, 'Banoffee')),
             None, None, pendiente=True, disponibilidad='variable_stock',
             ft=foto('assets/editorial/tortas-frutos-rojos.webp',
                     'Porción de cheesecake con cubierta de frutos rojos',
                     '54% 53%', False)),
    ])

# --- 9. Laminados --------------------------------------------------------
_lam = 'index.html:115 #laminados li[data-product="%s"] + fotos-productos.js:%d (foto)'
cat('Laminados', 'laminados', COM, 'Pastelería',
    'Los fines de semana sacamos especiales — consultá y no te los pierdas.', [
        prod('Croissant', 1, _lam % ('croissant', 23), None,
             precios(unico='$5.500'), ft=F_CROISSANTS()),
        prod('Medialuna XL', 2, _lam % ('medialuna-xl', 24), None,
             precios(unico='$3.900'), ft=F_CROISSANTS()),
        prod('Danesa con pastelera y frutas', 3, _lam % ('danesa-con-pastelera-y-frutas', 25),
             None, precios(unico='$7.300'), ft=F_TRENZA()),
        prod('Pan de chocolate', 4, _lam % ('pan-de-chocolate', 26), None,
             precios(unico='$7.300'), ft=F_HOJALDRE()),
        prod('Roll de pistacho con pastelera', 5, _lam % ('roll-de-pistacho-con-pastelera', 27),
             None, precios(unico='$7.000'), ft=F_ROLL()),
        prod('Roll de frambuesa con pastelera', 6, _lam % ('roll-de-frambuesa-con-pastelera', 28),
             None, precios(unico='$7.000'), ft=F_HOJALDRE()),
        prod('Croissant con pastelera', 7, _lam % ('croissant-con-pastelera', 29), None,
             precios(unico='$7.800'), ft=F_TRENZA()),
        prod('Croissant con dulce de leche', 8, _lam % ('croissant-con-dulce-de-leche', 30),
             None, precios(unico='$7.800'), ft=F_TRENZA()),
        prod('Croissant con nutella', 9, _lam % ('croissant-con-nutella', 31), None,
             precios(unico='$8.500'), ft=F_CROISSANTS()),
    ])

# --- 10/11. Dulce de cocina ---------------------------------------------
# Descripciones: gana index.html (rule 4). menu-data.js `dulce` trae otra
# redaccion para Tostadas y French toast -> conflicto anotado en el informe.
cat('Para empezar', 'dulce-de-cocina-para-empezar', COM, 'Dulce de cocina', None, [
    prod('Tostadas', 1,
         'index.html:122 #dulce-de-cocina li[data-product="tostadas"] + fotos-productos.js:41 (foto)',
         'Pan de masa madre o de molde con semillas, con dos dips a elección: '
         'queso, manteca, mermelada o dulce de leche.',
         precios(unico='$7.900'), ft=F_TOSTADO()),
    prod('Bowl de yogurt', 2,
         'index.html:123 #dulce-de-cocina li[data-product="bowl-de-yogurt"] + fotos-productos.js:42 (foto)',
         'Yogurt natural de búfala, fruta de estación, granola casera, '
         'banana caramelizada y miel.',
         precios(unico='$11.000'), ft=F_DULCE()),
])

cat('Algo más dulce', 'dulce-de-cocina-algo-mas-dulce', COM, 'Dulce de cocina', None, [
    prod('French toast', 1,
         'index.html:127 #dulce-de-cocina li[data-product="french-toast"] + fotos-productos.js:43 (foto)',
         'Brioche pasado por huevos, leche y crema, dorado en manteca y '
         'caramelizado. Con fruta de estación, granola y helado.',
         precios(unico='$16.000'), ft=F_DULCE()),
    prod('Cookie con helado', 2,
         'index.html:128 #dulce-de-cocina li[data-product="cookie-con-helado"] + fotos-productos.js:44 (foto)',
         'Cookie brownie tibia, helado, salsa toffee y crocante de almendras.',
         precios(unico='$12.000'), ft=F_DULCE()),
])

# --- 12. De mostrador ----------------------------------------------------
# chipa comparte la foto de fosforitos pero marcada illustrative:true
# (fotos-productos.js:35) -> esFotoReal false, mientras que el mismo archivo
# es foto real para 'fosforito-con-jyq'.
cat('De mostrador', 'salado-de-mostrador', COM, 'Salado', None, [
    prod('Scón de queso', 1,
         'index.html:139 #salado-de-mostrador li[data-product="scon-de-queso"] + fotos-productos.js:34 (foto)',
         None, precios(unico='$7.200'), ft=F_TOSTADO()),
    prod('Chipá', 2,
         'index.html:141 #salado-de-mostrador li[data-product="chipa"] + fotos-productos.js:35 (foto)',
         None, precios(unico='$5.200'), ft=F_FOSFORITOS_ILUS()),
    prod('Fosforito con JYQ', 3,
         'index.html:143 #salado-de-mostrador li[data-product="fosforito-con-jyq"] + fotos-productos.js:36 (foto)',
         None, precios(unico='$7.500'), ft=F_FOSFORITOS()),
    prod('Scón con JYQ', 4,
         'index.html:145 #salado-de-mostrador li[data-product="scon-con-jyq"] + fotos-productos.js:37 (foto)',
         None, precios(unico='$7.800'), ft=F_TOSTADO()),
    prod('Croissant con JYQ', 5,
         'index.html:147 #salado-de-mostrador li[data-product="croissant-con-jyq"] + fotos-productos.js:38 (foto)',
         None, precios(unico='$8.500'), ft=F_CROISSANT_JYQ()),
])

# --- 13. Pan -------------------------------------------------------------
# El <p> de cada item no es descripcion de producto: es la regla de
# disponibilidad. Va en notaDisponibilidad, descripcion queda null.
# 'pan' no tiene entrada en fotos-productos.js -> sin foto de producto.
cat('Pan', 'pan', COM, 'Salado', 'Con harinas orgánicas.', [
    prod('Campo de masa madre', 1,
         'index.html:162-163 #pan li[data-product="campo-de-masa-madre"]',
         None, precios(unico='$9.000'),
         disponibilidad='variable_stock',
         nota='Todos los días, hasta agotar stock.'),
    prod('Molde integral con semillas', 2,
         'index.html:165-166 #pan li[data-product="molde-integral-con-semillas"]',
         None, precios(unico='$9.900'),
         disponibilidad='dias_especificos', dias=['jueves'],
         nota='Solo los jueves, hasta agotar stock.'),
])

# --- 14. Almuerzos -------------------------------------------------------
cat('Almuerzos', 'almuerzos', COM, 'Salado', '12 a 16 hs.', [
    prod('Wrap Caesar', 1,
         'index.html:181-182 #almuerzos li[data-product="wrap-caesar"] + fotos-productos.js:47 (foto)',
         'Con papines horneados o mix de verdes. En tortilla integral, relleno de '
         'pollo horneado, queso sardo, lechuga, rúcula y croutones. Sale con dip '
         'de aderezo casero.',
         precios(unico='$17.000'), ft=F_CAPRESE()),
    prod('Wrap Veggie', 2,
         'index.html:184-185 #almuerzos li[data-product="wrap-veggie"] + fotos-productos.js:48 (foto)',
         'Con papines horneados o mix de verdes. En tortilla integral, relleno de '
         'huevos revueltos, espinaca, cebolla asada y champignones. Sale con dip '
         'de lactonesa de ajo.',
         precios(unico='$17.000'), ft=F_CAPRESE()),
    prod('Ensalada Caesar', 3,
         'index.html:187-188 #almuerzos li[data-product="ensalada-caesar"] + fotos-productos.js:49 (foto)',
         'Mix de verdes, croutones, pollo horneado, panceta crocante, queso sardo '
         'y aderezo casero.',
         precios(unico='$17.000'), ft=F_ALMUERZO()),
    prod('Ensalada tibia', 4,
         'index.html:190-191 #almuerzos li[data-product="ensalada-tibia"] + fotos-productos.js:50 (foto)',
         'Espinaca, coliflor, boniato, cebolla morada y garbanzos tostados, con '
         'palta, huevo soft, vinagreta, alioli de cilantro y hierbas.',
         precios(unico='$17.000'), ft=F_ALMUERZO()),
    prod('Club Sandwich', 5,
         'index.html:193-194 #almuerzos li[data-product="club-sandwich"] + fotos-productos.js:51 (foto)',
         'Con papines horneados o mix de verdes. En nuestro pan brioche, con pollo '
         'horneado, lechuga, tomate, panceta crocante, cheddar y aderezo de '
         'mostaza suave.',
         precios(unico='$19.900'), ft=F_TOSTADO()),
])

# --- 15/16/17. De cocina -------------------------------------------------
cat('Prensados', 'de-cocina-prensados', COM, 'De cocina', 'Todo el día.', [
    prod('Sandwich prensado', 1,
         'index.html:203-204 #de-cocina li[data-product="sandwich-prensado"] + fotos-productos.js:54 (foto)',
         'En pan brioche, relleno de lomito y cheddar.',
         precios(unico='$12.000'), ft=F_TOSTADO()),
    prod('Medialuna prensada', 2,
         'index.html:205-206 #de-cocina li[data-product="medialuna-prensada"] + fotos-productos.js:55 (foto)',
         'Con jamón y queso.',
         precios(unico='$8.700'), ft=F_MEDIALUNA_PRENSADA()),
    prod('Chipá prensado', 3,
         'index.html:207-208 #de-cocina li[data-product="chipa-prensado"] + fotos-productos.js:56 (foto)',
         'Nuestro clásico chipá, relleno de lomito y queso cheddar.',
         precios(unico='$8.800'), ft=F_TOSTADO()),
])

cat('Tostados y ciabatta', 'de-cocina-tostados-y-ciabatta', COM, 'De cocina', 'Todo el día.', [
    prod('Tostado gratinado', 1,
         'index.html:210-211 #de-cocina li[data-product="tostado-gratinado"] + fotos-productos.js:57 (foto)',
         'En pan brioche, relleno con jamón y queso, y gratinado con queso arriba.',
         precios(unico='$12.000'), ft=F_TOSTADO()),
    prod('Tostado clásico', 2,
         'index.html:212-213 #de-cocina li[data-product="tostado-clasico"] + fotos-productos.js:58 (foto)',
         'En pan de masa madre, con jamón y queso.',
         precios(unico='$12.000'), ft=F_TOSTADO_EXPRIMIDO()),
    prod('Tostado caprese', 3,
         'index.html:214-215 #de-cocina li[data-product="tostado-caprese"] + fotos-productos.js:59 (foto)',
         'En pan semi integral, con queso, cherrys asados y pesto, sale gratinado '
         'con queso.',
         precios(unico='$14.000'), ft=F_CAPRESE()),
    prod('Ciabatta', 4,
         'index.html:216-217 #de-cocina li[data-product="ciabatta"] + fotos-productos.js:60 (foto)',
         'Pan de larga fermentación, relleno de queso parmesano, rúcula selvática '
         'y jamón crudo.',
         precios(unico='$15.500'), ft=F_CAPRESE()),
])

# Super Bowl: chalu-editorial.js:93-97 intenta cambiar ' y dip' por
# ', rúcula y dip', pero el parche falla en silencio (explorador-productos.js:40
# ya reemplazo el <span> que busca el selector). Se guarda el texto del HTML,
# que es el que efectivamente se ve.
cat('Tostones y bowl', 'de-cocina-tostones-y-bowl', COM, 'De cocina', 'Todo el día.', [
    prod('Tostón de palta', 1,
         'index.html:219-220 #de-cocina li[data-product="toston-de-palta"] + fotos-productos.js:61 (foto)',
         'En pan de masa madre semi integral, con queso crema, huevos revueltos y palta.',
         precios(unico='$14.000'), ft=F_TOSTON()),
    prod('Tostón vegano', 2,
         'index.html:221-222 #de-cocina li[data-product="toston-vegano"] + fotos-productos.js:62 (foto)',
         'En pan de masa madre semi integral, con humus de remolacha casero, palta, '
         'rúcula selvática, cherrys, rabanitos y oliva.',
         precios(unico='$14.000'), ft=F_TOSTON()),
    prod('Super Bowl', 3,
         'index.html:223-224 #de-cocina li[data-product="super-bowl"] + fotos-productos.js:63 (foto)',
         'Tostada de pan de masa madre, huevos revueltos, tomates cherrys, palta, '
         'panceta crocante y dip',
         precios(unico='$16.500'), ft=F_ALMUERZO()),
])

# ==========================================================================
# COMBOS
# ==========================================================================
# Unico combo con precio propio: Brunch para dos (chalu-editorial.js:59-76).
# 'Todo el día' -> no hay hora de inicio ni de fin, van null.
combos = [
    {
        'nombre': 'Brunch para dos',
        'slug': 'brunch-para-dos',
        'descripcion': None,
        'precio': cents('$49.000'),
        'desdeHora': None,
        'hastaHora': None,
        'notaHorario': 'Todo el día',
        'items': [
            {'textoLibre': 'bebidas a elección', 'cantidad': 2},
            {'textoLibre': 'porción de torta', 'cantidad': 1},
            {'textoLibre': 'laminado a elección', 'cantidad': 1},
            {'textoLibre': 'scón relleno', 'cantidad': 1},
            {'textoLibre': 'mini exprimidos', 'cantidad': 2},
        ],
        'origen': 'chalu-editorial.js:59-76',
    },
]

# ==========================================================================
# NEGOCIO
# ==========================================================================
# instagram sale de index.html:244 / chalu-editorial.js:176.
# Las sucursales NO figuran en ningun archivo del sitio: vienen del encargo.
negocio = {
    'nombre': 'Chálu Pastelería y Café',
    'slug': 'chalu',
    'instagram': 'https://www.instagram.com/chalu.pasteleria/',
    'sucursales': [
        {'nombre': 'San Telmo', 'slug': 'san-telmo', 'direccion': None, 'horarios': None},
        {'nombre': 'Wilde', 'slug': 'wilde', 'direccion': None, 'horarios': None},
    ],
    'origen': 'index.html:22 (nombre), index.html:244 (instagram); sucursales: no figuran en el sitio',
}

salida = {
    'negocio': negocio,
    'categorias': categorias,
    'combos': combos,
}

os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
with open(SALIDA, 'w', encoding='utf-8') as fh:
    json.dump(salida, fh, ensure_ascii=False, indent=2)
    fh.write('\n')

total = sum(len(c['productos']) for c in categorias)
print('categorias: %d' % len(categorias))
print('productos : %d' % total)
print('combos    : %d' % len(combos))
print('escrito en %s' % SALIDA)
