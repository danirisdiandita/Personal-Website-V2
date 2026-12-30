import { py, tex, type CardText } from "../card.ts";

export const pytorch: readonly CardText[] = [
  {
    name: "eval-mode-not-called",
    kind: "Multiple choice",
    question: "A model with BatchNorm and Dropout gives different outputs for the same image, depending on what else is in the batch. Most likely cause?",
    options: ["The optimizer state was not loaded", "`torch.no_grad()` was not used", "`model.eval()` was not called", "The final layer has no softmax"],
    correct: 2,
    answer: "**`model.eval()` was not called.** In train mode, BatchNorm uses batch statistics and Dropout is random.",
    trap: "`no_grad()` only stops gradient tracking. It doesn't change how layers behave. You need both.",
  },
  {
    name: "double-softmax",
    kind: "Multiple choice",
    question: "A model ends in `nn.Softmax(dim=1)` and is trained with `nn.CrossEntropyLoss()`. What is wrong?",
    options: ["The loss supports only two classes", "Softmax is applied twice, which weakens gradients", "Softmax must use `dim=0`", "The loss needs one-hot labels"],
    correct: 1,
    answer: "**Softmax is applied twice.** `CrossEntropyLoss` already applies log-softmax, so it expects raw logits.",
    steps: [
      [tex`p=(1,0)\ \Rightarrow\ \mathrm{softmax}(p)=(0.73,\,0.27)`, "Even a perfect output looks unsure after the second softmax."],
      [tex`L_{\min}=-\ln0.731=0.313`, "So with two classes the loss can never go below 0.31."],
    ],
    points: ["Remove the softmax in training. Apply it only when you need probabilities at inference."],
  },
  {
    name: "broadcasting-loss-bug",
    kind: "Multiple choice",
    question: "`preds` has shape (32, 1) and `y` has shape (32,). What does `((preds - y) ** 2).mean()` do?",
    options: ["Raises a shape error", "Gives the correct MSE", "Runs, but averages a 32×32 matrix", "Compares only the first element"],
    correct: 2,
    answer: "**It runs, but averages a 32×32 matrix.** Every prediction is compared with every label.",
    points: [
      "Broadcasting lines shapes up from the right: (32, 1) with (1, 32) gives (32, 32).",
      "Fix it with `preds.squeeze(1)` or `y.unsqueeze(1)`.",
      "Guard it with `assert preds.shape == y.shape`.",
      "The model then learns to predict the mean, because that minimises this wrong loss.",
    ],
  },
  {
    name: "training-loop-order",
    kind: "Coding",
    question: "Write a correct PyTorch training step and validation pass from memory.",
    answer: "Train: **zero_grad, forward, loss, backward, step**. Validate: **eval mode and no gradients**.",
    solution: py`import torch

def train_epoch(model, loader, loss_fn, opt, device):
    model.train()
    total = 0.0
    for x, y in loader:
        x, y = x.to(device), y.to(device)
        opt.zero_grad()
        loss = loss_fn(model(x), y)
        loss.backward()
        opt.step()
        total += loss.item() * len(y)
    return total / len(loader.dataset)

@torch.inference_mode()
def accuracy(model, loader, device):
    model.eval()
    correct = 0
    for x, y in loader:
        x, y = x.to(device), y.to(device)
        correct += (model(x).argmax(1) == y).sum().item()
    return correct / len(loader.dataset)`,
    points: ["`loss.item()` lets the graph be freed.", "Multiplying by `len(y)` handles a smaller last batch.", "Clip gradients between `backward()` and `step()`."],
  },
  {
    name: "zero-grad-why",
    kind: "Concept",
    question: "Why must you call `opt.zero_grad()`? When would you leave it out on purpose?",
    answer: "`backward()` **adds** to `.grad`. Without zeroing, old batches keep pushing the weights. You skip it on purpose for **gradient accumulation**.",
    solution: py`opt.zero_grad()
for i, (x, y) in enumerate(loader):
    loss = loss_fn(model(x), y) / accum_steps
    loss.backward()
    if (i + 1) % accum_steps == 0:
        opt.step()
        opt.zero_grad()`,
  },
  {
    name: "loss-item-memory",
    kind: "Concept",
    question: "Why does `total += loss` make GPU memory grow, and what is the fix?",
    answer: "`loss` still holds its **whole computation graph**. Summing tensors keeps every batch's graph alive. Use `total += loss.item()`.",
    points: ["`loss.detach()` also works, and avoids a GPU sync on every step.", "`.item()` waits for the GPU, so don't call it more often than you need."],
  },
  {
    name: "no-grad-vs-inference-mode",
    kind: "Concept",
    question: "Compare `model.eval()`, `torch.no_grad()` and `torch.inference_mode()`.",
    answer: "`eval()` changes **layer behaviour**. The other two turn off **gradient tracking**, and `inference_mode` is the faster one.",
    points: ["For serving, use `eval()` with `inference_mode()`.", "Tensors made in inference mode can't be used in autograd later. If you need that, use `no_grad()`."],
  },
  {
    name: "conv-parameters",
    kind: "Calculation",
    question: "How many parameters does `nn.Conv2d(3, 64, kernel_size=7)` have, including bias?",
    answer: "**9,472**",
    formula: [tex`\text{params}=C_{out}\,(k_h\,k_w\,C_{in}+1)`],
    steps: [
      [tex`7\times7\times3=147`, "Weights in one filter."],
      [tex`64\times(147+1)=9{,}472`, "Plus one bias per filter, times 64 filters."],
    ],
    trap: "9,408 leaves out the bias. The image size doesn't matter, because the filters are shared across it.",
  },
  {
    name: "conv-output-size",
    kind: "Calculation",
    question: "A 224×224 image goes through a convolution with kernel 7, stride 2, padding 3. What is the output size?",
    answer: "**112×112**",
    formula: [tex`o=\left\lfloor\frac{i+2p-k}{s}\right\rfloor+1`],
    steps: [[tex`\left\lfloor\tfrac{224+6-7}{2}\right\rfloor+1=\lfloor111.5\rfloor+1=112`, ""]],
    points: ["A 3×3 kernel with padding 1 and stride 1 keeps the size."],
  },
  {
    name: "linear-params",
    kind: "Calculation",
    question: "An MLP goes 784 → 128 → 10 with biases. How many parameters does it have?",
    answer: "**101,770**",
    formula: [tex`\text{params}=n_{in}\,n_{out}+n_{out}`],
    steps: [
      [tex`784\times128+128=100{,}480`, ""],
      [tex`128\times10+10=1{,}290`, ""],
    ],
  },
  {
    name: "dataloader-slow",
    kind: "Concept",
    question: "GPU use is 30% in training. What do you check, and which DataLoader settings help?",
    answer: "The GPU is probably **waiting for data**. Time the loader alone to confirm it.",
    points: [
      "Raise `num_workers`, set `pin_memory=True` with `.to(device, non_blocking=True)`, and set `persistent_workers=True`.",
      "Decode once: store resized images or use WebDataset shards. Move augmentation to the GPU.",
      "Then try a bigger batch and mixed precision.",
    ],
  },
  {
    name: "mixed-precision",
    kind: "Concept",
    question: "What is mixed precision training, and why does FP16 need a GradScaler?",
    answer: "It runs most operations in 16 bits for speed and memory, and keeps sensitive ones in 32. FP16 has a **small range**, so tiny gradients become zero unless you scale the loss up first.",
    solution: py`scaler = torch.amp.GradScaler("cuda")
for x, y in loader:
    opt.zero_grad()
    with torch.autocast("cuda", dtype=torch.float16):
        loss = loss_fn(model(x), y)
    scaler.scale(loss).backward()
    scaler.unscale_(opt)
    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    scaler.step(opt)
    scaler.update()`,
    points: ["BF16 has the same range as FP32, so it needs no scaler. Prefer it on GPUs that support it.", "Unscale before you clip."],
  },
  {
    name: "ddp-vs-dp",
    kind: "Concept",
    question: "Why use DistributedDataParallel and not DataParallel?",
    answer: "DDP runs **one process per GPU** and averages gradients with all-reduce. DataParallel uses one process, copies the model every step and is held back by Python's GIL.",
    points: ["Use a `DistributedSampler`, and call `set_epoch` each epoch so the shuffle changes.", "Save checkpoints from rank 0 only.", "If the model doesn't fit on one GPU, use FSDP."],
  },
  {
    name: "reproducibility",
    kind: "Concept",
    question: "Two identical runs give different results. How do you make training reproducible?",
    answer: "Seed **everything**, and turn on deterministic operations.",
    solution: py`import random
import numpy as np
import torch

def seed_everything(seed=42):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.backends.cudnn.benchmark = False
    torch.use_deterministic_algorithms(True)`,
    points: ["`torch.manual_seed` seeds the GPUs too.", "Also seed the DataLoader workers, and record library versions and the data version.", "Report the mean and spread over several seeds, because one seed proves little."],
  },
  {
    name: "bce-with-logits",
    kind: "Multiple choice",
    question: "A binary classifier ends in `nn.Linear(64, 1)` with no activation. Which loss fits?",
    options: ["`nn.BCELoss()`", "`nn.BCEWithLogitsLoss()`", "`nn.CrossEntropyLoss()`", "`nn.NLLLoss()`"],
    correct: 1,
    answer: "**`BCEWithLogitsLoss`.** It takes raw scores and applies a stable sigmoid inside.",
    points: ["Targets must be floats with the same shape as the logits.", "`BCELoss` needs values between 0 and 1.", "`CrossEntropyLoss` on one output always gives 0, because softmax of one value is 1.", "At inference, apply `torch.sigmoid` yourself.", "`pos_weight` raises the cost of missed positives."],
  },
  {
    name: "view-after-transpose",
    kind: "Multiple choice",
    question: "`x` has shape (4, 6). What does `x.transpose(0, 1).view(24)` do?",
    options: ["Returns the values in the new order", "Returns the values in the old order", "Raises an error", "Copies the data silently"],
    correct: 2,
    answer: "**It raises an error.** After a transpose the memory is no longer contiguous.",
    points: ["Use `.reshape(24)`, which copies when it has to. Or use `.contiguous().view(24)`.", "`view` never copies, so it shares memory with the original.", "To swap axes use `transpose` or `permute`. `view` only regroups values, so using it to swap axes scrambles the data."],
  },
  {
    name: "segmentation-loss-shapes",
    kind: "Multiple choice",
    question: "Which shapes does `nn.CrossEntropyLoss` expect for segmentation with C classes and class-index targets?",
    options: ["Logits (N, H, W, C), target (N, H, W)", "Logits (N, C, H, W), target (N, H, W)", "Logits (N, C, H, W), target (N, 1, H, W)", "Logits (N, H, W), target (N, C, H, W)"],
    correct: 1,
    answer: "**Logits (N, C, H, W) and target (N, H, W).** The class axis is always the second one.",
    points: ["The target holds class numbers with dtype `long`.", "If your masks have shape (N, 1, H, W), call `squeeze(1)`.", "`ignore_index=255` skips unlabelled pixels.", "For language models, logits (N, T, V) need `transpose(1, 2)` or flattening."],
  },
  {
    name: "module-list",
    kind: "Multiple choice",
    question: "A model stores its layers with `self.layers = [nn.Linear(8, 8) for _ in range(3)]`. What goes wrong?",
    options: ["The optimiser never sees those weights", "The forward pass crashes on the CPU", "The layers share weights", "Nothing goes wrong"],
    correct: 0,
    answer: "**The weights aren't registered.** `parameters()` doesn't include them, so they never train.",
    points: ["Use `nn.ModuleList([...])` or `nn.Sequential(...)`.", "`.to(device)` and `state_dict()` miss them too.", "Quick check: count `sum(p.numel() for p in model.parameters())`."],
  },
  {
    name: "freeze-backbone",
    kind: "Concept",
    question: "How do you freeze a pretrained backbone and train only the head? What do people forget?",
    answer: "Turn off its gradients, and also keep its **BatchNorm in eval mode**.",
    solution: py`for p in model.backbone.parameters():
    p.requires_grad = False

opt = torch.optim.AdamW(model.head.parameters(), lr=1e-3)

model.train()
model.backbone.eval()   # after train(), every epoch`,
    points: ["`model.train()` turns BatchNorm back on. Its running statistics then change even though the weights are frozen.", "To unfreeze later, add the backbone to the optimiser with a rate about 10 to 100 times lower."],
  },
  {
    name: "register-buffer",
    kind: "Concept",
    question: "What is the difference between a parameter, a buffer and a plain tensor attribute on a module?",
    answer: "A **parameter** is trained. A **buffer** is saved and moved, but not trained. A **plain tensor** gets neither.",
    points: ["Buffer examples: BatchNorm running mean, a causal mask, position encodings.", "`self.register_buffer(\"mask\", mask)` makes it follow `.to(device)`.", "`persistent=False` leaves it out of the `state_dict`.", "A plain tensor causes the error “expected all tensors to be on the same device”."],
  },
  {
    name: "checkpoint-contents",
    kind: "Concept",
    question: "What do you save so that training can continue exactly after a crash?",
    answer: "More than the weights: **model, optimiser, scheduler, step and random state**.",
    solution: py`torch.save({
    "model": model.state_dict(),
    "opt": opt.state_dict(),
    "sched": sched.state_dict(),
    "step": step,
    "rng": torch.get_rng_state(),
}, "last.pt")

ckpt = torch.load("last.pt", map_location="cpu", weights_only=True)
model.load_state_dict(ckpt["model"])`,
    points: ["Without the optimiser state, Adam restarts its averages and the loss jumps.", "Add the `GradScaler` state if you use one.", "Write to a temporary file and rename it, so a crash can't leave a half-written checkpoint."],
  },
  {
    name: "detach",
    kind: "Multiple choice",
    question: "What does `y = x.detach()` give you?",
    options: ["A deep copy of `x` on the CPU", "`x` with its gradient set to zero", "A NumPy array", "A tensor that shares memory with `x` but is cut from the graph"],
    correct: 3,
    answer: "**Same memory, no gradient history.** Backpropagation stops there.",
    points: ["Changing `y` in place also changes `x`. Use `.detach().clone()` for a separate copy.", "Typical uses: a teacher's output in distillation, a target network, logging.", "For NumPy: `x.detach().cpu().numpy()`."],
  },
];
