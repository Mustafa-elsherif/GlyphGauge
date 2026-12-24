# TwinTest • Can a model memorize nonsense?

[Open the executed split experiment](experiment.ipynb)

[Open the lesson](https://mustafa-elsherif.github.io/GlyphGauge/twintest/) · [Watch the 2:06 lesson](https://mustafa-elsherif.github.io/GlyphGauge/twintest/tour.mp4) · [Reproduce the experiment](build.py) · [Explore the recorded splits](../web/twintest/digits.json)

![The actual pair inspector after swapping half the controls](lesson.jpg)

## The question

An impressive score can survive even when the labels have no meaning. A student can test this in a browser by adding noisy test derivatives to the training set, inspecting the image behind a prediction and reversing the swap. The prediction engine runs locally. It uses a single nearest neighbor and squared pixel distance, with deterministic training order for ties.

## What this experiment adds

Inspired by [Barz and Denzler on near-duplicate images](https://arxiv.org/abs/1902.00423) and [Kapoor and Narayanan on leakage](https://www.sciencedirect.com/science/article/pii/S2666389923001599), the interactive comparison keeps both the number of examples and the per-class counts fixed. The shuffled-label control separates recognition from source memorization. This is a teaching experiment with intentionally contaminated splits. Its scores do not estimate production accuracy or writer-independent generalization.

- Draw 50 base images, 20 queries and 20 matched control images per digit without reusing image IDs. Only a query's noisy twin is allowed to share its source.
- Add integer noise from −3 through +3 independently to each pixel, then clip to 0–16. A swap replaces one control with one twin carrying the test answer.
- With real targets, each replacement preserves its digit class. With shuffled targets, assign an independent random permutation of 0–9 to each block of ten test or control images. A twin inherits its query's shuffled target. Replace complete blocks so that training labels stay balanced.
- Recompute nearest neighbors in the browser for seed 42. Python evaluates 20 seeds (42–61). The same 1,797-image pool is resampled, so trials overlap.

| Queries represented in training | Real-label accuracy | Shuffled-label accuracy | Nearest match is own twin |
|---|---:|---:|---:|
| 0% | 98.20% | 8.925% | 0% |
| 50% | 98.925% | 51.10% | 46.075% |
| 100% | 100% | 93.50% | 92.975% |

## Classroom exercise

Before revealing the score, ask students what a model with meaningless labels should achieve on ten balanced classes. Find an example with two different pixel arrays sharing a source ID. Ask how an image-hash check might miss the relationship. Repeat with a clean split. In a real pipeline, create splits by the appropriate source or person before augmenting. This exercise controls source images only.

## Reproduce

From the repository root with Python 3.12 and Node 24:

    python -m pip install -r requirements.txt
    python twintest/build.py
    node --test tests/twintest.test.mjs
    python -m http.server 8000 --bind 127.0.0.1 --directory web

Open http://127.0.0.1:8000/twintest/. For a captioned walkthrough, install Playwright and Chromium, make ffmpeg available and run sh twintest/film.sh. The optional CHROME_BIN variable selects a local Chromium executable. The capture checks the mobile and desktop views, then turns 14 actual screen states into a 126-second lesson. No microphone or external service is used.

## Credits

E. Alpaydin and C. Kaynak (1998), [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49), UCI, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), via sklearn.datasets.load_digits. The browser package includes a selected subset, derived noisy copies and shuffled targets. The original corpus test subset is repurposed for this teaching experiment only. The original GlyphGauge benchmark is separate. Space Grotesk is self-hosted under the [SIL Open Font License](../web/twintest/space-grotesk-LICENSE.txt).
