import type { SearchResponse } from '@/lib/chat-response';

const clips = [
  { marker: 1, chunkIndex: 22, startTime: '04:18', endTime: '04:32', startTimeSeconds: 258, endTimeSeconds: 272, snippet: 'The speaker introduces AI agents as systems that can act in a situation without receiving precise instructions for every step.' },
  { marker: 2, chunkIndex: 47, startTime: '08:57', endTime: '09:11', startTimeSeconds: 537, endTimeSeconds: 551, snippet: 'The speaker describes agents adapting their behavior as they encounter new situations.' },
  { marker: 4, chunkIndex: 23, startTime: '04:29', endTime: '04:43', startTimeSeconds: 269, endTimeSeconds: 283, snippet: 'An example contrasts specifying a desired outcome with giving precise instructions for each action.' },
  { marker: 8, chunkIndex: 28, startTime: '05:27', endTime: '05:41', startTimeSeconds: 327, endTimeSeconds: 341, snippet: 'The speaker compares an AI agent to an experienced cook who can adapt while working.' },
];

export const mockYouTubeResponse: SearchResponse = {
  messageId: 'mock-youtube-answer',
  insufficientEvidence: false,
  answer: 'An AI agent can choose actions toward a goal without precise step-by-step instructions. [1] It can adapt to new situations. [2] You can describe the desired output and let it choose the steps. [4] Think of an experienced cook adapting a recipe. [8]',
  citations: clips.map(({ marker, chunkIndex, snippet, ...location }) => ({
    marker,
    chunkIndex,
    snippet,
    sourceId: 'mock-agent-video',
    title: 'What are AI Agents in depth',
    url: `https://youtu.be/B5LZnYYoLtY?t=${location.startTimeSeconds}`,
    sourceType: 'youtube',
    location,
  })),
};
