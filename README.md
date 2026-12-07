# ClassRepository — English Education

A responsive class assignment repository starter. Public visitors can browse approved resources. Students create accounts to upload PDF/DOC/DOCX/PPT/PPTX assignments. Admin approval is required before a submission becomes visible.

## What is included
- Responsive creative academic design
- Public repository with keyword, course, and semester filters
- Supabase email/password sign-up and sign-in
- Student file upload (15 MB maximum)
- Pending-review workflow and admin moderation
- Private Supabase Storage bucket; approved files use short-lived signed download links
- Row Level Security policies in `supabase-schema.sql`

## 1. Create a Supabase project
1. Create a project at https://supabase.com/ (use your own account).
2. Open **Project Settings → API** and copy the Project URL and anon/public key.
3. Open `app.js` and replace:
   - `YOUR_SUPABASE_URL`
   - `YOUR_SUPABASE_ANON_KEY`
4. In Supabase, open **SQL Editor**, paste all of `supabase-schema.sql`, and run it.
5. In **Authentication → URL Configuration**, add your deployed website URL to the Site URL and Redirect URLs.

## 2. Make yourself the admin
1. Register an account through your website.
2. In Supabase **SQL Editor**, run the final UPDATE statement at the bottom of `supabase-schema.sql`, replacing `YOUR_ADMIN_EMAIL` with the email you registered.
3. Sign out and sign back in. Your navigation will show Admin. The repository area then displays pending submissions with Approve/Reject controls.

Keep the Supabase `service_role` key private. Never put it in `app.js`, GitHub, or any browser code. Only the anon/public key belongs in this frontend; database and storage security is enforced by RLS.

## 3. Publish with Vercel
1. Create a GitHub repository and upload the contents of this folder (not the ZIP itself).
2. Sign in at https://vercel.com/ and choose **Add New → Project**.
3. Import your GitHub repository. This is a static site: leave Build Command and Output Directory empty (or use `.` as output).
4. Deploy. Vercel will give you a public `*.vercel.app` address.
5. Add that exact address to Supabase Authentication URL Configuration.

The preferred address `classrepository.vercel.app` is only a target idea. Vercel decides whether that exact project name is available; it is not reserved until deployment succeeds.

## 4. Test before sharing
- Register a normal student account.
- Upload a sample document.
- Confirm it does not appear publicly while pending.
- Sign in as admin, approve it.
- Sign out and verify that the approved resource is visible and downloadable.
- Test on mobile and desktop.

## Important notes
- Upload only assignments you have permission to share. Remove names, student IDs, phone numbers, grades, or other private information from documents before publication.
- This starter is a working frontend scaffold, but it is not live until you create/connect Supabase and deploy it to Vercel.
- For a class-wide production service, consider adding file scanning, rate limits, backup/export procedures, and a clear takedown/contact process.
