"""Click-through test: loads the site with a faked PokéAPI and checks key features work without JS errors."""
import pathlib, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
STATS = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed']
def api(r):
    u = r.request.url
    if u.startswith('file:'): r.continue_(); return
    if 'pokeapi.co/api/v2/pokemon/' in u:
        i = int(u.rstrip('/').split('/')[-1])
        r.fulfill(json=dict(id=i, types=[{'type': {'name': 'normal'}}], stats=[{'base_stat': 80, 'stat': {'name': n}} for n in STATS])); return
    r.abort()
fails = []
def check(name, ok):
    print(('PASS ' if ok else 'FAIL ') + name)
    if not ok: fails.append(name)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=__import__('os').environ.get('CHROME'), args=['--no-sandbox']); pg = b.new_page(viewport={'width': 1000, 'height': 900}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.route('**/*', api)
    pg.goto((ROOT / 'index.html').as_uri()); pg.add_style_tag(content='#boot{display:none!important}'); pg.wait_for_timeout(1500)
    check('pokédex grid renders', pg.locator('#grid > *').count() > 20)
    check('egg given on first visit', pg.locator('#eggs .egg').count() == 1)
    check('quiz packs listed', pg.locator('#quiz-pack option').count() > 5)
    pg.click('#settings-btn'); check('settings dialog opens', pg.locator('#settings[open]').count() == 1); pg.keyboard.press('Escape')
    pg.evaluate("document.getElementById('ct-go').click()"); pg.wait_for_timeout(800)
    for s in ('ct-r2', 'ct-r3'): pg.evaluate(f"document.getElementById('{s}').click()"); pg.wait_for_timeout(200)
    pg.evaluate("document.querySelector('[data-a]').click()"); pg.wait_for_timeout(300)
    check('contest finishes with a ranking', 'PLACED' in pg.inner_text('#ct-stage') or 'RIBBON' in pg.inner_text('#ct-stage'))
    check('no uncaught JS errors', not errs)
    if errs: print(errs)
    b.close()
sys.exit(1 if fails else 0)
