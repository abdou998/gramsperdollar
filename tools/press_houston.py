# Houston press file: every price behind the four-store comparison, as a workbook a newsroom can check.
# Run from the repo root: python3 tools/press_houston.py out.xlsx   (then recalculate in LibreOffice/Excel)
# The check dates and the "Worth knowing" notes are typed by hand below: update them after each price refresh.
import csv,re,sys,json
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment,Border,Side
from openpyxl.utils import get_column_letter as CL
from press_pairs import P,pair,SKIP,L
OUT=sys.argv[1]
ts=open('src/lib/basket.ts').read()
NAMES=dict(re.findall(r"'([^']+)': '([^']+)'",ts[ts.index('const NAMES'):ts.index('export const groceryName')]))
B=json.load(open('src/data/pricebook.json'))['items']; ORDER=json.load(open('src/data/pricebook.json'))['aisle_order']
name=lambda i:NAMES.get(i,i[0].upper()+i[1:])
EACH={'cucumber':300,'avocado':150,'garlic':40,'lemon juice and zest':50,'cilantro fresh':60,'parsley fresh':60,'red bell pepper':119,'yellow bell pepper':119,'green bell pepper':119}
def unit(i):
    if i=='egg whole': return 600,'dozen'
    if i=='milk whole': return 3900,'gallon'
    if i=='olive oil': return 457,'17 fl oz'
    if i in EACH: return EACH[i],'each'
    if re.search('spice',B.get(i,{}).get('aisle',''),re.I) or i in('rosemary fresh','mint fresh','baking powder'): return 28.35,'oz'
    return 453.6,'lb'
src=[(f['item'],f['name']) for f in L('data/protein_sources.csv')]; prot=[i for i,_ in src]; pname=dict(src)
nut={x['item']:float(x['protein_g_per_100g']) for x in L('data/nutrition.csv')}
STORES=['Aldi','H-E-B','Walmart','Kroger']
MON={'2026-10':'October 2026','2026-11':'November 2026','2026-12':'December 2026'}
F='Arial'; H=PatternFill('solid',fgColor='1F4D3A'); LOW=PatternFill('solid',fgColor='DDF0E3'); SUB=PatternFill('solid',fgColor='F2F2EE')
thin=Side(style='thin',color='D9D9D4')
wb=Workbook()
def head(ws,r,vals):
    for c,v in enumerate(vals,1):
        x=ws.cell(r,c,v); x.font=Font(name=F,size=10,bold=True,color='FFFFFF'); x.fill=H; x.alignment=Alignment(wrap_text=True,vertical='center',horizontal='left' if c==1 else 'center')
    ws.row_dimensions[r].height=32
def put(ws,r,c,v,b=False,fmt=None,al=None,sz=10,color='000000',wrap=False):
    x=ws.cell(r,c,v); x.font=Font(name=F,size=sz,bold=b,color=color); 
    if fmt: x.number_format=fmt
    x.alignment=Alignment(horizontal=al,vertical='top' if wrap else 'center',wrap_text=wrap); return x
def widths(ws,w):
    for c,v in enumerate(w,1): ws.column_dimensions[CL(c)].width=v
def page(ws,land=True):
    ws.sheet_view.showGridLines=False; ws.page_setup.orientation='landscape' if land else 'portrait'; ws.page_setup.fitToWidth=1; ws.page_setup.fitToHeight=0; ws.sheet_properties.pageSetUpPr.fitToPage=True
S=wb.active; S.title='Summary'; T=wb.create_sheet('Protein foods'); K=wb.create_sheet('300 g protein basket'); E=wb.create_sheet('Every price'); M=wb.create_sheet('Stores and method')

# --- Every price
put(E,1,1,'Every price used, with the exact product',True,sz=14)
put(E,2,1,'Protein foods: all four stores. Other groceries: Aldi, H-E-B and Walmart. Regular prices, not sale prices. "Price per unit" is price divided by units, so packs of different sizes can be compared.',color='555555')
head(E,4,['Food','Store','Exact product','Price','Units in pack','Unit','Price per unit','Month checked','Note','Store page'])
r=5; ROW={}
rest=sorted({i for (s,i) in P if i not in prot and s!='Kroger'},key=lambda i:(ORDER.index(B[i]['aisle']) if i in B and B[i]['aisle'] in ORDER else 99,name(i)))
rest=[i for i in rest if sum((s,i) in P for s in STORES[:3])>1]
fair={k:set(pair(*k)[0]) for k in SKIP}
def note(s,i):
    x=P[(s,i)]; n=[]
    if x['unranked'].strip(): return 'Different product (a blend). Not compared.'
    others=[k for k in SKIP if s in k and ((k[0] if k[1]==s else k[1]),i) in P]
    out=[(k[0] if k[1]==s else k[1]) for k in others if i not in fair[k]]
    if i in prot and i!='whey protein isolate': out=[]
    if i in prot: return ''
    if out and len(out)==len(others): return 'Not a fair match. Left out of our totals.'
    if out: return 'Not compared with '+' or '.join(out)+': not a fair match.'
    return ''
def clean(p):
    """-> (product name, note)"""
    n=[]
    p=p.replace("; the 5 lb family pack isn't listed in Nov",'')
    p=re.sub(r' \((12 x 50 g edible|~3900 g|sold by weight|sold by weight, per lb|~\d+ g)\)','',p)
    m=re.search(r'\bregular price(?: \$[\d.]+/lb)?(?: -)?(?: (?:was )?on (?:sale|Rollback) at (\$[\d.]+(?:/lb)?))?',p)
    if m:
        if m[1]: n.append(f'Was on sale at {m[1]} when checked. Regular price used.')
        p=p[:m.start()]+p[m.end():]
    p=re.sub(r'\(\s*[;,-]*\s*\)','',p); p=re.sub(r'\(\s*[;,]\s*','(',p); p=re.sub(r'\s*[;,]\s*\)',')',p)
    p=p.replace(' 5 LB 5 lb',' 5 lb').replace(' - 1 LB 1 lb',' 1 lb').replace(' Gallon 1 gal',' 1 gallon').replace('(sold by weight; price','(price')
    return re.sub(r'\s+',' ',p).strip(),' '.join(n)
def block(title,items,stores):
    global r
    x=put(E,r,1,title,True); 
    for c in range(1,11): E.cell(r,c).fill=SUB
    r+=1
    for i in items:
        g,u=unit(i)
        for s in stores:
            x=P.get((s,i))
            if not x: continue
            put(E,r,1,pname.get(i,name(i))); put(E,r,2,s); pr,sale=clean(x['product']); put(E,r,3,pr)
            put(E,r,4,float(x['price_usd']),fmt='$#,##0.00'); put(E,r,5,(2 if '2 count 8 oz' in x['product'] else round(float(x['pack_g'])/g,5)),fmt='0.00',al='center'); put(E,r,6,u,al='center')
            put(E,r,7,f'=D{r}/E{r}',fmt='$#,##0.00',b=True); put(E,r,8,MON[x['checked']],al='center'); put(E,r,9,' '.join(t for t in (sale,note(s,i)) if t),color='555555')
            c=put(E,r,10,'Open',color='1155CC',al='center'); c.hyperlink=x['price_url']; c.font=Font(name=F,size=10,color='1155CC',underline='single')
            for q in range(1,11): E.cell(r,q).border=Border(bottom=thin)
            ROW[(s,i)]=r; r+=1
block('Protein foods',prot,STORES); block('Other groceries',rest,STORES[:3])
last=r-1; E.freeze_panes='D5'; widths(E,[27,11,84,10,10,10,12,17,62,11]); page(E); E.print_title_rows='4:4'

# --- Protein foods
put(T,1,1,'21 protein foods: price for the same amount at each store',True,sz=14)
put(T,2,1,'Lowest price in green. Exact products are on the "Every price" sheet.',color='555555')
head(T,4,['Food','Price for']+STORES+['Cheapest','Most expensive','Gap','Worth knowing'])
DIFF={'chicken breast':'Walmart is a frozen 5 lb bag. H-E-B is a fresh value pack of about 4.85 lb.','chicken thigh boneless':'Walmart and Kroger are frozen 3 lb bags.',
'ground beef 80/20':'Aldi and Kroger are 5 lb rolls. Walmart and H-E-B are 1 lb.','pork loin':'H-E-B is a whole loin. Aldi and Walmart are half loins.','black beans dry':'H-E-B is a 1 lb bag, the others 2 lb. Kroger is La Preferida brand.','peanut butter':'H-E-B is an 18 oz jar, the others 40 oz.',
'frozen peas':'Kroger is a 32 oz bag, the others 12 to 16 oz.','shrimp raw':'Sizes differ. H-E-B and Kroger are 2 lb bags, Aldi and Walmart 12 oz.','tofu firm':"All organic. Walmart's is Nasoya, the others store brand.",'white rice':'Aldi is a 3 lb bag, the others 2 lb.',
'chicken canned':'H-E-B is a 10 oz can, the others 12.5 oz.','red lentils':'Not sold at Aldi.','whey protein isolate':"Aldi sells a blend, so it's left out. Kroger is a different brand (Isopure).",'ground turkey 93':'Aldi is a 19.2 oz pack, the others 1 lb.','tuna canned light drained':'Price per pound of drained tuna (5 oz cans).','egg whole':'Large white eggs.' }
r0=5
for n,i in enumerate(prot):
    r=r0+n; g,u=unit(i); put(T,r,1,pname[i],True); put(T,r,2,'1 '+u,al='center'); us={}
    for c,s in enumerate(STORES,3):
        x=P.get((s,i))
        if x and not x['unranked'].strip():
            us[s]=float(x['price_usd'])/float(x['pack_g']); put(T,r,c,f"='Every price'!G{ROW[(s,i)]}",fmt='$#,##0.00',al='center')
        else: put(T,r,c,'not compared' if x else 'not sold',al='center',color='777777')
    lo=min(us,key=us.get); T.cell(r,3+STORES.index(lo)).fill=LOW
    put(T,r,7,f'=INDEX($C$4:$F$4,MATCH(MIN(C{r}:F{r}),C{r}:F{r},0))',al='center',b=True); put(T,r,8,f'=INDEX($C$4:$F$4,MATCH(MAX(C{r}:F{r}),C{r}:F{r},0))',al='center')
    put(T,r,9,f'=MAX(C{r}:F{r})/MIN(C{r}:F{r})-1',fmt='0%',al='center'); put(T,r,10,DIFF.get(i,''),color='555555',wrap=True).alignment=Alignment(wrap_text=True,vertical='center')
    for q in range(1,11): T.cell(r,q).border=Border(bottom=thin)
    if len(DIFF.get(i,''))>62: T.row_dimensions[r].height=28
rT=r0+len(prot)-1; r=rT+2
put(T,r,1,'Foods where it is cheapest',True); 
for c,s in enumerate(STORES,3): put(T,r,c,f'=COUNTIF($G${r0}:$G${rT},{CL(c)}$4)',b=True,al='center')
cntL=r; r+=1; put(T,r,1,'Foods where it is most expensive',True)
for c,s in enumerate(STORES,3): put(T,r,c,f'=COUNTIF($H${r0}:$H${rT},{CL(c)}$4)',b=True,al='center')
cntH=r; T.freeze_panes='B5'; widths(T,[31,11,12,12,12,12,12,15,8,62]); page(T); T.print_title_rows='4:4'

# --- basket
idx=json.load(open('src/data/protein_index.json')); BK=idx['basket']
put(K,1,1,'What 300 g of protein costs: 30 g from each of 10 everyday foods',True,sz=14)
put(K,2,1,'Cost of 30 g of protein = price per unit ÷ grams of protein per unit × 30. Protein figures: USDA FoodData Central, raw or drained weight.',color='555555')
head(K,4,['Food','Unit','Protein per unit (g)']+STORES)
for n,i in enumerate(BK):
    r=5+n; g,u=unit(i); put(K,r,1,pname[i],True); put(K,r,2,'1 '+u,al='center'); put(K,r,3,round(nut[i]*g/100,4),fmt='0.0',al='center')
    for c,s in enumerate(STORES,4): put(K,r,c,f"='Every price'!G{ROW[(s,i)]}/$C{r}*30",fmt='$0.00',al='center')
    for q in range(1,8): K.cell(r,q).border=Border(bottom=thin)
rk=5+len(BK); put(K,rk,1,'Total for 300 g of protein',True)
for c in range(4,8): x=put(K,rk,c,f'=SUM({CL(c)}5:{CL(c)}{rk-1})',b=True,fmt='$0.00',al='center')
put(K,rk+1,1,'More than the cheapest store',True)
for c in range(4,8): put(K,rk+1,c,f'={CL(c)}{rk}/MIN($D${rk}:$G${rk})-1',fmt='0%',al='center')
for c in range(1,8): K.cell(rk,c).fill=SUB
widths(K,[31,11,13,12,12,12,12]); page(K); K.freeze_panes='B5'

# --- Stores and method
put(M,1,1,'Stores, dates and method',True,sz=14)
head(M,3,['Store','Exact location','Where the price comes from','Protein foods checked','Other groceries checked'])
rowsM=[('Aldi','3618 Old Spanish Trail, Houston 77021','aldi.us, set to this store, in-store mode. Run by Instacart, so it can differ from the shelf price.','November 20, 2026 (canned chicken: October)','November 20, 2026, a few on December 15'),
('H-E-B','Gulfgate H-E-B, 3111 Woodridge, Houston 77087','heb.com, set to this store, in-store price. Curbside costs a little more.','November 20, 2026','November 20, 2026, a few on December 15'),
('Walmart','Supercenter #5612, S Wayside Drive, Houston 77023','walmart.com, set to this store.','October 2026, mostly on the 17th (eggs and milk: November 20)','October 2026, some on November 20 and December 15'),
('Kroger','4000 Polk St, Houston 77023',"Kroger's official product data service (API), set to this store.",'December 21, 2026','Not included in this file')]
for n,x in enumerate(rowsM):
    for c,v in enumerate(x,1): put(M,4+n,c,v,b=c==1,wrap=True); M.cell(4+n,c).border=Border(bottom=thin)
    M.row_dimensions[4+n].height=44
r=10; put(M,r,1,'How we did it',True,sz=12); r+=1
for t in ["Prices were read online, from each store's own website or data service. We did not visit the stores.",
 'Regular prices only. If something was on sale, the regular price is used and the sale is noted next to the product.',
 "Store brands where the store has one. Where that wasn't possible, the product name shows the brand.",
 'Packs differ in size, so we compare the price of the same amount: a pound, a dozen, a gallon.',
 'Items that were not a fair match, such as shredded cheese against a block, are left out of the totals and marked in the "Every price" sheet.']:
    put(M,r,1,'•  '+t); r+=1
r+=1; put(M,r,1,'What to be careful about',True,sz=12); r+=1
for t in ['The four stores were not checked on the same day. The Walmart protein prices are the oldest, from October. Please re-check any price before it goes on air.',
 'One store per chain. Prices can differ at another branch.',
 'These are everyday cooking ingredients, not a full weekly shop. No snacks, drinks or household goods.']:
    put(M,r,1,'•  '+t); r+=1
r+=1; put(M,r,1,'Using the data',True,sz=12); r+=1
put(M,r,1,'•  Free to use on air and online. Please credit Grams per Dollar and link to the page.'); r+=1
for t,u in [('Houston page, all four stores','https://gramsperdollar.com/cheapest-protein/texas'),('Protein Price Index','https://gramsperdollar.com/protein-price-index')]:
    c=put(M,r,1,'•  '+t+': '+u.replace('https://','')); c.hyperlink=u; c.font=Font(name=F,size=10,color='1155CC',underline='single'); r+=1
widths(M,[16,34,52,30,34]); page(M)

# --- Summary
put(S,1,1,'Houston grocery prices: Aldi, H-E-B, Walmart and Kroger',True,sz=16)
put(S,2,1,'Grams per Dollar (gramsperdollar.com). File prepared December 30, 2026. Prices checked October to December 2026.',color='555555')
put(S,4,1,'1. What 300 g of protein costs (10 everyday foods, 30 g of protein from each)',True,sz=12)
head(S,5,['']+STORES)
put(S,6,1,'Total'); put(S,7,1,'More than the cheapest store'); 
for c in range(2,6): put(S,6,c,f"='300 g protein basket'!{CL(c+2)}{rk}",b=True,fmt='$0.00',al='center'); put(S,7,c,f"='300 g protein basket'!{CL(c+2)}{rk+1}",fmt='0%',al='center')
S.cell(6,2).fill=LOW
put(S,9,1,'2. Who is cheapest, food by food (21 protein foods)',True,sz=12); head(S,10,['']+STORES)
put(S,11,1,'Foods where it is cheapest'); put(S,12,1,'Foods where it is most expensive')
for c in range(2,6): put(S,11,c,f"='Protein foods'!{CL(c+1)}{cntL}",b=True,al='center'); put(S,12,c,f"='Protein foods'!{CL(c+1)}{cntH}",al='center')
S.cell(11,2).fill=LOW
put(S,13,1,"H-E-B has the cheapest boneless chicken breast. Aldi doesn't sell red lentils, and its whey protein is left out as a different product.",color='555555')
put(S,15,1,'3. Everyday groceries, two stores at a time (same items, same amounts)',True,sz=12)
head(S,16,['Comparison','Items','First store','Second store','Difference','Full list'])
URL={('Aldi','H-E-B'):'is-aldi-cheaper-than-heb',('Aldi','Walmart'):'is-aldi-cheaper-than-walmart',('H-E-B','Walmart'):'heb-vs-walmart-prices'}
for n,k in enumerate([('Aldi','H-E-B'),('Aldi','Walmart'),('H-E-B','Walmart')]):
    r=17+n; f,a,b=pair(*k); put(S,r,1,f'{k[0]} vs {k[1]}',True); put(S,r,2,len(f),al='center'); put(S,r,3,round(a,2),fmt='$#,##0.00',al='center'); put(S,r,4,round(b,2),fmt='$#,##0.00',al='center')
    put(S,r,5,f'=C{r}/D{r}-1',fmt='0%;-0%',b=True,al='center'); u='https://gramsperdollar.com/'+URL[k]; c=put(S,r,6,u.replace('https://','')); c.hyperlink=u; c.font=Font(name=F,size=10,color='1155CC',underline='single')
put(S,20,1,"Totals price each item at the average of the two stores' pack sizes. Kroger is in the protein tables only.",color='555555')
put(S,22,1,'Please read before using',True,sz=12)
for n,t in enumerate(["Prices were read online from each store's own website or data service, for one store per chain. We did not visit the stores.",
 'They were not all checked on the same day: Aldi and H-E-B on November 20, Kroger on December 21, most Walmart protein prices on October 17.',
 'Please re-check any single price before it goes on air. The "Every price" sheet has the exact product and a link for each one.']): put(S,23+n,1,'•  '+t)
for rr in (6,7,11,12,17,18,19):
    for q in range(1,7 if rr>=17 else 6): S.cell(rr,q).border=Border(bottom=thin)
widths(S,[34,12,13,13,13,50]); page(S)
wb.properties.creator='Grams per Dollar'; wb.properties.title='Houston grocery prices: Aldi, H-E-B, Walmart and Kroger'
wb.save(OUT); print('rows',last)
