// =============================================================================
//  Edge Function: create-employee
// -----------------------------------------------------------------------------
//  Da de alta un usuario de Auth en la empresa del gerente que llama.
//  Necesita service_role (crear usuarios), por eso NO puede hacerse desde el
//  navegador. El company_id se toma del perfil del llamante, nunca del body:
//  un gerente no puede crear usuarios en otra empresa.
//
//  Despliegue:  supabase functions deploy create-employee
//  (SUPABASE_URL, SUPABASE_ANON_KEY y SUPABASE_SERVICE_ROLE_KEY los inyecta
//  Supabase automáticamente.)
// =============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const authHeader = req.headers.get('Authorization') ?? '';

  // 1. ¿Quién llama? (con su propio JWT, sujeto a RLS)
  const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
  const { data: userData } = await caller.auth.getUser();
  if (!userData.user) return json({ error: 'Sesión no válida' }, 401);

  const { data: me } = await caller
    .from('profiles')
    .select('company_id, role, active')
    .eq('id', userData.user.id)
    .maybeSingle();
  if (!me || me.role !== 'admin' || !me.active) {
    return json({ error: 'Solo el gerente puede dar de alta empleados' }, 403);
  }

  // 2. Validación de la entrada
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Petición no válida' }, 400);
  }
  const email = String(body.email ?? '').trim().toLowerCase();
  const fullName = String(body.full_name ?? '').trim();
  const password = String(body.password ?? '');
  const role = body.role === 'admin' ? 'admin' : 'employee';
  const rate = body.hourly_rate === null || body.hourly_rate === undefined || body.hourly_rate === ''
    ? null
    : Number(body.hourly_rate);

  if (email.length > 254 || !EMAIL_RE.test(email)) return json({ error: 'Email no válido' }, 400);
  if (fullName.length < 2 || fullName.length > 120) return json({ error: 'Nombre no válido' }, 400);
  // bcrypt solo usa los primeros 72 bytes: más largo daría una falsa sensación de seguridad.
  if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
    return json({ error: 'La contraseña debe tener entre 8 y 72 caracteres' }, 400);
  }
  if (rate !== null && (!Number.isFinite(rate) || rate < 0 || rate > 1000)) return json({ error: 'Tarifa no válida' }, 400);

  // 3. Alta con service_role. El trigger on_auth_user_created crea el perfil.
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { company_id: me.company_id, role, full_name: fullName, hourly_rate: rate },
  });
  if (error) {
    const msg = /already|registered|exists/i.test(error.message)
      ? 'Ya existe un usuario con ese email'
      : error.message;
    return json({ error: msg }, 400);
  }
  return json({ id: data.user.id }, 201);
});
