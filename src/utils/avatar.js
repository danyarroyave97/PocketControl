/**
 * Utilidades de la foto de perfil.
 *
 * La validación es pura (probable en Node). La compresión usa APIs del
 * navegador y solo se ejecuta al elegir una foto.
 */

export const AVATAR_BUCKET = 'avatars';
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const AVATAR_ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const AVATAR_MAX_DIMENSION = 512;

export function validateAvatarFile(file) {
  if (!file || typeof file !== 'object') {
    return { isValid: false, error: 'Selecciona una imagen para tu foto de perfil.' };
  }
  if (!AVATAR_ACCEPTED_TYPES.includes(file.type)) {
    return { isValid: false, error: 'La foto debe ser JPG, PNG o WebP.' };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { isValid: false, error: 'El archivo está vacío o no es una imagen válida.' };
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return { isValid: false, error: 'La foto no puede superar 2 MB.' };
  }
  return { isValid: true, error: '' };
}

/** Ruta fija por usuario: una sola foto, siempre reemplazada en el mismo sitio. */
export function avatarObjectPath(userId) {
  const id = typeof userId === 'string' ? userId.trim() : '';
  return id ? `${id}/avatar.webp` : '';
}

export function avatarErrorMessage(error) {
  const text = String(
    (error && typeof error === 'object' && 'message' in error && error.message) || error || ''
  );
  const normalized = text.toLowerCase();
  if (!normalized) {
    return 'No pudimos guardar la foto. Inténtalo de nuevo.';
  }
  if (/payload too large|exceeded the maximum allowed size|too large/.test(normalized)) {
    return 'La foto sigue siendo demasiado pesada. Prueba con otra imagen.';
  }
  if (/bucket not found|related resource does not exist/.test(normalized)) {
    return 'El almacenamiento de fotos aún no está disponible. Avísanos para revisarlo.';
  }
  if (/quota|storage limit|exceeded/.test(normalized)) {
    return 'No hay espacio disponible para guardar la foto en este momento.';
  }
  if (/row-level security|not authorized|permission/.test(normalized)) {
    return 'No tienes permiso para cambiar esta foto.';
  }
  return 'No pudimos guardar la foto. Inténtalo de nuevo.';
}

function loadImage(objectUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('No pudimos leer la imagen. Prueba con otra foto.'));
    image.src = objectUrl;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

/**
 * Recorta al centro en cuadrado y reduce a 512 px, comprimiendo a WebP.
 * Todo ocurre en el navegador antes de subir.
 */
export async function compressAvatar(
  file,
  { maxDimension = AVATAR_MAX_DIMENSION, quality = 0.82 } = {}
) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    throw new Error('Tu navegador no permite procesar imágenes.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const sourceWidth = image.naturalWidth || image.width;
    const sourceHeight = image.naturalHeight || image.height;
    const side = Math.min(sourceWidth, sourceHeight);
    if (!side) {
      throw new Error('No pudimos leer la imagen. Prueba con otra foto.');
    }
    const target = Math.max(1, Math.min(maxDimension, side));
    const canvas = document.createElement('canvas');
    canvas.width = target;
    canvas.height = target;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Tu navegador no permite procesar imágenes.');
    }
    ctx.drawImage(
      image,
      (sourceWidth - side) / 2,
      (sourceHeight - side) / 2,
      side,
      side,
      0,
      0,
      target,
      target
    );
    let blob = await canvasToBlob(canvas, 'image/webp', quality);
    if (!blob) {
      blob = await canvasToBlob(canvas, 'image/jpeg', quality);
    }
    if (!blob) {
      throw new Error('No pudimos optimizar la imagen. Prueba con otra foto.');
    }
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** Convierte la imagen comprimida en data URL para la demo local. */
export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No pudimos preparar la foto de la demo.'));
    reader.readAsDataURL(blob);
  });
}
