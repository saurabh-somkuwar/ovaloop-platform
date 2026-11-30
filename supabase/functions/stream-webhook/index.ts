import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    const payload = await req.json();
    const { uid, status, meta } = payload;

    if (status?.state !== 'ready') {
      return new Response(JSON.stringify({ received: true, state: status?.state }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { error } = await supabase.from('videos').insert({
      creator_id: meta?.creator_id,
      stream_playback_id: uid,
      title: meta?.title ?? 'Untitled PCOS Reel',
      caption: meta?.caption ?? '',
      category: meta?.category ?? 'nutrition',
      evidence_type: meta?.evidence_type ?? 'personal_experience',
      target_phenotypes: meta?.target_phenotypes ?? ['insulin_resistant'],
      routine_habit_tag: meta?.routine_habit_tag ?? null,
    });

    if (error) throw error;

    return new Response(JSON.stringify({ ok: true, playback_id: uid }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
