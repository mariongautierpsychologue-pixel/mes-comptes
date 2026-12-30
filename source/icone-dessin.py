# Dessine icone.svg : python3 icone-dessin.py
import math
H,HO,SK,SKO,T,TO='#b58443','#966a31','#f2c19c','#dd9f78','#ec7ba3','#d5608b'
P=[]; a=P.append
def billet(x,y,r,k=1,plie=9,sx=1,clair=False):
    v,b=('#8fcda0','#c9ecd0') if clair else ('#57a874','#bfe6c8')
    return f'<g transform="translate({x} {y}) rotate({r}) scale({k*sx} {k})"><path d="M-46-24Q-22 {-24-plie} 0-24T46-24V24Q22 {24+plie} 0 24T-46 24Z" fill="{v}"/><path d="M-37-15Q-18 {-15-plie} 0-15T37-15V15Q18 {15+plie} 0 15T-37 15Z" fill="none" stroke="{b}" stroke-width="3.5"/><circle r="10" fill="{b}"/></g>'
a('<rect width="512" height="512" fill="#ffe1ea"/><circle cx="238" cy="286" r="206" fill="#ffd0de"/>')
# traces de mouvement, le long du lancer
for d,w in [('M330 232Q352 128 424 64',7),('M372 262Q400 190 470 140',7),('M300 176Q312 120 344 78',6)]: a(f'<path d="{d}" fill="none" stroke="#fff" stroke-width="{w}" stroke-linecap="round" opacity=".85"/>')
# billets qui s'envolent
P+=[billet(330,52,-34,.82),billet(446,58,24,.98,-9),billet(400,132,-18,.86,9,1,True),billet(478,170,38,.8,-9),billet(232,34,12,.62,9,1,True)]
# tout le personnage penche dans l'élan
a('<g transform="translate(24 10) rotate(-5 230 512) scale(.96)">')
# cheveux : grosse masse de boucles, soufflée vers la gauche
tour=[]
cx,cy=196,222
for i in range(17):
    t=2*math.pi*i/17+.1; rx=120 if math.cos(t)<0 else 104; ry=122
    tour.append((cx+rx*math.cos(t),cy+ry*math.sin(t),31+5*math.sin(i*2.3)))
for x,y,r in tour:
    if x<215 and y<330: a(f'<circle cx="{x-13:.0f}" cy="{y-7:.0f}" r="{r:.0f}" fill="none" stroke="{HO}" stroke-width="4"/>')
a(f'<ellipse cx="{cx-8}" cy="{cy}" rx="120" ry="126" fill="{H}"/>'+''.join(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.0f}" fill="{H}"/>' for x,y,r in tour))
for x,y,r,s in [(96,170,20,200),(84,238,19,170),(112,300,20,120),(142,122,20,230),(204,100,18,270),(136,216,17,190),(268,118,16,300)]: # boucles suggérées
    p=lambda g:(x+r*math.cos(math.radians(g)),y+r*math.sin(math.radians(g))); A,B=p(s-105),p(s+75); a(f'<path d="M{A[0]:.0f} {A[1]:.0f}A{r} {r} 0 0 1 {B[0]:.0f} {B[1]:.0f}" fill="none" stroke="{HO}" stroke-width="5" stroke-linecap="round"/>')
# bras qui lance (derrière le buste)
a(f'<path d="M290 428Q374 398 394 310" fill="none" stroke="{TO}" stroke-width="58"/>')
a(f'<path d="M396 306L406 250" fill="none" stroke="{SK}" stroke-width="31"/><path d="M366 304L424 313" stroke="{T}" stroke-width="17" stroke-linecap="round"/>')
a(f'<g transform="translate(410 238) rotate(30)"><rect x="-22" y="-26" width="44" height="46" rx="17" fill="{SK}"/>'+''.join(f'<rect x="{x}" y="{-26-l}" width="11.5" height="{l+22}" rx="5.7" transform="rotate({r} {x+5} -14)" fill="{SK}"/>' for x,l,r in [(-23,30,-12),(-11.5,39,-4),(0,38,4),(11.5,29,12)])+f'<path d="M-12 10Q-30 2-37-17" fill="none" stroke="{SK}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M-12-8Q0-14 13-8" fill="none" stroke="{SKO}" stroke-width="3.5" stroke-linecap="round"/></g>')
# cou, buste
a(f'<path d="M204 318H262V404Q232 430 200 404Z" fill="{SK}"/><path d="M204 322H262V352Q226 372 203 352Z" fill="{SKO}"/>')
a(f'<path d="M92 540C92 440 130 404 198 392Q232 426 266 392C326 402 352 440 356 540Z" fill="{T}"/>')
# visage sans traits
a(f'<path d="M166 214C164 170 196 142 236 142S304 172 302 222C300 288 266 338 238 338S168 290 166 214Z" fill="{SK}"/>')
a(f'<path d="M160 236C152 176 190 128 238 128S314 172 306 236C300 200 280 178 254 158C232 190 196 206 172 212Q164 222 160 236Z" fill="{H}"/><path d="M254 158C232 190 196 206 172 212Q170 218 169 226C202 218 236 204 258 170Z" fill="{SKO}"/>')
a(f'<path d="M254 158Q236 146 214 146" fill="none" stroke="{HO}" stroke-width="5" stroke-linecap="round"/>')
# lunettes de soleil
a('<path d="M164 236L190 234M296 236L304 234M232 238Q240 231 248 238" fill="none" stroke="#3a2430" stroke-width="7" stroke-linecap="round"/><path d="M180 226Q207 219 235 228Q240 270 209 272Q180 272 180 226Z" fill="#3a2430"/><path d="M246 228Q272 219 299 226Q300 272 272 272Q242 270 246 228Z" fill="#3a2430"/><path d="M192 236L204 233L194 254ZM258 236L270 233L260 254Z" fill="#fff" opacity=".55"/>')
a(f'<path d="M222 304Q240 314 256 299" fill="none" stroke="#c5566f" stroke-width="6" stroke-linecap="round"/>')
# créole
a(f'<circle cx="164" cy="292" r="19" fill="none" stroke="#f7cf5f" stroke-width="6"/>')
# main qui tient la liasse
a(f'<path d="M118 498Q92 470 132 432" fill="none" stroke="{TO}" stroke-width="54" stroke-linecap="round"/>')
for r,c in [(-46,0),(-30,1),(-14,0),(2,1)]: a(f'<g transform="rotate({r} 150 446)">'+billet(150,384,90,1.02,0,1,bool(c))+'</g>')
a(f'<g transform="translate(150 436) rotate(-20)"><rect x="-30" y="-24" width="60" height="50" rx="20" fill="{SK}"/>'+''.join(f'<path d="M-28 {y}H-2" stroke="{SKO}" stroke-width="3.5" stroke-linecap="round"/>' for y in (-10,2,14))+f'<rect x="4" y="-42" width="15" height="42" rx="7.5" transform="rotate(12 10 -10)" fill="{SK}"/></g>')
a('</g>')
a(''.join([billet(462,322,-24,.7,9,1,True)]))
open('icone.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'+'\n'.join(P)+'</svg>')
