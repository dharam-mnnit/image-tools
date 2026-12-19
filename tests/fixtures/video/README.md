Synthetic two-second 176×144 test pattern and sine-wave clips; no personal media. Generated with the system FFmpeg command-line tool using lavfi testsrc2 and sine. The fixtures are included, so local test runs do not require native FFmpeg. Native ffprobe is used for extra assertions only when installed. The website itself never invokes a native executable.

Reproduction (Unix shell, FFmpeg with corresponding encoders):
```sh
for ext in mp4 webm mov avi mkv mpg 3gp flv gif; do
  case "$ext" in
    webm) args="-c:v libvpx -c:a libopus";;
    avi) args="-c:v mpeg4 -c:a mp3";;
    mpg) args="-c:v mpeg1video -c:a mp2";;
    3gp) args="-c:v mpeg4 -c:a aac";;
    flv) args="-c:v flv -c:a mp3";;
    gif) args="-an";;
    *) args="-c:v libx264 -pix_fmt yuv420p -c:a aac";;
  esac
  ffmpeg -y -f lavfi -i testsrc2=size=176x144:rate=25 -f lavfi -i sine=frequency=440:sample_rate=44100 -t 2 $args sample.$ext
done
ffmpeg -y -f lavfi -i sine=frequency=660:sample_rate=44100 -t 1 audio.wav
ffmpeg -y -f lavfi -i color=red:s=40x40 -frames:v 1 -threads 1 logo.png
```
