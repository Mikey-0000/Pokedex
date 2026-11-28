"""Click-through test: loads the site with a faked PokéAPI and checks key features work without JS errors."""
import pathlib, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__import__('os').environ.get('SITE') or pathlib.Path(__file__).resolve().parent.parent).resolve()
STATS = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed']
def api(r):
    u = r.request.url
    if u.startswith('file:'): r.continue_(); return
    if 'pokeapi.co/api/v2/pokemon/' in u:
        i = int(u.rstrip('/').split('/')[-1])
        r.fulfill(json=dict(id=i, types=[{'type': {'name': 'normal'}}], stats=[{'base_stat': 40 + (i * 7 + k * 13) % 90, 'stat': {'name': n}} for k, n in enumerate(STATS)], moves=[], abilities=[], sprites={})); return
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
    # backup roundtrip
    r = pg.evaluate("(async()=>{const c=await Dex.backup.toCode(Dex.backup.snapshot()); const o=await Dex.backup.fromCode(c); return !!o.data && o.app==='pokedex'})()")
    check('backup code round-trips', r)
    # catch game
    pg.evaluate("location.hash='#catch'; document.getElementById('c-stage').scrollIntoView()"); pg.wait_for_timeout(1500)
    pg.evaluate("document.getElementById('c-skip').click()"); pg.wait_for_timeout(300)
    before = pg.inner_text('#c-balls')
    pg.evaluate("document.getElementById('c-throw').click()"); pg.wait_for_timeout(600)
    check('throwing a ball uses one up (or catches)', pg.inner_text('#c-balls') != before or 'caught' in pg.inner_text('#c-msg').lower() or 'gotcha' in pg.inner_text('#c-msg').lower())
    # battle vs rival (party needed)
    pg.evaluate("localStorage.setItem('archive-party','[25,6]'); location.reload()"); pg.wait_for_timeout(1500)
    pg.add_style_tag(content='#boot{display:none!important}'); pg.evaluate("Dex.reduceMotion=true; location.hash='#battle'"); pg.wait_for_timeout(400)
    check('rival fight is offered', pg.locator('[data-rival-go]:not([disabled])').count() == 1)
    pg.evaluate("document.querySelector('[data-rival-go]').click()"); pg.wait_for_timeout(1800)
    check('rival battle starts', pg.locator('#arena:not([hidden])').count() == 1 and 'Rival' in pg.inner_text('#b-log'))
    # wishlist + forms toggles
    pg.evaluate("location.hash='#pokedex'"); pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('#grid [data-open]').click()"); pg.wait_for_timeout(900)
    pg.evaluate("document.querySelector('[data-wish]').click()"); pg.wait_for_timeout(200)
    check('wishlist remembers a Pokémon', pg.evaluate("Dex.wish.ids().length") == 1)
    # trade + daycare + shortcuts
    check('trade panel present', pg.locator('#trade').count() == 1)
    check('daycare panel present', pg.locator('#daycare').count() == 1)
    pg.keyboard.press('Escape'); pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d => d.close()); document.activeElement.blur()"); pg.wait_for_timeout(300)
    pg.keyboard.press('g'); pg.keyboard.press('q'); pg.wait_for_timeout(300)
    check('keyboard shortcut g q opens quiz', pg.evaluate("location.hash") == '#quiz')
    # newer features
    pg.evaluate("location.hash='#story'"); pg.wait_for_timeout(300)
    check('story offers starters', pg.locator('[data-starter]').count() == 3)
    pg.evaluate("document.querySelector('[data-starter]').click()"); pg.wait_for_timeout(500)
    check('choosing a starter advances the story', 'CHAPTER 2' in pg.inner_text('#story-body'))
    check('elite four panel is present but locked', pg.locator('[data-elite-go]').count() == 5 and pg.locator('[data-elite-go]:not([disabled])').count() == 0)
    check('daily spotlight shown', pg.locator('#spotlight [data-spot]').count() >= 3)
    check('bag shown', pg.locator('#bag [data-bag]').count() == 4)
    pg.evaluate("location.hash='#doubles'"); pg.wait_for_timeout(300)
    pg.evaluate("document.getElementById('db-go').click()"); pg.wait_for_timeout(1500)
    check('double battle starts with four combatants', pg.locator('#db-field .db-mon').count() == 4)
    pg.evaluate("document.getElementById('sd-export').click()"); pg.wait_for_timeout(600)
    check('showdown export produces text', 'Nature' in pg.input_value('#sd-text') or 'Level' in pg.input_value('#sd-text'))
    pg.evaluate("localStorage.setItem('archive-lang','es'); document.dispatchEvent(new CustomEvent('dex:lang',{detail:{lang:'es'}}))")
    check('interface language switches', 'JUGAR' in pg.inner_text('nav'))
    pg.set_viewport_size({'width': 375, 'height': 800}); pg.wait_for_timeout(300)
    wide = []
    for h in ['home', 'favourites', 'team', 'battle', 'catch', 'quiz', 'contest', 'doubles', 'story', 'moves', 'abilities', 'tutor', 'evosim', 'trainer', 'map']:
        pg.evaluate("location.hash='#%s'" % h); pg.wait_for_timeout(250)
        if pg.evaluate("document.documentElement.scrollWidth") > 376: wide.append(h)
    check('no sideways scrolling on a 375px phone ' + str(wide), not wide)
    pg.set_viewport_size({'width': 1000, 'height': 900})
    dup = pg.evaluate("(() => { const c = {}; document.querySelectorAll('[id]').forEach(e => { c[e.id] = (c[e.id] || 0) + 1; }); return Object.keys(c).filter(k => c[k] > 1); })()")
    check('no duplicate element ids ' + str(dup), not dup)
    unnamed = pg.evaluate("[...document.querySelectorAll('button, input:not([type=hidden]), select, textarea')].filter(e => !(e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.labels?.length || e.textContent.trim() || e.title || e.placeholder)).map(e => e.id || e.className).slice(0, 8)")
    check('every control has an accessible name ' + str(unnamed), not unnamed)
    check('no uncaught JS errors', not errs)
    if errs: print(errs)
    b.close()
sys.exit(1 if fails else 0)
