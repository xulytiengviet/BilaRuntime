from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome')
 for w in [1440,390,768]:
  a=b.new_page(viewport={'width':w,'height':900},reduced_motion='reduce')
  a.set_default_timeout(9000)
  a.on('pageerror',lambda e:print(e))
  a.goto('http://127.0.0.1:8877/',wait_until='domcontentloaded')
  a.wait_for_selector('#reply:not(:empty)',timeout=3000)
  print(w,a.locator('#reply').inner_text(),a.evaluate('document.body.scrollWidth'))
  assert a.evaluate("document.body.scrollWidth") <= w
  assert a.inner_text("#reply")=="21"
  a.screenshot(path=f"shots/{w}.png",timeout=12000)
  a.select_option('#request',index=1)
  assert a.inner_text('#reply')=='8'
  a.fill('#message',a.input_value('#message').replace('[1, 1]','[1, -1]'))
  a.click('#send')
  assert a.inner_text('#reply')=='-2'
  a.fill('#message','{}');a.click('#send');assert 'TỪ CHỐI' in a.inner_text('#status')
  a.click('#reset');assert a.inner_text('#reply')=='8'
  a.locator('#samples button').nth(2).click()
  assert a.inner_text('#symbols')=='Denl xahp'
  a.locator('#layers button').last.click()
  assert 'TritProof' in a.inner_text('#name')
  a.close()
