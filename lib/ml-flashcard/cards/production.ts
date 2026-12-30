import { py, tex, type CardText } from "../card.ts";

export const production: readonly CardText[] = [
  {
    name: "sagemaker-serverless",
    kind: "Multiple choice",
    question: "An AWS endpoint gets short, unpredictable bursts with long idle gaps. Payloads are small and cold starts are fine. Which SageMaker option fits best?",
    options: ["Real-time endpoint on a dedicated GPU", "Serverless Inference", "Batch Transform", "Multi-model endpoint with a fixed fleet"],
    correct: 1,
    answer: "**Serverless Inference.** It scales to zero and you pay only for use.",
    points: ["It has no GPU support, and memory is limited."],
  },
  {
    name: "sagemaker-options",
    kind: "Concept",
    question: "Match each to a use case: real-time, serverless, asynchronous and batch transform.",
    answer: "Choose by **latency, payload size and traffic shape**.",
    points: [
      "**Real-time:** steady traffic, low latency, GPUs.",
      "**Serverless:** bursts and idle gaps, small payloads, cold starts are fine.",
      "**Asynchronous:** large payloads or slow jobs, queued, results go to S3. It can scale to zero.",
      "**Batch transform:** score a whole dataset offline. No endpoint.",
      "**Multi-model endpoint:** many similar models that share instances.",
    ],
  },
  {
    name: "training-serving-skew",
    kind: "Concept",
    question: "What is training-serving skew, and how do you find and prevent it?",
    answer: "The **same input gives different features** in training and in production.",
    points: ["Find it: log production inputs, replay them through the offline pipeline and compare feature by feature.", "Prevent it: one shared feature code path, saved together with the model.", "A feature store with point-in-time joins also stops future values leaking into training."],
  },
  {
    name: "release-strategies",
    kind: "Concept",
    question: "Compare shadow, canary, blue-green and A/B releases.",
    answer: "They differ in **who sees the new model** and what you learn.",
    points: [
      "**Shadow:** it gets real traffic but its answers are discarded. No user risk.",
      "**Canary:** a small share of users first, then more if the metrics hold.",
      "**Blue-green:** two full environments and an instant switch, so rollback is instant.",
      "**A/B test:** a random split to measure business impact with statistics.",
    ],
  },
  {
    name: "monitoring-what",
    kind: "Concept",
    question: "What do you monitor for a model in production?",
    answer: "Four layers: **service, data, predictions and outcomes**.",
    points: [
      "Service: p50/p95/p99 latency, error rate, throughput, GPU use, cost.",
      "Data: missing values, ranges, new categories, drift.",
      "Predictions: score distribution and positive rate. These show trouble before labels arrive.",
      "Outcomes: the real metric by segment once labels arrive, plus the business metric.",
      "Every alert needs an owner and an action, such as rollback.",
    ],
  },
  {
    name: "quantisation",
    kind: "Concept",
    question: "What is INT8 quantisation? Compare post-training quantisation with quantisation-aware training.",
    answer: "It stores numbers in **8 bits, not 32**, so the model is 4 times smaller and usually faster.",
    formula: [tex`q=\text{round}\!\left(\frac{x}{s}\right)+z,\qquad \hat x=s\,(q-z),\qquad s=\frac{x_{\max}-x_{\min}}{255}`],
    points: ["**Post-training:** quick. Static versions need a small calibration set.", "**Quantisation-aware:** simulates rounding during training. More work, better accuracy.", "Per-channel scales for weights lose less accuracy.", "Always compare accuracy after, by class."],
  },
  {
    name: "distillation",
    kind: "Concept",
    question: "How does knowledge distillation work? Why use a temperature?",
    answer: "A small **student** learns to copy a large teacher's **soft probabilities**. The temperature softens them, so the student sees which wrong answers are nearly right.",
    formula: [tex`L=\alpha\,CE(y,p_s)+(1-\alpha)\,T^2\,KL\big(p_t^{(T)}\,\|\,p_s^{(T)}\big)`],
    points: ["$T^2$ keeps the soft loss's gradients at the same scale as $T$ changes."],
  },
  {
    name: "dynamic-batching",
    kind: "Concept",
    question: "What is dynamic batching? What does it trade?",
    answer: "The server waits a few milliseconds to **group requests** into one GPU call. Throughput goes up, but each request may wait longer.",
    points: ["Set a maximum batch size and a maximum wait, such as 32 requests or 10 ms.", "At low traffic it only adds delay.", "LLM servers use continuous batching: requests join and leave at every token step."],
  },
  {
    name: "littles-law",
    kind: "Calculation",
    question: "A service receives 50 requests per second and each takes 200 ms. How many are in progress on average? If one replica handles 4 at once, how many replicas do you need at 70% load?",
    answer: "**10** in progress, and **4 replicas**.",
    formula: [tex`L=\lambda W`],
    steps: [
      [tex`50\times0.2=10`, "Little's law."],
      [tex`\lceil10/(4\times0.7)\rceil=\lceil3.57\rceil=4`, "Leave room for bursts. Queues grow fast near 100% load."],
    ],
  },
  {
    name: "p95-latency",
    kind: "Concept",
    question: "Why report p95 or p99 latency and not the average?",
    answer: "The average **hides the slow requests**. p95 is the time that 95% of requests beat, so 1 in 20 is slower.",
    points: ["A page that makes 10 calls hits at least one p95-slow call 40% of the time.", "You can't average p95 values from several servers. Merge the histograms."],
    formula: [tex`1-0.95^{10}=0.40`],
  },
  {
    name: "async-blocking",
    kind: "Concept",
    question: "Why is it wrong to call `model(x)` directly inside a FastAPI `async def` route?",
    answer: "It **blocks the event loop**. Every other request, health checks included, waits until inference ends.",
    points: ["A plain `def` route runs in a thread pool.", "Or use `run_in_threadpool`, or a separate model server with batching.", "`await` helps only when the work is waiting on I/O, not computing."],
    solution: py`import torch
from fastapi import FastAPI

app = FastAPI()

@app.post("/predict")
def predict(values: list[float]):
    with torch.inference_mode():
        return {"score": model(torch.tensor([values])).item()}`,
  },
  {
    name: "model-registry-versioning",
    kind: "Concept",
    question: "What must you version to reproduce a trained model?",
    answer: "**Code, data, configuration, environment and the model file.**",
    points: ["Git commit, dataset version or hash, hyperparameters and seed, a container image or lock file, and metrics.", "MLflow, DVC or a SageMaker model registry can hold these.", "Save the preprocessing with the model as one artefact."],
  },
  {
    name: "ab-test-basics",
    kind: "Concept",
    question: "Your new model has a better offline AUC, but the A/B test shows no gain. Why might that be?",
    answer: "The offline metric **isn't the business metric**, or the test couldn't detect the difference.",
    points: ["Too few users, or stopped too early.", "The ranking improved where no decision changes.", "Offline data came from the old model's choices, so it is biased.", "The new model is slower, and the delay cancelled the gain.", "Skew between the offline and live features."],
  },
  {
    name: "retraining-trigger",
    kind: "Concept",
    question: "When should you retrain a model? Is a schedule enough?",
    answer: "Retrain on a **schedule or a trigger**, but release only if the new model **beats the current one** on recent data.",
    points: ["Triggers: metric below a limit, strong drift, enough new labels.", "Drift may be a broken upstream feed. Retraining on it makes things worse.", "Watch for feedback loops, where the model's own decisions shape its next training data."],
  },
  {
    name: "pickle-security",
    kind: "Concept",
    question: "Why is loading an untrusted `.pt` or `.pkl` file dangerous? What is the safe way?",
    answer: "Unpickling can **run any code** in the file. Load only trusted files, with `weights_only=True`, or use safetensors.",
    solution: py`model = MyModel()
state = torch.load("model.pt", map_location="cpu", weights_only=True)
model.load_state_dict(state)
model.eval()`,
    points: ["Never let a caller choose the path.", "Joblib files have the same risk."],
  },
  {
    name: "sagemaker-async",
    kind: "Multiple choice",
    question: "Each request is a 400 MB video that takes 8 minutes to process. Requests arrive all day. Which SageMaker option fits?",
    options: ["Real-time endpoint", "Serverless inference", "Batch transform", "Asynchronous inference"],
    correct: 3,
    answer: "**Asynchronous inference.** It queues large, slow requests and writes results to S3.",
    points: ["Real-time and serverless requests have small payload limits and time out after about a minute.", "Batch transform is for a fixed dataset, not for a stream of requests.", "It can scale to zero when the queue is empty.", "Limits change, so check the current AWS documentation."],
  },
  {
    name: "onnx-why",
    kind: "Multiple choice",
    question: "What is the main reason to export a PyTorch model to ONNX?",
    options: ["To improve its accuracy", "To run it in optimised runtimes without PyTorch", "To encrypt the weights", "To continue training faster"],
    correct: 1,
    answer: "**Portability and speed.** ONNX Runtime or TensorRT can run it without your Python code.",
    points: ["After export, compare the outputs on real inputs within a small tolerance.", "Mark batch size and sequence length as dynamic axes, or they get fixed.", "Data-dependent `if` statements and custom operations are the usual problems."],
  },
  {
    name: "idempotent-pipeline",
    kind: "Multiple choice",
    question: "A daily feature job fails halfway and is run again. Which design is safest?",
    options: ["Append rows on every run", "Skip the day if any row exists", "Overwrite that day's partition in one atomic step", "Delete the table and start again"],
    correct: 2,
    answer: "**Overwrite the partition atomically.** Running it twice gives the same result as once.",
    points: ["Appending creates duplicates.", "Skipping keeps the half-finished data.", "Pass the date as a parameter. Don't use “now” inside the job, so you can rerun old days."],
  },
  {
    name: "availability-calc",
    kind: "Calculation",
    question: "Your API promises 99.9% availability. How much downtime is that in a 30-day month? What if it depends on two such services?",
    answer: "**43 minutes** a month. With two required dependencies, about **130 minutes**.",
    steps: [
      [tex`30\cdot 24\cdot 60\cdot 0.001=43.2\text{ min}`, "One service."],
      [tex`0.999^3=0.997`, "Your API and both dependencies must all work."],
      [tex`43{,}200\cdot(1-0.999^3)=129.5\text{ min}`, "If failures are independent."],
    ],
    points: ["Timeouts, retries, and a fallback such as a simpler model or a cached answer break the chain."],
  },
  {
    name: "gpu-cost",
    kind: "Calculation",
    question: "A GPU costs 1.20 dollars per hour and serves 20 requests per second. What do 1,000 requests cost at full load, and at 10% load?",
    answer: "About **1.7 cents** at full load, and **17 cents** at 10% load.",
    steps: [
      [tex`20\cdot 3600=72{,}000\text{ requests per hour}`, "Full load."],
      [tex`\frac{1.20}{72{,}000}\cdot 1000=0.0167`, "Dollars per 1,000 requests."],
      [tex`0.0167/0.1=0.167`, "You pay for the idle time too."],
    ],
    points: ["Low use is often the biggest cost. Batch requests, scale down, or share the GPU between models."],
  },
  {
    name: "feature-store",
    kind: "Concept",
    question: "What does a feature store do? When don't you need one?",
    answer: "It keeps **one definition per feature** and serves it both for training and for live predictions.",
    points: ["Offline store: full history for training, with point-in-time joins.", "Online store: latest values in milliseconds, often Redis or DynamoDB.", "It prevents training-serving skew and lets teams reuse features.", "Skip it for one model or for batch predictions only. A shared, tested function is enough."],
  },
  {
    name: "ml-docker-image",
    kind: "Concept",
    question: "What makes a good Docker image for model serving?",
    answer: "**Small, pinned and unprivileged**, with the model version made explicit.",
    points: ["Pin every package version, and match CUDA to the driver on the host.", "Use a slim base and a multi-stage build. Leave out training packages.", "Copy the requirements before the code, so the package layer stays cached.", "Run as a non-root user, and never put secrets in the image.", "Add a readiness check that passes only after the model is loaded and warmed up."],
  },
  {
    name: "ml-cicd",
    kind: "Concept",
    question: "What does CI/CD for machine learning test that normal software CI doesn't?",
    answer: "It also tests the **data and the model**, not only the code.",
    points: ["Code: unit tests for features, and a tiny end-to-end training run.", "Data: schema, ranges, missing values, class balance.", "Model: beats the current one on a fixed test set and on important groups.", "Behaviour: known cases that must never break, and latency and memory limits.", "Then release in stages, with an automatic rollback."],
  },
];
