import unittest
import json
import numpy as np

import train


class NetworkTests(unittest.TestCase):
    def test_output_parity(self):
        model = json.loads((train.ROOT / 'web/model.json').read_text())
        shapes = train.initialize(np.random.default_rng(1))
        params = [np.array(a).reshape(b.shape) for a,b in zip(model['weights'], shapes)]
        x = np.array([ex['pixels'] for ex in model['examples']]).reshape(-1,8,8,1)
        prob = train.softmax(train.forward(x,params)/model['temperature'])
        np.testing.assert_allclose(prob,[ex['expected'] for ex in model['examples']],atol=1e-5)

    def test_gradients(self):
        rng = np.random.default_rng(123)
        x, y = rng.random((3,8,8,1)), np.array([2,7,3])
        params = [a.astype(float) for a in train.initialize(rng)]
        grads = train.forward(x,params,y)
        def loss():
            return -np.log(train.softmax(train.forward(x,params))[np.arange(3),y]).mean()
        for p, g in zip(params,grads):
            i = np.argmax(abs(g))
            original = p.flat[i]
            p.flat[i] = original + 1e-6
            high = loss()
            p.flat[i] = original - 1e-6
            low = loss()
            p.flat[i] = original
            self.assertAlmostEqual(g.flat[i], (high-low)/2e-6, places=5)

    def test_report(self):
        r = json.loads((train.ROOT / 'web/report.json').read_text())
        self.assertEqual(sum(r['split'][:3]),3823)
        self.assertEqual(np.array(r['cnn']['confusion']).sum(),1797)
        self.assertEqual(r['epoch'],min(r['history'],key=lambda a:a[1])[0])
