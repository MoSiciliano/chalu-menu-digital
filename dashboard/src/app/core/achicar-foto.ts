const LADO_MAXIMO = 1600;

/**
 * Una foto de celu pesa 5 MB y lleva la ubicación adentro. Redibujarla acá la
 * deja en unos cientos de KB, sin esos datos, y sube rápido con señal mala.
 * null = el navegador no la pudo leer.
 */
export async function achicarFoto(archivo: File): Promise<Blob | null> {
  let imagen: ImageBitmap;
  try {
    imagen = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
  } catch {
    return null;
  }
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.max(1, Math.round(imagen.width * escala));
  lienzo.height = Math.max(1, Math.round(imagen.height * escala));
  const pincel = lienzo.getContext('2d')!;
  // El JPG no tiene transparencia: sin esto, un PNG recortado queda sobre negro.
  pincel.fillStyle = '#fff';
  pincel.fillRect(0, 0, lienzo.width, lienzo.height);
  pincel.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close();
  return new Promise((ok) => lienzo.toBlob(ok, 'image/jpeg', 0.88));
}
