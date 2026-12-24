"""Generate exact solutions and noisy split-operator benchmarks with dense matrices."""
import json
from functools import reduce
from pathlib import Path

import numpy as np
from scipy.linalg import expm

I = np.eye(2)
X = np.array([[0, 1], [1, 0]])
Z = np.diag([1, -1])


def site(op, j):
    return reduce(np.kron, [op if k == j else I for k in range(5)])


zs = [site(Z, j) for j in range(5)]
interaction = -sum(a @ b for a, b in zip(zs, zs[1:]))
field = -sum(site(X, j) for j in range(5))


def benchmark(psi, exact, h, t, p, steps, order):
    dt = t / steps
    x = expm(-1j * dt * h * field / order)
    z = expm(-1j * dt * interaction)
    rho = np.outer(psi, psi)
    for _ in range(steps):
        u = z @ x
        rho = u @ rho @ u.conj().T
        for a in zs:
            rho = (1-p)*rho + p*a @ rho @ a
        if order == 2:
            rho = x @ rho @ x.conj().T
    return float((exact.conj() @ rho @ exact).real)


def generate():
    cases = []
    for state, psi in [('00111', np.eye(32)[7]), ('+++++', np.ones(32)/np.sqrt(32))]:
        for h in [.4, 1, 1.6]:
            for t in [.5, 1, 1.5, 2.5]:
                target = expm(-1j*t*(interaction+h*field)) @ psi
                assert np.isclose(np.linalg.norm(target), 1)
                scores = [benchmark(psi, target, h, t, .005, 4, k) for k in [1, 2]]
                cases.append(dict(state=state, h=h, t=t, real=target.real.tolist(),
                                  imag=target.imag.tolist(), benchmark=scores))
    Path('exact.json').write_text(json.dumps(cases, indent=2)+'\n')
    print('Mean four-step fidelity at p=0.005', np.mean([r['benchmark'] for r in cases], axis=0))


if __name__ == '__main__':
    generate()
