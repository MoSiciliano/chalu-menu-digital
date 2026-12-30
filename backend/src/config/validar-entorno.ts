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
  const nube = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
  const faltan = nube.filter((k) => !env[k]);
  if (faltan.length && faltan.length < nube.length) throw new Error(`Falta ${faltan.join(' y ')}: van las tres de CLOUDINARY o ninguna`);
  return env;
}
