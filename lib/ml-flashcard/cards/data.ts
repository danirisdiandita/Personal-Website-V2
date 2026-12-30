import { py, tex, type CardText } from "../card.ts";

export const data: readonly CardText[] = [
  {
    name: "scaler-before-split",
    kind: "Multiple choice",
    question: "You call `StandardScaler().fit_transform(X)` and then `train_test_split`. What is the main problem?",
    options: ["The scaler removes class balance", "Tree models fail on scaled inputs", "Test-set statistics leak into training", "The labels need scaling too"],
    correct: 2,
    answer: "**Leakage.** The mean and variance were computed using test rows, so the test score is no longer honest.",
    points: ["Split first. Fit on train only. Transform both.", "A `Pipeline` does this for you inside every cross-validation fold."],
    solution: py`from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=42)
model = make_pipeline(StandardScaler(), LogisticRegression())
print(cross_val_score(model, X_train, y_train, cv=5).mean())
print(model.fit(X_train, y_train).score(X_test, y_test))`,
  },
  {
    name: "time-series-validation",
    kind: "Multiple choice",
    question: "You are forecasting daily demand. Which validation scheme fits best?",
    options: ["Expanding window: train on the past, validate on the next period", "Shuffled 5-fold cross-validation", "Stratified 5-fold on demand buckets", "Leave-one-out over all days"],
    correct: 0,
    answer: "**Expanding window.** Shuffled schemes train on days after the ones they are judged on, which production can never do.",
    points: ["`TimeSeriesSplit` in scikit-learn does this. A sliding window drops very old data.", "Leave a gap between train and validation if features use lags or the label arrives late."],
  },
  {
    name: "leakage-types",
    kind: "Concept",
    question: "Name four kinds of data leakage.",
    answer: "Target, preprocessing, group and time leakage.",
    points: [
      "**Target:** a feature is a result of the label, such as `cancellation_date` for churn.",
      "**Preprocessing:** a scaler, imputer, encoder or feature selector was fitted on all rows.",
      "**Group:** the same customer, patient or video is in both train and test.",
      "**Time:** training uses data from after the prediction moment.",
      "The question that catches most of them is: would I have this exact value at prediction time?",
    ],
  },
  {
    name: "group-kfold",
    kind: "Concept",
    question: "You have 50 X-rays from each of 200 patients. How should you split them, and why?",
    answer: "**By patient**, with `GroupKFold`. A random split puts the same patient on both sides, so the model can recognise the person and not the disease.",
    points: ["Use `StratifiedGroupKFold` when classes are also imbalanced.", "The same applies to frames from one video, or many rows per customer."],
  },
  {
    name: "class-imbalance",
    kind: "Concept",
    question: "How do you handle a dataset with 1% positives?",
    answer: "**Fix the metric first**, then the training, then the threshold.",
    points: [
      "Metric: PR-AUC, or recall at a fixed precision.",
      "Split: stratify it.",
      "Training: class weights or focal loss first. Resample only the training folds.",
      "Threshold: tune it on validation data for the business cost.",
      "Class weights and resampling distort the probabilities, so recalibrate if you use them.",
    ],
    formula: [tex`w_c = \frac{n}{K\, n_c}`],
    trap: "Never oversample before splitting. Copies of one row land in both train and test.",
  },
  {
    name: "missing-values",
    kind: "Concept",
    question: "How do you decide what to do with missing values?",
    answer: "Ask **why** they are missing. Then impute inside the pipeline and keep a missing flag.",
    points: [
      "**MCAR:** missing at random. Dropping rows is unbiased but wasteful.",
      "**MAR:** depends on other columns you have. Impute from them.",
      "**MNAR:** depends on the hidden value itself, such as high earners hiding income. The missing flag is a signal.",
      "Median is safer than mean for skewed data. LightGBM and XGBoost handle missing values natively.",
    ],
  },
  {
    name: "categorical-encoding",
    kind: "Concept",
    question: "How would you encode a categorical column with 5 values, and one with 50,000?",
    answer: "**One-hot** for 5. **Target encoding, hashing or embeddings** for 50,000.",
    points: [
      "Target encoding leaks the label unless you compute it out-of-fold and smooth it.",
      "Use `OneHotEncoder(handle_unknown=\"ignore\")`, not `pd.get_dummies`. It remembers the training categories, so serving gets the same columns.",
    ],
    formula: [tex`\text{enc}(c)=\frac{n_c\,\bar y_c + m\,\bar y}{n_c+m}`],
  },
  {
    name: "nested-cv",
    kind: "Concept",
    question: "You tune hyperparameters with cross-validation and report the best fold average. Why is that number too optimistic?",
    answer: "You picked the **maximum of many noisy scores**, so part of it is luck. Report a test set you used once, or nested cross-validation.",
    points: ["Inner loop: choose the hyperparameters.", "Outer loop: estimate the performance of the whole procedure."],
  },
  {
    name: "train-val-test-roles",
    kind: "Concept",
    question: "What is each of the train, validation and test sets for?",
    answer: "**Train** fits the weights. **Validation** makes choices. **Test** gives one honest final number.",
    points: ["Early stopping, threshold tuning and model choice all use validation.", "If you change anything after looking at the test score, it has become a validation set."],
  },
  {
    name: "feature-scaling-who-needs-it",
    kind: "Concept",
    question: "Which models need feature scaling, and which don't?",
    answer: "Anything using **distances, gradients or penalties** needs it. **Trees** don't.",
    points: [
      "Need it: kNN, k-means, SVM, PCA, regularised linear models, neural nets.",
      "Don't: decision trees, random forests, gradient boosting. A split depends only on order.",
      "With L1 or L2, unscaled features are penalised unequally.",
    ],
    formula: [tex`z=\frac{x-\mu}{\sigma}`],
  },
  {
    name: "covariate-shift",
    kind: "Multiple choice",
    question: "In production, $P(X)$ has shifted but $P(y \\mid X)$ is unchanged. What is this called?",
    options: ["Covariate shift", "Concept drift", "Label leakage", "Mode collapse"],
    correct: 0,
    answer: "**Covariate shift.** Concept drift is when $P(y \\mid X)$ itself changes.",
    points: [
      "Covariate shift: your users got younger, but each age behaves as before.",
      "Concept drift: fraudsters changed tactics, so the same features now mean something else.",
      "Label (prior) shift: $P(y)$ changes while $P(X \\mid y)$ stays.",
      "You can detect covariate shift without labels. Concept drift needs labels.",
    ],
    formula: [tex`P(X,y)=P(y\mid X)\,P(X)`],
  },
  {
    name: "drift-detection",
    kind: "Concept",
    question: "How do you detect feature drift, and what are the usual PSI thresholds?",
    answer: "Compare the live distribution with the training one. PSI **below 0.1** is stable, **0.1 to 0.25** is moderate, **above 0.25** is large.",
    formula: [tex`\text{PSI}=\sum_b (a_b-e_b)\,\ln\frac{a_b}{e_b}`],
    points: [
      "$e_b$ is the expected share in bin $b$ (training). $a_b$ is the actual share (live).",
      "A KS test also works, but with lots of data it flags tiny, harmless changes.",
      "For images and text, compare embeddings or the score distribution.",
    ],
    trap: "These thresholds are a rule of thumb, not a law. Drift also doesn't always hurt the metric.",
  },
];
