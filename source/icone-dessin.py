import math,random
random.seed(4)
O='#5b3424'  # contour
def lisse(p,ferme=False):
    d=f'M{p[0][0]:.1f} {p[0][1]:.1f}'
    for k in range(1,len(p)-1): d+=f'Q{p[k][0]:.1f} {p[k][1]:.1f} {(p[k][0]+p[k+1][0])/2:.1f} {(p[k][1]+p[k+1][1])/2:.1f}'
    return d+f'L{p[-1][0]:.1f} {p[-1][1]:.1f}'+('Z' if ferme else '')
def meche(pts,w,amp,ondes,ph=0,teinte='ch',bout=1):
    """boucle souple : ruban ondulé qui s'enroule au bout"""
    (x0,y0),(x1,y1),(x2,y2),(x3,y3)=pts; N=56; C=[]
    for i in range(N+1):
        t=i/N; u=1-t
        x=u**3*x0+3*u*u*t*x1+3*u*t*t*x2+t**3*x3; y=u**3*y0+3*u*u*t*y1+3*u*t*t*y2+t**3*y3
        dx=3*u*u*(x1-x0)+6*u*t*(x2-x1)+3*t*t*(x3-x2); dy=3*u*u*(y1-y0)+6*u*t*(y2-y1)+3*t*t*(y3-y2); n=math.hypot(dx,dy) or 1
        a=amp*min(1,t*3)*math.sin(ph+t*ondes*2*math.pi); C.append((x-dy/n*a,y+dx/n*a))
    # enroulement final
    a=math.atan2(C[-1][1]-C[-3][1],C[-1][0]-C[-3][0]); r=w*.62; x,y=C[-1]
    for k in range(22): a+=bout*.27; r2=r*(1-k/30); x+=math.cos(a)*r2*.42; y+=math.sin(a)*r2*.42; C.append((x,y))
    M=len(C)-1; G=[];D=[];H=[];S=[]
    for k,(x,y) in enumerate(C):
        p,q=C[max(0,k-1)],C[min(M,k+1)]; dx,dy=q[0]-p[0],q[1]-p[1]; n=math.hypot(dx,dy) or 1; nx,ny=-dy/n,dx/n; t=k/M
        h=w/2*(.75+.35*math.sin(math.pi*min(1,t*1.3)))*(1 if t<.55 else 1-(t-.55)/.45*.82)
        G.append((x+nx*h,y+ny*h)); D.append((x-nx*h,y-ny*h)); H.append((x+nx*h*.38,y+ny*h*.38)); S.append((x-nx*h*.42,y-ny*h*.42))
    return f'<path d="{lisse(G+D[::-1],True)}" fill="url(#{teinte})" stroke="{O}" stroke-width="3.6" stroke-linejoin="round"/><path d="{lisse(H[3:-9])}" fill="none" stroke="#f0cf8f" stroke-width="{w*.13:.1f}" stroke-linecap="round" opacity=".8"/><path d="{lisse(S[2:-7])}" fill="none" stroke="#7a5022" stroke-width="{w*.09:.1f}" stroke-linecap="round" opacity=".55"/>'
def sym(pts,s): return [(256+s*(x-256),y) for x,y in pts]
def billet(x,y,r,k,bend=10):
    b=bend
    return f'''<g transform="translate({x} {y}) rotate({r}) scale({k})"><path d="M-52-27Q-18 {-27-b} 0-27T52-27V27Q18 {27+b} 0 27T-52 27Z" fill="url(#bi)" stroke="#2f6b49" stroke-width="4.5" stroke-linejoin="round"/><path d="M-43-18Q-16 {-18-b} 0-18T43-18V18Q16 {18+b} 0 18T-43 18Z" fill="none" stroke="#e4f6e6" stroke-width="2.6"/><circle r="13" fill="#e4f6e6"/><text y="8" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="22" fill="#2f7d52">€</text><circle cx="-31" r="4" fill="#e4f6e6"/><circle cx="31" r="4" fill="#e4f6e6"/></g>'''
def main_(x,y,r,s=1):  # main ouverte
    d=''.join(f'<g transform="rotate({a})"><rect x="-7.5" y="{-l}" width="15" height="{l-8}" rx="7.5" fill="url(#pe)" stroke="{O}" stroke-width="4"/></g>' for a,l in [(-34,44),(-12,52),(10,52),(31,46)])
    return f'<g transform="translate({x} {y}) rotate({r}) scale({s} 1)">{d}<g transform="translate(16 6) rotate(68)"><rect x="-7.5" y="-34" width="15" height="34" rx="7.5" fill="url(#pe)" stroke="{O}" stroke-width="4"/></g><path d="M-21-8Q-24 20-13 32H15Q25 16 21-10Q0-26-21-8Z" fill="url(#pe)" stroke="{O}" stroke-width="4"/><path d="M-17-9Q0-23 17-10L12 16H-10Z" fill="#fbd9bd"/><path d="M-9 8Q2 2 11 7" fill="none" stroke="#d99a78" stroke-width="3" stroke-linecap="round"/></g>'
defs='''<defs><radialGradient id="fd" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#fff3f6"/><stop offset="1" stop-color="#ffc4d6"/></radialGradient>
<linearGradient id="ch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d0a055"/><stop offset=".6" stop-color="#b17f3b"/><stop offset="1" stop-color="#8d6029"/></linearGradient>
<linearGradient id="cf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a87436"/><stop offset="1" stop-color="#80531f"/></linearGradient>
<linearGradient id="pe" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fddcc2"/><stop offset="1" stop-color="#f0b592"/></linearGradient>
<linearGradient id="bi" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9ad8a8"/><stop offset="1" stop-color="#5fae7b"/></linearGradient>
<linearGradient id="ro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f58fb2"/><stop offset="1" stop-color="#dc5c8a"/></linearGradient>
<radialGradient id="ir"><stop offset="0" stop-color="#7fb98b"/><stop offset="1" stop-color="#3f7a55"/></radialGradient></defs>'''
def oeil(x,s):
    return f'''<g transform="translate({x} 262) scale({s} 1)"><path d="M-25 5Q-16-19 4-19Q22-18 25 4Q12 19-4 18Q-18 17-25 5Z" fill="#fff"/><circle cx="1" cy="1" r="15.5" fill="url(#ir)"/><circle cx="1" cy="1" r="8" fill="#2b1a17"/><circle cx="{6*s}" cy="-5" r="5" fill="#fff"/><circle cx="{-5*s}" cy="7" r="2.4" fill="#fff"/><path d="M-28 6Q-18-21 4-21Q22-20 26 4" fill="none" stroke="#3a211b" stroke-width="6.5" stroke-linecap="round"/><path d="M-27 3L-36-3M-22-8L-30-15" stroke="#3a211b" stroke-width="4.5" stroke-linecap="round"/><path d="M-18 16Q-3 23 14 15" fill="none" stroke="#c98a6d" stroke-width="2.5" stroke-linecap="round"/><path d="M-27-35Q-8-49 22-38" fill="none" stroke="#8d6029" stroke-width="7.5" stroke-linecap="round"/></g>'''
P=[]
P.append('<rect width="512" height="512" fill="url(#fd)"/>')
P+= [billet(44,176,-28,.8),billet(150,66,-14,.92,-10),billet(275,46,9,.8),billet(400,74,24,.98,-10),billet(470,178,24,.8)]
# cheveux arrière
P.append('<path d="M112 300C96 190 150 104 256 100C362 104 416 190 400 300C404 350 398 386 376 408H136C114 386 108 350 112 300Z" fill="#7d5224"/>')
for s in (-1,1):
    for pts,w,a,o,ph in [([(330,130),(430,170),(440,290),(418,398)],40,13,2.6,0),([(320,150),(400,200),(412,320),(388,428)],38,12,2.6,2),([(310,170),(372,220),(380,330),(352,440)],36,11,2.4,4)]:
        P.append(meche(sym(pts,s),w,a*s,o,ph,'cf',s))
P.append(f'<path d="M222 352H290V420Q256 446 222 420Z" fill="#eab08c" stroke="{O}" stroke-width="5"/>')
# visage
P.append(f'<path d="M168 236C166 168 206 142 256 142S346 168 344 236C343 312 304 374 256 374S169 312 168 236Z" fill="url(#pe)" stroke="{O}" stroke-width="5"/>')
P.append('<path d="M173 262Q190 338 256 356Q322 338 339 262Q336 316 298 352Q256 382 214 352Q176 316 173 262Z" fill="#e39f7c" opacity=".35"/>')
P.append('<ellipse cx="198" cy="303" rx="21" ry="13" fill="#f58a8f" opacity=".5"/><ellipse cx="314" cy="303" rx="21" ry="13" fill="#f58a8f" opacity=".5"/>')
P.append(oeil(215,1)+oeil(297,-1))
P.append('<path d="M250 292Q243 304 252 307Q259 309 265 305" fill="none" stroke="#c47f60" stroke-width="4.5" stroke-linecap="round"/>')
P.append(f'<path d="M219 321Q256 334 293 321Q288 357 256 358Q224 357 219 321Z" fill="#8c2f3f" stroke="{O}" stroke-width="4" stroke-linejoin="round"/><path d="M224 324Q256 335 288 324L284 334Q256 343 228 334Z" fill="#fff"/><path d="M236 352Q256 338 276 352Q256 362 236 352Z" fill="#f2798b"/>')
# cheveux avant
P.append(f'<path d="M158 250C132 150 184 88 264 88C342 88 380 152 354 250C350 214 330 186 292 158C262 186 208 186 180 212C166 224 162 236 158 250Z" fill="url(#ch)" stroke="{O}" stroke-width="4"/>')
for pts,w,a,o,ph,b in [
    ([(300,100),(390,100),(424,190),(408,310)],38,10,2.5,3.1,1),([(212,102),(122,104),(88,190),(104,310)],38,-10,2.5,3.1,-1),
    ([(302,108),(380,126),(404,230),(392,366)],36,10,2.7,.6,1),([(216,108),(132,126),(108,230),(120,366)],36,-10,2.7,.6,-1),
    ([(300,122),(356,146),(376,220),(372,322)],30,9,2.3,2.2,1),([(232,112),(156,130),(136,220),(140,322)],30,-9,2.3,2.2,-1)]:
    P.append(meche(pts,w,a,o,ph,'ch',b))
P.append(meche([(306,102),(256,92),(178,112),(150,222)],36,-6,1.5,0,'ch',1))
P.append(meche([(304,106),(276,128),(216,140),(166,206)],28,-5,1.3,1,'ch',1))
P.append(meche([(296,104),(336,92),(362,140),(362,222)],32,6,1.5,0,'ch',-1))
# bras
for s in (-1,1):
    f=lambda x:256+s*x
    P.append(f'<path d="M{f(88)} 470C{f(150)} 450 {f(182)} 390 {f(186)} 318" fill="none" stroke="{O}" stroke-width="50" stroke-linecap="round"/><path d="M{f(88)} 470C{f(150)} 450 {f(182)} 390 {f(186)} 318" fill="none" stroke="#f7c9a9" stroke-width="42" stroke-linecap="round"/><path d="M{f(108)} 474C{f(162)} 450 {f(194)} 396 {f(199)} 330" fill="none" stroke="#e9ab87" stroke-width="9" stroke-linecap="round" opacity=".7"/>')
P.append(main_(62,286,-12,1)); P.append(main_(450,286,12,-1))
# buste
P.append(f'<path d="M124 520C126 446 150 420 204 408Q256 462 308 408C362 420 386 446 388 520Z" fill="url(#ro)" stroke="{O}" stroke-width="5" stroke-linejoin="round"/><path d="M204 408Q256 462 308 408" fill="none" stroke="#ffc6d8" stroke-width="7" stroke-linecap="round"/><path d="M150 512Q152 470 172 446M362 512Q360 470 340 446" fill="none" stroke="#b9426f" stroke-width="5" stroke-linecap="round" opacity=".6"/>')
P.append(f'<path d="M218 402Q256 436 294 402" fill="none" stroke="#e8b84a" stroke-width="4"/><circle cx="256" cy="424" r="8" fill="#f6cf62" stroke="#b98a2c" stroke-width="2.5"/>')
# billet devant
P.append(billet(58,452,18,.85)); P.append(billet(456,450,-22,.85,-10))
open('icone.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'+defs+'\n'.join(P)+'</svg>')
