import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    engine=os.getenv("ENGINE","chromium")
    opts={}
    if engine=="chromium" and os.getenv("CHROMIUM_PATH"):
        opts['executable_path']=os.environ["CHROMIUM_PATH"]
    if os.getenv("TEST_PROXY"):
        opts['proxy']={'server':os.environ['TEST_PROXY']}
    b=getattr(pw,engine).launch(**opts)
    for w in map(int,os.getenv("WIDTHS","320 390 768 820 1280").split()):
        page=b.new_page(viewport={"width":w,"height":880},ignore_https_errors=bool(os.getenv('LOCAL_TEST_PROXY_CA')))
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto("https://luispazdev.github.io/portfolio/" if os.getenv('LIVE') else Path("index.html").resolve().as_uri())
        page.locator(".replay").wait_for()
        if os.getenv('SHOTS'): page.screenshot(path=f'/tmp/newlp{w}.jpg',full_page=True)
        assert page.evaluate("Array.from(document.images).every(i=>i.naturalWidth>0)")
        assert page.evaluate("document.body.scrollWidth<=innerWidth"),w
        for i in range(3):
            page.locator(".replayBottom button").first.click()
        assert 'Attempts · 4' in page.inner_text('.replay')
        assert '1 record · $98.00' in page.inner_text('.route')
        page.locator(".resetSync").click()
        assert 'Confirmation lost' in page.inner_text('.route')
        for x in page.locator('.example summary').all():x.click()
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        assert page.locator('.caseLinks a').count()==4
        assert not errors,errors
        print("PASS",engine,w,flush=True)
        page.close()
    b.close()
