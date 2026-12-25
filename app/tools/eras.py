# one city in the four eras, side by side, from build/shots/era0..3.png
from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',26); N=['The start of the war','The fifties','The seventies','Today']
o=Image.new('RGB',(2*930+20,2*806+20),(20,24,18)); d=ImageDraw.Draw(o)
for i in range(4):
    im=Image.open(f'build/shots/era{i}.png').convert('RGB').crop((370,74,1300,860)); x,y=(i%2)*950,(i//2)*826; o.paste(im,(x,y)); d.rectangle((x,y,x+d.textlength(N[i],font=f)+28,y+44),fill=(20,24,18)); d.text((x+14,y+7),N[i],font=f,fill=(240,235,215))
o.save('../art/6-one-city-four-eras.png')
