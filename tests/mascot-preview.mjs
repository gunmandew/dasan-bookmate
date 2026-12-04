import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
await fs.mkdir('test-results',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const page=await browser.newPage({viewport:{width:1200,height:650}});
await page.route('**/qa-model',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><body style="margin:0;background:#eeeae1"></body></html>'}));await page.goto('http://127.0.0.1:5176/qa-model');
const result=await page.evaluate(async()=>{
 const T=await import('/node_modules/.vite/deps/three.js');const {buildMascot}=await import('/src/mascot.ts');
 const scene=new T.Scene();scene.background=new T.Color('#eeeae1');const renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(1200,650);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.append(renderer.domElement);
 scene.add(new T.HemisphereLight('#fff8e9','#8e8370',2.3));const light=new T.DirectionalLight('#fff1d4',3);light.position.set(-3,6,5);light.castShadow=true;light.shadow.mapSize.set(2048,2048);light.shadow.camera.left=-5;light.shadow.camera.right=5;light.shadow.camera.top=5;light.shadow.camera.bottom=-5;light.shadow.normalBias=.02;scene.add(light);
 const floor=new T.Mesh(new T.PlaneGeometry(50,50),new T.MeshStandardMaterial({color:'#e9e5da',roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.y=-.025;floor.receiveShadow=true;scene.add(floor);
 const contracts=[];for(const [i,rotation]of [0,Math.PI/2,Math.PI].entries()){const root=new T.Group();root.position.x=(i-1)*2.4;root.rotation.y=rotation;scene.add(root);const fur=new T.MeshStandardMaterial({color:'#f3d68d',roughness:.72}),coat=new T.MeshStandardMaterial({color:'#344d81',roughness:.78});const model=buildMascot(root,fur,coat);contracts.push({arms:model.arms.length,legs:model.legs.length,bookHidden:!model.book.visible});}
 const camera=new T.OrthographicCamera(-4.3,4.3,2.33,-2.33,.1,100);camera.position.set(0,1.15,8);camera.lookAt(0,1.15,0);renderer.render(scene,camera);return contracts;
});await page.screenshot({path:'test-results/mascot-three-views.png'});console.log(JSON.stringify(result));await browser.close();
