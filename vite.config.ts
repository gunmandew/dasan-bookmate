import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
export default defineConfig({base:'./',plugins:[react()],server:{watch:{ignored:['**/references/**','**/test-results/**','**/docs/**']}},build:{rollupOptions:{output:{manualChunks:{three:['three'],react:['react','react-dom'],excel:['exceljs']}}}},test:{include:['tests/**/*.test.ts']}});
