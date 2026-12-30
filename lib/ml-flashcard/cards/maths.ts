import { tex, type CardText } from "../card.ts";

export const maths: readonly CardText[] = [
  {
    name: "bayes-medical-test",
    kind: "Calculation",
    question: "1% of people have a disease. A test has 99% sensitivity and 95% specificity. You test positive. How likely is it that you have it?",
    answer: "Only **16.7%**.",
    formula: [tex`P(D\mid +)=\frac{P(+\mid D)P(D)}{P(+\mid D)P(D)+P(+\mid\bar D)P(\bar D)}`],
    steps: [
      [tex`\frac{0.99\cdot0.01}{0.99\cdot0.01+0.05\cdot0.99}=\frac{0.0099}{0.0594}=0.167`, ""],
    ],
    points: ["Of 10,000 people, 99 ill people and 495 healthy people test positive.", "It is the same reason precision is low for rare classes."],
  },
  {
    name: "mle-cross-entropy",
    kind: "Concept",
    question: "Show that maximum likelihood for binary labels gives the cross-entropy loss.",
    answer: "Cross-entropy is the **negative log-likelihood** of a Bernoulli model.",
    steps: [
      [tex`\mathcal L=\prod_ip_i^{y_i}(1-p_i)^{1-y_i}`, "The likelihood of independent labels."],
      [tex`\log\mathcal L=\sum_i y_i\log p_i+(1-y_i)\log(1-p_i)`, "Take the log. Products become sums."],
      [tex`-\tfrac1n\log\mathcal L=\text{BCE}`, "Maximising one minimises the other."],
    ],
    points: ["In the same way, Gaussian noise gives MSE, and Laplace noise gives MAE.", "Adding a prior on the weights (MAP) gives L2 or L1 regularisation."],
  },
  {
    name: "kl-entropy",
    kind: "Concept",
    question: "How are entropy, cross-entropy and KL divergence related?",
    answer: "Cross-entropy = **entropy + KL**. The labels' entropy is fixed, so minimising cross-entropy minimises KL.",
    formula: [tex`H(p,q)=-\sum p\log q=\underbrace{-\sum p\log p}_{H(p)}+\underbrace{\sum p\log\frac{p}{q}}_{KL(p\|q)}`],
    points: ["KL is never negative, and is zero only when $p=q$.", "It is not symmetric, so it isn't a true distance."],
  },
  {
    name: "gradient-descent-types",
    kind: "Concept",
    question: "Compare batch, stochastic and mini-batch gradient descent.",
    answer: "**Batch** uses all the data per step: smooth but slow. **Stochastic** uses one sample: noisy. **Mini-batch** is the practical middle and suits GPUs.",
    formula: [tex`w\leftarrow w-\eta\,\frac{1}{|B|}\sum_{i\in B}\nabla_wL_i(w)`],
    points: ["A mini-batch gradient is an unbiased estimate of the full one.", "Its noise (standard error) falls with $1/\\sqrt{|B|}$, so 4 times the batch only halves it."],
  },
  {
    name: "sigmoid-derivative",
    kind: "Concept",
    question: "Derive the derivative of the sigmoid. What is its largest value?",
    answer: "$\\sigma'(z)=\\sigma(z)(1-\\sigma(z))$. The maximum is **0.25**, at $z=0$.",
    steps: [
      [tex`\sigma(z)=(1+e^{-z})^{-1}`, ""],
      [tex`\sigma'(z)=\frac{e^{-z}}{(1+e^{-z})^2}`, "Chain rule."],
      [tex`=\frac{1}{1+e^{-z}}\cdot\frac{e^{-z}}{1+e^{-z}}=\sigma(z)\,(1-\sigma(z))`, "Because $1-\\sigma(z)=\\frac{e^{-z}}{1+e^{-z}}$."],
    ],
  },
  {
    name: "p-value",
    kind: "Concept",
    question: "What is a p-value? What is it not?",
    answer: "The chance of a result **at least this extreme if there were no real effect**. It is not the chance that there is no effect.",
    points: ["Type I error ($\\alpha$): seeing an effect that isn't there. Type II ($\\beta$): missing a real one. Power is $1-\\beta$.", "Testing 20 metrics at 0.05 gives about one false alarm. Correct for it.", "Report the effect size and confidence interval too."],
  },
  {
    name: "confidence-interval-accuracy",
    kind: "Calculation",
    question: "A model gets 90% accuracy on 400 test samples. What is the 95% confidence interval?",
    answer: "About **87.1% to 92.9%**.",
    formula: [tex`\hat p\pm1.96\sqrt{\frac{\hat p(1-\hat p)}{n}}`],
    steps: [
      [tex`\sqrt{\tfrac{0.9\times0.1}{400}}=0.015`, "Standard error."],
      [tex`0.9\pm1.96\times0.015=0.9\pm0.029`, "A rival at 91% on this test set isn't clearly better."],
    ],
  },
  {
    name: "cosine-vs-dot",
    kind: "Concept",
    question: "Cosine similarity, dot product or Euclidean distance for embeddings?",
    answer: "On **normalised vectors, all three rank the same**. Use the one the embedding model was trained with.",
    formula: [tex`\cos\theta=\frac{a\cdot b}{\|a\|\,\|b\|}`],
    steps: [[tex`\|a-b\|^2=\|a\|^2+\|b\|^2-2a\cdot b=2-2\cos\theta`, "For unit vectors, a smaller distance means a larger cosine."]],
    points: ["Without normalising, the dot product favours long vectors.", "A zero vector has no direction, so guard against dividing by zero."],
  },
  {
    name: "chain-rule-backprop",
    kind: "Calculation",
    question: "$L=(wx+b-y)^2$ with $w=2$, $x=3$, $b=1$, $y=5$. Find $\\partial L/\\partial w$ and $\\partial L/\\partial b$, then take one step on $w$ with learning rate 0.1.",
    answer: "**12** and **4**. The new $w$ is **0.8**.",
    steps: [
      [tex`e=2\cdot3+1-5=2,\quad L=4`, "Forward pass."],
      [tex`\frac{\partial L}{\partial w}=2e\,x=2\cdot2\cdot3=12,\quad \frac{\partial L}{\partial b}=2e=4`, "Backward pass."],
      [tex`w\leftarrow2-0.1\cdot12=0.8`, ""],
    ],
  },
];
