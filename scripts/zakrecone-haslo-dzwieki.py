"""Dźwięki gry Zakręcone Hasło, w całości syntetyczne (bez sampli i cudzych nagrań)."""
import numpy as np, subprocess, os, sys, wave
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; rng=np.random.default_rng(7); OUT=sys.argv[1]
def T(d): return np.arange(int(d*SR))/SR
def filt(x,kind,f): return sosfilt(butter(2,f,kind,fs=SR,output='sos'),x)
def mix(length,*parts):
    out=np.zeros(int(length*SR))
    for at,x in parts:
        i=int(at*SR); n=min(len(x),len(out)-i)
        if n>0: out[i:i+n]+=x[:n]
    return out
def env(t,a,d): return np.minimum(1,t/a)*np.exp(-np.maximum(0,t-a)/d)
def hz(m): return 440*2**((m-69)/12)
def bell(m,d=.9,b=1.):                      # dzwonek: nieharmoniczne składowe pręta
    t=T(d*2.2); f=hz(m); x=0
    for k,(r,a,q) in enumerate([(1,1,1),(2.01,.45*b,.6),(3.01,.25*b,.4),(4.1,.22*b,.28),(5.43,.14*b,.16),(8.2,.07*b,.08)]):
        if f*r<16000: x=x+a*np.sin(2*np.pi*f*r*t+k)*np.exp(-t/(d*.42*q))
    return x*np.minimum(1,t/.002)
def marimba(m,d=.5):
    t=T(d*2); f=hz(m)
    x=np.sin(2*np.pi*f*t)*np.exp(-t/(d*.4))+.35*np.sin(2*np.pi*f*3.93*t)*np.exp(-t/(d*.09))+.12*np.sin(2*np.pi*f*9.2*t)*np.exp(-t/.02)
    return x*np.minimum(1,t/.0015)
def brass(m,d,bright=1.,vib=.004,fall=None):  # sekcja dęta: 4 rozstrojone głosy, jasność rośnie z głośnością
    t=T(d+.18); a=np.minimum(1,t/.035)*(.78+.22*np.exp(-t/.12))*np.clip((d+.18-t)/.18,0,1); x=0
    for det in (-.006,-.002,.0025,.0065):
        f=hz(m)*(1+det)*(1+vib*np.sin(2*np.pi*5.4*t+det*900)*np.clip((t-.18)/.25,0,1))*(1-.03*np.exp(-t/.02))
        if fall is not None: f=f*2**(fall*np.clip((t-d*.35)/(d*.65),0,1)**1.4/12)
        ph=2*np.pi*np.cumsum(f)/SR
        for h in range(1,15):
            if hz(m)*h<14000: x=x+np.sin(h*ph+rng.random()*.6)/h**.95*np.minimum(1,a)**(1+h*.16/bright)
    return x*a/4
def chord(ms,d,**k): return sum(brass(m,d,**k) for m in ms)/len(ms)**.6
def pad(ms,d):
    t=T(d); x=sum(np.sin(2*np.pi*hz(m)*t*(1+e))+.3*np.sin(4*np.pi*hz(m)*t) for m in ms for e in(-.002,.002))
    return x*np.minimum(1,t/.05)*np.clip((d-t)/(d*.6),0,1)/len(ms)/2
def noise(d): return rng.standard_normal(int(d*SR))
def sweep(d,f0,f1,peak=.5,q=.55):              # świst: szum przez wędrujący filtr
    n=int(d*SR); x=noise(d); out=np.zeros(n); w=2048; win=np.hanning(w)
    for i in range(0,n-w,w//4):
        p=i/n; f=f0*(f1/f0)**p; s=np.fft.rfft(x[i:i+w]*win); fr=np.fft.rfftfreq(w,1/SR)+1
        out[i:i+w]+=np.fft.irfft(s*np.exp(-(np.log2(fr/f)/q)**2))*win
    t=np.arange(n)/n; return out*np.where(t<peak,(t/peak)**2,((1-t)/(1-peak))**1.6)/ (np.abs(out).max()+1e-9)
def kick(d=.5,f0=150,f1=48):
    t=T(d); f=f1+(f0-f1)*np.exp(-t/.035); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/(d*.32))
def snare(d=.2):
    t=T(d); return (filt(noise(d),'highpass',1400)*.35+np.sin(2*np.pi*190*t)*.5)*np.exp(-t/.055)
def cymbal(d=2.):
    t=T(d); x=filt(noise(d),'highpass',4200); 
    for f in (3170,4210,5330,6890,8120): x=x+.25*np.sin(2*np.pi*f*t+rng.random()*6)
    return x*np.exp(-t/(d*.28))*np.minimum(1,t/.002)*.3
def coin(m=88):
    return mix(.6,(0,bell(m,.18,1.6)),(.07,bell(m+5,.42,1.6)))
def applause(d,people=34):                     # brawa: wiele osób, każda klaszcze we własnym tempie
    out=np.zeros(int((d+.3)*SR))
    for _ in range(people):
        at=rng.random()*.45; per=rng.uniform(.19,.29); f=rng.uniform(900,2300); g=rng.uniform(.25,1)
        while at<d:
            n=int(.035*SR); t=np.arange(n)/SR; c=noise(.035)[:n]*np.exp(-t/rng.uniform(.004,.009))
            c=filt(filt(c,'highpass',f*.55),'lowpass',f*2.2); i=int(at*SR); out[i:i+n]+=c*g; at+=per*rng.uniform(.88,1.14)
    t=np.arange(len(out))/SR; return out*np.minimum(1,t/.35)*np.clip((d+.2-t)/(d*.55),0,1)
def room(x,size=.55,wet=.2):                   # stereofoniczne pomieszczenie
    n=int(size*1.6*SR); t=np.arange(n)/SR; ch=[]
    for _ in range(2):
        ir=filt(rng.standard_normal(n),'lowpass',5200)*np.exp(-t/(size*.28)); ir[:int(.008*SR)]=0; ir/=np.sqrt((ir**2).sum())
        w=fftconvolve(x,ir); d=np.pad(x,(0,len(w)-len(x))); ch.append(d*(1-wet*.3)+w*wet*1.6)
    return np.stack(ch,1)
def save(name,x,peak=.82,size=.55,wet=.2,drive=1.2):
    s=room(x,size,wet); s=np.tanh(s/np.abs(s).max()*drive); s=s/np.abs(s).max()*peak
    e=np.abs(s).max(1); last=np.nonzero(e>.0025)[0][-1]+1; s=s[:min(len(s),last)]; n=min(len(s),int(.04*SR)); s[-n:]*=np.linspace(1,0,n)[:,None]
    p=f'/tmp/{name}.wav'
    with wave.open(p,'wb') as w: w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((s*32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-codec:a','libmp3lame','-b:a','112k',f'{OUT}/{name}.mp3'],check=True)
    rms=20*np.log10(np.sqrt((s**2).mean())); print(f'{name:12s} {len(s)/SR:5.2f}s rms {rms:6.1f} dB  {os.path.getsize(f"{OUT}/{name}.mp3")//1024} KB')

# klik kołka o wskaźnik: drewno i sprężysta blaszka
t=T(.07); save('klik',(np.sin(2*np.pi*1750*t)*np.exp(-t/.006)+.6*np.sin(2*np.pi*820*t)*np.exp(-t/.011)+.35*filt(noise(.07),'highpass',2500)*np.exp(-t/.0025)),.8,.12,.06)
save('kolo',mix(1.3,(0,sweep(1.1,260,2600,.28)),(0,.35*kick(.35,120,60))),.6,.5,.2)
save('pole',mix(1.2,(0,marimba(72)),(.09,marimba(76)),(.18,marimba(79)),(.18,.35*bell(91,.6))),.8)
save('pole-duze',mix(2.2,(0,.7*kick(.4)),*[(i*.055,.5*bell(m,.5)) for i,m in enumerate([72,76,79,84,88,91,96])],(.38,.8*chord([72,76,79,84],.55)),(.38,.4*cymbal(1.5)),(.42,.35*bell(100,.9))),.85,.8,.25)
b=mix(2.6,(0,.9*brass(55,.95,1.2,.012,-15)),(0,.55*brass(61,.95,1.2,.012,-15)),(.02,.3*sweep(1.0,3200,220,.15)),(1.0,1.5*kick(.8,170,38)),(1.0,.8*snare(.35)),
   *[(1.06+rng.random()*.75*(i/16)**.8,.17*rng.uniform(.5,1)*bell(rng.uniform(90,103),.14,1.8)) for i in range(16)]); save('bankrut',b,.88,.8,.24)
t=T(.62); f=300*2**(-1.15*(t/.62)**.8)*(1+.09*np.sin(2*np.pi*(17-9*t)*t)*np.exp(-t/.4)); boing=np.sin(2*np.pi*np.cumsum(f)/SR); boing=(boing+.4*np.sin(4*np.pi*np.cumsum(f)/SR))*env(t,.004,.23)
save('pas',mix(1.0,(0,boing),(0,.25*marimba(60,.3)),(.02,.18*sweep(.5,1500,300,.2))),.8)
save('litera',mix(1.1,(0,bell(79,.62,.8)),(0,.5*marimba(79,.3)),(0,.12*sweep(.12,2500,6000,.3))),.75,.6,.18)
t=T(.52); g=np.clip((.52-t)/.12,0,1)*np.minimum(1,t/.008); bz=sum(np.tanh(3*np.sin(2*np.pi*f*t)) for f in (116.5,123.5,174.6))/3
save('pudlo',mix(.9,(0,filt(bz*g*(.8+.2*np.sign(np.sin(2*np.pi*29*t))),'lowpass',1500)),(0,.5*kick(.3,130,55))),.62,.3,.1)
save('samogloska',mix(1.1,(0,coin(86)),(.1,.3*coin(91))),.6,.4,.15)
save('zle-haslo',mix(2.3,(0,brass(58,.27,.9,.01)),(.33,brass(57,.27,.9,.01)),(.66,brass(56,.27,.9,.01)),(.99,1.05*brass(55,.85,.9,.03,-2.5))),.7,.6,.2)
save('runda',mix(1.9,(0,.45*sweep(.5,400,5200,.75)),(.42,.6*kick(.35)),(.42,chord([67,71,74],.14)),(.6,chord([67,71,74],.14)),(.78,chord([72,76,79],.5)),(.78,.3*cymbal(1.2)),(.78,.3*bell(96,.7))),.8,.7,.22)
def fanfare(tail):
    return [(0,.8*kick(.4)),(0,chord([67,72,76],.13)),(.17,chord([67,72,76],.1)),(.31,chord([67,72,76],.1)),(.45,.9*kick(.4)),(.45,chord([69,74,77],.24)),(.72,chord([71,74,79],.24)),
     (1.0,1.2*kick(.6)),(1.0,.9*snare()),(1.0,1.15*chord([60,72,76,79,84],tail)),(1.0,.55*cymbal(2.4)),*[(1.02+i*.06,.28*bell(m,.6)) for i,m in enumerate([84,88,91,96,100,103])]]
def loud(x,g): return x/np.abs(x).max()*g
save('haslo',mix(4.0,*fanfare(1.0),(.85,loud(applause(2.7,30),1.0))),.88,.9,.24,1.5)
roll=[(i*.045,(.12+.5*(i/22)**2)*snare(.12)) for i in range(23)]
save('koniec',mix(8.2,*roll,(0,.3*sweep(1.1,200,3500,.92)),*[(1.08+a,x) for a,x in fanfare(.5)],
   (2.7,chord([65,69,72,77],.3)),(3.05,chord([67,71,74,79],.3)),(3.4,1.4*kick(.7)),(3.4,snare()),(3.4,1.3*chord([48,60,67,72,76,79,84],1.8)),(3.4,.6*cymbal(3)),*[(3.45+i*.07,.3*bell(m,.9)) for i,m in enumerate([72,76,79,84,88,91,96,100,103,108])],
   (2.0,loud(applause(5.2,48),1.1))),.9,1.1,.25,1.6)
