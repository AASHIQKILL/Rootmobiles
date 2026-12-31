from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
import http.server, threading, json, time, urllib.parse, datetime, os
root=Path(__file__).resolve().parents[1];os.chdir(root);Path('/tmp/rootie-cat').mkdir(exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',8765),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:8765'
legacy=['Phones','Laptops','Tablets','Consoles','Accessories']; expanded=legacy+['Watches','Cameras','Speakers','Spare Parts','Other']
def item(n,cat,model,brand,price):
 ref='RM-CAT-'+f'{n:012X}'
 return dict(publicListingId=ref,category=cat,model=model,brand=brand,sellingPrice=price,currency='INR',photo='/api/public/catalogue/photos/fixture-'+str(n),photos=[],condition='Preowned',storage='256GB' if cat=='Phones' else None,colour='Silver',freshArrival=True)
phone=item(1,'Phones','iPhone test fixture','Apple',35000)
watch=item(2,'Watches','Watch test fixture','Apple',19000)
game=item(3,'Consoles','Console test fixture','Sony',30000)
accessory=item(4,'Accessories','Quantity accessory fixture','Root',1000)
parts=item(5,'Spare Parts','Internal part fixture','Root',500)
other=item(6,'Other','Unknown category fixture','Root',500)
speaker=item(7,'Speakers','Speaker test fixture','Sony',10000)
state={'mode':'legacy','rows':[phone,game,accessory], 'fail':False}
def route_handler(route):
 u=urllib.parse.urlparse(route.request.url); q=urllib.parse.parse_qs(u.query)
 headers={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store'}
 if route.request.method!='GET': return route.fulfill(status=403,headers=headers,body='')
 if state['fail']: return route.fulfill(status=503,headers=headers,body='')
 rows=state['rows']; facets=legacy if state['mode']=='legacy' else expanded
 if '/photos/' in u.path:
  valid=any(x['photo']==u.path for x in rows)
  return route.fulfill(status=200 if valid else 404,headers=headers,content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg" width="500" height="450"><rect width="500" height="450" fill="#f5c514"/><rect x="174" y="64" width="152" height="322" rx="24" fill="#353535"/><text x="250" y="225" fill="white" text-anchor="middle" font-size="22">TEST FIXTURE</text></svg>')
 common=dict(version='1.0',previewOnly=False,combinedCatalogue=True,whatsappEnabled=True,currency='INR',targetSite='https://www.rootmobiles.in',source='crm_inventory',generatedAt=datetime.datetime.now(datetime.timezone.utc).isoformat())
 if '/items/' in u.path:
  r=next((x for x in rows if x['publicListingId']==u.path.rsplit('/',1)[-1]),None)
  return route.fulfill(status=200 if r else 404,headers=headers,json=dict(common,item=r))
 cat=q.get('category',[''])[0];term=q.get('q',[''])[0].lower();brand=q.get('brand',[''])[0];limit=int(q.get('limit',['48'])[0]);page=int(q.get('page',['1'])[0])
 filtered=[x for x in rows if (not cat or x['category']==cat) and (not term or term in (x['brand']+' '+x['model']).lower()) and (not brand or x['brand']==brand)]
 subset=filtered[(page-1)*limit:page*limit];total=len(filtered);num=(total+limit-1)//limit
 out=dict(common,items=subset,count=len(subset),limit=limit,page=page,totalCount=total,totalEligibleCount=len(rows),totalPages=num,hasMore=page<num,facets={'categories':[{'name':c,'count':sum(x['category']==c for x in rows)} for c in facets],'brands':[{'name':b} for b in sorted(set(x['brand'] for x in rows))]})
 route.fulfill(status=200,headers=headers,json=out)
with sync_playwright() as pw:
 browser=pw.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
 page=ctx.new_page();ctx.route('https://rootmobiles.co.in/api/**',route_handler);ctx.route('https://wa.me/**',lambda r:r.abort());errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def go(path):page.goto(base+path,wait_until='domcontentloaded');page.wait_for_timeout(350)
 go('/');search=page.locator('.home-search').bounding_box();cats=page.locator('.shop-categories').bounding_box();hero=page.locator('.home-hero').bounding_box();assert search['y']+search['height']<=cats['y'] and cats['y']+cats['height']<=hero['y'];assert cats['y']+cats['height']<844;page.screenshot(path='/tmp/rootie-cat/home-top-preview.png');print('PASS category carousel directly beneath search, above hero, on first mobile viewport')
 row=page.locator('#home-categories');left=page.get_by_role('button',name='Scroll categories left');right=page.get_by_role('button',name='Scroll categories right');assert left.is_disabled() and right.is_enabled()
 section=page.locator('.shop-categories');frames=[Image.open(BytesIO(section.screenshot(scale='css'))).convert('RGB')]
 right.click();positions=[]
 for _ in range(8):
  positions.append(row.evaluate('(e)=>e.scrollLeft'));frames.append(Image.open(BytesIO(section.screenshot(scale='css'))).convert('RGB'));page.wait_for_timeout(40)
 page.wait_for_timeout(700);assert row.evaluate('(e)=>e.scrollLeft')>0 and left.is_enabled();assert len(set(positions))>1
 frames.append(Image.open(BytesIO(section.screenshot(scale='css'))).convert('RGB'));frames[0].save('/tmp/rootie-cat/category-scroll.gif',save_all=True,append_images=frames[1:],duration=[800]+[100]*(len(frames)-2)+[1000],loop=0)
 page.locator('.shop-categories').screenshot(path='/tmp/rootie-cat/category-scroll-after.png')
 left.click();page.wait_for_timeout(600);assert row.evaluate('(e)=>e.scrollLeft')<=2 and left.is_disabled();print('PASS mobile smooth carousel arrows and frame sequence')
 page.get_by_role('button',name='View all',exact=True).click();page.wait_for_timeout(120);assert not right.is_visible();assert page.locator('#home-categories a').count()==12;assert page.locator('#home-categories').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1');assert page.locator('body').evaluate('(e)=>e.scrollWidth<=window.innerWidth+1')
 page.locator('#home-categories').screenshot(path='/tmp/rootie-cat/home-categories.png');print('PASS mobile homepage category layout')
 page.get_by_role('link',name='Smartwatches',exact=True).click();page.wait_for_timeout(400);assert 'not confirmed' in page.locator('#status').inner_text();assert page.locator('#items article').count()==0;assert 'Please reply here' in urllib.parse.unquote(page.locator('#help').get_attribute('href'))
 print('PASS legacy facet does not pretend stock is empty or show unfiltered phones')
 state.update(mode='expanded',rows=[phone,watch,game,accessory,parts,other,speaker]);go('/catalogue/?category=Watches');page.wait_for_timeout(350);assert 'Watch test fixture' in page.locator('.card-title').inner_text();assert '₹19,000' in page.locator('.price').first.inner_text();page.get_by_role('button',name='View details: Apple Watch test fixture').click();page.wait_for_timeout(350);assert 'Watch test fixture' in page.locator('#shop-title').inner_text();assert watch['publicListingId'] in urllib.parse.unquote(page.locator('#shop-content a[href*="wa.me"]').first.get_attribute('href'));print('PASS expanded watch category -> exact detail -> enquiry prefill')
 go('/catalogue/?category=Consoles');assert 'Console test fixture' in page.locator('.card-title').inner_text();assert page.locator('#all-title').inner_text()=='Gaming';print('PASS Gaming old key preserved')
 go('/catalogue/?category=Accessories');assert 'Quantity accessory fixture' in page.locator('.card-title').inner_text();state['rows']=[x for x in state['rows'] if x!=accessory];page.reload();page.wait_for_timeout(400);assert page.locator('.card').count()==0;assert 'No items match' in page.locator('#status').inner_text();go('/catalogue/?product='+accessory['publicListingId']);assert 'no longer available' in page.locator('#shop-content').inner_text();print('PASS zero-quantity fixture removed from browse and exact detail')
 go('/catalogue/?category=Spare%20Parts');assert 'not confirmed' in page.locator('#status').inner_text();assert page.locator('.card').count()==0
 go('/catalogue/?product='+parts['publicListingId']);assert 'no longer available' in page.locator('#shop-content').inner_text();print('PASS pending retail policy parts hidden in browse and exact detail')
 state['rows']=[x for x in state['rows'] if x!=phone];go('/catalogue/?product='+phone['publicListingId']);assert 'no longer available' in page.locator('#shop-content').inner_text();print('PASS sold/reserved fixture removed')
 go('/catalogue/?category=Speakers');assert 'Speaker test fixture' in page.locator('.card-title').inner_text();state['fail']=True;page.reload();page.wait_for_timeout(350);assert 'Live stock is unavailable' in page.locator('#status').inner_text();assert page.locator('.card').count()==0;print('PASS fail-closed outage')
 state.update(fail=False,rows=[phone,watch,game,accessory,speaker]);go('/catalogue/');page.emulate_media(reduced_motion='reduce');page.get_by_role('button',name='Scroll categories right').click();assert page.locator('#categories').evaluate('(e)=>e.scrollLeft')>0;page.get_by_role('button',name='Scroll categories left').click();assert page.locator('#categories').evaluate('(e)=>e.scrollLeft')<=2;print('PASS reduced-motion catalogue controls');page.get_by_role('button',name='View all',exact=True).click();assert page.locator('#categories button').count()==12;page.screenshot(path='/tmp/rootie-cat/catalogue-preview.png');print('PASS preview rendered; test fixture products only')
 assert not errors,errors
 browser.close()
server.shutdown()
