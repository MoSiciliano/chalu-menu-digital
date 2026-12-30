#!/bin/bash
API=http://localhost:3000
PW=prueba12345
pass=0; fail=0
check() { # descripcion esperado obtenido
  if [ "$2" = "$3" ]; then echo "  OK   $1 ($3)"; pass=$((pass+1));
  else echo "  FALLA $1 — esperaba $2, dio $3"; fail=$((fail+1)); fi
}
tok() { curl -sS -X POST $API/auth/login -H 'Content-Type: application/json' \
  -d "{\"email\":\"$1\",\"password\":\"$PW\"}" | python3 -c 'import sys,json;print(json.load(sys.stdin).get("token",""))' 2>/dev/null; }
code() { curl -sS -o /tmp/out.json -w "%{http_code}" "$@"; }

DUENA=$(tok 'dueña@chalu.local')
ENCARGADA=$(tok 'encargada@chalu.local')
TAB_ST=$(tok 'tablet.santelmo@chalu.local')
TAB_WI=$(tok 'tablet.wilde@chalu.local')

echo "== Login =="
check "dueña obtiene token" "si" "$([ -n "$DUENA" ] && echo si || echo no)"
check "tablet obtiene token" "si" "$([ -n "$TAB_ST" ] && echo si || echo no)"
check "password incorrecta" "401" "$(code -X POST $API/auth/login -H 'Content-Type: application/json' -d '{"email":"dueña@chalu.local","password":"malisima"}')"

echo "== Aislamiento de roles =="
check "sin token no entra a /usuarios"      "401" "$(code $API/usuarios)"
check "dueña SI administra usuarios"        "200" "$(code $API/usuarios -H "Authorization: Bearer $DUENA")"
check "encargada NO administra usuarios"    "403" "$(code $API/usuarios -H "Authorization: Bearer $ENCARGADA")"
check "tablet NO administra usuarios"       "403" "$(code $API/usuarios -H "Authorization: Bearer $TAB_ST")"
check "tablet NO ve combos"                 "403" "$(code $API/combos -H "Authorization: Bearer $TAB_ST")"
check "encargada SI ve combos"              "200" "$(code $API/combos -H "Authorization: Bearer $ENCARGADA")"
check "tablet SI ve sucursales"             "200" "$(code $API/sucursales -H "Authorization: Bearer $TAB_ST")"

echo "== Datos de prueba =="
CAT=$(curl -sS -X POST $API/categorias -H "Authorization: Bearer $DUENA" -H 'Content-Type: application/json' \
  -d '{"nombre":"Prueba","slug":"prueba-roles-10482","orden":99}' | python3 -c 'import sys,json;print(json.load(sys.stdin).get("id",""))' 2>/dev/null)
PROD=$(curl -sS -X POST $API/productos -H "Authorization: Bearer $DUENA" -H 'Content-Type: application/json' \
  -d "{\"nombre\":\"Producto de prueba\",\"categoriaId\":\"$CAT\",\"precio\":\"1000.00\"}" | python3 -c 'import sys,json;print(json.load(sys.stdin).get("id",""))' 2>/dev/null)
check "se creó producto de prueba" "si" "$([ -n "$PROD" ] && echo si || echo no)"

ST=$(curl -sS $API/sucursales -H "Authorization: Bearer $DUENA" | python3 -c 'import sys,json;d=json.load(sys.stdin);print([x["id"] for x in d if x["slug"]=="san-telmo"][0])' 2>/dev/null)
WI=$(curl -sS $API/sucursales -H "Authorization: Bearer $DUENA" | python3 -c 'import sys,json;d=json.load(sys.stdin);print([x["id"] for x in d if x["slug"]=="wilde"][0])' 2>/dev/null)

echo "== Lo importante: la tablet solo toca SU sucursal =="
check "tablet S.Telmo marca agotado en SU local"  "200" "$(code -X PATCH $API/disponibilidad -H "Authorization: Bearer $TAB_ST" -H 'Content-Type: application/json' -d "{\"productoId\":\"$PROD\",\"agotado\":true,\"sucursalId\":\"$ST\"}")"
check "tablet S.Telmo NO toca Wilde"              "403" "$(code -X PATCH $API/disponibilidad -H "Authorization: Bearer $TAB_WI" -H 'Content-Type: application/json' -d "{\"productoId\":\"$PROD\",\"agotado\":true,\"sucursalId\":\"$ST\"}")"
check "dueña SI toca cualquier sucursal"          "200" "$(code -X PATCH $API/disponibilidad -H "Authorization: Bearer $DUENA" -H 'Content-Type: application/json' -d "{\"productoId\":\"$PROD\",\"agotado\":true,\"sucursalId\":\"$WI\"}")"

echo "== El agotado es por sucursal, y el producto NO desaparece =="
python3 - "$ST" "$WI" <<'PY'
import json, sys, urllib.request
st, wi = sys.argv[1], sys.argv[2]
def menu(slug):
    with urllib.request.urlopen(f"http://localhost:3000/menu?negocio=chalu&sucursal={slug}") as r:
        return json.load(r)
m_st, m_wi = menu("san-telmo"), menu("wilde")
def buscar(m):
    for c in m["categorias"]:
        for p in c["productos"]:
            if p["nombre"] == "Producto de prueba":
                return p
    return None
p_st, p_wi = buscar(m_st), buscar(m_wi)
print(f"  San Telmo -> presente={p_st is not None} disponible={p_st and p_st['disponible']} motivo={p_st and p_st['motivoNoDisponible']}")
print(f"  Wilde     -> presente={p_wi is not None} disponible={p_wi and p_wi['disponible']} motivo={p_wi and p_wi['motivoNoDisponible']}")
PY
curl -sS -o /dev/null -X DELETE $API/categorias/$CAT -H "Authorization: Bearer $DUENA"   # si no, la próxima corrida choca
echo ""; echo "RESULTADO: $pass OK, $fail fallas"
[ "$fail" -eq 0 ]
