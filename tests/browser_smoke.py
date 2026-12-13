from pathlib import Path
import contextlib,http.server,socketserver,threading
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT/'dist'),**kwargs)
 def log_message(self,*args):pass
with socketserver.TCPServer(('127.0.0.1',0),Handler) as server:
 threading.Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as p:
  import os
  browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"));page=browser.new_page(viewport={'width':1280,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{server.server_address[1]}/');page.locator('#rows tr').first.wait_for(timeout=60000)
  page.locator('#levels button').filter(has_text='Federal').click()
  assert page.locator('#filter-level').input_value()=='Federal' and '#level=Federal' in page.url
  page.reload()
  page.wait_for_function("document.getElementById('filter-level')?.value==='Federal'")
  page.locator('#clear').click()
  example=page.locator('#examples button').first
  count=int(example.inner_text().split(' · ')[-1])
  example.click()
  assert page.locator('#rows tr').count()==min(count,40)
  assert page.locator('#results').inner_text().startswith(f'{count} of ')
  page.locator('#clear').click()
  page.locator('.panel button.bar').first.click()
  assert page.locator('#filter-services').input_value()
  page.locator('#rows tr button').first.click()
  assert page.locator('#detail summary').count()>1
  page.locator('#detail .choices button').first.click()
  assert page.locator('#filter-third_party_domains').input_value()
  assert page.locator('#detail').is_hidden()
  page.locator('#clear').click()
  page.locator('#query').fill('zzzz_no_such_record_5938');assert page.locator('#rows tr').count()==0;assert page.locator('#empty').is_visible()
  page.locator('#query').fill('');page.locator('#rows tr button').first.click();assert page.locator('#detail').is_visible()
  with page.expect_download() as download:page.locator('#export').click()
  assert download.value.suggested_filename.endswith('.csv')
  page.locator('#snapshot').select_option(index=1);page.locator('#rows tr').first.wait_for(timeout=60000)
  page.locator('#detail').evaluate('(el)=>el.hidden=true')
  page.locator('body').press('Control+Home');(ROOT/'browser-checks').mkdir(exist_ok=True);page.screenshot(path=str(ROOT/'browser-checks/desktop.png'),full_page=True)
  page.set_viewport_size({'width':390,'height':844});page.screenshot(path=str(ROOT/'browser-checks/mobile.png'),full_page=True)
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), 'Mobile viewport overflow'
  page.set_viewport_size({'width':320,'height':844})
  page.goto(f'http://127.0.0.1:{server.server_address[1]}/history/')
  page.select_option('#level','Federal')
  assert 'level=Federal' in page.url
  assert page.locator('#matrix tbody tr').count()>0
  page.select_option('#level','')
  page.locator('#presets button').first.click()
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  page.locator('#matrix tbody button').first.click()
  saved=page.locator('#share').evaluate('a=>a.href')
  page.goto(saved)
  page.reload()
  page.locator('#matrix td.yes a').first.click()
  page.locator('#detail .evidence li').first.wait_for()
  page.goto(saved)
  page.select_option('#to',index=0)
  assert page.locator('#matrix thead th').count()==2
  import json
  series={'tables':[{'title':'www.statcan.gc.ca','headers':['From','Through','Largest Contentful Paint (ms)'],'note':'Phone visits, 75th percentile','rows':[['2026-11-01','2026-11-28',1000],['2026-11-08','2026-12-05',1100]]}]}
  page.route('**/captures/crux.json',lambda r:r.fulfill(json=series))
  page.goto(f'http://127.0.0.1:{server.server_address[1]}/performance/')
  page.locator('#compare').wait_for()
  assert '100 ms slower' in page.locator('#takeaway').inner_text()
  page.select_option('#signal','cookie')
  assert 'Cookie names' in page.locator('#takeaway').inner_text()
  page.reload()
  page.locator('#compare').wait_for()
  assert page.input_value('#signal')=='cookie'
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert not errors,errors
  browser.close()
 server.shutdown()
print('Desktop/mobile flows and CSV passed')
