import type { SearchResponse } from '@/lib/chat-response';

export const mockSearchResponse: SearchResponse = {
  messageId: 'mock-deep-learning-answer',
  insufficientEvidence: false,
  answer: `Deep Learning — Course Units

Theory
• Unit I: Introduction to deep learning, perceptrons, feed-forward networks and backpropagation. [1]
• Unit II: CNNs, activation functions, pooling and architectures such as VGG and ResNet. [1]
• Unit III: RNNs, BPTT, LSTM and GRU.
• Unit IV: GANs and their generator and discriminator.
• Unit V: Autoencoders and data reconstruction.

Lab
• Practicals 1–4: Python environments, tensors, preprocessing and neural networks. [6]
• Practicals 5–8: CNN classification, augmentation, object detection and sequence models. [5]`,
  citations: [
    {
      marker: 1,
      sourceId: 'mock-syllabus',
      title: 'BCA SEM VII Soft Computing syllabus (1).pdf',
      url: null,
      sourceType: 'pdf',
      chunkIndex: 8,
      snippet: 'Unit III covers RNN and LSTM architectures. Unit IV introduces GANs. Unit V covers autoencoders and their relationship to GANs.',
      location: { pageNumber: 3 },
    },
    {
      marker: 5,
      sourceId: 'mock-syllabus',
      title: 'BCA SEM VII Soft Computing syllabus (1).pdf',
      url: null,
      sourceType: 'pdf',
      chunkIndex: 12,
      snippet: 'Practical 7: Object Detection (Basic). Introduction to YOLO, inference on custom images and performance evaluation. Practical 8: Sequence Models. RNN, LSTM, GRU and sentiment analysis.',
      location: { pageNumber: 5 },
    },
    {
      marker: 6,
      sourceId: 'mock-syllabus',
      title: 'BCA SEM VII Soft Computing syllabus (1).pdf',
      url: null,
      sourceType: 'pdf',
      chunkIndex: 11,
      snippet: 'Practical 3: Data Preprocessing. Loading datasets, normalization, augmentation, train-validation-test split and mini-batch creation. Practical 4: Building Neural Networks.',
      location: { pageNumber: 4 },
    },
  ],
};
