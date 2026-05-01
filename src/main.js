import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Remove scrollbars
document.body.style.margin = '0';
document.body.style.overflow = 'hidden';

const width = window.innerWidth;
const height = window.innerHeight;

// init

const camera = new THREE.PerspectiveCamera(70, width / height, 0.01, 100);
camera.position.set(0, 0, 5);

const controls = new OrbitControls(camera, document.body);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.enableZoom = true;
controls.enablePan = false;

const scene = new THREE.Scene();

// Ambient light
const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
scene.add(ambientLight);

// Directional light (sun) - fixed angle (H: 0°, V: 15°)
const sunLight = new THREE.DirectionalLight(0xffffff, 2);
const angleH = 0 * Math.PI / 180;
const angleV = 15 * Math.PI / 180;
const radius = 10;
sunLight.position.set(
	Math.cos(angleH) * Math.cos(angleV) * radius,
	Math.sin(angleV) * radius,
	Math.sin(angleH) * Math.cos(angleV) * radius
);
scene.add(sunLight);

// Fallback background
const fallbackBackground = new THREE.Color(0x111111);

// Load equirectangular reflection map
const textureLoader = new THREE.TextureLoader();
const envMap = textureLoader.load('/src/assets/bg.jpeg');
envMap.mapping = THREE.EquirectangularReflectionMapping;
envMap.colorSpace = THREE.SRGBColorSpace;
scene.environment = envMap;
scene.background = envMap;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(width, height);
renderer.setAnimationLoop(animate);
renderer.domElement.style.display = 'block';
document.body.appendChild(renderer.domElement);

// Terminal text animation
const terminalText = "EXTRAIT VIDEO : 34, EXPEDITION MINIERE : C-47, POSITION GALACTIQUE : 17.3.5, TEMPERATURE : -120°C, STATUT : RECOLTE EN COURS...";
const terminalContainer = document.createElement('div');
terminalContainer.style.cssText = 'position:fixed;bottom:20px;left:20px;z-index:1000;color:#0f0;font-family:monospace;font-size:16px;';
terminalContainer.innerHTML = '<span id="terminalContent"></span><span id="cursor">|</span>';
document.body.appendChild(terminalContainer);

let charIndex = 0;
const terminalContent = document.getElementById('terminalContent');
const cursor = document.getElementById('cursor');

setInterval(() => {
	cursor.style.opacity = cursor.style.opacity === '0' ? '1' : '0';
}, 500);

function typeText() {
	if (charIndex < terminalText.length) {
		terminalContent.textContent += terminalText[charIndex];
		charIndex++;
		setTimeout(typeText, 80);
	}
}
setTimeout(typeText, 1000);

const loader = new GLTFLoader();

let mixer = null;
let meteorite = null;
const clock = new THREE.Clock();

async function loadScene() {
	try {
		console.log('Chargement de poulpixc47.glb...');
		
		loader.load(
			'/src/assets/poulpixc47.glb',
			(gltf) => {
				console.log('Modèle chargé');
				
				// Ajouter la scène GLTF à notre scène
				scene.add(gltf.scene);
			
			// Mettre à l'échelle (1/30ème)
			gltf.scene.scale.set(1/30, 1/30, 1/30);
				if (gltf.animations && gltf.animations.length > 0) {
					console.log(`Trouvé ${gltf.animations.length} animation(s)`);
					mixer = new THREE.AnimationMixer(gltf.scene);
					gltf.animations.forEach((clip) => {
						const action = mixer.clipAction(clip);
						action.setLoop(THREE.LoopPingPong);
						action.play();
						action.timeScale = -1; // Reverse
					});
				}
				
				console.log('Chargement terminé!');
			},
			(progress) => {
				console.log(`Progression: ${(progress.loaded / progress.total * 100).toFixed(1)}%`);
			},
			(error) => {
				console.error('Erreur lors du chargement:', error);
			}
		);
		
		// Load meteorite
		loader.load(
			'/src/assets/meteorite.glb',
			(gltf) => {
				console.log('Météorite chargée');
				meteorite = gltf.scene;
				scene.add(meteorite);
				// Position fixe
				meteorite.position.set(0, 0.2, 1.7);
				// Échelle réduite d'un tiers
				meteorite.scale.set(0.3, 0.3, 0.3);
			},
			undefined,
			(error) => {
				console.error('Erreur météo:', error);
			}
		);
	} catch (error) {
		console.error('Erreur lors du chargement:', error);
		alert('Erreur: ' + error.message);
	}
}

loadScene();

function animate(time) {
	const delta = clock.getDelta();

	controls.update();

	if (mixer) {
		mixer.update(delta);
	}

	// Floating animation for meteorite
	if (meteorite) {
		meteorite.position.y = 0.2 + Math.sin(time / 1000) * 0.05;
	}

	renderer.render(scene, camera);
}