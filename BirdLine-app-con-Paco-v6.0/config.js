/* =======================================================================
   BirdLine — impostazioni comuni (modifica qui, vale per tutte le pagine)
   ======================================================================= */
window.BL_CONFIG = {
  // progetto Supabase (stesso di prima)
  supabaseUrl: 'https://fcsosjlbkcwuxicvqcxl.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjc29zamxia2N3dXhpY3ZxY3hsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU1NDgyNTMsImV4cCI6MjEwMTEyNDI1M30.OSqSjHjXDqyQoynWPjwZJNZoA5PQig6wVyhMo1f9jqU',

  // Paco con intelligenza artificiale: nome della Edge Function su Supabase.
  // Finché la funzione non è pubblicata Paco risponde comunque, con le risposte preimpostate.
  pacoFunction: 'paco',

  // Notifiche anche ad app chiusa (Web Push): incolla qui la chiave PUBBLICA VAPID
  // (vedi supabase/LEGGIMI-SUPABASE.txt). Vuota = notifiche solo con l'app aperta o in background.
  vapidPublicKey: ''
};
