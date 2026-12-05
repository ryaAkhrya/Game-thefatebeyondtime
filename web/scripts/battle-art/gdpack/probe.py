import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import sys
import numpy as np
from PIL import Image, ImageDraw
import gdpack, packs
out = sys.argv[1]
for name, pk in [('varl', packs.varlgrim()), ('brute', packs.bandit('bandit_brute','M07')), ('duel', packs.bandit('bandit_duelist','M08')), ('arch', packs.bandit('bandit_archer','M09'))]:
    tiles=[]
    for s in pk.strips:
        a=gdpack.load_strip(s); fg=~gdpack.bg_mask(a,pk.bg_tol); runs=gdpack.split_figures(fg,s.count,pk.min_gap)
        for i,(x0,x1) in enumerate(runs,1):
            m=np.zeros_like(fg); m[:,x0:x1]=fg[:,x0:x1]; m=gdpack.largest(m)
            ys,xs=np.nonzero(m); crop=np.zeros((a.shape[0],x1-x0,4),np.uint8)
            crop[...,:3]=a[:,x0:x1]; crop[...,3]=m[:,x0:x1]*255
            im=Image.fromarray(crop); bg=Image.new('RGBA',im.size,(70,90,70,255)); bg.alpha_composite(im)
            d=ImageDraw.Draw(bg); d.text((2,2),f'{s.name}{i} h{ys.max()-ys.min()+1}',fill=(255,255,0))
            tiles.append(bg)
    rowW=1600; x=y=0; rowH=0; pos=[]
    for t in tiles:
        if x+t.width>rowW: x=0; y+=rowH+4; rowH=0
        pos.append((x,y)); x+=t.width+4; rowH=max(rowH,t.height)
    c=Image.new('RGBA',(rowW,y+rowH),(30,30,30,255))
    for t,p in zip(tiles,pos): c.alpha_composite(t,p)
    c.save(f'{out}/seg_{name}.png'); print(name, c.size)
