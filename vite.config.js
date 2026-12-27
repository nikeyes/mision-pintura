import basicSsl from '@vitejs/plugin-basic-ssl';
import { defineConfig } from 'vite';

// Phones only grant camera access over HTTPS, also on the local network.
// Isolated pages can use several cores to find people. `firebase.json` sends the same headers.
const headers = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' };

export default defineConfig({ plugins: [basicSsl()], build: { license: { fileName: 'licencias.txt' }, rolldownOptions: { input: ['index.html', 'laser.html'] } }, server: { headers }, preview: { headers }, worker: { format: 'es' } });
