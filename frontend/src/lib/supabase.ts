import { createClient } from '@supabase/supabase-js'

/**
 * O front usa o Supabase só para o login com GitHub.
 * Todo o resto passa pela API, que confere o JWT (o gabarito nunca chega ao navegador).
 */
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL ?? 'http://127.0.0.1:54321',
  import.meta.env.VITE_SUPABASE_ANON_KEY ?? 'faltando-VITE_SUPABASE_ANON_KEY',
)
