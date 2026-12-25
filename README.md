# GlyphGauge

[SpinLedger · study five spins under noise](https://mustafa-elsherif.github.io/GlyphGauge/spinlab/) · [Methods](web/spinlab/README.md) · [Held-out comparison](web/spinlab/heldout.csv)

**[TwinTest · investigate data leakage](https://mustafa-elsherif.github.io/GlyphGauge/twintest/)** · [Experimental design and results](twintest/README.md)

[Draw a digit](https://mustafa-elsherif.github.io/GlyphGauge/) · [Model report](web/report.json) · [Training code](train.py) · [Releases](https://github.com/Mustafa-elsherif/GlyphGauge/releases)

How much can a single pixel change a classifier's decision? Draw a digit, inspect the first convolution and erase pixels virtually to measure their effect. The network runs on your device. The training code implements convolution, backpropagation and Adam in NumPy.

![One test image, two first-layer responses and a leave-one-pixel-out influence map](vision.svg)

## Results on held-out writers

![Accuracy on unseen writers. Share of digits read correctly.](docs/diagrams/results.webp)

| Method | Accuracy | Macro F1 | Negative log likelihood ↓ |
| --- | ---: | ---: | ---: |
| Logistic regression | 94.88% | 0.9490 | 0.1663 |
| CNN | 97.22% | 0.9720 | 0.0975 |
| CNN with temperature scaling | 97.22% | 0.9720 | 0.0915 |
| Calibrated CNN with Gaussian noise, σ = 0.25 | 87.65% | 0.8761 | 0.3948 |

On clean test images, the fixed 90% confidence threshold accepts **91.26%** of examples. Accuracy on that subset is **99.39%**. The remaining predictions need review. Calibration preserves the rank of the classes. A confident digit prediction can still be wrong on a doodle or an unfamiliar writing style.

## Engineering

![How it works. 8 × 8 pixels: Digits by writers who are not in the training set. Convolutions: 3×3, eight then twelve channels, written in NumPy. Pooling: 2×2 average, then ten outputs. Temperature: 1.3754, fitted on a fold of its own. Erasure: Each pixel is blanked in turn to see what it was worth.](docs/diagrams/how-it-works.webp)

| Layer | Design |
| --- | --- |
| Data | SHA-256 checked UCI archive, original writer-independent test split, stratified selection and calibration partitions |
| Classical baseline | scikit-learn logistic regression on the same 64 normalized features |
| Vision network | Two padded 3×3 convolutions with 8 and 12 channels, ReLU, 2×2 average pooling, 10-way linear readout |
| Optimization | Adam, learning rate 0.003, 48 batches per epoch, 35 epochs, Gaussian training perturbation σ = 0.038 |
| Model selection | Minimum validation log loss at epoch 33. SciPy fits temperature 1.3754 on a separate calibration fold |
| Deployment | JSON weights, [JavaScript inference](web/infer.mjs), pointer drawing and Canvas. No server inference or telemetry |
| Verification | Numerical gradients for each parameter tensor, Python and JS probability checks on ten reference inputs, CI and GitHub Pages |

## Reproduce

Use Python 3.12 and Node.js 24. Run commands from the repository root in a virtual environment.

```sh
python -m pip install -r requirements.txt
OPENBLAS_NUM_THREADS=1 python train.py
python -m unittest discover -s tests -v
node --test
node figure.mjs
python -m http.server 8080 --directory web
```

Visit http://localhost:8080. Training rewrites the bundled JSON files. For offline training, pass `--archive /path/to/optdigits.zip`. CPU math libraries can affect exact parameters. [report.json](web/report.json) includes every epoch and all confusion matrices with true classes in rows and predicted classes in columns.

## Data and limits

The original training set supplies 3,058 training, 382 validation and 383 calibration examples. The 1,797 test images come from 13 other writers. The training split uses image-level stratification, so writers may overlap between its three partitions.

The influence map measures the change in the original top probability when one pixel is set to zero. It does not capture all multi-pixel interactions. The live noise slider uses a fixed illustrative pattern. The reported Gaussian stress test uses a separate seeded experiment. The benchmark does not estimate accuracy on touch-screen drawings.

## Attribution

Code by [Mustafa ElSherif](https://github.com/Mustafa-elsherif) under [MIT](LICENSE). [Security policy](SECURITY.md).

E. Alpaydin and C. Kaynak (1998), [Optical Recognition of Handwritten Digits](https://doi.org/10.24432/C50P49), UCI Machine Learning Repository, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The web model includes ten normalized reference images, one per label. The illustration transforms one of those images into feature and influence maps.
