"""Synthesize the original Foley and score and mix them under the narration."""
from pathlib import Path
import json
import math
import os
import subprocess
import wave

import numpy as np

root = Path(__file__).parent
settings = json.loads((root / 'timeline.json').read_text('utf-8'))
ffmpeg = Path(os.environ.get('VOICESTUDIO_FFMPEG', Path.home() / '.cache/trimfy-video-tools/ffmpeg-9.0.2-essentials_build/bin/ffmpeg.exe'))
sr = 48000
n = settings['frames'] * sr // 30
rng = np.random.default_rng(426)

def t_for(duration):
    return np.arange(round(duration * sr)) / sr

def write(name, samples):
    with wave.open(str(root / name), 'wb') as out:
        out.setparams((2, 2, sr, 0, 'NONE', 'not compressed'))
        out.writeframes(np.round(np.clip(samples, -.999, .999) * 32767).astype('<i2').tobytes())

def pan(track, sound, start, balance=0):
    position = max(0, round(sr * start))
    available = min(len(track) - position, len(sound))
    if available <= 0:
        return
    gains = (math.sqrt(1 - balance), math.sqrt(1 + balance))
    track[position:position+available] += sound[:available, None] * gains

def note(midi, length, mode='wood'):
    t = t_for(length)
    f = 440 * 2 ** ((midi - 69) / 12)
    phase = 2 * np.pi * f * t
    attack = np.minimum(1, t * 125)
    tail = np.minimum(1, (length - t) * 20)
    if mode == 'bass':
        y = np.sin(phase) + .33 * np.sin(phase * 2) + .10 * np.sin(phase * 3)
        return y * attack * tail * np.exp(-t * 4.0)
    y = .72 * np.sin(phase) + .21 * np.sin(2 * phase) + .17 * np.sin(3.02 * phase) + .07 * np.sin(5.47 * phase)
    return y * attack * tail * np.exp(-t * 6.0)

score = np.zeros((n, 2), dtype=np.float32)
foley = np.zeros_like(score)
beat = 60 / 114
chords = [(48,55,64,69),(45,52,60,67),(41,48,57,64),(43,50,59,65)]
themes = [(76,79,81,79,74,72),(72,76,79,76,74,69),(69,72,76,77,76,72),(74,77,79,74,71,67)]
for bar in range(math.ceil(n / sr / (beat * 4))):
    at = .12 + bar * beat * 4
    chord = chords[(bar + (1 if 16 <= bar < 23 else 0)) % 4]
    for unit, bass in [(0, chord[0]-12), (2, chord[1]-12)]:
        pan(score, .055 * note(bass, .49, 'bass'), at + unit*beat, -.16)
    for off in [1, 3]:
        for j, m in enumerate(chord[1:]):
            pan(score, .023 * note(m, .34), at + off*beat + .012*j, .18 * (j-1))
    for j, off in enumerate((.5,1.5,2,2.75,3.25,3.75)):
        if j in (0, 3, 5) or 15 <= bar <= 21:
            midi = themes[bar % 4][j] + (0 if bar%8<7 else -12)
            pan(score, .032 * note(midi, .24), at+off*beat, .29)
    for off in [1,3]:
        t = t_for(.085)
        snare = np.diff(rng.standard_normal(len(t) + 1)) * np.exp(-t * 53)
        pan(score, .008 * snare * np.minimum(1,t*240), at + off*beat, -.31)

def sfx(kind):
    if kind in ('keys', 'lock', 'baton', 'tap'):
        length = {'keys':.46,'lock':.23,'baton':.20,'tap':.13}[kind]
        t = t_for(length)
        frequencies = {'keys':[903,1481,2275,3399], 'lock':[189,817,1717], 'baton':[202,370,690], 'tap':[298,950,1600]}[kind]
        y = sum(np.sin(2*np.pi*f*t)*np.exp(-t*(9+j*6))/(j+1) for j,f in enumerate(frequencies))
        impulse = rng.normal(0,.19,len(t))*np.exp(-t*81)
        return .075*(y+impulse)*np.minimum(1,t*500)*np.minimum(1,(length-t)*29)
    if kind == 'resolve':
        return .040*(note(76,.65)+note(72,.65)+note(67,.65))
    length = {'shutter':2.62,'drawer':.44,'fabric':.27,'swish':.31}[kind]
    t = t_for(length)
    noise = rng.normal(0,.70,len(t))
    low = np.convolve(noise, np.ones(17)/17, mode='same')
    env = np.sin(np.pi*t/length)**.56
    if kind == 'shutter':
        chatter = (.52+.48*np.cos(2*np.pi*(25*t+4*t*t)))**3
        return .13*env*(low*chatter + .16*np.sin(2*np.pi*(66*t+9*t*t))*chatter)
    if kind == 'drawer':
        return .065*env*(low + .16*np.sin(2*np.pi*(96*t-22*t*t)))
    return (.040 if kind == 'fabric' else .11)*env*low

for i,(kind, at) in enumerate(settings['events']):
    pan(foley, sfx(kind), at-.035, [-.31,.20,0,.21][i%4])

data = subprocess.check_output([
    str(ffmpeg), '-hide_banner', '-loglevel', 'error', '-i', str(root/'voice.mp3'),
    '-af', 'atempo=' + str(settings['rate']) + ',highpass=f=65',
    '-ar', str(sr), '-ac', '1', '-f', 'f32le', '-'
])
raw = np.frombuffer(data, dtype='<f4')
voice = np.zeros(n, dtype=np.float32)
start = sr // 10
voice[start:start+min(len(raw), n-start)] = raw[:n-start]
peak = np.max(np.abs(voice))
voice *= .71 / peak
# Soft ducking follows a short look-ahead average. Silence leaves the score room to breathe.
activity = np.abs(voice[:n-n%480]).reshape((-1,480)).mean(axis=1)
activity = np.convolve(activity, np.ones(13)/13, mode='same')
duck = np.interp(np.arange(n), np.arange(len(activity))*480+240, np.clip(.92-activity*9,.42,.92))
fade = np.minimum(1,np.arange(n)/1200) * np.minimum(1,(n-1-np.arange(n))/(sr*.36))
score *= (duck*fade)[:,None]
foley *= fade[:,None]
master = (voice[:, None] + score + foley) * float(os.environ.get('VOICESTUDIO_MIX_GAIN','1.18'))
write('mix.wav', master)
print(f'{n/sr:.3f} s, voice {len(raw)/sr:.3f} s after pace adjustment, peak {np.max(np.abs(master)):.3f}')