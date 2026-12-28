# JINE setup

1. Supabase: create a project. In SQL Editor, run `setup.sql`.
2. Authentication > Users > Add user: your admin email and password. Tick Auto Confirm.
3. Authentication sign-up settings: turn off "Allow new users to sign up".
4. Copy the Project URL and anon key into `config.js`. Never use the service_role key.
5. GitHub: create a repository and upload these files. Do not upload your build prompt, because it contains your password.
6. Vercel: Add New > Project > import the repository > Deploy. Admin page: `/admin`.
7. Run `winget install Gyan.FFmpeg`, then restart the PC. Put `convert.bat` in your MKV folder and double-click it. Results go to `mp4\`.
8. Upload each MP4 to Drive and share it as "Anyone with the link". In `/admin`, paste the link and attach its `.srt` or `.ass` file.

A direct MP4 URL (for example Cloudflare R2) also works in the link field. For R2 links, Download may open the video unless the file has a `Content-Disposition: attachment` header.
