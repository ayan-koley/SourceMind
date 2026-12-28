import { chunkYoutube } from "../chunkers/youtube.chunker.js";

chunkYoutube('https://youtu.be/lOqIh3iZy6U').then((segments) => {
  console.log('Transcript Segments:', segments);
}).catch((error) => {
  console.error('Error chunking YouTube video:', error);
});