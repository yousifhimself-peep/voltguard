import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { analyzeRequest } from './api/analyze';

export default defineConfig({ plugins: [react(), tailwindcss(), { name: 'voltguard-api', configureServer(server) { server.middlewares.use('/api/analyze', analyzeRequest); } }] });
