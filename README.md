# JINE setup

1. Supabase: create a project. In SQL Editor, run `setup.sql`.
2. Authentication > Users > Add user: your admin email and password. Tick Auto Confirm.
3. Authentication sign-up settings: turn off "Allow new users to sign up".
4. Copy the Project URL and anon key into `config.js`. Never use the service_role key.
5. GitHub: create a repository and upload these files. Do not upload your build prompt, because it contains your password.
6. Vercel: Add New > Project > import the repository > Deploy. Admin page: `/admin`.
7. Google Drive does not officially support MKV playback. Convert MKVs first: install FFmpeg (`winget install Gyan.FFmpeg`, then restart), put `convert.bat` in your MKV folder and double-click it. Upload the MP4 from `mp4\` to Drive and share it as "Anyone with the link". In `/admin`, paste the link. JINE plays it in Drive's player.
8. Captions: in Drive, right-click the video > File information > Manage caption tracks, and add an `.srt`. To get one from an MKV: `winget install Gyan.FFmpeg`, restart, then `ffmpeg -i video.mkv subs.srt`.

A direct MP4 URL (for example Cloudflare R2) also works in the link field. Those play in JINE's own player, with the subtitles attached in `/admin`. `convert.bat` turns MKVs into MP4: put it in your MKV folder and double-click it. Results go to `mp4\`. For R2 links, Download may open the video unless the file has a `Content-Disposition: attachment` header.

9. Playlists: run `playlists.sql` in the SQL Editor once, then create them in `/admin`. Keep sign-ups off: any signed-in account can edit playlists.
10. Your own stickers and wallpapers: run `art.sql` once, then upload images in `/admin`.
11. Views, reactions and comments: run `social.sql` once. Delete unwanted comments in `/admin` > Comments.
