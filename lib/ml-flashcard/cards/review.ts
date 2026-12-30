import { py, type CardText } from "../card.ts";

export const review: readonly CardText[] = [
  {
    name: "review-method",
    kind: "Concept",
    question: "In a code review question, how do you structure each finding, and in what order do you list them?",
    answer: "For each one, give the **line, the problem, why it matters and the fix**. Put the most serious first.",
    points: [
      "Order: security and leakage, wrong results, crashes and memory, speed, then style.",
      "ML checklist: leakage, split, metric, seeds, preprocessing at serving time.",
      "PyTorch checklist: `zero_grad`, logits, `.item()`, `eval()`, `no_grad`, device, denominators.",
      "API checklist: secrets, input checks, load once, blocking calls, error codes, logging.",
    ],
  },
  {
    name: "review-churn-script",
    kind: "Code review",
    question: "The target is `churned` (8% positive). Find seven problems.",
    code: py`df = pd.read_csv("customers.csv")
df = df.fillna(df.mean(numeric_only=True))
df["cancelled"] = df["cancellation_date"].notna().astype(int)
y = df["churned"]
X = pd.get_dummies(df.drop(columns=["churned", "cancellation_date"]))

scaler = StandardScaler()
X = scaler.fit_transform(X)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)

best, best_acc = None, 0
for depth in [3, 5, 10, 20, None]:
    model = RandomForestClassifier(max_depth=depth)
    model.fit(X_train, y_train)
    acc = model.score(X_test, y_test)
    if acc > best_acc:
        best, best_acc = model, acc

print("Final accuracy:", best_acc)
joblib.dump(best, "model.pkl")`,
    answer: "The worst is **line 3**: `cancelled` is the label in disguise.",
    points: [
      "**Line 3, target leakage.** Remove the column.",
      "**Lines 2 and 8, preprocessing leakage.** Mean and scaler are fitted on all rows. Fit on train, in a Pipeline.",
      "**Lines 12 to 17, tuning on the test set.** Use cross-validation, then test once.",
      "**Line 15, wrong metric.** “No churn” always scores 92%. Use PR-AUC.",
      "**Line 9, split.** Add `stratify=y`, and consider splitting by time or customer.",
      "**Lines 9 and 13, no `random_state`.** Not reproducible.",
      "**Lines 5 and 20, incomplete artefact.** Scaler, fill values and column order aren't saved. Save the whole Pipeline.",
    ],
  },
  {
    name: "review-training-loop",
    kind: "Code review",
    question: "Training is unstable, GPU memory grows until it runs out, and validation scores change between identical runs. `model` returns raw logits. Find the causes.",
    code: py`def train(model, train_loader, val_loader, epochs, device):
    model.to(device)
    opt = torch.optim.AdamW(model.parameters(), lr=3e-4)
    loss_fn = nn.CrossEntropyLoss()

    for epoch in range(epochs):
        model.train()
        total = 0
        for x, y in train_loader:
            x, y = x.to(device), y.to(device)
            probs = torch.softmax(model(x), dim=1)
            loss = loss_fn(probs, y)
            loss.backward()
            opt.step()
            total += loss

        correct = 0
        for x, y in val_loader:
            x, y = x.to(device), y.to(device)
            correct += (model(x).argmax(1) == y).sum().item()
        acc = correct / len(val_loader)
        print(epoch, total / len(train_loader), acc)

    torch.save(model.state_dict(), "last.pt")`,
    answer: "Unstable: **no `zero_grad`**. Memory: **`total += loss`**. Changing scores: **no `eval()`**.",
    points: [
      "**Lines 13 and 14:** no `opt.zero_grad()`, so gradients add up across batches.",
      "**Lines 11 and 12:** double softmax. Pass the logits to the loss.",
      "**Line 15:** keeps every batch's graph. Use `loss.item()`.",
      "**Line 17:** no `model.eval()`. Dropout stays random, and validation data updates BatchNorm.",
      "**Line 18:** no `torch.no_grad()`. It builds graphs it never uses.",
      "**Line 21:** `len(val_loader)` counts batches. Use `len(val_loader.dataset)`.",
      "**Line 24:** saves only the last epoch. Keep the best one.",
    ],
  },
  {
    name: "review-inference-api",
    kind: "Code review",
    question: "This is about to go live. The model was trained on RGB images scaled to 0–1. Review correctness, speed and security.",
    code: py`app = FastAPI()
API_KEY = "sk-live-EXAMPLE"

@app.post("/predict")
async def predict(file: UploadFile, model_path: str = "model.pt"):
    try:
        model = torch.load(model_path, weights_only=False)
        data = await file.read()
        img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
        img = cv2.resize(img, (224, 224))
        x = torch.tensor(img).permute(2, 0, 1).unsqueeze(0).float()
        out = model(x)
        return {"label": int(out.argmax()), "score": float(out.max())}
    except Exception:
        return {"label": -1, "score": 0}`,
    answer: "The worst is **remote code execution**: the caller picks a file that gets unpickled.",
    points: [
      "**Lines 5 and 7:** fix the path on the server, and load a state dict with `weights_only=True`.",
      "**Line 7:** loads the model on every request. Load it once at startup.",
      "**Lines 9 to 11:** BGR in 0 to 255. Convert to RGB and divide by 255.",
      "**Line 12:** no `eval()` or `inference_mode()`.",
      "**Lines 5 to 12:** heavy work in `async def` blocks the event loop.",
      "**Lines 14 and 15:** errors look like success. Return 400 or 500, and log them. Check file size and type.",
      "**Line 2:** a hardcoded secret, and it is never checked, so there is no authentication.",
      "**Line 13:** the score is a raw logit. Apply softmax.",
    ],
  },
  {
    name: "review-smote",
    kind: "Code review",
    question: "This gets 0.98 F1 in cross-validation and 0.41 in production. Why?",
    code: py`X_res, y_res = SMOTE().fit_resample(X, y)
scores = cross_val_score(model, X_res, y_res, cv=5, scoring="f1")
print(scores.mean())`,
    answer: "It **oversamples before splitting**. Synthetic copies of validation rows are in the training folds.",
    points: ["The validation folds are also balanced, which production isn't.", "Put SMOTE inside an `imblearn` Pipeline, so it runs on the training folds only.", "Often class weights and a tuned threshold do as well."],
    solution: py`from imblearn.pipeline import make_pipeline

pipeline = make_pipeline(SMOTE(random_state=0), model)
scores = cross_val_score(pipeline, X, y, cv=5, scoring="average_precision")`,
  },
  {
    name: "review-softmax-numerics",
    kind: "Code review",
    question: "This softmax returns NaN for some inputs and wrong values for batches. Find both bugs.",
    code: py`def softmax(x):
    e = np.exp(x)
    return e / e.sum()`,
    answer: "`exp` **overflows** for large inputs, and `sum()` adds up the **whole batch**.",
    points: ["`np.exp(1000)` is infinity, and infinity divided by infinity is NaN.", "Subtracting the maximum doesn't change the result, because the factor cancels.", "Sum over the last axis with `keepdims=True`."],
    solution: py`import numpy as np

def softmax(x):
    x = np.asarray(x, dtype=float)
    e = np.exp(x - x.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)`,
  },
  {
    name: "review-target-encoding",
    kind: "Code review",
    question: "What is wrong with this feature?",
    code: py`df["city_rate"] = df.groupby("city")["label"].transform("mean")
train, test = train_test_split(df, test_size=0.2)`,
    answer: "**Target leakage.** Each row's own label, and the test labels, are inside its feature.",
    points: ["A city with one row gets its exact label.", "Split first. Compute the rates on train, out-of-fold, with smoothing.", "Map unseen cities to the overall mean.", "scikit-learn's `TargetEncoder` does the out-of-fold part in `fit_transform`."],
  },
  {
    name: "review-pandas-features",
    kind: "Code review",
    question: "This builds features to predict `y` for each day. What is wrong?",
    code: py`df["sales_avg_7d"] = df["sales"].rolling(7).mean()
df["y"] = df["sales"]
df = df.sort_values("date").dropna()
train, test = train_test_split(df, shuffle=True)`,
    answer: "The rolling mean **includes the day it predicts**, and the split mixes past and future.",
    points: ["**Line 1:** use `df[\"sales\"].shift(1).rolling(7).mean()`.", "**Line 3:** the sort comes after the rolling window, so the window may use the wrong days. Sort first.", "**Line 4:** split by date.", "With several shops, group by shop first, or one shop's sales leak into the next."],
  },
  {
    name: "review-accumulation",
    kind: "Code review",
    question: "Gradient accumulation over 4 steps. The loss is unstable compared with a real batch of the same size. Why?",
    code: py`for i, (x, y) in enumerate(loader):
    loss = loss_fn(model(x), y)
    loss.backward()
    if i % 4 == 0:
        opt.step()
        opt.zero_grad()`,
    answer: "The loss isn't **divided by 4**, so the gradient is a sum and not a mean.",
    points: ["`i % 4 == 0` is true at $i=0$, so the first update uses one batch. Use `(i + 1) % 4 == 0`.", "Leftover batches at the end of the epoch are never applied by themselves. They spill into the next epoch.", "BatchNorm still sees the small batches."],
  },
  {
    name: "review-rag-code",
    kind: "Code review",
    question: "Review this RAG endpoint.",
    code: py`@app.get("/ask")
def ask(q: str, user_id: str):
    docs = json.load(open("docs.json"))
    embs = [embed(d["text"]) for d in docs]
    scores = [np.dot(embed(q), e) for e in embs]
    best = docs[int(np.argmax(scores))]
    prompt = f"{best['text']}\n\nQuestion: {q}"
    return {"answer": llm(prompt)}`,
    answer: "It **embeds every document on every request**, and anyone can read any document.",
    points: [
      "**Line 4:** embed once, offline, and store the vectors in an index.",
      "**Line 5:** embeds the question once per document. The dot product also needs normalised vectors.",
      "**Line 6:** only one document, with no minimum score. Take the top k and allow “I don't know”.",
      "**Line 2:** `user_id` comes from the caller and is never used. Authenticate, then filter documents by access rights.",
      "**Line 7:** no instructions and no separation from untrusted text, so prompt injection is easy.",
      "**Line 8:** no sources, timeout, error handling or logging.",
    ],
  },
  {
    name: "review-validation-loop",
    kind: "Code review",
    question: "Validation accuracy is noisy, slow and slightly wrong. Find the problems.",
    code: py`def validate(model, loader):
    accs = []
    for x, y in loader:
        x, y = x.cuda(), y.cuda()
        out = torch.softmax(model(x), dim=0)
        pred = out.argmax(dim=1)
        accs.append((pred == y).float().mean())
    return sum(accs) / len(accs)`,
    answer: "The worst is **line 5**: softmax runs over the batch, so the predictions themselves are wrong.",
    points: ["**Line 5, wrong axis.** Use `dim=1`, or no softmax at all. Argmax doesn't need it.", "**Line 1, no `model.eval()`.** Dropout stays on and BatchNorm uses the batch.", "**Line 3, no `torch.inference_mode()`.** It builds graphs and wastes memory.", "**Line 8, mean of batch means.** A smaller last batch counts too much. Sum the correct ones and divide by the total.", "**Line 4, hard-coded `cuda`.** Pass a device."],
    solution: py`@torch.inference_mode()
def validate(model, loader, device):
    model.eval()
    correct = total = 0
    for x, y in loader:
        x, y = x.to(device), y.to(device)
        correct += (model(x).argmax(dim=1) == y).sum().item()
        total += y.numel()
    return correct / total`,
  },
  {
    name: "review-attention",
    kind: "Code review",
    question: "This causal attention trains, but the model cheats by seeing future tokens. Find the bugs.",
    code: py`def attention(q, k, v):
    n = q.shape[-2]
    scores = q @ k.transpose(-2, -1)
    weights = scores.softmax(dim=-2)
    mask = torch.tril(torch.ones(n, n))
    weights = weights * mask
    return weights @ v`,
    answer: "The leak is on **lines 4 to 6**: the mask comes after softmax, so future scores still affect the weights.",
    points: ["**Line 6, mask after softmax.** The weights no longer sum to 1, and future tokens change the denominator.", "**Line 4, wrong axis.** Use `dim=-1`, so each query's weights sum to 1.", "**Line 3, no scaling.** Divide by $\\sqrt{d_k}$, or the softmax saturates.", "**Line 5, device.** Create the mask on `q.device`."],
    solution: py`def attention(q, k, v):
    n, d = q.shape[-2:]
    scores = q @ k.transpose(-2, -1) / d ** 0.5
    mask = torch.ones(n, n, dtype=torch.bool, device=q.device).tril()
    scores = scores.masked_fill(~mask, float("-inf"))
    return scores.softmax(dim=-1) @ v`,
  },
  {
    name: "review-iou",
    kind: "Code review",
    question: "This IoU function sometimes returns nonsense. Find an input that breaks it.",
    code: py`def iou(a, b):
    w = min(a[2], b[2]) - max(a[0], b[0])
    h = min(a[3], b[3]) - max(a[1], b[1])
    inter = w * h
    area_a = (a[2] - a[0]) * (a[3] - a[1])
    area_b = (b[2] - b[0]) * (b[3] - b[1])
    return inter / (area_a + area_b)`,
    answer: "Boxes that are **apart in both directions** give two negative sides, and their product is positive.",
    points: ["**Lines 2 and 3, no clipping.** `[0,0,1,1]` and `[3,3,4,4]` give $(-2)(-2)=4$, so the function returns 2.0. The answer is 0. Use `max(0, …)`.", "**Line 7, wrong union.** Subtract `inter`. Two identical boxes score 0.5 here, not 1.", "**Line 7, division by zero** for two boxes without area."],
    solution: py`def iou(a, b):
    w = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    h = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = w * h
    area_a = (a[2] - a[0]) * (a[3] - a[1])
    area_b = (b[2] - b[0]) * (b[3] - b[1])
    union = area_a + area_b - inter
    return inter / union if union > 0 else 0.0`,
  },
  {
    name: "review-metric-calls",
    kind: "Code review",
    question: "The model is fine, but these reported numbers are wrong. Why?",
    code: py`pred = model.predict(X_test)
print("AUC", roc_auc_score(y_test, pred))
print("Precision", precision_score(pred, y_test))
print("Recall", recall_score(pred, y_test))
best_t = max(np.linspace(0, 1, 101), key=lambda t: f1_score(
    y_test, model.predict_proba(X_test)[:, 1] > t))
print("F1", f1_score(y_test, model.predict_proba(X_test)[:, 1] > best_t))`,
    answer: "AUC needs **scores, not labels**, and the arguments on lines 3 and 4 are **swapped**.",
    points: ["**Line 2.** Hard labels give a curve with one point. Pass `predict_proba(X_test)[:, 1]`.", "**Lines 3 and 4.** The order is `(y_true, y_pred)`. Swapping them exchanges precision and recall.", "**Lines 5 to 7, threshold chosen on the test set.** The F1 is too optimistic. Choose it on validation data."],
  },
  {
    name: "review-dataset",
    kind: "Code review",
    question: "Review this Dataset. Training is slow, and validation scores change on every run.",
    code: py`class Images(Dataset):
    def __init__(self, paths, labels):
        self.images = [cv2.imread(p) for p in paths]
        self.labels = labels

    def __len__(self):
        return len(self.images)

    def __getitem__(self, i):
        img = cv2.resize(self.images[i], (224, 224))
        if random.random() < 0.5:
            img = img[:, ::-1]
        return torch.tensor(img), torch.tensor([self.labels[i]])`,
    answer: "It loads **every image into memory**, and it **augments validation data** too.",
    points: ["**Line 3, memory.** Store the paths and read in `__getitem__`, so workers share the job.", "**Line 3, no check.** `imread` returns `None` for a bad file and doesn't raise an error.", "**Line 3, BGR.** Convert to RGB for a pretrained model.", "**Line 11, random flip always on.** Add a `train` flag.", "**Line 13, wrong format.** It returns uint8 in H, W, C. The model needs normalised floats in C, H, W.", "**Line 13, label shape.** `[label]` gives (N, 1). `CrossEntropyLoss` wants (N,)."],
    trap: "`img[:, ::-1]` has a negative stride, so `torch.tensor` or `from_numpy` can fail on it. Add `.copy()`.",
  },
  {
    name: "review-llm-call",
    kind: "Code review",
    question: "This extracts invoice data with an LLM. Review it for production.",
    code: py`def extract(text):
    prompt = "Return the invoice as a Python dict: " + text
    reply = client.generate(prompt)
    data = eval(reply)
    db.execute(f"INSERT INTO invoices VALUES ('{data['id']}', {data['total']})")
    return data`,
    answer: "**Line 4 is a security hole.** `eval` runs whatever the model writes, and the invoice text can control that.",
    points: ["**Line 4.** Ask for JSON, parse it with `json.loads`, and check it against a schema.", "**Line 5, SQL injection.** Use query parameters.", "**Line 2, prompt injection.** Mark the text as data, and never trust the output.", "**Line 3, no timeout, retry or error handling.** Retry with growing waits, and set a limit.", "**No checks on the values.** Test that the lines add up to the total. Send doubtful ones to a person.", "**No logging** of the model version, prompt version, cost or failures."],
  },
  {
    name: "review-scheduler",
    kind: "Code review",
    question: "The learning rate hardly changes over 10 epochs, and training is worse than expected. Find the bugs.",
    code: py`opt = torch.optim.SGD(model.parameters(), lr=0.1)
sched = torch.optim.lr_scheduler.OneCycleLR(
    opt, max_lr=0.1, total_steps=10 * len(loader))
for epoch in range(10):
    for x, y in loader:
        loss = loss_fn(model(x), y)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
    sched.step()`,
    answer: "**Line 10**: the schedule is planned per batch but only moves once per epoch.",
    points: ["**Line 10.** `total_steps` counts batches, so call `sched.step()` inside the inner loop. Here it stays in the warm-up at a very low rate.", "**Line 7, no `opt.zero_grad()`.** Gradients pile up over all batches. The clipping on line 8 hides the explosion.", "Order: `zero_grad`, `backward`, clip, `opt.step`, `sched.step`."],
    trap: "Some schedulers do step per epoch, such as `StepLR` in most examples. Match it to how you set it up.",
  },
  {
    name: "review-early-stopping",
    kind: "Code review",
    question: "This early stopping code returns a worse model than expected. Why?",
    code: py`best_loss, best_state, bad = float("inf"), None, 0
for epoch in range(100):
    train_epoch(model)
    loss = evaluate(model, test_loader)
    if loss < best_loss:
        best_loss = loss
        best_state = model.state_dict()
    else:
        bad += 1
    if bad >= 5:
        break
model.load_state_dict(best_state)`,
    answer: "**Line 7**: `state_dict()` returns references, so “best” keeps changing with the model.",
    points: ["**Line 7.** Use `copy.deepcopy(model.state_dict())` or save to disk. Otherwise line 12 loads the last weights, not the best.", "**Line 4, wrong data.** Stopping on the test set makes its score too optimistic. Use validation data.", "**Line 9, never reset.** Set `bad = 0` after an improvement. Otherwise it stops after 5 bad epochs in total."],
  },
];
