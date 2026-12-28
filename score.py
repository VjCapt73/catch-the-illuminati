"""Veil of Ra — original 16-bar Phrygian dance loop, mono 24 kHz."""
import numpy as np
from scipy.signal import butter,sosfilt
from pathlib import Path
R=24000;N=32*R;pi=np.pi;rand=np.random.default_rng(523)
def times(d):return np.arange(round(R*d))/R
def hz(n):return 440*2**((n-69)/12)
def sin(x):return np.sin(2*pi*x)
def noise(t,f):return sosfilt(butter(2,f,'highpass',fs=R,output='sos'),rand.normal(size=len(t)))
def put(track,s,v):
 i=round(s*R)%N;j=min(len(v),N-i)
 track[i:i+j]+=v[:j];track[:len(v)-j]+=v[j:]
drum,bass,choir,keys=np.zeros((4,N))
def sing(n,s,vol):
 t=times(2.84);env=np.sin(pi*t/2.84)**1.65
 for spread in [-.008,.001,.006]:
  f=hz(n)*(1+spread);p=f*t+.036*sin((4.7+spread*32)*t+rand.random())+.04*sin(.7*t)+rand.random()
  aa=.5+.5*sin(.25*t+.6)
  v=np.zeros(len(t))
  for h in range(1,18):
   def bell(center,width):return np.exp(-((h*f-center)/width)**2)
   v+=sin(h*p)*(.45/h+(.67*bell(470,135)+.33*bell(830,155))*(1-aa)+(.59*bell(730,140)+.42*bell(1150,145))*aa+.09*bell(2520,220))
  put(choir,s,vol*env*(v+.016*noise(t,3900)))
def pluck(n,s,vol):
 t=times(1.46);p=t*hz(n)
 y=(sin(p)+.42*sin(2.006*p)*np.exp(-3*t)+.27*sin(3.012*p)*np.exp(-8*t)+.19*sin(5.41*p)*np.exp(-15*t))
 y*=vol*(1-np.exp(-380*t))*np.exp(-5*t)
 for d,g in [(0,1),(.375,.32),(.75,.14),(1.125,.08)]:put(keys,s+d,g*y)
for bar in range(16):
 s=bar*2
 root,chord=[(38,[57,62,65]),(38,[57,62,65]),(39,[58,63,67]),(36,[55,60,63]),(34,[53,58,62]),(34,[57,62,65]),(39,[55,58,63]),(33,[52,57,61])][bar%8]
 for n in chord:sing(n,s-.42,.044 if bar<8 else .053)
 for b in range(4):
  start=s+.5*b;t=times(.4)
  if not(bar in [7,15] and b==3):
   put(drum,start,.83*(sin(49*t+2.8*(1-np.exp(-54*t)))*np.exp(-10*t)+.13*noise(t,3300)*np.exp(-155*t))*np.minimum(1,t*1100))
  for delay,length,octave,gain in [(.172,.295,0,.48),(.025,.112,12,.155)]:
   t=times(length);p=t*hz(root+octave+(7 if b==3 and bar%2 and octave else 0))
   put(bass,start+delay,gain*np.tanh(1.6*sin(p)+.46*sin(2*p)+.12*sin(3*p))*np.sin(pi*t/length)**.68)
  if b%2:
   t=times(.15);put(drum,start,.12*noise(t,1300)*np.exp(-24*t)*(.65+.35*sin(60*t))+.09*sin(176*t)*np.exp(-29*t))
  for d,a in [(.25,.065),(.387,.021 if bar%4>0 else 0)]:
   t=times(.135);put(drum,start+d,a*noise(t,6600)*np.exp(-34*t))
 for j,k in enumerate(([0,3,7,10,14] if bar%2==0 else [2,6,9,12])):
  n=[chord[1]+12,chord[0]+12,chord[2]+12,chord[1]+12,chord[0]+12][j]
  if bar%4==0 and j==2:n=75
  pluck(n+(12 if bar>=8 and j==3 else 0),s+k*.125,.138 if j==0 else .09)
for d,g in [(.168,.21),(.31,.15),(.51,.1),(.69,.07)]:choir+=g*np.roll(choir,round(d*R))
T=times(32)
bed=choir*(1-.39*np.exp(-14*(T%.5)))+keys
mix=np.tanh(1.15*(bed+drum+bass))*.88
print('32 s, 120 BPM, peak/RMS',abs(mix).max(),mix.std(),'choir RMS',choir.std(),'bass RMS',bass.std(),'loop seam',abs(mix[0]-mix[-1]))
Path('src/Night_Current.pcm').write_bytes(np.round(mix*32767).astype('<i2').tobytes())
