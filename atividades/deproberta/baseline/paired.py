"""Inferência no teste publicado, sem exportar textos ou identificadores."""
import hashlib
import json
from pathlib import Path

import numpy as np
from scipy.stats import binomtest

SOURCE = Path(__file__).with_name("results.json")
SEED = 20261216
B = 20000


def macro(cm):
    denom = cm.sum(-1) + cm.sum(-2)
    tp = cm.diagonal(axis1=-2, axis2=-1)
    return np.divide(2 * tp, denom, out=np.zeros_like(tp, dtype=float),
                     where=denom != 0).mean(-1)


def majority(cm):
    out = np.zeros_like(cm)
    out[..., 1] = cm.sum(-1)
    return out


def analyze(data):
    model, control = (data["results"][k]["test"] for k in ("tfidf_logistic", "majority"))
    cm = np.array(model["confusion_matrix"])
    n = int(cm.sum())
    ref = majority(cm)
    if (data["label_order"][1] != "moderate" or n != data["examples"]["test"]
            or not np.array_equal(ref, control["confusion_matrix"])):
        raise ValueError("Pareamento requer controle constante e o mesmo teste")
    for matrix, metrics in ((cm, model), (ref, control)):
        np.testing.assert_allclose([macro(matrix), matrix.trace()/n],
                                   [metrics["macro_f1"], metrics["accuracy"]], atol=1e-12, rtol=0)
    delta = macro(cm) - macro(ref)
    rng = np.random.default_rng(SEED)
    # Cada célula representa uma tripla (verdade, previsão lexical, moderada).
    draws = rng.multinomial(n, cm.ravel()/n, size=B).reshape(B, 3, 3)
    boot = macro(draws) - macro(majority(draws))
    # Trocas independentes por postagem, agrupadas por tripla idêntica.
    swaps = rng.binomial(cm, .5, size=(B, 3, 3))
    change = swaps - majority(swaps)
    null = macro(cm - change) - macro(ref + change)
    extreme = int((abs(null) >= abs(delta) - 1e-14).sum())
    wins = int(cm.trace() - cm[1, 1])
    losses = int(ref.trace() - cm[1, 1])
    return dict(split="test", n=n, seed=SEED, generator="PCG64", alpha=.05,
                delta_macro_f1=delta, bootstrap_draws=B,
                percentile_ci95=np.quantile(boot, [.025, .975]).tolist(),
                paired_swaps=B, extreme=extreme, p_two_sided=(extreme+1)/(B+1),
                mcnemar_exact=dict(baseline_only=wins, control_only=losses,
                                    delta_accuracy=(wins-losses)/n,
                                    p_two_sided=binomtest(wins, wins+losses).pvalue))


if __name__ == "__main__":
    raw = SOURCE.read_bytes()
    print(json.dumps(dict(source_sha256=hashlib.sha256(raw).hexdigest(),
                          **analyze(json.loads(raw))), indent=2))
