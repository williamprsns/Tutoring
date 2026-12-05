from playwright.sync_api import sync_playwright
B="http://localhost:4173"; fails=0
def ok(c,m):
    global fails
    print(("PASS " if c else "FAIL ")+m); fails+= (not c)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1200,"height":900})
    pg.goto(B+"/resources"); pg.get_by_test_id("link-level-11-plus").click(); pg.wait_for_timeout(300)
    pg.get_by_test_id("button-back").click(); pg.wait_for_timeout(300)
    ok(pg.url.rstrip("/").endswith("/resources"), "level -> back -> resources home")
    pg.goto(B+"/resources/gcse"); pg.wait_for_timeout(300)
    pg.get_by_test_id("button-back").click(); pg.wait_for_timeout(300)
    ok(pg.url.endswith("/resources"), "direct landing -> back -> resources home")
    pg.goto(B+"/resources/a-level?subject=tmua"); pg.wait_for_timeout(300)
    i=pg.get_by_test_id("input-search"); i.fill("getting into eton"); pg.wait_for_timeout(100); i.press("Enter")
    pg.wait_for_url("**/13-plus?panel=eton-entry"); pg.wait_for_timeout(300)
    pg.get_by_test_id("button-back").click(); pg.wait_for_timeout(400)
    ok("/resources/a-level?subject=tmua" in pg.url, "search jump -> back -> previous level page")
    ok(pg.get_by_test_id("tab-subject-tmua").get_attribute("aria-selected")=="true", "previous subject tab restored")
    pg.screenshot(path="back.png")
    b.close()
print(fails,"failures")
