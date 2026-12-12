# 全アプリのアイコンを作る。  python3 icons/make.py （Google Chrome と Pillow が要る）
import subprocess, os, tempfile
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W='#fff'
# 名前: (地の上の色, 下の色, 絵)。絵は 24×24 の枠。b＝地の色で抜く所
A={
 'hibi':('#5fb3f3','#3a8ae0',lambda b:f"<rect x='3' y='4.5' width='18' height='16.5' rx='3.6' fill='{W}'/><rect x='7' y='2.4' width='2.2' height='4.6' rx='1.1' fill='{W}'/><rect x='14.8' y='2.4' width='2.2' height='4.6' rx='1.1' fill='{W}'/><path d='M5.2 10h13.6' stroke='{b}' stroke-width='1.3'/><path d='M7 13.6h10M7 17.2h6' stroke='{b}' stroke-width='1.6' stroke-linecap='round'/>"),
 'kondate':('#f8bd7c','#ec9745',lambda b:f"<path d='M5 3v4.6a3 3 0 0 0 6 0V3M8 3v18' fill='none' stroke='{W}' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/><path d='M17.6 2.4c-2.6 1.2-4 4.4-4 8.4 0 1.5.8 2.4 2.2 2.4h.8V20a1.1 1.1 0 0 0 2.2 0V3.2c0-.7-.6-1.1-1.2-.8z' fill='{W}'/>"),
 'kakeibo':('#74cf9b','#3fa872',lambda b:f"<path d='M5.8 4.6H16a1.6 1.6 0 0 1 1.6 1.6V7H6a1 1 0 0 0 0 1.6h12.4A2.6 2.6 0 0 1 21 11.200v6.4a2.6 2.6 0 0 1-2.600 2.6H5.8A2.800 2.8 0 0 1 3 17.400V7.400A2.800 2.8 0 0 1 5.8 4.6z' fill='{W}'/><path d='M21 12.2h-4.200a2.100 2.1 0 0 0 0 4.200H21' fill='{b}'/><circle cx='17.1' cy='14.3' r='.95' fill='{W}'/>"),
 'sakuhin':('#68686c','#39393c',lambda b:f"<rect x='2.4' y='4.6' width='19.2' height='14.8' rx='3.8' fill='{W}'/><path d='M10 9.1v5.8a.6.6 0 0 0 .9.5l4.900-2.900a.6.6 0 0 0 0-1l-4.900-2.900a.6.6 0 0 0-.9.5z' fill='{b}'/>"),
 'squat':('#f08c88','#df5c5c',lambda b:f"<rect x='5' y='5.6' width='3.6' height='12.8' rx='1.5' fill='{W}'/><rect x='15.4' y='5.6' width='3.6' height='12.8' rx='1.5' fill='{W}'/><rect x='1.8' y='8.4' width='2.500' height='7.200' rx='1.200' fill='{W}'/><rect x='19.700' y='8.4' width='2.500' height='7.200' rx='1.200' fill='{W}'/><rect x='8' y='10.800' width='8' height='2.400' fill='{W}'/>"),
 'shiori':('#68c6d6','#379fb8',lambda b:f"<path d='M8.600 7.500V5.600A1.900 1.9 0 0 1 10.500 3.700h3a1.900 1.9 0 0 1 1.900 1.900v1.900' fill='none' stroke='{W}' stroke-width='1.900'/><rect x='2.600' y='7' width='18.800' height='13.400' rx='3.200' fill='{W}'/><path d='M8 7v13.400M16 7v13.400' stroke='{b}' stroke-width='1.300'/>"),
 'sanpo':('#ab96ec','#7d66d0',lambda b:f"<path d='M4.200 12.500v-1.300a7.800 7.8 0 0 1 15.600 0v1.300' fill='none' stroke='{W}' stroke-width='2.200' stroke-linecap='round'/><rect x='2.400' y='11.500' width='4.400' height='7.500' rx='2' fill='{W}'/><rect x='17.200' y='11.500' width='4.400' height='7.500' rx='2' fill='{W}'/><rect x='7.800' y='8.400' width='8.400' height='12.600' rx='1.300' fill='{W}'/><path d='M9.300 11.200h5.400' stroke='{b}' stroke-width='1.700' stroke-linecap='round'/><path d='M9.300 14.300h2.100M9.300 16.500h2.100M9.300 18.700h2.100' stroke='{b}' stroke-width='1.100' stroke-linecap='round'/><rect x='12.500' y='13.600' width='2.200' height='5.700' rx='.5' fill='{b}'/>"),  # ニュースとレーニング：ヘッドホン＋新聞（2026-12-12）
 'shomo':('#f296b6','#de648f',lambda b:f"<path d='M12 6.600V3.600M8.200 3.600H13.600' fill='none' stroke='{W}' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/><rect x='9.300' y='5.800' width='5.400' height='2.600' rx='.8' fill='{W}'/><path d='M9.600 9.100h4.800a3.200 3.200 0 0 1 3.200 3.200v6.500a2.700 2.700 0 0 1-2.700 2.700H9.100a2.700 2.700 0 0 1-2.700-2.700v-6.500a3.200 3.200 0 0 1 3.200-3.200z' fill='{W}'/><rect x='8.900' y='13.200' width='6.200' height='4.600' rx='1.200' fill='{b}'/>"),
 '.':('#ffffff','#f4f4f8',lambda b:"<rect x='3' y='3' width='8.200' height='8.200' rx='2.500' fill='#4a9ee8'/><rect x='12.800' y='3' width='8.200' height='8.200' rx='2.500' fill='#e87270'/><rect x='3' y='12.800' width='8.200' height='8.200' rx='2.500' fill='#59595c'/><rect x='12.800' y='12.800' width='8.200' height='8.200' rx='2.500' fill='#f0a75c'/>"),
}
mid=lambda a,b:'#%02x%02x%02x'%tuple((int(a[i:i+2],16)+int(b[i:i+2],16))//2 for i in(1,3,5))
C='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
for n,(a,b,g) in A.items():
    svg=f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512' width='512' height='512'><defs><linearGradient id='g' x2='0' y2='1'><stop stop-color='{a}'/><stop offset='1' stop-color='{b}'/></linearGradient></defs><rect width='512' height='512' fill='url(#g)'/><g transform='translate(86 86) scale(14.17)'>{g(mid(a,b))}</g></svg>"
    with tempfile.TemporaryDirectory() as t:
        open(t+'/a.html','w').write("<body style='margin:0'>"+svg)
        subprocess.run([C,'--headless','--disable-gpu','--hide-scrollbars','--user-data-dir='+t+'/p','--window-size=512,512','--screenshot='+t+'/o.png','file://'+t+'/a.html'],check=True,capture_output=True,timeout=60)
        im=Image.open(t+'/o.png').convert('RGB'); assert im.size==(512,512)
    for f,s in(('icon-512',512),('icon-192',192),('apple-touch-icon',180)): im.resize((s,s),Image.LANCZOS).save(f'{R}/{n}/{f}.png')
print('ok')
