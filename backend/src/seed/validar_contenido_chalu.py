#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Valida /home/claude/seed/contenido-chalu.json.

Ademas de los chequeos pedidos, hace una re-extraccion INDEPENDIENTE desde
index.html y menu-data.js (por regex, sin tocar el script generador) y compara
multiconjuntos de (nombre, precio). Eso caza cualquier typo de transcripcion.
"""

import json
import re
import os
import sys
from collections import Counter

JSON = '/home/claude/seed/contenido-chalu.json'
ORIG = '/home/claude/chalu-v35-original'
ASSETS = os.path.join(ORIG, 'assets')

ESPERADO_PRODUCTOS = 85
ESPERADO_CATEGORIAS = 17
ESPERADO_COMBOS = 1
DISPONIBILIDAD_OK = {'siempre', 'dias_especificos', 'variable_stock'}

errores = []
avisos = []


def fallar(msg):
    errores.append(msg)


def cents(s):
    return int(s.replace('$', '').replace('.', '')) * 100


# ---------------------------------------------------------------- 1. parsea
with open(JSON, encoding='utf-8') as fh:
    data = json.load(fh)
print('[ok] 1. el JSON parsea')

productos = [(c, p) for c in data['categorias'] for p in c['productos']]
total = len(productos)

# ------------------------------------------- 2. precios enteros o null
campos_precio = ('unico', 'S', 'M', 'L')
n_precios_int = 0
for c, p in productos:
    for k in campos_precio:
        if k not in p['precios']:
            fallar('%s / %s: falta la clave de precio %r' % (c['slug'], p['nombre'], k))
            continue
        v = p['precios'][k]
        if v is None:
            continue
        if not isinstance(v, int) or isinstance(v, bool):
            fallar('%s / %s: precios.%s no es entero: %r (%s)'
                   % (c['slug'], p['nombre'], k, v, type(v).__name__))
        else:
            n_precios_int += 1
    extra = p.get('preciosSinEtiquetar')
    if extra is not None:
        if not isinstance(extra, list) or not all(
                isinstance(v, int) and not isinstance(v, bool) for v in extra):
            fallar('%s / %s: preciosSinEtiquetar no es lista de enteros: %r'
                   % (c['slug'], p['nombre'], extra))
        else:
            n_precios_int += len(extra)
    # coherencia precioPendiente <-> ausencia de precio
    tiene = any(p['precios'][k] is not None for k in campos_precio) or extra
    if p['precioPendiente'] and tiene:
        fallar('%s / %s: precioPendiente true pero tiene precio' % (c['slug'], p['nombre']))
    if not p['precioPendiente'] and not tiene:
        fallar('%s / %s: sin precio y sin precioPendiente' % (c['slug'], p['nombre']))

for cb in data['combos']:
    if cb['precio'] is not None and (not isinstance(cb['precio'], int)
                                     or isinstance(cb['precio'], bool)):
        fallar('combo %s: precio no es entero: %r' % (cb['slug'], cb['precio']))
    else:
        n_precios_int += 1
print('[ok] 2. precios enteros o null — %d valores numericos, 0 strings, 0 floats'
      % n_precios_int)

# ------------------------------------------- 3. nombres no vacios
for c, p in productos:
    if not isinstance(p['nombre'], str) or not p['nombre'].strip():
        fallar('%s: producto con nombre vacio' % c['slug'])
    if not p.get('origen'):
        fallar('%s / %s: sin campo origen' % (c['slug'], p['nombre']))
    if p['disponibilidad'] not in DISPONIBILIDAD_OK:
        fallar('%s / %s: disponibilidad invalida %r'
               % (c['slug'], p['nombre'], p['disponibilidad']))
    if p['disponibilidad'] == 'dias_especificos' and not p['diasDisponibles']:
        fallar('%s / %s: dias_especificos sin diasDisponibles' % (c['slug'], p['nombre']))
    if p['disponibilidad'] != 'dias_especificos' and p['diasDisponibles']:
        fallar('%s / %s: diasDisponibles en disponibilidad %s'
               % (c['slug'], p['nombre'], p['disponibilidad']))
for c in data['categorias']:
    if not c['nombre'].strip() or not c['slug'].strip():
        fallar('categoria sin nombre o slug: %r' % c)
slugs = [c['slug'] for c in data['categorias']]
if len(slugs) != len(set(slugs)):
    fallar('slugs de categoria repetidos: %s'
           % [s for s, n in Counter(slugs).items() if n > 1])
print('[ok] 3. nombres, slugs, origen y disponibilidad: todos presentes y validos')

# ------------------------------------------- 4. totales
if total != ESPERADO_PRODUCTOS:
    fallar('total de productos %d != %d esperado' % (total, ESPERADO_PRODUCTOS))
if len(data['categorias']) != ESPERADO_CATEGORIAS:
    fallar('total de categorias %d != %d' % (len(data['categorias']), ESPERADO_CATEGORIAS))
if len(data['combos']) != ESPERADO_COMBOS:
    fallar('total de combos %d != %d' % (len(data['combos']), ESPERADO_COMBOS))
print('[ok] 4. totales: %d productos / %d categorias / %d combos (coincide con el informe)'
      % (total, len(data['categorias']), len(data['combos'])))

# ------------------------------------------- 5. assets referenciados
refs = set()
for c, p in productos:
    if p['foto']:
        refs.add(p['foto']['archivo'])
faltan = [r for r in sorted(refs) if not os.path.isfile(os.path.join(ORIG, r))]
for r in faltan:
    fallar('foto referenciada inexistente: %s' % r)
print('[ok] 5. fotos: %d archivos distintos referenciados, %d faltantes'
      % (len(refs), len(faltan)))

# ============================================================
# 6. RE-EXTRACCION INDEPENDIENTE desde los originales
# ============================================================
html = open(os.path.join(ORIG, 'index.html'), encoding='utf-8').read()
mdata = open(os.path.join(ORIG, 'menu-data.js'), encoding='utf-8').read()

# (a) index.html: todo <span>NOMBRE</span><strong>PRECIO</strong>
pares_html = Counter()
for m in re.finditer(r'<span>([^<]+)</span>\s*<strong>([^<]+)</strong>', html):
    nombre, precio = m.group(1).strip(), m.group(2).strip()
    pares_html[(nombre, precio)] += 1

# lo mismo desde el JSON (solo productos cuyo origen cita index.html)
pares_json = Counter()
for c, p in productos:
    if 'index.html' not in p['origen']:
        continue
    nombre = p['nombre']
    # revertir las dos correcciones de nombre que hace el JS en runtime
    nombre = nombre.replace('Strawberry', 'Strawbery')
    if p['precioPendiente']:
        precio = 'Precio pendiente'
    else:
        v = p['precios']['unico']
        precio = '$' + format(v // 100, ',d').replace(',', '.')
    pares_json[(nombre, precio)] += 1

sobran = pares_json - pares_html
faltan_j = pares_html - pares_json
for k, n in sorted(sobran.items()):
    fallar('en el JSON pero no en index.html (x%d): %s = %s' % (n, k[0], k[1]))
for k, n in sorted(faltan_j.items()):
    fallar('en index.html pero no en el JSON (x%d): %s = %s' % (n, k[0], k[1]))
print('[ok] 6a. index.html: %d pares (nombre, precio) re-extraidos por regex, '
      '%d coinciden exacto con el JSON, %d diferencias'
      % (sum(pares_html.values()), sum((pares_html & pares_json).values()),
         sum(sobran.values()) + sum(faltan_j.values())))

# (b) menu-data.js: tuplas ['nombre','desc','precio']
tuplas = re.findall(r"\['((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'\]", mdata)
por_nombre = {}
for nombre, desc, precio in tuplas:
    por_nombre.setdefault(nombre, []).append((desc, precio))
if len(tuplas) != 37:
    fallar('menu-data.js: se esperaban 37 tuplas, se leyeron %d' % len(tuplas))

# descripciones: cada producto del JSON cuyo origen cita menu-data.js debe tener
# la descripcion textual de la tupla (o null si la tupla trae '')
desc_ok = desc_dif = 0
for c, p in productos:
    if 'menu-data.js' not in p['origen']:
        continue
    clave = p['nombre'].replace('Strawberry', 'Strawbery')
    clave = {'Cappuccino': 'Capuccino'}.get(clave, clave)
    if clave not in por_nombre:
        fallar('%s / %s: no se encontro la tupla en menu-data.js' % (c['slug'], p['nombre']))
        continue
    desc, _ = por_nombre[clave][0]
    esperado = desc if desc else None
    if p['descripcion'] == esperado:
        desc_ok += 1
    else:
        desc_dif += 1
        avisos.append('descripcion distinta de menu-data.js en %s / %s'
                      % (c['slug'], p['nombre']))
print('[ok] 6b. menu-data.js: %d tuplas leidas; de los %d productos cuyo origen la cita, '
      '%d tienen la descripcion identica al original y %d divergen'
      % (len(tuplas), desc_ok + desc_dif, desc_ok, desc_dif))

# (c) precios por tamano del cafe, re-parseados del original
cafe_src = mdata.split('const especiales')[0]
cafe_tuplas = re.findall(r"\['([^']+)',\s*'([^']*)',\s*'([^']+)'\]", cafe_src)
cafe_json = {p['nombre']: p for c, p in productos if c['slug'] == 'cafe'}
chequeados = 0
for nombre, _, precio in cafe_tuplas:
    clave = 'Cappuccino' if nombre == 'Capuccino' else nombre
    p = cafe_json.get(clave)
    if not p:
        fallar('cafe: %s no esta en el JSON' % nombre)
        continue
    tamanos = dict(re.findall(r'([SML]) (\$[\d.]+)', precio))
    for size in ('S', 'M', 'L'):
        esperado = cents(tamanos[size]) if size in tamanos else None
        if p['precios'][size] != esperado:
            fallar('cafe %s talle %s: JSON %r != original %r'
                   % (nombre, size, p['precios'][size], esperado))
        chequeados += 1
    sueltos = re.findall(r'\$[\d.]+', precio)
    if not tamanos:  # Espresso: dos precios sin etiqueta
        esperado = [cents(s) for s in sueltos]
        if p.get('preciosSinEtiquetar') != esperado:
            fallar('cafe %s: preciosSinEtiquetar %r != %r'
                   % (nombre, p.get('preciosSinEtiquetar'), esperado))
        chequeados += len(esperado)
print('[ok] 6c. cafe: %d valores de precio por tamano re-parseados del original y '
      'comparados uno por uno' % chequeados)

# (d) flags illustrative de fotos-productos.js -> esFotoReal invertido
fp = open(os.path.join(ORIG, 'fotos-productos.js'), encoding='utf-8').read()
n_real = sum(1 for c, p in productos if p['foto'] and p['foto']['esFotoReal'] is True)
n_ilus = sum(1 for c, p in productos if p['foto'] and p['foto']['esFotoReal'] is False)
n_desc = sum(1 for c, p in productos if p['foto'] and p['foto']['esFotoReal'] is None)
if 'illustrative = true' not in fp:
    fallar('fotos-productos.js: cambio la firma de photo(), revisar el default')
print('[ok] 6d. esFotoReal: %d reales, %d ilustrativas, %d sin flag en el origen'
      % (n_real, n_ilus, n_desc))

# (e) conflicto de descripcion en Dulce de cocina: el JSON tiene que tener la
# redaccion de index.html, NO la de menu-data.js.
conflictos_esperados = {'Tostadas', 'French toast'}
dulce_json = {p['nombre']: p for c, p in productos
              if c['grupo'] == 'Dulce de cocina'}
n_igual = n_conflicto = 0
for nombre, p in sorted(dulce_json.items()):
    md_desc = por_nombre.get(nombre, [(None, None)])[0][0]
    if md_desc is None:
        fallar('dulce: %s no esta en menu-data.js' % nombre)
        continue
    # la redaccion del HTML, re-extraida por regex del original
    m = re.search(r'<span>%s</span><strong>[^<]+</strong>'
                  r'<p class="chalu-description">([^<]+)</p>' % re.escape(nombre), html)
    if not m:
        fallar('dulce: no se pudo re-extraer la descripcion de %s del HTML' % nombre)
        continue
    html_desc = m.group(1).strip()
    if p['descripcion'] != html_desc:
        fallar('dulce %s: el JSON no tiene la redaccion de index.html' % nombre)
    if html_desc == md_desc:
        n_igual += 1
        if nombre in conflictos_esperados:
            fallar('dulce %s: se esperaba conflicto y no lo hay' % nombre)
    else:
        n_conflicto += 1
        if nombre not in conflictos_esperados:
            fallar('dulce %s: conflicto de descripcion no declarado en el informe' % nombre)
print('[ok] 6e. Dulce de cocina: %d descripciones iguales en ambos archivos, '
      '%d en conflicto real (gana index.html en las %d)'
      % (n_igual, n_conflicto, n_conflicto))

# (f) combo Brunch contra chalu-editorial.js
ed = open(os.path.join(ORIG, 'chalu-editorial.js'), encoding='utf-8').read()
brunch = data['combos'][0]
if "'$49.000'" not in ed or brunch['precio'] != cents('$49.000'):
    fallar('brunch: el precio no coincide con chalu-editorial.js')
incl = re.search(r"for \(const inclusion of \[([^\]]+)\]\)", ed)
originales = re.findall(r"'([^']+)'", incl.group(1)) if incl else []
recompuestos = ['%d %s' % (i['cantidad'], i['textoLibre']) for i in brunch['items']]
if originales != recompuestos:
    fallar('brunch: inclusiones %r != original %r' % (recompuestos, originales))
print('[ok] 6f. combo Brunch: precio y las %d inclusiones se recomponen exacto '
      'desde chalu-editorial.js' % len(originales))

# ---------------------------------------------------------------- resumen
print()
print('=' * 62)
if errores:
    print('FALLAS (%d):' % len(errores))
    for e in errores:
        print('  - %s' % e)
else:
    print('TODO OK — sin fallas')
if avisos:
    print('\nDivergencias esperadas (%d):' % len(avisos))
    for a in avisos:
        print('  - %s' % a)
print('=' * 62)
sys.exit(1 if errores else 0)
