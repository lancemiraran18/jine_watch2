@echo off
rem Drop a folder onto this file, or place it beside your MKVs and double-click.
cd /d "%~1" 2>nul || cd /d "%~dp0"
mkdir mp4\fonts 2>nul
for %%F in (*.mkv) do call :one "%%F"
pause
exit /b

:one
set "V=libx264 -pix_fmt yuv420p -crf 20"
for /f %%C in ('ffprobe -v error -select_streams v:0 -show_entries stream^=codec_name^,pix_fmt -of csv^=p^=0 "%~1"') do if "%%C"=="h264,yuv420p" set "V=copy"
ffmpeg -n -v error -i "%~1" -map 0:v:0 -map 0:a:0? -c:v %V% -c:a aac -b:a 160k -movflags +faststart "mp4\%~n1.mp4"
for /f "tokens=1,2 delims=," %%a in ('ffprobe -v error -select_streams s -show_entries stream^=index^,codec_name -of csv^=p^=0 "%~1"') do call :sub "%~1" %%a %%b
pushd mp4\fonts
ffmpeg -n -v quiet -dump_attachment:t "" -i "..\..\%~1"
popd
exit /b

:sub
set "E=srt"
set "C=srt"
if "%3"=="ass" set "E=ass" & set "C=copy"
if "%3"=="subrip" set "C=copy"
if "%3"=="hdmv_pgs_subtitle" set "E=sup" & set "C=copy"
ffmpeg -n -v error -i "%~1" -map 0:%2 -c:s %C% "mp4\%~n1.%2.%E%"
exit /b
