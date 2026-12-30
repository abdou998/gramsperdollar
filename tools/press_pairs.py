# Two-store totals for Houston. Same rules and skip lists as compareBasket() in src/lib/basket.ts and the three comparison articles.
import csv,re,json
L=lambda p: list(csv.DictReader([l for l in open(p) if not l.startswith('#')]))
B=json.load(open('src/data/pricebook.json'))['items']
P={(x['store'],x['item']):x for x in L('data/prices.csv') if x['market']=='TX'}
SKIP={('H-E-B','Walmart'):['cheddar cheese','chicken canned','paprika','avocado','whey protein isolate'],
('Aldi','H-E-B'):['tomato','lemon juice and zest','walnuts','pumpkin seeds','avocado','yellow bell pepper','whey protein isolate'],
('Aldi','Walmart'):['tomato','lemon juice and zest','walnuts','pumpkin seeds','avocado','red bell pepper','granola','cheddar cheese','tofu firm']}
def pair(a,b):
    fair=[]
    for (s,i),x in P.items():
        if s!=a or (b,i) not in P: continue
        y=P[(b,i)]; note=x['product']+' | '+y['product']
        if x['unranked'].strip() or y['unranked'].strip() or i in SKIP[(a,b)] or re.search(r'swap|closest|no [^)]{0,30}at this store|instead|blend, not|no Great V',note,re.I) or bool(re.search('organic',x['product'],re.I))!=bool(re.search('organic',y['product'],re.I)): continue
        fair.append(i)
    ta=tb=0
    for i in fair:
        x,y=P[(a,i)],P[(b,i)]; ga,gb=float(x['pack_g']),float(y['pack_g']); m=(ga+gb)/2
        ta+=float(x['price_usd'])/ga*m; tb+=float(y['price_usd'])/gb*m
    return fair,ta,tb
if __name__=='__main__':
    for k in SKIP:
        f,a,b=pair(*k); print(k,len(f),round(a,2),round(b,2),round(a/b-1,4))
