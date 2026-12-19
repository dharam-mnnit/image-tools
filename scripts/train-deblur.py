"""Reproduce the small ridge-regression deblur weights; development only.
Requires NumPy and Pillow, not needed to run or build ToolSphere.
Training data: procedural edges, shapes, waves, and smooth gradients.
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
rng=np.random.default_rng(1746)
def sample():
    y,x=np.mgrid[0:40,0:40]
    im=np.clip(rng.uniform(5,250)+rng.uniform(-3,3)*x+rng.uniform(-3,3)*y+np.sin(x*rng.uniform(.1,.8)+y*rng.uniform(-.4,.4))*rng.uniform(0,40),0,255).astype('uint8')
    image=Image.fromarray(im);draw=ImageDraw.Draw(image)
    for _ in range(7):
        x0,y0=rng.integers(0,35,2);x1,y1=min(39,x0+rng.integers(3,24)),min(39,y0+rng.integers(3,24))
        draw.rectangle((int(x0),int(y0),int(x1),int(y1)),fill=int(rng.integers(0,256)))
    return image
def data(images,sigma):
    X=[];Y=[]
    for im in images:
        a=np.asarray(im.filter(ImageFilter.GaussianBlur(sigma)),dtype=float)/255
        X.append(np.lib.stride_tricks.sliding_window_view(a,(7,7)).reshape(-1,49))
        Y.append(np.asarray(im,dtype=float)[3:-3,3:-3].ravel()/255)
    return np.concatenate(X),np.concatenate(Y)
train=[sample() for _ in range(100)]
test=[sample() for _ in range(20)]
out=[]
for sigma in [.65,1.0,1.4]:
    X,y=data(train,sigma)
    # Ridge-regularized, unit DC gain; penalize high-frequency noise amplification.
    A=X.T@X+np.eye(49)*.8
    b=X.T@y
    inv=np.linalg.solve(A,np.ones(49))
    k=np.linalg.solve(A,b);k+=inv*(1-k.sum())/inv.sum()
    Xv,yv=data(test,sigma)
    before=float(np.mean((Xv[:,24]-yv)**2));after=float(np.mean((np.clip(Xv@k,0,1)-yv)**2))
    out.append(dict(sigma=sigma,weights=k.round(9).tolist(),testMSEBefore=before,testMSEAfter=after))
Path('models/enhancement/deblur.json').write_text(json.dumps(dict(method='ridge-regression 7x7 kernel',training='100 procedural images, 20 held-out procedural images',models=out),indent=2)+'\n')
print([(m['sigma'],m['testMSEBefore'],m['testMSEAfter']) for m in out])
