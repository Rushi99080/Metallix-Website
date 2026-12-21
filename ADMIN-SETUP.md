# Metallix website: admin panel setup

The website has an admin panel at **metallixindustries.in/admin.html** (also linked as "Admin" in the footer of every page). From it you can:

- change any text on any page, right on the page
- add photos, videos and 3D models of past work to each service
- change the phone, WhatsApp, email and location used across the site
- change the title and description Google shows for each page

Until the steps below are done, the website works exactly as before and the admin page shows these steps.

## One-time setup (about 10 minutes)

1. Go to **supabase.com** and sign in. Create a new project (the free plan is enough), or open a project you already use. Every table this website adds starts with `mx_`, so it does not touch your other apps.
2. Open the file **supabase-setup.sql** from these website files. In its last line, change `info@metallixindustries.in` to the email you will sign in with.
3. In Supabase, open **SQL Editor → New query**, paste the whole file and press **Run**. It should say "Success".
4. Open **Authentication → Users → Add user → Create new user**. Enter the same email and a password. Tick **Auto Confirm User**. Press **Create user**.
5. Open **Authentication → URL Configuration**. Set **Site URL** to `https://metallixindustries.in` and add `https://metallixindustries.in/admin.html` under **Redirect URLs**. This makes the "Forgot password?" email work.
6. Open **Project Settings → API** (or **API Keys**). Copy the **Project URL** and the **anon public** key (or the **publishable** key).
7. Open **assets/cms-config.js** and paste them between the quotes:

   ```js
   window.MX_CMS = {
     url: "https://xxxxxxxx.supabase.co",
     key: "eyJ...."
   };
   ```

   Never paste the `service_role` or `secret` key here. The anon key is safe to be public: the database only lets the admin email change anything.
8. Upload the changed `assets/cms-config.js` to GitHub. Wait a minute, then open **metallixindustries.in/admin.html** and sign in.

## Everyday use

- **Change text:** Admin panel → Pages → **Edit text on this page**. Click any heading, paragraph or button text, type, then press **Save changes** at the bottom. It is live at once. **Undo all** throws away unsaved changes. Shift + Enter makes a new line.
- **Undo a saved change:** Admin panel → Pages → "Text you have changed" → **Restore original**.
- **Work photos:** Admin panel → Work photos → choose the service → **Add photos, videos or 3D models**. Photos are resized automatically. Add a title and caption, and tick **Show on the home page** for your best work (4, 5, 8 or 9 ticked fill the home page grid neatly).
- **3D models:** export as `.glb` (SketchUp: File → Export → 3D Model → glTF Binary). Up to 50 MB.
- **Videos:** MP4, up to 50 MB. A video sent from an iPhone as `.mov` may not play on some Android phones; share it as MP4 if possible.
- **Add another admin:** Supabase → Table Editor → `mx_admins` → Insert row with their email, then create their login under Authentication → Users.

## For a developer

- Every editable element carries `data-cms="key"`. Keys were added by `scripts/cms_tag.py`; run `python3 scripts/cms_tag.py index.html services.html contact.html studio.html 404.html` after adding new text to the HTML. It only marks elements that have no key yet.
- A key comes from the element's original text. If you edit that text in the HTML file itself, any change saved in the admin panel for the old text stops showing.
- Files: `assets/cms.js` (shows saved content on every page), `assets/cms-edit.js` (on-page editor, loaded with `?edit`), `assets/cms-db.js` (Supabase calls), `admin.html` + `assets/admin.js` + `assets/cms-admin.css` (admin panel), `supabase-setup.sql` (tables, security rules and the `mx-media` storage bucket).
