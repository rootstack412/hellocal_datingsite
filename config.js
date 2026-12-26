// Supabase connection for the waitlist form.
// The publishable key is meant to be public; the table only allows inserts (see supabase/waitlist.sql).
// Never put a secret key (sb_secret_...) or the old service_role key here.
window.HELLOCAL_CONFIG = {
    // The public address people share. Change to https://yourdomain.com once it's bought.
    siteUrl: 'https://hellocal.app/',
    supabaseUrl: 'https://tfngtmbuxjwadovdfpdz.supabase.co',
    supabaseAnonKey: 'sb_publishable_s7Xe3oovZHhmrLNa7pWaow_0cTEYyto',
};
