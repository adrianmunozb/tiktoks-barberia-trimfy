"""Streaming version of the cartoon-short frame audit for low-memory Windows."""
from pathlib import Path
import json
import subprocess

import numpy as np
from PIL import Image, ImageDraw

root = Path(__file__).parent
qa = root / 'qa'
qa.mkdir(exist_ok=True)
ffmpeg=Path.home()/'.cache/trimfy-video-tools/ffmpeg-9.0.2-essentials_build/bin/ffmpeg.exe'
movie=root/'la-llave-del-lunes.mp4'
meta=json.loads((root/'shots.json').read_text('utf-8'))
info=json.loads((root/'timeline.json').read_text('utf-8'))
planned={0}
for shot in meta['shots']:
    planned.update({shot['a']-1,shot['a'],shot['a']+1})
for start,end in meta['planned']:
    planned.update(range(start-1,end+2))

width,height=108,192
expected=width*height*3
previous=None
luma=[]
diffs=[]
sheet=None
resample=Image.Resampling.BILINEAR
def save_sheet(page, i):
    page.save(qa/f'sheet_{i:04d}.jpg',quality=84)
with subprocess.Popen([
    str(ffmpeg),'-hide_banner','-loglevel','error','-threads','2','-i',str(movie),'-an',
    '-vf',f'scale={width}:{height}:flags=area','-f','rawvideo','-pix_fmt','rgb24','-'
],stdout=subprocess.PIPE) as proc:
    frame=0
    while payload:=proc.stdout.read(expected):
        if len(payload)!=expected:
            raise ValueError(f'Partial frame {frame}')
        arr=np.frombuffer(payload,dtype=np.uint8).astype(np.int16)
        luma.append(np.mean(arr[0::3]*.2126+arr[1::3]*.7152+arr[2::3]*.0722)/255)
        diffs.append(0.0 if previous is None else float(np.mean(np.abs(arr-previous))))
        previous=arr
        j=frame%60
        if j==0:
            sheet=Image.new('RGB',(720,768),'black')
            pen=ImageDraw.Draw(sheet)
        x,y=(j%10)*72,(j//10)*128
        thumb=Image.frombytes('RGB',(width,height),payload).resize((72,128),resample)
        sheet.paste(thumb,(x,y))
        pen.rectangle((x,y,x+31,y+11),fill='black')
        pen.text((x+1,y),str(frame),fill='yellow')
        if j==59:
            save_sheet(sheet,frame-59)
        frame+=1
    if frame%60:
        save_sheet(sheet,frame-frame%60)
    if proc.wait():
        raise ValueError('FFmpeg decode failed')
assert frame==info['frames'],(frame,info['frames'])
black=[i for i,v in enumerate(luma) if v<.04]
white=[i for i,v in enumerate(luma) if v>.93 and i not in planned]
pop=[i for i,v in enumerate(diffs) if i not in planned and v>3*np.median(diffs[max(1,i-8):i+9])+1]
frozen=[]
start=None
for i,diff in enumerate(diffs[3:]+[1],3):
    if diff<.02 and start is None:
        start=i
    if diff>=.02 and start is not None:
        if i-start>=12:
            frozen.append([start,i])
        start=None
measure=subprocess.run([
    str(ffmpeg),'-hide_banner','-nostats','-i',str(movie),'-map','0:a:0','-af',
    'ebur128=peak=true','-f','null','-'
],capture_output=True,text=True,check=True)
tail=measure.stderr.rsplit('Summary:',1)[-1]
metrics=[line.strip() for line in tail.splitlines() if line.strip().startswith(('I:','LRA:','Peak:'))]
report={'frames':frame,'black':black,'white':white,'frozen_at_least_12':frozen,'pop_candidates':pop,'audio':metrics}
(qa/'frame-audit.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps(report,indent=2))
assert not (black or white or frozen)