import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'tests',testMatch:'**/*.spec.ts',timeout:60000,use:{baseURL:'http://127.0.0.1:5176',headless:true,launchOptions:{args:['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']}},webServer:{command:'npm run dev',url:'http://127.0.0.1:5176',reuseExistingServer:true},workers:1});
