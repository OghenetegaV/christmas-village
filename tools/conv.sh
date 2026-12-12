# convert _gen/NN.png -> public/real/NN.jpg (desktop) and NN-m.jpg (mobile)
FF=$(ls -d /c/Users/user/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg*/*/bin | head -1)
for f in _gen/[0-9][0-9].png; do n=$(basename $f .png)
  [ -f public/real/$n.jpg ] && continue
  "$FF/ffmpeg" -loglevel error -y -i $f -vf scale=2560:-2 -q:v 3 public/real/$n.jpg
  "$FF/ffmpeg" -loglevel error -y -i $f -vf scale=1400:-2 -q:v 4 public/real/$n-m.jpg
done
ls -la public/real | awk '{print $5, $9}' | tail -n +4
