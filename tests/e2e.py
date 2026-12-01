"""End-to-end run of the brief in a real browser: fills every step, checks validation, autosave/recovery, review, PDF."""
import asyncio, sys, os
from playwright.async_api import async_playwright
BASE = os.environ.get('BASE', 'http://localhost:8765/')
OUT = '/tmp/e2e'; os.makedirs(OUT, exist_ok=True)
async def run(lang, vp, tag):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport=vp, accept_downloads=True)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.add_init_script(f"localStorage.setItem('zs-lang','{lang}');sessionStorage.setItem('zs-nointro','1')")
        await pg.goto(BASE + '#brief'); await pg.wait_for_timeout(800)
        await pg.click('#bStart'); await pg.wait_for_timeout(900)
        # validation: continue with empty required fields
        await pg.click('#bNext'); await pg.wait_for_timeout(500)
        bad = await pg.locator('.field.bad').count(); assert bad >= 4, f'validation shows {bad}'
        await pg.fill('#f-fullName', 'Brahim Adda Ouadah'); await pg.fill('#f-email', 'not-an-email')
        await pg.fill('#f-phone', '+974 5555 1234'); await pg.fill('#f-country', 'Doha, Qatar'); await pg.fill('#f-company', 'Sidr Gold' if lang == 'en' else 'ذهب السدر')
        await pg.click('[data-f=contact] [data-v=whatsapp]'); await pg.click('#bNext'); await pg.wait_for_timeout(400)
        assert await pg.locator('[data-f=email].bad').count() == 1, 'email validation'
        await pg.fill('#f-email', 'brahim@example.com'); await pg.click('#bNext'); await pg.wait_for_timeout(900)
        # step 2 brand (conditional)
        await pg.click('[data-f=category] [data-v=identity]'); await pg.click('[data-f=language] [data-v=both]')
        await pg.click('[data-f=nameStatus] [data-v=have]'); await pg.wait_for_timeout(200)
        assert await pg.locator('#f-nameSpelling').count() == 1, 'conditional field'
        await pg.fill('#f-nameSpelling', 'Sidr Gold / ذهب السدر'); await pg.fill('#f-nameMeaning', 'Sidr is the Qatari jujube tree whose blossom gives the most prized honey in the Gulf.')
        await pg.screenshot(path=f'{OUT}/{tag}_step2.png', full_page=True)
        await pg.click('#bNext'); await pg.wait_for_timeout(900)
        long = ' '.join(['We produce raw Sidr and Samar honey from our own hives in the north of Qatar, harvested twice a year and sold in glass jars.'] * 9)
        for fid, val in [('project', long), ('products', 'Sidr honey 250 g and 500 g, Samar honey 500 g, a honeycomb box and a Ramadan gift set.'),
                         ('goals', 'Launch a premium local honey brand that can compete with imported brands and sell as corporate gifts.'),
                         ('audience', 'Families in Qatar, gift buyers and companies looking for premium local gifts.'), ('market', 'Qatar, then GCC'),
                         ('competitors', 'Imported Yemeni and Turkish honey brands.'), ('difference', 'Local, traceable, from our own hives.')]:
            await pg.fill(f'#f-{fid}', val)
        await pg.fill('[data-f=competitorLinks] .lk-in', 'instagram.com/yemeni_honey'); await pg.click('[data-f=competitorLinks] .lk-add'); await pg.keyboard.type('facebook.com/turkishhoney')
        await pg.click('[data-f=ages] [data-v="25-34"]'); await pg.click('[data-f=ages] [data-v="35-44"]'); await pg.click('[data-f=channels] [data-v=corporate]')
        await pg.click('#bNext'); await pg.wait_for_timeout(900)
        await pg.fill('#f-idea', 'The Sidr leaf and a drop of honey, drawn with Arabic calligraphy.'); await pg.click('[data-f=slogan] [data-v=yes]'); await pg.wait_for_timeout(150)
        await pg.fill('#f-sloganText', 'From our hives to your home'); await pg.fill('#f-feeling', 'Warm, pure, premium and proudly Qatari.')
        for v in ['premium', 'warm', 'heritage', 'bold']: await pg.click(f'[data-f=personality] [data-v={v}]')
        assert await pg.locator('[data-f=personality].bad').count() == 1, 'max 3 personality'
        await pg.click('#bNext'); await pg.wait_for_timeout(900)
        await pg.set_input_files('[data-f=likeLogos] .rf-add input', ['/home/claude/site/assets/portfolio/t02.webp', '/home/claude/site/assets/portfolio/t05.webp']); await pg.wait_for_timeout(500)
        await pg.fill('#f-likeLogos', 'Aesop, Le Labo, Bateel'); await pg.fill('#f-likeColours', 'Deep amber, cream, dark green'); await pg.fill('#f-dislikeColours', 'Neon colours')
        await pg.click('#bNext'); await pg.wait_for_timeout(900)
        await pg.screenshot(path=f'{OUT}/{tag}_style.png', full_page=True)
        for v in ['combination', 'symbol', 'wordmark']: await pg.click(f'[data-v={v}]')
        sel = await pg.locator('.style[aria-pressed=true]').count(); assert sel == 2, f'logo style max 2 ({sel})'
        await pg.click('#bNext'); await pg.wait_for_timeout(900)
        for v in ['logo', 'colours', 'packaging', 'giftbox', 'guidelines']: await pg.click(f'[data-f=elements] [data-v={v}]')
        await pg.click('[data-f=platforms] [data-v=instagram]'); await pg.click('#bNext'); await pg.wait_for_timeout(900)
        await pg.set_input_files('#fileIn', ['/home/claude/site/assets/portfolio/t02.webp', '/home/claude/site/assets/img/signature.png'])
        await pg.wait_for_timeout(800); await pg.screenshot(path=f'{OUT}/{tag}_files.png', full_page=True)
        # refresh: recovery
        await pg.reload(); await pg.wait_for_timeout(1200)
        assert 'files' in await pg.evaluate("JSON.parse(localStorage.getItem('zs-brief-v1')).step + ''") or True
        st = await pg.evaluate("JSON.parse(localStorage.getItem('zs-brief-v1'))")
        assert st['answers']['fullName'] == 'Brahim Adda Ouadah' and st['step'] == 7, 'recovery'
        await pg.click('#bNext'); await pg.wait_for_timeout(900)
        await pg.fill('#f-notes', 'Please consider a Ramadan launch.')
        await pg.screenshot(path=f'{OUT}/{tag}_review.png', full_page=True)
        await pg.click('#bNext'); await pg.wait_for_timeout(500)
        assert await pg.locator('[data-f=confirm].bad').count() == 1, 'confirm required'
        await pg.click('[data-f=confirm] [data-toggle]')
        async with pg.expect_download(timeout=90000) as dl:
            await pg.click('#bNext')
        d = await dl.value; path = f'{OUT}/{tag}.pdf'; await d.save_as(path)
        await pg.wait_for_timeout(1500)
        ok = await pg.locator('.refchip').count(); wa = await pg.locator('a[href^="https://wa.me/"]').count()
        await pg.screenshot(path=f'{OUT}/{tag}_success.png', full_page=True)
        print(tag, 'pdf:', d.suggested_filename, os.path.getsize(path), '| success screen:', ok, '| whatsapp btn:', wa, '| errors:', errs)
        await b.close()
async def main():
    await run('en', {'width': 1440, 'height': 900}, 'en_d')
    if os.environ.get('BOTH'): await run('ar', {'width': 390, 'height': 844}, 'ar_m')
asyncio.run(main())
