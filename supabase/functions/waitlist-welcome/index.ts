// Supabase Edge Function: sends the "You're on the list" email when someone joins the waitlist.
//
// Runs from a Database Webhook (Database -> Webhooks) on INSERT into public.waitlist.
// Sends through Resend (free up to 3,000 emails/month).
//
// Secrets (Edge Functions -> Secrets):
//   RESEND_API_KEY   from resend.com -> API Keys
//   FROM_EMAIL       e.g.  Hellocal <hello@yourdomain.com>   (the domain must be verified in Resend)
//   REPLY_TO         e.g.  hello@yourdomain.com
//   SITE_URL         e.g.  https://yourdomain.com
//   WEBHOOK_SECRET   any long random string; the webhook sends it in the x-webhook-secret header

const env = (name: string) => {
    const value = Deno.env.get(name);
    if (!value) throw new Error(`Missing secret ${name}`);
    return value;
};

// Email addresses are already checked by the database, but never put raw input into HTML.
const escapeHtml = (s: string) =>
    s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

const inLaunchArea = (zip: string) => /^(07|08|190|191)/.test(zip);

Deno.serve(async (req) => {
    // Only the webhook knows this secret, so nobody else can use the function to send email.
    if (req.headers.get('x-webhook-secret') !== env('WEBHOOK_SECRET')) {
        return new Response('Forbidden', { status: 401 });
    }

    const payload = await req.json();
    if (payload?.type !== 'INSERT' || payload?.table !== 'waitlist') {
        return new Response('Ignored', { status: 200 });
    }

    const email: string = payload.record?.email ?? '';
    const zip: string = payload.record?.zip ?? '';
    const token: string = payload.record?.unsub_token ?? '';
    if (!email) return new Response('No email', { status: 200 });

    const site = env('SITE_URL').replace(/\/+$/, '');
    // One click on the page removes them; nothing for you to manage. (Needs unsubscribe.sql.)
    const unsubscribeUrl = token ? `${site}/unsubscribe.html?t=${encodeURIComponent(token)}` : `${site}/privacy.html`;
    const replyTo = env('REPLY_TO');
    const areaLine = inLaunchArea(zip)
        ? "You're right in the area where we're starting, so you'll be among the first in."
        : "We're starting in South Jersey and Philly, a little outside where you are, but signups like yours tell us where to go next.";

    const text = [
        "You're on the Hellocal list.",
        '',
        "We'll send you one email when the beta opens, with a link to create your profile. It's free for everyone during the beta.",
        '',
        areaLine,
        '',
        `Know someone local who's over the apps? Send them ${site}`,
        '',
        `Didn't sign up, or want off the list? Unsubscribe: ${unsubscribeUrl}`,
        '',
        'Hellocal: Find your person, in real life.',
    ].join('\n');

    const html = `
<div style="font-family: Helvetica, Arial, sans-serif; color: #1B2340; max-width: 520px; margin: 0 auto; padding: 24px;">
  <p style="font-family: Georgia, serif; font-size: 26px; margin: 0 0 20px;">hel<span style="color: #D2392C;">local</span></p>
  <p style="font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #A82A20; margin: 0 0 8px;">You're on the list</p>
  <h1 style="font-family: Georgia, serif; font-weight: normal; font-size: 28px; margin: 0 0 16px;">Thanks for saying hi.</h1>
  <p style="font-size: 16px; line-height: 1.5; color: #3D4766;">
    We'll send <strong>${escapeHtml(email)}</strong> one email when the beta opens, with a link to create your profile.
    It's free for everyone during the beta.
  </p>
  <p style="font-size: 15px; line-height: 1.5; color: #3D4766;">${escapeHtml(areaLine)}</p>
  <p style="font-size: 15px; line-height: 1.5; color: #3D4766;">
    Know someone local who's over the apps? <a href="${site}" style="color: #A82A20;">Send them the link</a>.
    The more people near you sign up, the sooner we open there.
  </p>
  <hr style="border: none; border-top: 1px solid #E3E7EF; margin: 24px 0;" />
  <p style="font-size: 12px; line-height: 1.5; color: #646C88;">
    Didn't sign up, or want off the list? <a href="${unsubscribeUrl}" style="color: #646C88;">Unsubscribe</a>.<br />
    <a href="${site}/privacy.html" style="color: #646C88;">Privacy</a>
  </p>
</div>`;

    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${env('RESEND_API_KEY')}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            from: env('FROM_EMAIL'),
            to: [email],
            reply_to: replyTo,
            subject: "You're on the Hellocal list",
            text,
            html,
            // Lets Gmail and others show their own "Unsubscribe" button, pointing at the same page.
            headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>` },
        }),
    });

    if (!response.ok) {
        // Shows up in Edge Functions -> waitlist-welcome -> Logs. The signup itself is already saved.
        console.error('Resend failed', response.status, await response.text());
        return new Response('Email failed', { status: 502 });
    }

    return new Response('Sent', { status: 200 });
});
