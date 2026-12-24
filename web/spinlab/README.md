# SpinLedger

A teaching experiment about the cost of adding circuit layers. Serve the repository's web directory with `python -m http.server 8080 --directory web` and enter /spinlab/. Try the domain wall at h = 1 and t = 1.5. Predict how the optimum changes when dephasing rises, then move the slider. A classroom pilot can be discussed through [Mustafa's profile](https://github.com/Mustafa-elsherif).

## Method

Five spins on an open chain evolve under H = −Σ ZᵢZᵢ₊₁ − h Σ Xᵢ in units J = ℏ = 1. Start from |00111⟩ or |+++++⟩ with q0 on the right. Sweep 1–16 equal time steps. The first formula applies X then ZZ. The symmetric version applies half X, ZZ, half X. Each ZZ block costs eight CNOTs before compilation. After each block, independently apply Z with probability p to each spin. Matrix element (x,y) shrinks by (1−2p) raised to their Hamming distance.

Display the pure-target fidelity ⟨ψ|ρ|ψ⟩ against a dense matrix exponential. The interactive winner knows the target and is an oracle. QASM 2 exports the ideal circuit and measurements only. Noise is illustrative, with no calibration, routing overhead, readout errors or finite-shot correction to the fidelity. No model training or hardware execution. The photo shows [IBM System Q by reivax](https://commons.wikimedia.org/wiki/File:IBM_System_Q.jpg), resized and cropped under [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/). The repository MIT license covers code. The local Space Grotesk font carries its own OFL in twintest.

## Sampling

The shot experiment draws 64, 1,024 or 8,192 independent preparations in the computational basis using a seeded 32-bit linear congruential generator. The displayed distance is half the absolute difference summed over all 32 probabilities and empirical frequencies. It measures sampling variation around the chosen noisy circuit, separate from fidelity to the exact solution. CSV indices use q0 as the low bit. Change the seed to see repeated runs.

## Does one depth transfer to another field?

At each noise rate pick one of 32 configurations by mean fidelity over h = 0.4 and 1.6. Evaluate only at h = 1 with the same two starts and four times (eight cases). All selected formulas were symmetric. This deterministic interpolation exercise only holds out field strength. It cannot establish generalization to new states, times or devices.

| Phase flip | Steps | Selected | Fixed 4 symmetric | Fixed 16 symmetric |
|---|---:|---:|---:|---:|
| 0 | 16 | 99.97% | 90.10% | 99.97% |
| 0.5% | 6 | 87.24% | 83.34% | 73.88% |
| 2% | 3 | 60.37% | 66.56% | 35.78% |

Under stronger noise the selected policy loses 6.19 percentage points to four steps. The deepest setting is worse still. Raw values are in [heldout.csv](heldout.csv).

Run from this directory after installing the repository requirements and Node 22 or newer.

```sh
python reference.py
node test.mjs
node experiment.mjs
```

The SciPy reference builds dense Kronecker products independently of the browser bit operations. Tests cover 48 comparisons at four steps, trace, noiseless purity and gate counts. All cases are generated from the equation above. Related reading on choosing depth under noise [Exponentially Decaying Quantum Simulation Error with Noisy Devices](https://arxiv.org/abs/2504.10247). This experiment uses its own simplified noise model.
