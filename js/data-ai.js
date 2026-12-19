/* AI / ML track — appended after the core plan (toggle in Setup).
   Ordered basic -> advanced. Each topic: [name, "T"|"P", estMinutes]. */
window.AI_MODULES = [
  {
    id: "ai-foundations", level: "Basic", title: "AI Foundations",
    resources: [
      ["Elements of AI (free course)", "https://www.elementsofai.com/"],
      ["Google ML Crash Course", "https://developers.google.com/machine-learning/crash-course"]
    ],
    topics: [
      ["What is AI, ML and Deep Learning?", "T", 25],
      ["A Short History of AI: Rules to Learning to LLMs", "T", 20],
      ["Supervised, Unsupervised and Reinforcement Learning", "T", 30],
      ["Data, Features, Labels and Models", "T", 20],
      ["Training vs Inference", "T", 15],
      ["Where AI Shows Up in Software Engineering Today", "T", 20],
      ["Generative AI vs Predictive AI", "T", 20]
    ]
  },
  {
    id: "ai-math", level: "Basic", title: "Math for Machine Learning",
    resources: [
      ["3Blue1Brown: Essence of Linear Algebra", "https://www.3blue1brown.com/topics/linear-algebra"],
      ["3Blue1Brown: Essence of Calculus", "https://www.3blue1brown.com/topics/calculus"],
      ["Mathematics for Machine Learning (free book)", "https://mml-book.github.io/"]
    ],
    topics: [
      ["Vectors, Norms and Dot Product", "T", 30],
      ["Matrices and Matrix Multiplication", "T", 35],
      ["Linear Transformations, Rank and Inverse", "T", 30],
      ["Eigenvalues and Eigenvectors (Intuition)", "T", 30],
      ["Derivatives and the Chain Rule", "T", 30],
      ["Partial Derivatives and Gradients", "T", 30],
      ["Probability Basics and Bayes' Theorem", "T", 35],
      ["Random Variables, Expectation and Variance", "T", 30],
      ["Common Distributions (Bernoulli, Binomial, Gaussian)", "T", 30],
      ["Maximum Likelihood Estimation", "T", 30],
      ["Gradient Descent and Learning Rate", "T", 30],
      ["Practice: Implement Gradient Descent by Hand", "P", 45]
    ]
  },
  {
    id: "ai-python", level: "Basic", title: "Python for Data & ML",
    resources: [
      ["NumPy: absolute basics", "https://numpy.org/doc/stable/user/absolute_beginners.html"],
      ["Pandas: 10 minutes to pandas", "https://pandas.pydata.org/docs/user_guide/10min.html"],
      ["scikit-learn: getting started", "https://scikit-learn.org/stable/getting_started.html"]
    ],
    topics: [
      ["Jupyter Notebooks and Python Environments", "T", 20],
      ["NumPy Arrays, Broadcasting and Vectorization", "T", 40],
      ["Practice: NumPy Exercises", "P", 45],
      ["Pandas DataFrames: Load, Filter, Group, Join", "T", 45],
      ["Practice: Clean and Explore a Real Dataset", "P", 60],
      ["Data Visualization with Matplotlib", "T", 30],
      ["The scikit-learn API: fit, predict, transform", "T", 25]
    ]
  },
  {
    id: "ai-classic-ml", level: "Intermediate", title: "Classical Machine Learning",
    resources: [
      ["Andrew Ng: Machine Learning Specialization", "https://www.coursera.org/specializations/machine-learning-introduction"],
      ["scikit-learn User Guide", "https://scikit-learn.org/stable/user_guide.html"],
      ["StatQuest (YouTube)", "https://www.youtube.com/@statquest"]
    ],
    topics: [
      ["Linear Regression and Least Squares", "T", 35],
      ["Practice: Linear Regression from Scratch", "P", 60],
      ["Logistic Regression and the Sigmoid", "T", 35],
      ["Practice: Logistic Regression from Scratch", "P", 60],
      ["Loss Functions: MSE, MAE, Cross-Entropy", "T", 25],
      ["Train/Validation/Test Split and Cross-Validation", "T", 25],
      ["Bias-Variance Tradeoff, Overfitting and Underfitting", "T", 30],
      ["Regularization: L1, L2 and Early Stopping", "T", 25],
      ["Classification Metrics: Precision, Recall, F1, ROC-AUC", "T", 35],
      ["Regression Metrics and Confusion Matrix", "T", 20],
      ["k-Nearest Neighbors", "T", 20],
      ["Naive Bayes", "T", 20],
      ["Decision Trees: Entropy, Gini, Splitting", "T", 35],
      ["Ensembles: Bagging and Random Forests", "T", 30],
      ["Boosting: AdaBoost, Gradient Boosting, XGBoost", "T", 40],
      ["Support Vector Machines and Kernels", "T", 35],
      ["Clustering: k-Means and DBSCAN", "T", 30],
      ["Practice: Implement k-Means from Scratch", "P", 45],
      ["Dimensionality Reduction: PCA", "T", 30],
      ["Feature Engineering and Scaling", "T", 30],
      ["Handling Imbalanced Data and Data Leakage", "T", 25],
      ["Hyperparameter Tuning: Grid, Random, Bayesian", "T", 25],
      ["Practice: End-to-End Tabular ML Pipeline", "P", 90]
    ]
  },
  {
    id: "ai-deep-learning", level: "Intermediate", title: "Deep Learning",
    resources: [
      ["Karpathy: Neural Networks Zero to Hero", "https://karpathy.ai/zero-to-hero.html"],
      ["Dive into Deep Learning (free book)", "https://d2l.ai/"],
      ["PyTorch Tutorials", "https://pytorch.org/tutorials/"],
      ["fast.ai Practical Deep Learning", "https://course.fast.ai/"]
    ],
    topics: [
      ["Perceptron and Multi-Layer Perceptron", "T", 30],
      ["Activation Functions: ReLU, GELU, Sigmoid, Tanh, Softmax", "T", 25],
      ["Forward Pass and Backpropagation", "T", 45],
      ["Practice: Build a Tiny Autograd Engine", "P", 90],
      ["Optimizers: SGD, Momentum, RMSProp, Adam", "T", 30],
      ["Weight Initialization, Vanishing and Exploding Gradients", "T", 25],
      ["Batch Norm, Layer Norm and Dropout", "T", 30],
      ["PyTorch Tensors, Autograd and nn.Module", "T", 40],
      ["Practice: Training Loop for MNIST in PyTorch", "P", 75],
      ["Convolutional Neural Networks", "T", 40],
      ["Practice: Image Classifier with a CNN", "P", 75],
      ["Transfer Learning and Fine-tuning Pretrained Models", "T", 30],
      ["RNNs, LSTMs and GRUs", "T", 40],
      ["Word Embeddings: Word2Vec and GloVe", "T", 30],
      ["Seq2Seq and the Attention Mechanism", "T", 35]
    ]
  },
  {
    id: "ai-transformers", level: "Advanced", title: "Transformers & LLMs",
    resources: [
      ["The Illustrated Transformer", "https://jalammar.github.io/illustrated-transformer/"],
      ["Hugging Face LLM Course", "https://huggingface.co/learn/llm-course"],
      ["Karpathy: Let's build GPT (Zero to Hero)", "https://karpathy.ai/zero-to-hero.html"]
    ],
    topics: [
      ["Tokenization: BPE, WordPiece and Tokens vs Words", "T", 30],
      ["Self-Attention: Queries, Keys and Values", "T", 40],
      ["Multi-Head Attention and Positional Encodings", "T", 35],
      ["The Transformer Block: Residuals, LayerNorm, FFN", "T", 30],
      ["Encoder vs Decoder Models: BERT vs GPT vs T5", "T", 30],
      ["Pretraining Objectives and Scaling Laws", "T", 30],
      ["Practice: Build a Character-Level Mini GPT", "P", 120],
      ["Decoding: Greedy, Beam, Temperature, Top-k, Top-p", "T", 25],
      ["Context Windows and the KV Cache", "T", 25],
      ["Instruction Tuning and Chat Templates", "T", 25],
      ["Alignment: RLHF, RLAIF, DPO and Constitutional AI", "T", 40],
      ["Hallucinations: Causes and Mitigations", "T", 25],
      ["Reasoning Models and Test-Time Compute", "T", 30]
    ]
  },
  {
    id: "ai-building", level: "Advanced", title: "Building Apps with LLMs",
    resources: [
      ["Anthropic: Prompt engineering overview", "https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview"],
      ["Anthropic: Tool use", "https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview"],
      ["Model Context Protocol docs", "https://modelcontextprotocol.io/"],
      ["Anthropic: Building effective agents", "https://www.anthropic.com/engineering/building-effective-agents"]
    ],
    topics: [
      ["LLM APIs: Messages, Roles and System Prompts", "T", 30],
      ["Tokens, Pricing, Latency and Streaming", "T", 20],
      ["Prompt Engineering: Clarity, Examples, Structure", "T", 35],
      ["Few-shot, Chain-of-Thought and Prompt Chaining", "T", 30],
      ["Structured Outputs and JSON Schemas", "T", 25],
      ["Practice: Build a CLI Chatbot with Conversation Memory", "P", 75],
      ["Embeddings and Vector Similarity (Cosine, Dot)", "T", 30],
      ["Vector Databases and ANN Indexes (HNSW, IVF)", "T", 35],
      ["RAG: Chunking, Retrieval, Reranking, Grounding", "T", 45],
      ["Practice: RAG Q&A over Your Own Documents", "P", 120],
      ["Evaluating RAG: Recall, Faithfulness, Answer Quality", "T", 30],
      ["Function / Tool Calling", "T", 30],
      ["Practice: Tool-Using Assistant (Weather, Calculator, Search)", "P", 90],
      ["AI Agents: The Agent Loop, Planning and Memory", "T", 40],
      ["Workflows vs Agents and Multi-Agent Patterns", "T", 30],
      ["Model Context Protocol (MCP): Servers, Tools, Resources", "T", 35],
      ["Practice: Build a Small MCP Server", "P", 90],
      ["Prompt Injection, Jailbreaks and Guardrails", "T", 35],
      ["Caching, Batching and Cost Optimization", "T", 25],
      ["AI Coding Assistants in the SWE Workflow", "T", 25]
    ]
  },
  {
    id: "ai-advanced", level: "Advanced", title: "Advanced AI Engineering",
    resources: [
      ["Hugging Face PEFT docs", "https://huggingface.co/docs/peft"],
      ["Chip Huyen: Designing ML Systems", "https://huyenchip.com/books/"],
      ["Made With ML (MLOps)", "https://madewithml.com/"]
    ],
    topics: [
      ["Fine-tuning vs Prompting vs RAG: When to Use What", "T", 30],
      ["Parameter-Efficient Fine-tuning: LoRA and QLoRA", "T", 40],
      ["Practice: LoRA Fine-tune a Small Open Model", "P", 120],
      ["Quantization, Pruning and Distillation", "T", 35],
      ["LLM Inference Serving: Batching, Paged Attention, Speculative Decoding", "T", 40],
      ["Multimodal Models: CLIP and Vision-Language Models", "T", 35],
      ["Diffusion Models: Intuition and Image Generation", "T", 40],
      ["LLM Evals: Benchmarks, Golden Sets and LLM-as-Judge", "T", 35],
      ["MLOps: Experiment Tracking, Model Registry, CI/CD", "T", 35],
      ["Monitoring in Production: Drift, Feedback Loops", "T", 30],
      ["Responsible AI: Bias, Fairness, Privacy and Safety", "T", 35],
      ["AI Safety and Alignment: Core Ideas", "T", 30]
    ]
  },
  {
    id: "ai-interview", level: "Advanced", title: "AI System Design & Interview Prep",
    resources: [
      ["Google: Rules of ML", "https://developers.google.com/machine-learning/guides/rules-of-ml"],
      ["Chip Huyen: ML Interviews Book", "https://huyenchip.com/ml-interviews-book/"]
    ],
    topics: [
      ["ML System Design Framework: Problem to Metrics to Serving", "T", 40],
      ["Design: Recommendation System", "T", 60],
      ["Design: Search Ranking", "T", 60],
      ["Design: Fraud / Spam Detection", "T", 50],
      ["Design: LLM-Powered Customer Support Assistant", "T", 60],
      ["Design: Enterprise RAG at Scale", "T", 60],
      ["Revision: Top ML Interview Questions", "P", 60],
      ["Revision: Top LLM / GenAI Interview Questions", "P", 60],
      ["Capstone: Ship an AI Project to Your Resume", "P", 180]
    ]
  }
];
