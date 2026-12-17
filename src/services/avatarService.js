import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { authService } from './authService.js';
import {
  AVATAR_BUCKET,
  avatarErrorMessage,
  avatarObjectPath,
  compressAvatar,
  validateAvatarFile,
} from '../utils/avatar.js';

const SIGNED_URL_EXPIRY_SECONDS = 60 * 60 * 24; // 24 horas

export const avatarService = {
  /**
   * Sube (o reemplaza) la foto del usuario autenticado en el bucket privado
   * `avatars`, en la ruta `<user_id>/avatar.webp`, y guarda `avatar_path`
   * en sus metadatos. La URL firmada se devuelve solo para mostrarla.
   */
  async upload(userId, file) {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado. Revisa tu archivo .env.local.');
    }
    const validation = validateAvatarFile(file);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }
    const path = avatarObjectPath(userId);
    if (!path) {
      throw new Error('Inicia sesión para guardar tu foto.');
    }

    const blob = await compressAvatar(file);
    const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, blob, {
      upsert: true,
      contentType: blob.type || 'image/webp',
      cacheControl: '3600',
    });
    if (error) {
      throw new Error(avatarErrorMessage(error));
    }

    await authService.updateProfile({ avatar_path: path, avatar_icon: null });
    const signedUrl = await this.getSignedUrl(path);
    return { path, signedUrl };
  },

  /** URL temporal para mostrar una foto del bucket privado. */
  async getSignedUrl(path) {
    if (!path || !isSupabaseConfigured) return '';
    const { data, error } = await supabase.storage
      .from(AVATAR_BUCKET)
      .createSignedUrl(path, SIGNED_URL_EXPIRY_SECONDS);
    if (error) throw error;
    return data?.signedUrl || '';
  },

  /** Borra la foto del usuario y limpia la referencia en sus metadatos. */
  async remove(userId) {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado. Revisa tu archivo .env.local.');
    }
    const path = avatarObjectPath(userId);
    if (!path) throw new Error('Inicia sesión para quitar tu foto.');
    const { error } = await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    if (error) {
      throw new Error(avatarErrorMessage(error));
    }
    await authService.updateProfile({ avatar_path: null });
    return { path };
  },
};
