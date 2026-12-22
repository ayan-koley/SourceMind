import type { Notebook } from '@/context/NotebookContext';
import { mockSearchResponse } from '@/data/mockSearchResponse';
import { mockYouTubeResponse } from '@/data/mockYouTubeResponse';
import { searchResponseToMessage } from '@/lib/chat-response';

export const INITIAL_NOTEBOOKS: Notebook[] = [
  {
    id: 'nb-youtube-preview',
    title: 'AI Agents — YouTube Clip Preview',
    updatedAt: 'Just now',
    sources: [{
      id: 'mock-agent-video',
      title: 'What are AI Agents in depth',
      type: 'YouTube',
      enabled: true,
      passages: mockYouTubeResponse.citations.map((citation) => ({
        id: `mock-agent-video-chunk-${citation.chunkIndex}`,
        section: `${citation.location?.startTime} – ${citation.location?.endTime}`,
        text: citation.snippet,
      })),
    }],
    starterQuestions: [],
    initialMessages: [
      { id: 'mock-youtube-query', role: 'user', text: 'What is an AI agent?', citations: [] },
      searchResponseToMessage(mockYouTubeResponse),
    ],
  },
  {
    id: 'nb-citation-preview',
    title: 'Deep Learning — Citation Preview',
    updatedAt: 'Just now',
    sources: [{
      id: 'mock-syllabus',
      title: 'BCA SEM VII Soft Computing syllabus (1).pdf',
      type: 'PDF',
      enabled: true,
      passages: mockSearchResponse.citations.map((citation) => ({
        id: `mock-syllabus-chunk-${citation.chunkIndex}`,
        section: `Page ${citation.location?.pageNumber ?? '?'}`,
        text: citation.snippet,
      })),
    }],
    starterQuestions: [],
    initialMessages: [
      { id: 'mock-query', role: 'user', text: 'What are the Deep Learning course units?', citations: [] },
      searchResponseToMessage(mockSearchResponse),
    ],
  },
  {
    id: 'nb-agent-arch',
    title: 'Autonomous Coding Agent Architecture',
    category: 'Systems',
    description:
      'Design notes covering isolated Docker execution sandboxes, ReAct planning loops, and self-healing patch reflection.',
    updatedAt: 'Dec 18, 2026',
    sources: [
      {
        id: 'src-docker',
        title: 'Docker Sandbox Isolation',
        type: 'Markdown',
        enabled: true,
        passages: [
          {
            id: 'p-d1',
            section: '1.1 Container Boundaries',
            text: 'Every agent command executes inside an ephemeral rootless Docker container with --network=none by default and a read-only base filesystem overlay.',
          },
          {
            id: 'p-d2',
            section: '1.2 Resource Quotas',
            text: 'CPU shares are capped at 2 cores and memory at 2048 MB per run. Any process exceeding a 45-second wall-clock timeout receives SIGKILL and returns a structured timeout error to the planner.',
          },
          {
            id: 'p-d3',
            section: '1.3 Workspace Mounting',
            text: 'Only the target repository directory is bind-mounted into /workspace as read-write. Host environment variables, SSH keys, and docker.sock are strictly excluded.',
          },
        ],
      },
      {
        id: 'src-react',
        title: 'ReAct & Plan-Execute Loop',
        type: 'PDF',
        enabled: true,
        passages: [
          {
            id: 'p-r1',
            section: '2.1 Step Decomposition',
            text: 'The planner decomposes a user ticket into an explicit DAG of atomic tasks before touching any file. Each step declares its expected verification command, such as running a focused unit test.',
          },
          {
            id: 'p-r2',
            section: '2.2 Observation Budget',
            text: 'Tool outputs longer than 4,000 characters are automatically summarized with line-number anchors so the context window stays focused on stack traces and failing assertions.',
          },
        ],
      },
      {
        id: 'src-reflect',
        title: 'Self-Healing Reflection Notes',
        type: 'Note',
        enabled: true,
        passages: [
          {
            id: 'p-f1',
            section: '3.1 Critique Gate',
            text: 'When a test run fails twice in a row with the same stderr signature, the agent switches from patching mode to root-cause reflection, comparing git diff against the original task spec.',
          },
          {
            id: 'p-f2',
            section: '3.2 Rollback Policy',
            text: 'If three consecutive repair attempts regress previously passing tests, the runner resets /workspace to the last green checkpoint commit and escalates a concise diagnostic summary to the developer.',
          },
        ],
      },
    ],
    starterQuestions: [
      'How does the Docker sandbox enforce isolation?',
      'What happens when a test fails repeatedly?',
      'How are long tool outputs handled?',
    ],
    initialMessages: [
      {
        id: 'm-agent-1',
        role: 'assistant',
        text: 'Ask anything across your 3 active sources. Every claim links back to the exact passage it came from.',
        citations: [],
      },
    ],
  },
  {
    id: 'nb-mobile-comp',
    title: 'Mobile Computing — Semester Exam Notes',
    category: 'Coursework',
    description:
      'Structured revision sheet for GSM architecture, wireless transmission fundamentals, and Mobile IP / MANET routing.',
    updatedAt: 'Dec 16, 2026',
    sources: [
      {
        id: 'src-gsm',
        title: 'Unit 1: Architecture & GSM',
        type: 'PDF',
        enabled: true,
        passages: [
          {
            id: 'p-g1',
            section: '1.1 GSM Subsystems',
            text: 'GSM separates network functions into three core subsystems: the Radio Subsystem (RSS), the Network and Switching Subsystem (NSS), and the Operation Subsystem (OSS).',
          },
          {
            id: 'p-g2',
            section: '1.2 HLR vs VLR',
            text: 'The Home Location Register (HLR) stores permanent subscriber data and current location pointers, while the Visitor Location Register (VLR) caches temporary profiles for roaming mobiles inside a specific MSC area.',
          },
        ],
      },
      {
        id: 'src-wireless',
        title: 'Unit 2: Wireless Transmission',
        type: 'Markdown',
        enabled: true,
        passages: [
          {
            id: 'p-w1',
            section: '2.1 Signal Propagation',
            text: 'Radio signals degrade via free-space path loss, shadowing from obstacles, and multipath fading where delayed reflections interfere constructively or destructively at the receiver.',
          },
          {
            id: 'p-w2',
            section: '2.2 Spread Spectrum',
            text: 'Direct Sequence Spread Spectrum (DSSS) multiplies the user signal with a higher-rate chipping code, improving resistance against narrowband interference and eavesdropping.',
          },
        ],
      },
      {
        id: 'src-manet',
        title: 'Unit 3: Mobile IP & MANET',
        type: 'Note',
        enabled: true,
        passages: [
          {
            id: 'p-m1',
            section: '3.1 Triangular Routing',
            text: 'In standard Mobile IP, packets from a correspondent node travel to the Home Agent, get encapsulated, and are tunneled to the Care-of Address (CoA) registered with the Foreign Agent.',
          },
          {
            id: 'p-m2',
            section: '3.2 AODV Routing',
            text: 'AODV is a reactive MANET protocol that discovers routes on demand using Route Request (RREQ) floods and Route Reply (RREP) unicasts, preventing loops via destination sequence numbers.',
          },
        ],
      },
    ],
    starterQuestions: [
      'Compare HLR and VLR in GSM.',
      'How does triangular routing work in Mobile IP?',
      'What causes multipath fading?',
    ],
    initialMessages: [
      {
        id: 'm-mob-1',
        role: 'assistant',
        text: 'Ready for exam revision across Units 1–3. Try asking about GSM registers, spread spectrum, or AODV.',
        citations: [],
      },
    ],
  },
  {
    id: 'nb-genai-roles',
    title: 'GenAI MERN Stack Roles (Dec 2026)',
    category: 'Career',
    description:
      'Compiled hiring timelines, interview loops, and core full-stack GenAI expectations for React/Node engineers.',
    updatedAt: 'Dec 12, 2026',
    sources: [
      {
        id: 'src-hiring',
        title: 'Hiring Timeline Summary',
        type: 'Note',
        enabled: true,
        passages: [
          {
            id: 'p-h1',
            section: '1.1 Typical Loop Length',
            text: 'Most seed to Series B teams complete hiring in 2 to 3 weeks: a 20-minute founder screen, a practical take-home or live React/Node pairing session, and a system architecture review.',
          },
          {
            id: 'p-h2',
            section: '1.2 Portfolio Signal',
            text: 'Shipped applications demonstrating streaming UI states, reliable error handling, and grounded citation workflows consistently outperform toy prompt wrappers.',
          },
        ],
      },
      {
        id: 'src-stack',
        title: 'Core Stack & Interview Guide',
        type: 'Markdown',
        enabled: true,
        passages: [
          {
            id: 'p-s1',
            section: '2.1 Backend Expectations',
            text: 'Interviewers emphasize MongoDB schema indexing, Node.js streaming responses (SSE), rate limiting, and deterministic evaluation harnesses for prompt regressions.',
          },
          {
            id: 'p-s2',
            section: '2.2 Frontend Expectations',
            text: 'On the frontend, teams look for TypeScript discipline, accessible shadcn/ui component composition, optimistic updates, and clean zero-jank rendering of long Markdown threads.',
          },
        ],
      },
    ],
    starterQuestions: [
      'What makes a strong GenAI portfolio project?',
      'What backend skills are tested most?',
    ],
    initialMessages: [
      {
        id: 'm-gen-1',
        role: 'assistant',
        text: 'Loaded 2 sources on GenAI MERN hiring for Dec 2026. Ask about interview loops or technical expectations.',
        citations: [],
      },
    ],
  },
];
;
