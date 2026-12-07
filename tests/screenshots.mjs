import {enterLocalDemo} from './demo-entry.mjs';
import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
await fs.mkdir('test-results',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:5176');await enterLocalDemo(page);await page.locator('canvas').waitFor();await page.waitForTimeout(2500);await page.screenshot({path:'test-results/desktop.png',fullPage:true});
await page.setViewportSize({width:390,height:844});await page.waitForTimeout(500);await page.screenshot({path:'test-results/mobile.png',fullPage:true});
console.log(JSON.stringify({errors,canvas:await page.locator('canvas').count(),horizontalOverflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)}));await browser.close();
