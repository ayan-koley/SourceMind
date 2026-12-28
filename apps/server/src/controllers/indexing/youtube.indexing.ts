import { chunkYoutube, storeYoutubeChunks } from '../../modules/ingestion/chunkers/youtube.chunker.js';

export async function indexYoutube(source: {
  id: string;
  notebookId: string;
  title: string;
  url: string | null;
}): Promise<number> {
  if (!source.url) throw new Error('YouTube source has no URL.');

  const chunks = await chunkYoutube(source.url);
  return storeYoutubeChunks(source, chunks);
}
