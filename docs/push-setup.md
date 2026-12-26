# Setting up reminders with the app closed (Step 5, part 2)

A web app can’t wake itself up, so a tiny server sends the reminders. It runs on Supabase’s free plan.
It stores only each phone’s push address and, for each reminder, a time, a title and a short line.
With **Hide amounts** on, prices are replaced by `•••` before anything is sent.

You do this once. It takes about 20 minutes.

## 1. Create the Supabase project
1. Go to supabase.com, sign up (GitHub sign-in is easiest) and click **New project**.
2. Name it `subwise`, choose a strong database password (save it somewhere), and pick the region closest to your users (for Bangladesh: **Singapore**).
3. When it’s ready, open **Project Settings › General** and copy the **Reference ID** (looks like `abcdxyzqwerty`). Below it’s called `YOUR-PROJECT-REF`.

## 2. Connect your computer to it
In a terminal, inside the `student-app` folder:
```bash
npx supabase login
npx supabase link --project-ref YOUR-PROJECT-REF
```

## 3. Create the tables
```bash
npx supabase db push
```

## 4. Make the push keys
```bash
npx web-push generate-vapid-keys
```
It prints a **Public Key** and a **Private Key**. Keep the private key secret.

## 5. Store the secrets in Supabase
Make up a long random `CRON_SECRET` (for example run `openssl rand -hex 24`). Then:
```bash
npx supabase secrets set \
  VAPID_PUBLIC_KEY="the public key" \
  VAPID_PRIVATE_KEY="the private key" \
  VAPID_SUBJECT="mailto:your-email@example.com" \
  CRON_SECRET="your random secret" \
  ALLOWED_ORIGIN="https://your-app-address"
```
`ALLOWED_ORIGIN` is where the app is hosted, for example `https://subwise.netlify.app`.

## 6. Deploy the two functions
```bash
npx supabase functions deploy sync-reminders
npx supabase functions deploy send-due
```

## 7. Run the sender every 5 minutes
Open `supabase/cron.sql`, replace `YOUR-PROJECT-REF` and `YOUR-CRON-SECRET`, then paste it into the Supabase dashboard’s **SQL Editor** and click **Run**.

## 8. Tell the app where the server is
Add these two settings in your hosting dashboard (Netlify: Site configuration › Environment variables; Vercel: Settings › Environment Variables), then redeploy:
```
VITE_PUSH_URL=https://YOUR-PROJECT-REF.supabase.co/functions/v1
VITE_VAPID_PUBLIC_KEY=the public key
```
For running on your own computer, put the same two lines in a file called `.env.local`.

## 9. Check it on your phone
1. Open the app (on iPhone: from the Home Screen icon).
2. Go to **Me › Reminder check** and turn on **Reminders with the app closed**.
3. Tap **Test from the server**, then close the app. A notification should arrive within about 5 minutes.

If nothing arrives: check **Edge Functions › send-due › Logs** in Supabase, and that notifications are allowed for the app.

## Removing a phone
Turning the switch off, or **Me › Delete all data**, deletes that phone and all its reminders from the server.
