/**
 * Solo es desarrollo si alguien lo dice. Olvidarse NODE_ENV en el servidor
 * no puede dejar abierto el CORS ni al ORM modificando tablas.
 */
export const esDesarrollo = (nodeEnv: unknown = process.env.NODE_ENV): boolean => nodeEnv === 'development';

/** Que falle al arrancar y no cuando alguien ya firmó un token con la clave de ejemplo. */
export function validarEntorno(env: Record<string, unknown>): Record<string, unknown> {
  const secreto = String(env.JWT_SECRET ?? '');
  if (!secreto) throw new Error('Falta JWT_SECRET en el .env');
  if (!esDesarrollo(env.NODE_ENV) && (secreto.length < 32 || secreto.startsWith('cambiar_esto'))) {
    throw new Error('JWT_SECRET es el de ejemplo o es muy corto. Generá uno con: openssl rand -hex 32');
  }
  return env;
}
