import { pipeline, env } from '@huggingface/transformers';

env.allowLocalModels = false;
let transcriber;

self.onmessage = async (event) => {
  try {
    self.postMessage({ type: 'progress', message: 'Memuat model Whisper Tiny (pertama kali perlu mengunduh model)…' });
    if (!transcriber) {
      transcriber = await pipeline(
        'automatic-speech-recognition',
        'Xenova/whisper-tiny',
        { dtype: 'q8' }
      );
    }
    self.postMessage({ type: 'progress', message: 'Mengenali vokal lagu… proses ini bisa memerlukan waktu.' });
    const result = await transcriber(event.data.audio, {
      chunk_length_s: 20,
      stride_length_s: 4,
      return_timestamps: 'word',
    });
    self.postMessage({ type: 'done', result });
  } catch (error) {
    self.postMessage({ type: 'error', message: error?.message || 'Model AI gagal memproses audio.' });
  }
};
