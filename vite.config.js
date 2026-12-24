import basicSsl from '@vitejs/plugin-basic-ssl';
import { defineConfig } from 'vite';

// Phones only grant camera access over HTTPS, also on the local network.
export default defineConfig({ plugins: [basicSsl()], worker: { format: 'es' } });
