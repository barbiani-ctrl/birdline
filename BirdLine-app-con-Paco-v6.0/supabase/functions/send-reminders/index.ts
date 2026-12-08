// BirdLine — invio delle notifiche push programmate (Supabase Edge Function)
// Viene chiamata ogni minuto da pg_cron (vedi setup.sql): prende i promemoria
// scaduti dalla tabella bl_reminders e li invia ai telefoni dell'utente.
// Segreti richiesti:
//   supabase secrets set VAPID_PUBLIC_KEY=...  VAPID_PRIVATE_KEY=...  VAPID_SUBJECT=mailto:tua@email.it
//   CRON_SECRET=una-parola-segreta-a-piacere (la stessa usata in setup.sql)
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") ?? "mailto:info@lavolieradibarbiani.it",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

Deno.serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (secret && req.headers.get("x-cron-secret") !== secret) return new Response("forbidden", { status: 403 });

  const now = new Date();
  const since = new Date(now.getTime() - 6 * 3600e3); // non invio avvisi più vecchi di 6 ore
  const { data: due, error } = await supabase
    .from("bl_reminders")
    .select("user_id,id,title,body,url,fire_at")
    .eq("sent", false)
    .lte("fire_at", now.toISOString())
    .gte("fire_at", since.toISOString())
    .limit(500);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (!due?.length) return Response.json({ sent: 0 });

  // segno subito come inviati, così due esecuzioni ravvicinate non li ripetono
  for (const r of due) {
    await supabase.from("bl_reminders").update({ sent: true }).eq("user_id", r.user_id).eq("id", r.id);
  }

  const users = [...new Set(due.map((r) => r.user_id))];
  const { data: subs } = await supabase.from("bl_push_subs").select("endpoint,user_id,sub").in("user_id", users);
  let sent = 0;
  for (const r of due) {
    const payload = JSON.stringify({ title: r.title, body: r.body, url: r.url || "hub.html", tag: r.id });
    for (const s of (subs ?? []).filter((x) => x.user_id === r.user_id)) {
      try {
        await webpush.sendNotification(s.sub, payload, { TTL: 6 * 3600 });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await supabase.from("bl_push_subs").delete().eq("endpoint", s.endpoint); // telefono non più valido
      }
    }
  }
  // pulizia: promemoria vecchi di oltre 30 giorni
  await supabase.from("bl_reminders").delete().lt("fire_at", new Date(now.getTime() - 30 * 864e5).toISOString());
  return Response.json({ sent });
});
