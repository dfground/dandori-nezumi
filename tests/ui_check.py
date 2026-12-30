"""画面の確認。実行: python3 tests/ui_check.py [画像の保存先] [phone|portrait|landscape]
エラーがないこと、見切れないこと、全問を解けること、記録が守られることを見る。"""
import functools, http.server, json, os, subprocess, sys, threading
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "../app/src/main/assets")
OUT = sys.argv[1] if len(sys.argv) > 1 else None
KEY = "dandori.done.v1"
V1 = "park kinder pool grandma ensoku birthday bath cookie laundry trash bakery curry".split()  # 最初の版で保存できた id

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_port}/index.html"

SOL = json.loads(subprocess.check_output(["node", "-e", """
const {PUZZLES,goals,make,starts,broken}=require('./puzzles.js');
const perm=a=>a.length<2?[a]:a.flatMap((x,i)=>perm([...a.slice(0,i),...a.slice(i+1)]).map(r=>[x,...r]));
console.log(JSON.stringify(PUZZLES.map(q=>{const p=make(q,q.goal[0],String),o=perm(Object.keys(p.tasks)).find(o=>!p.rules.some(r=>broken(p,o,r)));return{id:p.id,fixed:Object.keys(p.fixed),mins:o.map(k=>p.tasks[k][1]),goal:p.goal,goals:goals(q),o,s:starts(p,o)}})))"""], cwd=ROOT))

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    for name, w, h in [v for v in [("phone", 360, 740), ("portrait", 800, 1232), ("landscape", 1280, 752)] if len(sys.argv) < 3 or v[0] == sys.argv[2]]:
        ctx = b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce", has_touch=True)
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "favicon" not in m.location.get("url", "") else None)
        cdp = ctx.new_cdp_session(pg); pg.clock.install()

        def look(tag):
            over = pg.evaluate("""() => [...document.querySelectorAll('main *,.ov *')].filter(e => e.getClientRects().length && !e.closest('svg') && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1 || (e.matches('button,.cell') && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)))).map(e => e.outerHTML.slice(0, 90))""")
            assert not over, (name, tag, over)
            assert pg.evaluate("document.documentElement.scrollWidth <= innerWidth"), (name, tag)
            if OUT: pg.screenshot(path=f"{OUT}/{name}_{tag}.png")
        def order(): return pg.evaluate("[...document.querySelectorAll('.blk')].sort((a,b)=>a.style.getPropertyValue('--i')-b.style.getPropertyValue('--i')).map(e=>e.dataset.k)")
        def touch(kind, y=None): cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [] if y is None else [{"x": x0, "y": y}]})
        def drag(k, i):
            """指で1つずつ上へ動かす(画面外の行き先にも届くように)"""
            global x0
            while order().index(k) > i:
                j = order().index(k); el = pg.locator(f'.blk[data-k="{k}"]')
                pg.evaluate("k => document.querySelector(`.blk[data-k='${k}']`).scrollIntoView({block:'center'})", k)
                pg.wait_for_function("k=>{const e=document.querySelector(`.blk[data-k='${k}']`);return !e.classList.contains('drag')}", arg=k)
                r = el.bounding_box(); x0 = r["x"] + 60; y = r["y"] + r["height"] / 2; step = pg.evaluate("document.querySelector('#lane').offsetHeight") / len(order())
                touch("touchStart", y); touch("touchMove", y - step * .5); touch("touchMove", y - step); touch("touchEnd")
                assert order().index(k) == j - 1, (name, k, order())
        def settime(i, minutes, t, wrong=False):
            def press(v): pg.click(f'#hs [data-h="{v // 60}"]'); pg.click(f'#ms [data-m="{v % 60}"]')
            assert pg.locator("[data-c]").count() == 1  # 入れられるのは1つだけ
            pg.click(f'[data-c="{i}"]'); assert pg.is_hidden("#mb") and pg.is_visible("#hs")  # 最初は時計を戻せない
            if not wrong:
                press(t); pg.click("#pok"); pg.wait_for_selector("#pick", state="hidden"); return
            pg.click("#pok"); assert "1つずつ" in pg.inner_text("#pm")  # 選ぶ前は間違いに数えない
            press(t + minutes); pg.click("#pok"); assert "分前だよ" in pg.inner_text("#pm") and pg.is_hidden("#mb"); look(f"pick_miss{i}")
            pg.click("#px"); pg.click(f'[data-c="{i}"]')  # 閉じても、間違えた回数は残る
            press(t + minutes); pg.click("#pok"); assert "もどして" in pg.inner_text("#pm") and pg.is_visible("#mb") and pg.is_hidden("#hs"); look(f"pick_help{i}")
            pg.click("#pok"); assert "10分が" in pg.inner_text("#pm")
            for _ in range(5): pg.click("#mb")
            assert pg.is_disabled("#mb"); pg.click("#pok"); assert "10分が" in pg.inner_text("#pm")
            for _ in range(5): pg.click("#mf")
            assert pg.is_disabled("#mf")
            for _ in range(minutes // 10): pg.click("#mb")
            pg.click("#pok"); pg.wait_for_selector("#pick", state="hidden")
        def up(k, i):
            if k in pg.evaluate("[...document.querySelectorAll('.blk.fix')].map(e=>e.dataset.k)"):
                while order().index(k) > i: pg.press(f'.blk[data-k="{order()[order().index(k) - 1]}"]', "ArrowDown")  # 前のブロックを後ろへ送る
                return
            while order().index(k) > i: pg.press(f'.blk[data-k="{k}"]', "ArrowUp")
        def passed(tag=None):
            """段取りの合格。花丸が出て、自動で(またはさわると)閉じる"""
            pg.click("#ok"); assert pg.is_visible("#pass"), pg.inner_text("#say")
            pg.clock.run_for(100); assert pg.is_visible("#hana") and "合格" in pg.inner_text("#pass")
            if tag: look(tag); pg.clock.run_for(3500)
            else: pg.click("#pass")
            assert pg.is_hidden("#pass") and "つぎは時間" in pg.inner_text("#say") and "予定立てた" in pg.inner_text("#ok")
        def saved(): return pg.evaluate(f"localStorage.getItem('{KEY}')")
        def goal(n):
            """画面のしめきりを読み、現実的な範囲に入っているか見る"""
            a, m = map(int, pg.inner_text("#endCell b").split(":")); g = [t for t in SOL[n]["goals"] if t % 720 == (a * 60 + m) % 720]
            assert len(g) == 1, (SOL[n]["id"], a, m); return g[0]
        def solve(n, wrong=False):
            x = SOL[n]; shift = goal(n) - x["goal"]
            assert pg.inner_text("#aim")
            for k in x["fixed"]:  # 固定ブロックは、指でも矢印キーでも動かない
                was = order(); el = pg.locator(f'.blk[data-k="{k}"]'); el.scroll_into_view_if_needed(); r = el.bounding_box()
                pg.mouse.move(r["x"] + 60, r["y"] + 30); pg.mouse.down(); pg.mouse.move(r["x"] + 60, r["y"] - 150, steps=4); pg.mouse.up()
                pg.press(f'.blk[data-k="{k}"]', "ArrowUp"); pg.press(f'.blk[data-k="{k}"]', "ArrowDown"); assert order() == was
            assert pg.locator("[data-c]").count() == 0 and "段取りできた" in pg.inner_text("#ok")
            pg.click("#ok"); first = pg.inner_text("#say"); assert pg.is_hidden("#pass") and "合格" not in first and pg.locator("#rules .ng").count() == 1, first
            for i, k in enumerate(x["o"]):
                if x["id"] in ("entry", "hotwater"): drag(k, i)  # 指でのドラッグ。残りは矢印キーで速く並べる
                else: up(k, i)
            assert order() == x["o"]
            passed(x["id"] + "_pass" if wrong else None)
            pg.press(f'.blk[data-k="{x["o"][0]}"]', "ArrowDown"); assert order() == x["o"]  # 合格後は動かない
            pg.click("#ok"); assert "「?」" in pg.inner_text("#say") and pg.is_hidden("#win"); look(x["id"] + "_time")
            # ブロックと、その開始時刻の欄が同じ高さにある
            gap = pg.evaluate("[...document.querySelectorAll('.blk')].map(b=>{const c=document.querySelector('#times').children[+b.style.getPropertyValue('--i')].firstElementChild,r=b.getBoundingClientRect(),q=c.getBoundingClientRect();return Math.abs(r.top+r.height/2-q.top-q.height/2)})")
            assert max(gap) < 2, (name, x["id"], gap)
            def shown(i, t):
                h = (t + shift) // 60 % 12 or 12; assert pg.inner_text("#times .cell >> nth=%d" % i).startswith(f"{h}:{(t + shift) % 60:02d}"), (x["id"], i)
            for i in reversed(range(len(x["s"]))):  # 下から1つずつ
                if x["o"][i] not in x["fixed"]: settime(i, x["mins"][i], x["s"][i] + shift, wrong)
                shown(i, x["s"][i])
            pg.click("#ok"); assert pg.is_visible("#win"), pg.inner_text("#say")

        pg.goto(URL); look("home"); assert saved() is None
        # 最初の版の記録が、そのまま読める
        old = json.dumps({"v": 1, "ids": V1}, separators=(",", ":")); pg.evaluate("([k,v]) => localStorage.setItem(k,v)", [KEY, old]); pg.reload()
        assert pg.locator('[aria-label="できた"]').count() == 0 and pg.is_hidden("#homeWarn") and saved() == old
        pg.click('[data-p="0"]'); solve(0); assert json.loads(saved())["ids"] == V1 + [SOL[0]["id"]]  # 前の記録を消さない
        pg.evaluate("localStorage.clear()"); pg.reload()
        for n, x in enumerate(SOL):
            pg.click(f'[data-p="{n}"]'); look(x["id"]); solve(n, wrong=n in (3, 7)); look(x["id"] + "_win"); pg.click("#hm")
        full = [x["id"] for x in SOL]
        assert json.loads(saved()) == {"v": 1, "ids": full}
        pg.reload(); assert pg.locator('[aria-label="できた"]').count() == len(SOL); look("home_done")
        # しめきりは開くたびに変わる
        for n in range(len(SOL)):
            seen = []
            for _ in range(8): pg.click(f'[data-p="{n}"]'); seen.append(goal(n)); pg.click("#back")
            assert all(a != b for a, b in zip(seen, seen[1:])), seen
        # 固定ブロックの前後の時間が合わない順番も止まる。前のブロックを指で後ろへ運べる
        n = full.index("call"); pg.click(f'[data-p="{n}"]')
        for i, k in enumerate(["ki", "den", "asa", "oni", "ryu"]): up(k, i)
        pg.click("#ok"); assert "多すぎて" in pg.inner_text("#say"), pg.inner_text("#say"); look("fix_ng")
        drag("asa", 0); assert order() == ["asa", "ki", "den", "oni", "ryu"]
        passed(); pg.click("#back")
        # 待ち時間が足りない順番も止まる
        pg.click(f'[data-p="{full.index("hotwater")}"]')
        for i, k in enumerate(["soro", "arau", "ha", "furo", "paja"]): up(k, i)
        pg.click("#ok"); assert "お湯がまだ" in pg.inner_text("#say"); look("wait_ng"); pg.click("#back")
        pg.click('[data-p="1"]'); solve(1); assert pg.is_visible("#nx"); pg.click("#nx"); assert pg.is_visible("#play")
        # 戻るボタン
        assert pg.evaluate("appBack()") is True and pg.is_visible("#home"); assert pg.evaluate("appBack()") is False
        pg.click('[data-p="0"]'); [up(k, i) for i, k in enumerate(SOL[0]["o"])]; pg.click("#ok"); assert pg.evaluate("appBack()") and pg.is_hidden("#pass") and pg.is_visible("#play"); pg.click('[data-c]'); assert pg.evaluate("appBack()") and pg.is_visible("#play")
        assert pg.evaluate("appBack()") and pg.is_visible("#home")
        # 書き出しと取り込み
        pg.click("#goAdult"); pg.click("#copy"); text = pg.input_value("#io"); assert json.loads(text)["ids"] == full; look("adult")
        for bad in ("こわれた", "{}", '{"v":1,"ids":[1]}'):
            pg.fill("#io", bad); pg.click("#take"); assert "読み取れません" in pg.inner_text("#ioMsg"); assert saved() == text
        pg.evaluate("localStorage.clear()"); pg.reload(); pg.click("#goAdult"); pg.fill("#io", text); pg.click("#take")
        assert f"{len(SOL)}問" in pg.inner_text("#ioMsg") and saved() == text
        # 読めない記録は、遊んでも上書きしない。取り込むと元データを別に残して再開する
        broken = text[:-4]
        pg.evaluate("([k,v]) => localStorage.setItem(k,v)", [KEY, broken]); pg.reload(); assert pg.is_visible("#homeWarn"); look("broken")
        pg.click('[data-p="0"]'); solve(0); pg.click("#hm"); assert saved() == broken
        pg.click("#goAdult"); pg.click("#copy"); assert pg.input_value("#io") == broken
        pg.fill("#io", text); pg.click("#take"); assert sorted(json.loads(saved())["ids"]) == sorted(full)
        assert pg.evaluate("localStorage.getItem('dandori.done.broken')") == broken
        pg.click("#adultBack"); assert pg.is_hidden("#homeWarn")
        assert not errs, (name, errs)
        print(name, "OK"); ctx.close()
    b.close()
