import cv2 as c, numpy as np,sys,wave,math
c.setNumThreads(1)
if len(sys.argv)>1:
 i=int(sys.argv[1])
 im=np.frombuffer(sys.stdin.buffer.read(),np.uint16).reshape(1920,1080,3)
 a=im.astype(np.float32)
 b=c.resize(np.maximum(a-215,0),(270,480),interpolation=c.INTER_AREA)
 bloom=.56*c.GaussianBlur(b,(0,0),1.6)+.58*c.GaussianBlur(b,(0,0),6)+.61*c.GaussianBlur(b,(0,0),16)
 a+=c.resize(bloom,(1080,1920))
 y,x=np.ogrid[-1:1:1920j,-1:1:1080j]
 r=x*x+y*y
 a*=np.maximum(.68,1.04-.16*r)[:,:,None]
 a=c.GaussianBlur(a,(3,3),.52)
 a=np.where(a<195,a,195+60*(1-np.exp((195-a)/60)))
 a+=np.random.default_rng(i).normal(0,1.75,r.shape).astype('f')[:,:,None]
 c.imwrite('frames/%03d.jpg'%i,np.clip(a,0,255).astype('uint8')[:,:,::-1],[1,96])
else:
 fs=48000
 t=np.arange(10*fs)/fs
 rng=np.random.default_rng(42)
 def noise(n):
  a=rng.normal(size=len(t))
  return np.convolve(a,np.ones(n)/math.sqrt(n),'same')
 def hit(x,d):
  return np.where(t>x,np.exp(-np.maximum(t-x,0)/d),0)
 air=np.clip((t-4.9)*14,0,1)*np.clip((7.22-t)*27,0,1)
 run=(1-air)*np.clip((t-1.72)*20,0,1)
 wind=noise(200)*.073+noise(36)*.018
 scrape=(noise(4)*.042+noise(19)*.045)*run*(.81+.12*np.sin(34*t)+.07*np.sin(83*t))
 mix=wind*(.65+.6*air+.4*np.sin(2*t))+scrape
 for x in [1.77,4.92,7.19,7.31,8.29,9.08]:
  mix+=(noise(195)*.19+noise(16)*.046)*hit(x,.32 if x>8 else .13)
  mix+=.22*np.sin(2*np.pi*59*(t-x))*hit(x,.085)
 mix*=np.minimum(1,np.minimum(t*7,(10-t)*4))
 stereo=np.stack([mix,mix*.93+noise(88)*.026*np.minimum(1,(10-t)*6)],axis=1)
 with wave.open('sound.wav','wb') as w:
  w.setparams((2,2,fs,0,'NONE',''))
  w.writeframes((np.tanh(stereo*1.38)*30000).astype('<i2').tobytes())
