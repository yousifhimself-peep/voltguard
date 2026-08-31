import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { analyzeRequest } from './api/analyze';

export default defineConfig({ base: process.env.NODE_ENV === 'production' ? '/voltguard/' : '/', plugins: [react(), tailwindcss(), { name: 'voltguard-api', configureServer(server) { server.middlewares.use('/api/analyze', analyzeRequest); } }] });
