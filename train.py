"""Train a two-convolution classifier and export browser weights and metrics."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import urllib.request
import zipfile

import numpy as np
from scipy.optimize import minimize_scalar
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, log_loss
from sklearn.model_selection import train_test_split

URL = "https://archive.ics.uci.edu/static/public/80/optical+recognition+of+handwritten+digits.zip"
DIGEST = "0d7b054fea010270e9b3f06411c654c5e59547732ad626381980baffe0a23fb0"
ROOT = Path(__file__).resolve().parent
SEED = 470


def dataset(path):
    raw = Path(path).read_bytes() if path else urllib.request.urlopen(URL, timeout=45).read(2_000_000)
    if hashlib.sha256(raw).hexdigest() != DIGEST:
        raise ValueError("Unexpected UCI archive digest")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        def read(name):
            data = np.loadtxt(z.open("optdigits." + name), delimiter=",", dtype=np.float32)
            return data[:, :64].reshape(-1, 8, 8, 1) / 16, data[:, 64].astype(int)
        return read("tra"), read("tes")


def patches(x):
    padded = np.pad(x, ((0, 0), (1, 1), (1, 1), (0, 0)))
    windows = np.lib.stride_tricks.sliding_window_view(padded, (3, 3), axis=(1, 2))
    return windows.transpose(0, 1, 2, 4, 5, 3).reshape(len(x) * 64, -1)


def softmax(logits):
    p = np.exp(logits - logits.max(axis=1, keepdims=True))
    return p / p.sum(axis=1, keepdims=True)


def initialize(rng):
    params = []
    for a, b in [(9, 8), (72, 12), (192, 10)]:
        params.extend([(rng.normal(size=(a, b)) * np.sqrt(2/a)).astype('f'), np.zeros(b, 'f')])
    return params


def forward(x, params, y=None):
    w, b, v, d, u, e = params
    n = len(x)
    a = patches(x)
    h = np.maximum(a @ w + b, 0)
    c = patches(h.reshape(n, 8, 8, 8))
    t = np.maximum(c @ v + d, 0)
    pooled = t.reshape(n, 4, 2, 4, 2, 12).mean((2, 4)).reshape(n, 192)
    logits = pooled @ u + e
    if y is None:
        return logits
    dz = softmax(logits)
    dz[np.arange(n), y] -= 1
    dz /= n
    dt = (dz @ u.T).reshape(n, 4, 4, 12).repeat(2, 1).repeat(2, 2).reshape(-1, 12) / 4
    dt *= t > 0
    dc = (dt @ v.T).reshape(n, 8, 8, 3, 3, 8)
    dh = np.zeros((n, 10, 10, 8), 'f')
    for i in range(3):
        for j in range(3):
            dh[:, i:i+8, j:j+8] += dc[:, :, :, i, j]
    dh = dh[:, 1:9, 1:9].reshape(-1, 8) * (h > 0)
    return [a.T @ dh, dh.sum(0), c.T @ dt, dt.sum(0), pooled.T @ dz, dz.sum(0)]


def train(x, y, xv, yv):
    rng = np.random.default_rng(SEED)
    p = initialize(rng)
    m, s = [[np.zeros_like(a) for a in p] for _ in range(2)]
    history, best, step = [], np.inf, 0
    for epoch in range(1, 36):
        for ids in np.array_split(rng.permutation(len(y)), 48):
            step += 1
            batch = np.clip(x[ids] + rng.normal(0, .038, x[ids].shape).astype('f'), 0, 1)
            for a, g, mu, var in zip(p, forward(batch, p, y[ids]), m, s):
                mu *= .9
                mu += .1*g
                var *= .999
                var += .001*g*g
                a -= .003 * (mu/(1-.9**step)) / (np.sqrt(var/(1-.999**step)) + 1e-8)
        proba = softmax(forward(xv, p).astype(float))
        loss = log_loss(yv, proba)
        history.append([epoch, loss, accuracy_score(yv, proba.argmax(1))])
        if loss < best:
            chosen, best, selected = [a.copy() for a in p], loss, epoch
    return chosen, selected, history


def metrics(y, p):
    pred = p.argmax(1)
    return dict(accuracy=accuracy_score(y, pred), macro_f1=f1_score(y, pred, average="macro"),
                nll=log_loss(y, p), confusion=confusion_matrix(y, pred).tolist())


def main(path):
    (x, y), (xt, yt) = dataset(path)
    x, hold, y, labels = train_test_split(x, y, test_size=.2, stratify=y, random_state=SEED)
    xv, xc, yv, yc = train_test_split(hold, labels, test_size=.5, stratify=labels, random_state=SEED)
    baseline = LogisticRegression(max_iter=600).fit(x.reshape(len(y), -1), y)
    p, epoch, history = train(x, y, xv, yv)
    calib = forward(xc, p).astype(float)
    temp = minimize_scalar(lambda t: log_loss(yc, softmax(calib/t)), bounds=(.2, 5), method="bounded").x
    z = forward(xt, p).astype(float)
    prob = softmax(z/temp)
    accept = prob.max(1) >= .9
    noisy = np.clip(xt + np.random.default_rng(1).normal(0, .25, xt.shape), 0, 1)
    report = dict(split=list(map(len, [x, xv, xc, xt])), epoch=epoch, temperature=temp,
                  logistic=metrics(yt, baseline.predict_proba(xt.reshape(len(yt), -1))),
                  cnn=metrics(yt, softmax(z)), calibrated=metrics(yt, prob),
                  noisy=metrics(yt, softmax(forward(noisy, p)/temp)),
                  coverage=accept.mean(), accepted_accuracy=accuracy_score(yt[accept], prob[accept].argmax(1)),
                  history=history)
    examples = []
    for k in range(10):
        idx = int(np.flatnonzero(yt == k)[0])
        examples.append(dict(label=k, pixels=xt[idx].flatten().tolist(), expected=prob[idx].tolist()))
    for filename, obj in [('report', report), ('model', dict(weights=[a.flatten().tolist() for a in p],
                                                           temperature=temp, examples=examples))]:
        (ROOT/'web'/f'{filename}.json').write_text(json.dumps(obj, allow_nan=False, indent=1))
    print(report['split'], epoch, temp, {k: report[k]['accuracy'] for k in ['cnn','logistic','noisy']})


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--archive')
    main(parser.parse_args().archive)
