import { py, tex, type CardText } from "../card.ts";

export const coding: readonly CardText[] = [
  {
    name: "code-nms",
    kind: "Coding",
    question: "Implement NMS in NumPy. Return kept indices, highest score first. Suppress when IoU is **strictly greater** than the threshold. Break ties by lower index. Handle empty input.",
    code: py`def nms(boxes, scores, iou_threshold=0.5):
    ...`,
    tests: py`boxes = [[0, 0, 10, 10], [1, 1, 11, 11], [20, 20, 30, 30], [0, 0, 10, 5]]
assert nms(boxes, [0.9, 0.8, 0.7, 0.95], 0.5) == [3, 0, 2]
assert nms(boxes, [0.9, 0.8, 0.7, 0.95], 0.4) == [3, 1, 2]
assert nms([], [], 0.5) == []
assert nms([[0, 0, 1, 1], [0, 0, 1, 1]], [0.5, 0.5], 0.5) == [0]`,
    answer: "Sort by score. Take the best, compute its IoU with **all the rest at once**, keep the survivors, repeat.",
    solution: py`import numpy as np

def nms(boxes, scores, iou_threshold=0.5):
    boxes = np.asarray(boxes, dtype=float).reshape(-1, 4)
    scores = np.asarray(scores, dtype=float)
    x1, y1, x2, y2 = boxes.T
    areas = (x2 - x1) * (y2 - y1)
    order = np.argsort(-scores, kind="stable")
    keep = []
    while order.size:
        i, rest = order[0], order[1:]
        keep.append(int(i))
        w = np.minimum(x2[i], x2[rest]) - np.maximum(x1[i], x1[rest])
        h = np.minimum(y2[i], y2[rest]) - np.maximum(y1[i], y1[rest])
        inter = np.clip(w, 0, None) * np.clip(h, 0, None)
        union = areas[i] + areas[rest] - inter
        iou = np.divide(inter, union, out=np.zeros_like(inter), where=union > 0)
        order = rest[iou <= iou_threshold]
    return keep`,
    points: ["`kind=\"stable\"` keeps the lower index first on ties.", "`clip(…, 0)` is needed, or two negative sides multiply into a fake overlap.", "`reshape(-1, 4)` makes empty input work.", "Worst case $O(n^2)$ time, $O(n)$ memory."],
  },
  {
    name: "code-logistic-regression",
    kind: "Coding",
    question: "Implement binary logistic regression with full-batch gradient descent in NumPy. Penalty $\\frac{\\lambda}{2}\\|w\\|^2$, not on the bias. Store each loss. Stay finite for huge inputs.",
    code: py`class LogisticRegressionGD:
    def __init__(self, lr=0.1, n_iter=1000, l2=0.0): ...
    def fit(self, X, y): ...            # returns self
    def predict_proba(self, X): ...     # P(y = 1), shape (n,)
    def predict(self, X, threshold=0.5): ...`,
    tests: py`rng = np.random.default_rng(0)
X = rng.normal(size=(400, 2))
y = (2 * X[:, 0] - X[:, 1] + 0.5 > 0).astype(int)
m = LogisticRegressionGD(lr=0.5, n_iter=2000).fit(X, y)
assert (m.predict(X) == y).mean() > 0.97
assert len(m.losses) == 2000 and m.losses[-1] < m.losses[0]
r = LogisticRegressionGD(lr=0.5, n_iter=2000, l2=1.0).fit(X, y)
assert np.linalg.norm(r.w) < np.linalg.norm(m.w)
assert np.isfinite(m.predict_proba(X * 1e6)).all()`,
    answer: "Gradients: $X^\\top(p-y)/n+\\lambda w$ for the weights, $\\text{mean}(p-y)$ for the bias.",
    solution: py`import numpy as np

class LogisticRegressionGD:
    def __init__(self, lr=0.1, n_iter=1000, l2=0.0):
        self.lr, self.n_iter, self.l2 = lr, n_iter, l2

    @staticmethod
    def _sigmoid(z):
        return 1.0 / (1.0 + np.exp(-np.clip(z, -500, 500)))

    def fit(self, X, y):
        X = np.asarray(X, dtype=float)
        y = np.asarray(y, dtype=float).ravel()
        n, d = X.shape
        self.w, self.b, self.losses = np.zeros(d), 0.0, []
        for _ in range(self.n_iter):
            p = self._sigmoid(X @ self.w + self.b)
            q = np.clip(p, 1e-12, 1 - 1e-12)
            bce = -np.mean(y * np.log(q) + (1 - y) * np.log(1 - q))
            self.losses.append(bce + 0.5 * self.l2 * self.w @ self.w)
            err = p - y
            self.w -= self.lr * (X.T @ err / n + self.l2 * self.w)
            self.b -= self.lr * err.mean()
        return self

    def predict_proba(self, X):
        return self._sigmoid(np.asarray(X, dtype=float) @ self.w + self.b)

    def predict(self, X, threshold=0.5):
        return (self.predict_proba(X) >= threshold).astype(int)`,
    points: ["Two clips: one stops `exp` overflowing, the other stops `log(0)`.", "`ravel()` on `y` prevents the (n, 1) broadcasting bug.", "Each step costs $O(nd)$."],
  },
  {
    name: "code-top-k",
    kind: "Coding",
    question: "Return the top-k documents by cosine similarity as (index, score), rounded to 4 decimals. Drop scores below `min_score`. A zero vector has similarity 0. Handle no documents and a large k.",
    code: py`def top_k(query, docs, k=3, min_score=0.0):
    ...`,
    tests: py`docs = [[1, 0], [0, 1], [1, 1], [0, 0]]
assert top_k([1, 0], docs, k=2) == [(0, 1.0), (2, 0.7071)]
assert top_k([1, 0], docs, k=4, min_score=0.5) == [(0, 1.0), (2, 0.7071)]
assert top_k([0, 0], docs, k=1) == [(0, 0.0)]
assert top_k([1, 0], [], k=3) == []`,
    answer: "One matrix product for all the scores, a **safe divide**, then a stable sort.",
    solution: py`import numpy as np

def top_k(query, docs, k=3, min_score=0.0):
    query = np.asarray(query, dtype=float)
    docs = np.asarray(docs, dtype=float)
    if k <= 0 or docs.size == 0:
        return []
    norms = np.linalg.norm(docs, axis=1) * np.linalg.norm(query)
    scores = np.divide(docs @ query, norms,
                       out=np.zeros(len(docs)), where=norms > 0)
    order = np.argsort(-scores, kind="stable")[:k]
    return [(int(i), round(float(scores[i]), 4))
            for i in order if scores[i] >= min_score]`,
    points: ["The full sort is $O(n\\log n)$. `np.argpartition` gives $O(n+k\\log k)$.", "At millions of vectors, use an approximate index such as HNSW.", "`int()` and `float()` give plain Python values, which can be turned into JSON."],
  },
  {
    name: "code-iou-matrix",
    kind: "Coding",
    question: "Compute the IoU of every box in A with every box in B, with no Python loops.",
    code: py`def iou_matrix(a, b):  # (n, 4), (m, 4) -> (n, m)
    ...`,
    tests: py`a = np.array([[0, 0, 10, 10], [0, 0, 5, 5]])
b = np.array([[5, 5, 15, 15], [0, 0, 10, 10], [20, 20, 30, 30]])
r = iou_matrix(a, b)
assert r.shape == (2, 3)
assert np.allclose(r, [[25 / 175, 1, 0], [0, 0.25, 0]])`,
    answer: "Add an axis with `a[:, None]`, so (n, 1, 2) broadcasts against (m, 2).",
    solution: py`import numpy as np

def iou_matrix(a, b):
    a, b = np.asarray(a, dtype=float), np.asarray(b, dtype=float)
    top_left = np.maximum(a[:, None, :2], b[None, :, :2])
    bottom_right = np.minimum(a[:, None, 2:], b[None, :, 2:])
    inter = np.clip(bottom_right - top_left, 0, None).prod(axis=2)
    area_a = (a[:, 2:] - a[:, :2]).prod(axis=1)
    area_b = (b[:, 2:] - b[:, :2]).prod(axis=1)
    union = area_a[:, None] + area_b[None, :] - inter
    return np.divide(inter, union, out=np.zeros_like(inter), where=union > 0)`,
  },
  {
    name: "code-metrics",
    kind: "Coding",
    question: "Compute precision, recall and F1 for binary labels in NumPy. Return 0 where the value is undefined.",
    code: py`def prf(y_true, y_pred):
    ...`,
    tests: py`p, r, f = prf([1, 1, 1, 0, 0, 0], [1, 1, 0, 1, 0, 0])
assert np.allclose([p, r, f], [2 / 3, 2 / 3, 2 / 3])
assert prf([0, 0], [0, 0]) == (0.0, 0.0, 0.0)`,
    answer: "Count TP, FP and FN with boolean masks, and guard each division.",
    solution: py`import numpy as np

def prf(y_true, y_pred):
    t = np.asarray(y_true).astype(bool)
    p = np.asarray(y_pred).astype(bool)
    tp = int((t & p).sum())
    fp = int((~t & p).sum())
    fn = int((t & ~p).sum())
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * tp / (2 * tp + fp + fn) if tp + fp + fn else 0.0
    return precision, recall, f1`,
  },
  {
    name: "code-softmax-ce",
    kind: "Coding",
    question: "Write a stable cross-entropy from logits in NumPy, and its gradient with respect to the logits.",
    code: py`def cross_entropy(logits, y):  # (n, c), (n,) -> loss, grad (n, c)
    ...`,
    tests: py`loss, grad = cross_entropy(np.zeros((2, 4)), np.array([0, 3]))
assert np.isclose(loss, np.log(4))
assert np.allclose(grad[0], [-0.375, 0.125, 0.125, 0.125])
loss, grad = cross_entropy(np.array([[1000.0, 0.0]]), np.array([0]))
assert np.isclose(loss, 0) and np.isfinite(grad).all()`,
    answer: "Subtract the row maximum, take the **log-softmax**, then the gradient is $(p-y)/n$.",
    formula: [tex`\log p_i=(z_i-m)-\log\sum_je^{z_j-m},\quad m=\max_jz_j`],
    solution: py`import numpy as np

def cross_entropy(logits, y):
    n = len(y)
    z = logits - logits.max(axis=1, keepdims=True)
    log_p = z - np.log(np.exp(z).sum(axis=1, keepdims=True))
    loss = -log_p[np.arange(n), y].mean()
    grad = np.exp(log_p)
    grad[np.arange(n), y] -= 1
    return loss, grad / n`,
  },
  {
    name: "code-attention",
    kind: "Coding",
    question: "Implement scaled dot-product attention in NumPy, with an optional mask where `True` means “may attend”.",
    code: py`def attention(q, k, v, mask=None):  # (..., n, d)
    ...`,
    tests: py`x = np.random.default_rng(0).normal(size=(2, 4, 8))
causal = np.tril(np.ones((4, 4), dtype=bool))
out, w = attention(x, x, x, causal)
assert out.shape == (2, 4, 8)
assert np.allclose(w.sum(-1), 1)
assert np.allclose(w[:, 0, 1:], 0)
assert np.allclose(out[:, 0], x[:, 0])`,
    answer: "Score, scale, mask with $-\\infty$, softmax over the last axis, then multiply by the values.",
    solution: py`import numpy as np

def attention(q, k, v, mask=None):
    scores = q @ np.swapaxes(k, -1, -2) / np.sqrt(q.shape[-1])
    if mask is not None:
        scores = np.where(mask, scores, -np.inf)
    scores = scores - scores.max(axis=-1, keepdims=True)
    weights = np.exp(scores)
    weights /= weights.sum(axis=-1, keepdims=True)
    return weights @ v, weights`,
    trap: "`np.swapaxes(k, -1, -2)` transposes only the last two axes. Plain `k.T` reverses the batch axis too.",
  },
  {
    name: "code-kmeans",
    kind: "Coding",
    question: "Implement k-means in NumPy. Handle a cluster that loses all its points.",
    code: py`def kmeans(X, k, n_iter=100, seed=0):  # -> centres, labels
    ...`,
    tests: py`rng = np.random.default_rng(1)
X = np.vstack([rng.normal(0, 0.1, (50, 2)), rng.normal(5, 0.1, (50, 2))])
centres, labels = kmeans(X, 2)
assert len(set(labels[:50])) == 1 and labels[0] != labels[50]
assert np.allclose(np.sort(centres[:, 0]), [0, 5], atol=0.1)`,
    answer: "Alternate between **assigning** points and **moving** centres until the centres stop moving.",
    solution: py`import numpy as np

def kmeans(X, k, n_iter=100, seed=0):
    rng = np.random.default_rng(seed)
    centres = X[rng.choice(len(X), k, replace=False)].astype(float)
    for _ in range(n_iter):
        dist = ((X[:, None] - centres[None]) ** 2).sum(axis=2)
        labels = dist.argmin(axis=1)
        new = np.array([X[labels == j].mean(axis=0) if (labels == j).any()
                        else X[rng.integers(len(X))] for j in range(k)])
        if np.allclose(new, centres):
            break
        centres = new
    return centres, labels`,
    points: ["Each step costs $O(nkd)$.", "In an interview, mention k-means++ and several restarts."],
  },
  {
    name: "code-wer",
    kind: "Coding",
    question: "Implement word error rate with dynamic programming.",
    code: py`def wer(reference, hypothesis):
    ...`,
    tests: py`assert abs(wer("the cat sat on the mat", "the cat sit on mat") - 2 / 6) < 1e-9
assert wer("a b", "a b") == 0
assert wer("a", "a b c") == 2
assert wer("a b", "") == 1`,
    answer: "Edit distance over **words**, divided by the number of reference words.",
    formula: [tex`d_{i,j}=\min\big(d_{i-1,j}+1,\ d_{i,j-1}+1,\ d_{i-1,j-1}+[r_i\ne h_j]\big)`],
    solution: py`def wer(reference, hypothesis):
    ref, hyp = reference.split(), hypothesis.split()
    row = list(range(len(hyp) + 1))
    for i, r in enumerate(ref, 1):
        previous, row = row, [i]
        for j, h in enumerate(hyp, 1):
            row.append(min(previous[j] + 1,
                           row[j - 1] + 1,
                           previous[j - 1] + (r != h)))
    return row[-1] / max(len(ref), 1)`,
    points: ["$O(nm)$ time. Keeping only two rows gives $O(m)$ memory."],
  },
  {
    name: "code-stratified-split",
    kind: "Coding",
    question: "Split indices into train and test, keeping each class's share, without scikit-learn.",
    code: py`def stratified_split(y, test_size=0.2, seed=0):  # -> train_idx, test_idx
    ...`,
    tests: py`y = np.array([0] * 90 + [1] * 10)
train, test = stratified_split(y, 0.2)
assert len(test) == 20 and y[test].sum() == 2
assert set(train).isdisjoint(test) and len(train) + len(test) == 100
again = stratified_split(y, 0.2)
assert (again[1] == test).all()`,
    answer: "Shuffle **within each class**, cut each one at the same fraction, then join.",
    solution: py`import numpy as np

def stratified_split(y, test_size=0.2, seed=0):
    y = np.asarray(y)
    rng = np.random.default_rng(seed)
    train, test = [], []
    for label in np.unique(y):
        idx = rng.permutation(np.flatnonzero(y == label))
        cut = int(round(len(idx) * test_size))
        test.append(idx[:cut])
        train.append(idx[cut:])
    return rng.permutation(np.concatenate(train)), rng.permutation(np.concatenate(test))`,
  },
  {
    name: "code-roc-auc",
    kind: "Coding",
    question: "Compute ROC-AUC from scratch, counting ties as half.",
    code: py`def roc_auc(y_true, scores):
    ...`,
    tests: py`assert roc_auc([0, 0, 1, 1], [0.1, 0.4, 0.35, 0.8]) == 0.75
assert roc_auc([0, 1], [0.5, 0.5]) == 0.5
assert roc_auc([1, 0], [0.9, 0.1]) == 1.0`,
    answer: "Compare **every positive with every negative** and average the wins.",
    solution: py`import numpy as np

def roc_auc(y_true, scores):
    y = np.asarray(y_true).astype(bool)
    s = np.asarray(scores, dtype=float)
    diff = s[y][:, None] - s[~y][None, :]
    return float(((diff > 0) + 0.5 * (diff == 0)).mean())`,
    points: ["This uses $O(PN)$ memory. Sorting by score and summing ranks takes $O(n\\log n)$.", "It is undefined when only one class is present."],
  },
  {
    name: "code-batchnorm",
    kind: "Coding",
    question: "Implement a BatchNorm forward pass with training and inference behaviour.",
    code: py`class BatchNorm:
    def __init__(self, dim, momentum=0.1, eps=1e-5): ...
    def __call__(self, x, training): ...   # x: (n, dim)`,
    tests: py`bn = BatchNorm(3)
x = np.random.default_rng(0).normal(5, 2, (256, 3))
for _ in range(200):
    out = bn(x, training=True)
assert np.allclose(out.mean(0), 0, atol=1e-6) and np.allclose(out.std(0), 1, atol=1e-3)
assert np.allclose(bn(x, training=False), out, atol=1e-2)
assert np.allclose(bn(x[:1], training=False), bn(x, training=False)[:1])`,
    answer: "Training uses **batch statistics** and updates the running ones. Inference uses the **running statistics**.",
    solution: py`import numpy as np

class BatchNorm:
    def __init__(self, dim, momentum=0.1, eps=1e-5):
        self.gamma, self.beta = np.ones(dim), np.zeros(dim)
        self.mean, self.var = np.zeros(dim), np.ones(dim)
        self.momentum, self.eps = momentum, eps

    def __call__(self, x, training):
        if training:
            mean, var = x.mean(axis=0), x.var(axis=0)
            self.mean += self.momentum * (mean - self.mean)
            self.var += self.momentum * (var - self.var)
        else:
            mean, var = self.mean, self.var
        return self.gamma * (x - mean) / np.sqrt(var + self.eps) + self.beta`,
    points: ["The last test shows the point of inference mode: one sample gives the same output alone or in a batch."],
  },
  {
    name: "code-ndcg",
    kind: "Coding",
    question: "Implement nDCG@k with linear gain. `relevances` holds the true relevance in the order your system ranked the items. Return 0 when nothing is relevant.",
    code: py`def ndcg_at_k(relevances, k):
    ...`,
    tests: py`assert ndcg_at_k([3, 2, 1], 3) == 1.0
assert abs(ndcg_at_k([0, 1], 2) - 0.6309) < 1e-4
assert ndcg_at_k([0, 0], 2) == 0.0
assert ndcg_at_k([0, 0, 5], 2) == 0.0
assert ndcg_at_k([], 3) == 0.0`,
    answer: "DCG of your order, divided by the DCG of the **best possible order**.",
    formula: [tex`DCG@k=\sum_{i=1}^{k}\frac{rel_i}{\log_2(i+1)}`],
    solution: py`import numpy as np

def ndcg_at_k(relevances, k):
    def dcg(values):
        top = np.asarray(values, dtype=float)[:k]
        return float((top / np.log2(np.arange(2, top.size + 2))).sum())

    ideal = dcg(sorted(relevances, reverse=True))
    return dcg(relevances) / ideal if ideal > 0 else 0.0`,
    points: ["Sort **all** items for the ideal order, not only your top k.", "Another version uses the gain $2^{rel}-1$. Say which one you use."],
  },
  {
    name: "code-conv2d",
    kind: "Coding",
    question: "Implement a 2D convolution as deep learning uses it, for one channel, with stride and zero padding.",
    code: py`def conv2d(image, kernel, stride=1, padding=0):
    ...`,
    tests: py`x = np.arange(16.0).reshape(4, 4)
assert np.array_equal(conv2d(x, np.ones((2, 2)), stride=2), [[10, 18], [42, 50]])
assert np.array_equal(conv2d(x, np.array([[0, 0], [0, 1]])), x[1:, 1:])
assert conv2d(x, np.ones((3, 3)), padding=1).shape == (4, 4)
assert conv2d(np.ones((7, 7)), np.ones((3, 3)), stride=2, padding=1).shape == (4, 4)`,
    answer: "Slide the window, multiply and sum. The output size comes from the usual formula.",
    formula: [tex`H_{out}=\left\lfloor\frac{H+2p-k}{s}\right\rfloor+1`],
    solution: py`import numpy as np

def conv2d(image, kernel, stride=1, padding=0):
    image = np.pad(np.asarray(image, dtype=float), padding)
    kernel = np.asarray(kernel, dtype=float)
    kh, kw = kernel.shape
    rows = (image.shape[0] - kh) // stride + 1
    cols = (image.shape[1] - kw) // stride + 1
    out = np.empty((rows, cols))
    for i in range(rows):
        for j in range(cols):
            window = image[i * stride:i * stride + kh, j * stride:j * stride + kw]
            out[i, j] = (window * kernel).sum()
    return out`,
    points: ["Deep learning doesn't flip the kernel. Strictly this is cross-correlation.", "Faster: `np.lib.stride_tricks.sliding_window_view` with `einsum`."],
  },
  {
    name: "code-knn",
    kind: "Coding",
    question: "Implement a k-nearest-neighbours classifier in NumPy without loops over the points for the distances. On a tie, return the smallest label.",
    code: py`def knn_predict(X_train, y_train, X, k=3):
    ...`,
    tests: py`X_train = np.array([[0, 0], [0, 1], [5, 5], [5, 6]])
y_train = np.array([0, 0, 1, 1])
assert knn_predict(X_train, y_train, [[0, 0.4], [5, 5.4]], k=2).tolist() == [0, 1]
assert knn_predict(X_train, y_train, [[2, 2]], k=4).tolist() == [0]
assert knn_predict(X_train, y_train, [[5, 5]], k=1).tolist() == [1]`,
    answer: "Get all distances with **broadcasting**, take the k smallest, then vote.",
    solution: py`import numpy as np

def knn_predict(X_train, y_train, X, k=3):
    X_train = np.asarray(X_train, dtype=float)
    X = np.asarray(X, dtype=float)
    y_train = np.asarray(y_train)
    distances = ((X[:, None] - X_train[None]) ** 2).sum(axis=-1)
    nearest = np.argsort(distances, axis=1, kind="stable")[:, :k]
    return np.array([np.bincount(row).argmax() for row in y_train[nearest]])`,
    points: ["No square root is needed, because it doesn't change the order.", "The shape (m, n, d) uses a lot of memory. For big data use $\\|a\\|^2-2ab+\\|b\\|^2$ or work in blocks.", "`argpartition` finds the k smallest without a full sort."],
  },
  {
    name: "code-chunk-text",
    kind: "Coding",
    question: "Split a list of tokens into chunks of at most `size`, where neighbours share `overlap` tokens. Don't add a last chunk that only repeats the overlap.",
    code: py`def chunk(tokens, size, overlap=0):
    ...`,
    tests: py`assert chunk([1, 2, 3, 4, 5], 3, 1) == [[1, 2, 3], [3, 4, 5]]
assert chunk([1, 2, 3, 4, 5, 6], 3, 1) == [[1, 2, 3], [3, 4, 5], [5, 6]]
assert chunk([1, 2], 5, 2) == [[1, 2]]
assert chunk([], 3) == []
try:
    chunk([1, 2, 3], 2, 2)
    raise AssertionError("overlap must be smaller than size")
except ValueError:
    pass`,
    answer: "Step forward by `size - overlap`, and **stop once a chunk reaches the end**.",
    solution: py`def chunk(tokens, size, overlap=0):
    if not 0 <= overlap < size:
        raise ValueError("overlap must be at least 0 and smaller than size")
    step = size - overlap
    last = max(len(tokens) - overlap, 1) if tokens else 0
    return [tokens[start:start + size] for start in range(0, last, step)]`,
    points: ["With an overlap equal to the size, the step is 0 and a simple loop never ends.", "In a real system, split at headings and paragraphs first. Use this for parts that are still too long."],
  },
  {
    name: "code-rrf",
    kind: "Coding",
    question: "Merge several ranked lists of document ids with reciprocal rank fusion. Return ids, best first. Break ties by id.",
    code: py`def rrf(rankings, k=60):
    ...`,
    tests: py`assert rrf([["a", "b", "c"], ["b", "c", "d"]]) == ["b", "c", "a", "d"]
assert rrf([["x", "y"]]) == ["x", "y"]
assert rrf([["b"], ["a"]]) == ["a", "b"]
assert rrf([]) == []`,
    answer: "Add $1/(k+\\text{rank})$ for each list, then sort.",
    solution: py`from collections import defaultdict

def rrf(rankings, k=60):
    scores = defaultdict(float)
    for ranking in rankings:
        for rank, doc in enumerate(ranking, start=1):
            scores[doc] += 1 / (k + rank)
    return sorted(scores, key=lambda doc: (-scores[doc], doc))`,
    points: ["Ranks start at 1.", "The key `(-score, id)` sorts scores down and ids up in one go."],
  },
  {
    name: "code-adam",
    kind: "Coding",
    question: "Implement one Adam step in NumPy. `state` is a dict that starts empty and is updated in place. Return the new weights.",
    code: py`def adam_step(w, grad, state, lr=1e-3, b1=0.9, b2=0.999, eps=1e-8):
    ...`,
    tests: py`state = {}
w = adam_step(np.array([1.0, -1.0]), np.array([10.0, -0.01]), state, lr=0.1)
assert np.allclose(w, [0.9, -0.9], atol=1e-6)
w, state = np.array([5.0]), {}
for _ in range(500):
    w = adam_step(w, 2 * w, state, lr=0.1)
assert abs(w[0]) < 1e-2
assert state["t"] == 500`,
    answer: "Two running averages, **bias correction**, then a scaled step.",
    formula: [tex`\hat m=\frac{m}{1-\beta_1^t},\quad \hat v=\frac{v}{1-\beta_2^t},\quad w\leftarrow w-\eta\frac{\hat m}{\sqrt{\hat v}+\epsilon}`],
    solution: py`import numpy as np

def adam_step(w, grad, state, lr=1e-3, b1=0.9, b2=0.999, eps=1e-8):
    state["t"] = t = state.get("t", 0) + 1
    state["m"] = b1 * state.get("m", 0.0) + (1 - b1) * grad
    state["v"] = b2 * state.get("v", 0.0) + (1 - b2) * grad ** 2
    m_hat = state["m"] / (1 - b1 ** t)
    v_hat = state["v"] / (1 - b2 ** t)
    return w - lr * m_hat / (np.sqrt(v_hat) + eps)`,
    points: ["The first step has size `lr` for every weight, whatever the gradient's size. The first test shows it.", "$t$ starts at 1. With 0 you divide by zero."],
  },
  {
    name: "code-pca",
    kind: "Coding",
    question: "Implement PCA with the SVD. Return the projected data and the share of variance each component explains.",
    code: py`def pca(X, n_components):
    ...`,
    tests: py`rng = np.random.default_rng(0)
t = rng.normal(size=200)
X = np.c_[t, 2 * t, rng.normal(scale=0.01, size=200)] + 100
Z, ratio = pca(X, 2)
assert Z.shape == (200, 2) and ratio.shape == (2,)
assert ratio[0] > 0.999
assert np.allclose(Z.mean(axis=0), 0)
assert np.isclose(Z[:, 0].var(), X.var(axis=0).sum(), rtol=1e-3)`,
    answer: "**Centre the data**, take the SVD, project on the first right singular vectors.",
    formula: [tex`X_c=U\Sigma V^\top,\quad Z=X_cV_k,\quad \lambda_i=\frac{\sigma_i^2}{n-1}`],
    solution: py`import numpy as np

def pca(X, n_components):
    X = np.asarray(X, dtype=float)
    centred = X - X.mean(axis=0)
    _, singular, components = np.linalg.svd(centred, full_matrices=False)
    variance = singular ** 2
    projected = centred @ components[:n_components].T
    return projected, variance[:n_components] / variance.sum()`,
    points: ["Without centring, the first component points at the mean. The test adds 100 to catch this.", "The sign of each component is arbitrary.", "For new data, reuse the training mean and components."],
  },
  {
    name: "code-top-p",
    kind: "Coding",
    question: "Implement the top-p (nucleus) filter. Keep the smallest set of most likely tokens whose total reaches `p`, and return probabilities that sum to 1.",
    code: py`def top_p_filter(logits, p):
    ...`,
    tests: py`logits = np.log([0.5, 0.3, 0.15, 0.05])
assert np.allclose(top_p_filter(logits, 0.7), [0.625, 0.375, 0, 0])
assert np.allclose(top_p_filter(logits, 0.1), [1, 0, 0, 0])
assert np.allclose(top_p_filter(logits, 1.0), [0.5, 0.3, 0.15, 0.05])
assert np.allclose(top_p_filter(logits[::-1], 0.7), [0, 0, 0.375, 0.625])`,
    answer: "Sort, add up, and keep a token if the total **before** it is still below p.",
    solution: py`import numpy as np

def top_p_filter(logits, p):
    logits = np.asarray(logits, dtype=float)
    probs = np.exp(logits - logits.max())
    probs /= probs.sum()
    order = np.argsort(-probs)
    before = np.cumsum(probs[order]) - probs[order]
    keep = order[before < p]
    out = np.zeros_like(probs)
    out[keep] = probs[keep]
    return out / out.sum()`,
    points: ["The top token always stays, because the total before it is 0.", "Write the results back through `order`, or they end up in the wrong places. The last test checks this."],
  },
  {
    name: "code-lora-linear",
    kind: "Coding",
    question: "Write a PyTorch LoRA layer that wraps an `nn.Linear`. The base stays frozen, and the output is unchanged before training.",
    code: py`class LoRALinear(nn.Module):
    def __init__(self, base, rank=8, alpha=16): ...
    def forward(self, x): ...`,
    tests: py`torch.manual_seed(0)
base = nn.Linear(16, 32)
layer = LoRALinear(base, rank=4)
x = torch.randn(5, 16)
assert torch.equal(layer(x), base(x))
trainable = sum(p.numel() for p in layer.parameters() if p.requires_grad)
assert trainable == 4 * (16 + 32)
layer(x).sum().backward()
assert base.weight.grad is None
assert layer.B.grad.abs().sum() > 0`,
    answer: "Add $\\frac{\\alpha}{r}BAx$ to the frozen output, with **B starting at zero**.",
    solution: py`import torch
from torch import nn

class LoRALinear(nn.Module):
    def __init__(self, base, rank=8, alpha=16):
        super().__init__()
        self.base = base.requires_grad_(False)
        self.A = nn.Parameter(torch.randn(rank, base.in_features) / rank)
        self.B = nn.Parameter(torch.zeros(base.out_features, rank))
        self.scale = alpha / rank

    def forward(self, x):
        return self.base(x) + (x @ self.A.T @ self.B.T) * self.scale`,
    points: ["If A and B were both zero, neither would get a gradient, and nothing would train.", "`x @ A.T @ B.T` never builds the full matrix.", "For serving, merge: $W+\\frac{\\alpha}{r}BA$."],
  },
];
