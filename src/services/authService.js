import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';

export const authService = {
  /**
   * Registro con correo y contraseña.
   */
  async signUp(email, password) {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado. Revisa tu archivo .env.local.');
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });
    if (error) throw error;
    return data;
  },

  /**
   * Inicio de sesión con correo y contraseña.
   */
  async signIn(email, password) {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado. Revisa tu archivo .env.local.');
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    return data;
  },

  /**
   * Inicio de sesión con proveedores OAuth (Google, GitHub, etc.)
   */
  async signInWithOAuth(provider = 'google') {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado. Revisa tu archivo .env.local.');
    }
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: window.location.origin + import.meta.env.BASE_URL,
      },
    });
    if (error) throw error;
    return data;
  },

  /**
   * Cierre de sesión.
   */
  async signOut() {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  /**
   * Cierra la sesión en todos los dispositivos y navegadores de la cuenta.
   * Requiere conexión: Supabase revoca los refresh tokens activos.
   */
  async signOutEverywhere() {
    if (!isSupabaseConfigured) return;
    const { error } = await supabase.auth.signOut({ scope: 'global' });
    if (error) throw error;
  },

  /**
   * Obtiene la sesión actual.
   */
  async getSession() {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },

  /**
   * Suscribe a cambios en el estado de autenticación.
   */
  onAuthStateChange(callback) {
    if (!isSupabaseConfigured) {
      return { data: { subscription: { unsubscribe: () => {} } } };
    }
    return supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
  },

  /**
   * Define la nueva contraseña usando la sesión temporal que Supabase crea al
   * abrir el enlace de recuperación del correo.
   */
  async updatePassword(password) {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado.');
    }
    const { data, error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    return data;
  },

  /**
   * Actualiza los datos del perfil guardados en los metadatos del usuario
   * (nombre visible y avatar elegido). No toca el correo ni la contraseña.
   */
  async updateProfile(data) {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado.');
    }
    const { data: result, error } = await supabase.auth.updateUser({ data });
    if (error) throw error;
    return result;
  },

  /**
   * Solicita el cambio de correo. Supabase envía el enlace de confirmación.
   */
  async updateEmail(email) {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado.');
    }
    const { data, error } = await supabase.auth.updateUser(
      { email },
      { emailRedirectTo: window.location.origin + import.meta.env.BASE_URL }
    );
    if (error) throw error;
    return data;
  },

  /**
   * Solicitud de recuperación de contraseña.
   */
  /**
   * Elimina la cuenta del usuario autenticado mediante la RPC
   * `delete_own_account` (security definer, valida auth.uid()). Luego cierra
   * la sesión local. Requiere la migración 0012 aplicada en Supabase.
   */
  async deleteAccount() {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado.');
    }
    const { error } = await supabase.rpc('delete_own_account');
    if (error) throw error;
    try {
      await supabase.auth.signOut();
    } catch {
      // La cuenta ya no existe: el cliente limpia la sesión local.
    }
  },

  async resetPassword(email) {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado.');
    }
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + import.meta.env.BASE_URL,
    });
    if (error) throw error;
    return data;
  },
};
