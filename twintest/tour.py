"""Rehearse the lesson on mobile, then capture an annotated desktop tour."""

import os
import argparse
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright


def run(p, url, width, folder):
    tab = p.new_page(viewport={"width": width, "height": 900})
    errors = []
    tab.on("pageerror", lambda e: errors.append(str(e)))
    tab.goto(url, wait_until="networkidle")
    assert tab.inner_text("#mean") == "8.93%"
    assert tab.evaluate("document.fonts.check('700 42px Space')")
    assert tab.evaluate("document.documentElement.scrollWidth") <= width
    captions = []

    def take(sentence, selector=None):
        if width == 390:
            return
        tab.evaluate(
            "document.querySelectorAll('.ring').forEach(n=>n.classList.remove('ring'))"
        )
        if selector:
            tab.locator(selector).first.evaluate("el=>el.classList.add('ring')")
        tab.locator("#caption").evaluate("(el,s)=>el.textContent=s", sentence)
        tab.evaluate("scrollTo(0,0)")
        tab.screenshot(path=folder / f"{len(captions):02}.png")
        captions.append(sentence)

    def change(n):
        tab.locator("#amount").evaluate(
            "(el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))}", n
        )

    if width != 390:
        tab.add_style_tag(
            content="""
        body{width:1080px}header{padding:7px 0}h1{font-size:39px;margin:10px 0 2px}#lead{font-size:16px;margin-bottom:10px}
        section,article{padding:16px}.choices,.prints{margin:12px 0}figure{width:41%}section strong{font-size:35px}
        .ring{outline:4px solid #e88c29;outline-offset:3px}footer,details{display:none}
        #caption{position:fixed;bottom:0;left:0;right:0;background:#19243a;color:#fff;padding:20px 8%;font:bold 24px/1.45 Arial;min-height:108px;text-align:center}
        """
        )
        tab.evaluate(
            "document.body.append(Object.assign(document.createElement('div'),{id:'caption'}))"
        )
    take(
        "TwinTest • Mustafa ElSherif | Why can a model score over 90% when its answers are random?"
    )
    tab.click("#true")
    take(
        "Start with real handwritten digits from UCI. Each 8 × 8 image has 64 pixel values.",
        "canvas",
    )
    take(
        "The classifier copies the label of the closest training image. It measures squared pixel differences.",
        "#metric",
    )
    take(
        "There are 700 training images and 200 separate tests. With real labels the average accuracy is already 98.2%.",
        "#mean",
    )
    tab.click("#shuffle")
    take(
        "Now shuffle the labels. The answers are arbitrary. A digit that looks like a seven can have any label.",
        "#shuffle",
    )
    take(
        "With no overlap, performance drops near chance. The grid shows one split. Each cross is an error.",
        "#dots",
    )
    change(50)
    take(
        "Swap 50 training images for noisy copies of test images. Each copy inherits its source label.",
        "#amount",
    )
    change(100)
    take(
        "At 50% overlap the model appears to improve. The training size and the number of examples per label have stayed fixed.",
        "#mean",
    )
    tab.click("#find")
    assert tab.inner_text("#stamp") == "SAME SOURCE"
    take(
        "Inspect a match. These images have different pixels but came from the same original. Check the source IDs.",
        ".prints",
    )
    change(200)
    take(
        "At full overlap the shuffled-label score averages 93.5% across 20 splits. The model is exploiting the split.",
        "#mean",
    )
    assert tab.inner_text("#mean") == "93.50%"
    tab.click("#true")
    take(
        "Switch back to real labels. Perfect scores can conceal the same problem.",
        "#accuracy",
    )
    tab.click("#clean")
    take(
        "Fix the split by keeping originals and their derivatives together. Augment only after splitting.",
        "#clean",
    )
    tab.click("#shuffle")
    take(
        "With the leak removed, the shuffled-label control is near chance again. This is a diagnostic, not a guarantee.",
        "#mean",
    )
    take(
        "Try another image and explain its vote. Data from Alpaydin and Kaynak, UCI Optical Digits, CC BY 4.0. No uploads required."
    )
    assert not errors, errors
    if width == 1280:
        (folder / "captions.txt").write_text("\n".join(captions) + "\n")
        tab.reload(wait_until="networkidle")
        change(100)
        tab.click("#find")
        tab.evaluate("scrollTo(0,0)")
        tab.screenshot(path="twintest/lesson.jpg", quality=84, full_page=True)
    tab.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("frames", type=Path)
    folder = parser.parse_args().frames
    folder.mkdir(exist_ok=True, parents=True)
    with ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory="web")
    ) as http:
        Thread(target=http.serve_forever, daemon=True).start()
        with sync_playwright() as api:
            browser = api.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
            for width in (390, 1280):
                run(
                    browser,
                    f"http://127.0.0.1:{http.server_port}/twintest/",
                    width,
                    folder,
                )
            browser.close()
        http.shutdown()
