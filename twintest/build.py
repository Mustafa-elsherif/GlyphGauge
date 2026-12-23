"""Matched label swaps isolate the effect of synthetic twin leakage."""

from sklearn.datasets import load_digits
from scipy.spatial.distance import cdist
from pathlib import Path
import numpy as np
import json


def trial(seed, x, y):
    rng = np.random.default_rng(seed)
    base = []
    query = []
    control = []
    for digit in range(10):
        ids = rng.permutation(np.flatnonzero(y == digit))
        base.extend(ids[:50])
        query.extend(ids[50:70])
        control.extend(ids[70:90])
    order = rng.permutation(len(query))
    query = np.array(query)[order]
    control = np.array(control)[order]
    assert np.array_equal(y[query], y[control])
    assert len(set(base) | set(query) | set(control)) == 900
    twin = np.clip(x[query] + rng.integers(-3, 4, (200, 64)), 0, 16)
    assert ((x[query] != twin).any(1)).all()
    records = []
    random_base = rng.permutation(y[base])
    random_test = np.concatenate([rng.permutation(10) for _ in range(20)])
    random_controls = np.concatenate([rng.permutation(10) for _ in range(20)])
    q = x[query]
    a = cdist(q, x[base], metric="sqeuclidean")
    b = cdist(q, x[control], metric="sqeuclidean")
    c = cdist(q, twin, metric="sqeuclidean")
    for n in range(0, 201, 10):
        random_train = np.r_[random_base, random_test[:n], random_controls[n:]]
        order = np.concatenate([a, c[:, :n], b[:, n:]], axis=1).argmin(1)
        guess = np.r_[y[base], y[query]][order]
        records.append(
            dict(
                swaps=n,
                placebo=int((random_train[order] == random_test).sum()),
                correct=int((guess == y[query]).sum()),
                self_matches=int(
                    (order == np.arange(200) + 500).sum()
                    if n == 200
                    else (order[:n] == np.arange(n) + 500).sum()
                ),
            )
        )
    return dict(
        random_labels=random_train.tolist(),
        random_controls=random_controls.tolist(),
        base=base,
        query=query.tolist(),
        control=control.tolist(),
        twins=twin.tolist(),
    ), records


def run():
    x, y = load_digits(return_X_y=True)
    x = x.astype(int)
    summary = []
    for seed in range(42, 62):
        config, tests = trial(seed, x, y)
        if seed == 42:
            demo = config
        summary.append(tests)
    indices = sorted(set(demo["base"] + demo["query"] + demo["control"]))
    data = dict(
        samples={str(i): [int(y[i]), x[i].tolist()] for i in indices},
        **demo,
        results=summary,
    )
    root = Path(__file__).resolve().parents[1]
    (root / "web/twintest/digits.json").write_text(
        json.dumps(data, default=int, separators=(",", ":")) + "\n"
    )
    print(summary[0][0], summary[0][-1])
    print(np.mean([[r["correct"] / 2 for r in t] for t in summary], 0))


if __name__ == "__main__":
    run()
