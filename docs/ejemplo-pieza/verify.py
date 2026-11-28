"""Check frame timing, picture dimensions and audio in the delivered MP4."""
from pathlib import Path
import json
import os
import subprocess

import numpy as np
from PIL import Image

root = Path(__file__).parent
qa = root / 'qa'
qa.mkdir(exist_ok=True)
ffdir = Path(os.environ.get('VOICESTUDIO_FFMPEG', Path.home() / '.cache/trimfy-video-tools/ffmpeg-9.0.2-essentials_build/bin/ffmpeg.exe')).parent
video = root / 'la-llave-del-lunes.mp4'
timeline = json.loads((root / 'timeline.json').read_text('utf-8'))

def command(name, *args):
    return subprocess.check_output([str(ffdir / (name + '.exe')), *map(str,args)])

report = json.loads(command('ffprobe','-v','error','-show_streams','-show_format','-of','json',video))
picture = next(s for s in report['streams'] if s['codec_type']=='video')
sound = next(s for s in report['streams'] if s['codec_type']=='audio')
assert (picture['width'],picture['height'],picture['r_frame_rate'],picture['codec_name']) == (1440,2560,'30/1','h264')
assert int(picture['nb_frames']) == timeline['frames']
assert (sound['codec_name'], sound['sample_rate'], sound['channels']) == ('aac', '48000', 2)
assert abs(float(picture['duration'])-float(sound['duration'])) < 0.04
assert all(a['b']<=b['a'] for a,b in zip(timeline['captions'],timeline['captions'][1:]))
assert timeline['captions'][0]['a']==3
assert timeline['captions'][-1]['lines'][-1]=='con Trimfy.'

frames = [0,1,2,3,108,330,650,1242,1304,1361,1628,1668,1805,1890]
selector = '+'.join(f'eq(n,{i})' for i in frames)
command('ffmpeg','-hide_banner','-loglevel','error','-y','-i',video,'-an','-vf',"select='"+selector+"'",'-fps_mode','vfr','-compression_level','2', qa/'from-mp4-%02d.png')
colors = []
for i, frame in enumerate(frames, 1):
    image_path = qa / f'from-mp4-{i:02d}.png'
    destination = qa / f'{frame:04d}.jpg'
    shot = Image.open(image_path).convert('RGB')
    shot.save(destination,quality=96,subsampling=0)
    if i <= 4:
        colors.append(np.asarray(shot.resize((180,320))).astype(np.int16))
    image_path.unlink()
diffs = [round(float(np.abs(a-b).mean()),4) for a,b in zip(colors,colors[1:])]
assert max(diffs[:2]) < 1.35 and diffs[2] > 6, diffs
report['verification'] = {'thumbnail_static_frames': 3,'thumbnail_duration_seconds': .1,'thumbnail_early_frame_diffs':diffs,
                          'caption_count':len(timeline['captions']), 'final_file_bytes':video.stat().st_size}
(qa/'verification.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps(report['verification'],indent=2))