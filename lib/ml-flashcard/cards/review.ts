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
];
