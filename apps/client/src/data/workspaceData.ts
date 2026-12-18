import type { WorkspaceNotebook } from "@/types/workspace"

export const INITIAL_NOTEBOOKS: WorkspaceNotebook[] = [
  {
    id: "nb-ai",
    title: "Modern AI Architectures",
    description: "Transformers, Mixture of Experts (MoE), and test-time reasoning compute.",
    createdAt: "2 days ago",
    sources: [
      {
        id: "src-ai-1",
        title: "Attention Is All You Need (Summary)",
        type: "text",
        dateAdded: "2 days ago",
        selected: true,
        content: "The Transformer architecture dispenses with recurrence and convolutions entirely, relying solely on self-attention mechanisms to draw global dependencies between input and output.\n\nMulti-Head Self-Attention allows the model to jointly attend to information from different representation subspaces at different positions. With a single attention head, averaging inhibits this capability.\n\nSince there is no recurrence in the Transformer, sinusoidal positional encodings are added to the input embeddings to retain sequence order and relative token distance.\n\nUnlike recurrent neural networks (RNNs), Transformers process all tokens in parallel during training. This parallelization dramatically reduces training time on modern GPU and TPU clusters and laid the foundation for GPT, BERT, and Gemini.",
      },
      {
        id: "src-ai-2",
        title: "Scaling Laws & Mixture of Experts",
        type: "url",
        url: "https://ai-research.example/moe-scaling-2025",
        dateAdded: "Yesterday",
        selected: true,
        content: "As frontier models scale past hundreds of billions of parameters, dense activation becomes prohibitively expensive during both training and inference. Sparse Mixture of Experts (MoE) solves this bottleneck.\n\nA learned gating network, often called a router, evaluates each incoming token and activates only the top-k specialized feed-forward expert networks, typically 2 experts per token.\n\nTotal model capacity grows massively while active FLOPs per token remain relatively low. However, load balancing across experts during training and higher VRAM requirements to hold all weights remain key engineering challenges.",
      },
      {
        id: "src-ai-3",
        title: "Test-Time Compute & Reasoning Models",
        type: "text",
        dateAdded: "5 hours ago",
        selected: true,
        content: "For years, the primary lever for AI capability was pre-training scale—using more data and more parameters. Now a second scaling law is emerging: test-time compute.\n\nInstead of forcing a model to produce the final answer on the first token immediately, reasoning models allocate extra inference compute to generate internal chains of thought, explore solution trees, critique their own steps, and backtrack from dead ends.\n\nCombined with reinforcement learning on verifiable tasks such as coding and mathematics, test-time compute unlocks major leaps in reliability without necessarily requiring a 10x larger base model.",
      },
    ],
    messages: [],
  },
  {
    id: "nb-ds",
    title: "Distributed Systems Notes",
    description: "CAP theorem, Raft consensus, replication, and eventual consistency.",
    createdAt: "1 week ago",
    sources: [
      {
        id: "src-ds-1",
        title: "CAP Theorem & Consistency Models",
        type: "text",
        dateAdded: "1 week ago",
        selected: true,
        content: "The CAP theorem states that a distributed data store can simultaneously provide at most two of the following three guarantees: Consistency, Availability, and Partition Tolerance.\n\nBecause network partitions are unavoidable in real-world distributed systems, engineers must choose between Consistency (CP) and Availability (AP) whenever a partition occurs.\n\nCP systems reject requests on the minority side of a partition to prevent stale reads, whereas AP systems continue serving requests and rely on conflict resolution strategies like Last-Write-Wins or CRDTs after the network heals.",
      },
      {
        id: "src-ds-2",
        title: "Raft Consensus Algorithm Overview",
        type: "url",
        url: "https://raft.github.io/summary",
        dateAdded: "4 days ago",
        selected: true,
        content: "Raft is a consensus algorithm designed to be easier to understand than Paxos while offering equivalent fault tolerance and performance. It decomposes consensus into leader election, log replication, and safety.\n\nEvery server in a Raft cluster is in one of three states: Leader, Follower, or Candidate. All client writes flow through the Leader, which appends commands to its log and replicates them to Followers.\n\nAn entry is considered committed once it has been safely replicated to a quorum (majority) of nodes in the cluster. If a Follower stops receiving heartbeats, it triggers a new leader election with an incremented term number.",
      },
    ],
    messages: [],
  },
]
