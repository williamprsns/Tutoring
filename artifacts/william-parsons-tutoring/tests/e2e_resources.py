import sys
from playwright.sync_api import sync_playwright, expect

BASE = "http://localhost:4173"
fails = []
def check(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg)
    if not cond: fails.append(msg)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 900})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "phet" not in m.text.lower() and "ERR_" not in m.text else None)

    page.goto(BASE + "/resources")
    inp = page.get_by_test_id("input-search")
    # suggestions appear on focus
    inp.focus()
    check(page.get_by_test_id("chip-fractions").is_visible(), "suggestion chips show on focus")
    page.get_by_test_id("chip-fractions").click()
    first = page.get_by_test_id("search-result").first
    check("Fractions" in first.inner_text(), "chip fills query and shows fraction results")

    def results(q):
        inp.fill(q)
        page.wait_for_timeout(80)
        return page.get_by_test_id("search-result").all_inner_texts()

    r = results("fractoins")
    check(any("Fractions, decimals and percentages" in x for x in r), "typo 'fractoins' still finds the topic")
    r = results("tmua 2019 paper 1")
    check(r and "2019 Paper 1" in r[0] and not any("2016" in x for x in r), "year-exact TMUA search")
    r = results("trig")
    check(any("Trigonometry" in x for x in r), "synonym trig -> Trigonometry")
    r = results("xyzzy")
    check(page.get_by_test_id("search-empty").is_visible(), "no-results message")
    r = results("eton")
    check(any("Getting into Eton" in x for x in r), "Eton advice found")

    # keyboard navigation to an internal topic
    inp.fill("integration by parts")
    page.wait_for_timeout(80)
    inp.press("Enter")
    page.wait_for_url("**/resources/a-level?**")
    page.wait_for_timeout(400)
    topic = page.locator("details.topic[open]")
    check(topic.count() == 1 and "Integration" in topic.first.inner_text(), "Enter on topic navigates and opens it")
    check(page.get_by_test_id("tab-subject-maths").get_attribute("aria-selected") == "true", "correct subject tab selected")

    # deep link to a different subject (physics) on same page
    inp = page.get_by_test_id("input-search")
    inp.fill("wave interference")
    page.wait_for_timeout(80)
    opts = page.get_by_test_id("search-result")
    check(opts.first.get_attribute("data-type") == "sim", "sim ranks first for sim name")
    # choose the topic result instead
    inp.fill("waves and light")
    page.wait_for_timeout(80)
    page.get_by_test_id("search-result").first.click()
    page.wait_for_timeout(400)
    check(page.get_by_test_id("tab-subject-physics").get_attribute("aria-selected") == "true", "physics tab selected after topic click")
    check("Waves and light" in page.locator("details.topic[open]").first.inner_text(), "Waves and light opened")

    # arrow keys + sim opens modal
    inp.fill("pendulum")
    page.wait_for_timeout(80)
    inp.press("ArrowDown"); inp.press("ArrowUp"); inp.press("Enter")
    page.wait_for_timeout(200)
    check(page.get_by_test_id("sim-modal").is_visible(), "Enter on sim opens player")
    src = page.locator(".sim-frame").get_attribute("src")
    check(src.endswith("pendulum-lab_all.html"), "player loads PhET embed")
    page.keyboard.press("Escape")
    check(page.get_by_test_id("sim-modal").count() == 0, "Escape closes player")

    # external PDF result opens new tab
    inp.fill("ks2 2026 arithmetic")
    page.wait_for_timeout(80)
    reqs = []
    ctx.on("request", lambda r: reqs.append(r.url))
    with ctx.expect_page() as newp:
        inp.press("Enter")
    np = newp.value
    np.wait_for_timeout(800)
    check(any("2026_KS2_mathematics_Paper1_arithmetic.pdf" in u for u in reqs), "PDF result opens official PDF in new tab")
    np.close()

    # slash shortcut
    page.locator("h1").click()
    page.keyboard.press("/")
    check(page.evaluate("document.activeElement.dataset.testid") == "input-search", "/ focuses search")

    # panel link
    inp.fill("getting into eton")
    page.wait_for_timeout(80)
    inp.press("Enter")
    page.wait_for_url("**/resources/13-plus?panel=eton-entry")
    page.wait_for_timeout(500)
    check(page.locator("#eton-entry").is_visible(), "Eton panel visible on 13+ page")

    # papers drawer
    page.goto(BASE + "/resources/a-level?subject=tmua")
    page.wait_for_timeout(300)
    drawer = page.get_by_test_id("papers-Official TMUA past papers")
    drawer.locator("summary").click()
    links = drawer.get_by_test_id("link-paper")
    check(links.count() == 43, f"TMUA drawer has 43 PDFs (got {links.count()})")
    check(links.first.get_attribute("target") == "_blank", "paper links open in new tab")

    # coming soon per topic
    page.locator("details.topic summary").first.click()
    check("Game coming soon" in page.locator("details.topic[open]").first.inner_text(), "per-topic coming soon")

    # sim tile click
    page.goto(BASE + "/resources/11-plus")
    page.locator("details.topic summary").first.click()
    page.get_by_test_id("button-sim-number-line-integers").click()
    check(page.get_by_test_id("sim-modal").is_visible(), "sim tile opens player")
    page.get_by_test_id("button-sim-close").click()
    page.screenshot(path="/home/claude/shots/11plus.png", full_page=False)

    # mobile
    m = b.new_context(viewport={"width": 390, "height": 844}).new_page()
    m.goto(BASE + "/resources")
    m.get_by_test_id("input-search").fill("circuits")
    m.wait_for_timeout(100)
    check(m.get_by_test_id("search-result").count() > 0, "mobile search works")
    m.screenshot(path="/home/claude/shots/mobile-search.png")

    check(not errors, "no page errors: " + "; ".join(errors[:3]))
    b.close()
print("\n%d failures" % len(fails))
sys.exit(1 if fails else 0)
