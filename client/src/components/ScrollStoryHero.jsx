import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ArrowUpRight, MapPin, Navigation, Zap } from 'lucide-react';

export default function ScrollStoryHero() {
  const sceneRef = useRef(null);
  const sectionRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    const host = sceneRef.current;
    if (!section || !host) return undefined;

    let renderer;
    let frame = 0;
    let disposed = false;
    let scene;
    let car;
    let loadedCar;
    let wheelMeshes = [];
    let resizeObserver;
    let pointerX = 0;
    let pointerY = 0;
    let targetX = 0;
    let targetY = 0;

    const buildScene = async () => {
      try {
        // Keep the existing dependency manifest untouched; load the Three.js ES module directly.
        const THREE = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
        const { GLTFLoader } = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js');
        if (disposed) return;

        scene = new THREE.Scene();
        scene.background = new THREE.Color('#071521');
        scene.fog = new THREE.Fog('#091c2b', 27, 68);

        const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
        camera.position.set(10.8, 7.8, 13.6);
        camera.lookAt(0, 0.4, 0);

        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.domElement.className = 'pe-city-canvas';
        renderer.setClearColor('#071521', 0);
        host.appendChild(renderer.domElement);

        const hemi = new THREE.HemisphereLight('#b8d8f5', '#102638', 1.75);
        scene.add(hemi);
        const sun = new THREE.DirectionalLight('#e4f3ff', 3.6);
        sun.position.set(-8, 15, 8);
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.camera.left = -18;
        sun.shadow.camera.right = 18;
        sun.shadow.camera.top = 18;
        sun.shadow.camera.bottom = -18;
        scene.add(sun);
        const rim = new THREE.DirectionalLight('#159b68', 2.1);
        rim.position.set(10, 7, -10);
        scene.add(rim);

        const mat = (color, roughness = 0.82, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
        const groundMat = mat('#10283a');
        const roadMat = mat('#1a3041', 0.96);
        const lineMat = new THREE.MeshBasicMaterial({ color: '#6ed9b0' });
        const glassMat = new THREE.MeshPhysicalMaterial({ color: '#2b617b', roughness: 0.16, metalness: 0.28, transparent: true, opacity: 0.62, transmission: 0.08 });
        const cityGroup = new THREE.Group();
        scene.add(cityGroup);

        const ground = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), groundMat);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.08;
        ground.receiveShadow = true;
        cityGroup.add(ground);

        // A clean urban street grid with a broad central avenue.
        const roadA = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 54), roadMat);
        roadA.rotation.x = -Math.PI / 2;
        roadA.position.y = 0.005;
        cityGroup.add(roadA);
        const roadB = new THREE.Mesh(new THREE.PlaneGeometry(54, 7.2), roadMat);
        roadB.rotation.x = -Math.PI / 2;
        roadB.position.y = 0.008;
        cityGroup.add(roadB);

        for (let z = -24; z <= 24; z += 2.4) {
          const dash = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 1.15), lineMat);
          dash.position.set(0, 0.035, z);
          cityGroup.add(dash);
        }
        for (let x = -24; x <= 24; x += 2.4) {
          const dash = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.025, 0.12), lineMat);
          dash.position.set(x, 0.038, 0);
          cityGroup.add(dash);
        }

        // Cinematic mobility district: luminous route ribbons and a small illuminated parking deck.
        const routeMat = new THREE.MeshBasicMaterial({ color: '#159b68', transparent: true, opacity: 0.78 });
        const routeGlow = new THREE.MeshBasicMaterial({ color: '#2475b9', transparent: true, opacity: 0.42 });
        for (let i = 0; i < 3; i += 1) {
          const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 30 - i * 4), i === 1 ? routeGlow : routeMat);
          ribbon.position.set(-0.7 + i * 0.7, 0.055 + i * 0.002, 0);
          cityGroup.add(ribbon);
        }
        const deck = new THREE.Group();
        deck.position.set(8.8, 0, -7.4);
        const deckBase = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.28, 7.2), mat('#18364a', 0.62, 0.25));
        deckBase.position.y = 0.14;
        deckBase.castShadow = true;
        deckBase.receiveShadow = true;
        deck.add(deckBase);
        for (let bay = 0; bay < 4; bay += 1) {
          const bayLine = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.025, 2.7), routeMat);
          bayLine.position.set(-2.1 + bay * 1.4, 0.3, 0);
          deck.add(bayLine);
          const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: bay === 2 ? '#2475b9' : '#36e6a3' }));
          beacon.position.set(-2.1 + bay * 1.4, 0.58, -2.5);
          deck.add(beacon);
        }
        cityGroup.add(deck);

        // Low-rise and mid-rise blocks frame the avenue without competing with the car.
        const buildingColors = ['#17364a', '#1a3b50', '#203e50', '#163247', '#1b3a4d'];
        const buildings = [];
        for (let row = -2; row <= 2; row += 1) {
          for (let col = -2; col <= 2; col += 1) {
            if (row === 0 || col === 0) continue;
            const width = 1.8 + ((row * col + 8) % 3) * 0.28;
            const depth = 1.7 + ((row + col + 8) % 3) * 0.24;
            const height = 2.8 + ((Math.abs(row * 3 + col * 5) % 5) * 0.72);
            const building = new THREE.Mesh(
              new THREE.BoxGeometry(width, height, depth),
              mat(buildingColors[(row + col + 10) % buildingColors.length], 0.88)
            );
            building.position.set(col * 5.3, height / 2, row * 5.2);
            building.castShadow = true;
            building.receiveShadow = true;
            cityGroup.add(building);
            buildings.push({ mesh: building, base: height });
            const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.12, depth + 0.08), mat('#29485b'));
            roof.position.set(building.position.x, height + 0.06, building.position.z);
            cityGroup.add(roof);

            // Repeated glass bands give the blocks a subtle architectural facade.
            for (let level = 1; level < Math.floor(height / 1.15); level += 1) {
              const band = new THREE.Mesh(new THREE.BoxGeometry(width + 0.015, 0.055, depth + 0.015), glassMat);
              band.position.set(building.position.x, level * 1.15, building.position.z);
              cityGroup.add(band);
            }
          }
        }

        const treeMat = mat('#159b68');
        const trunkMat = mat('#43596a');
        for (let z = -18; z <= 18; z += 6) {
          for (const x of [-6.2, 6.2]) {
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.8, 8), trunkMat);
            trunk.position.set(x, 0.4, z);
            cityGroup.add(trunk);
            const crown = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), treeMat);
            crown.position.set(x, 1.12, z);
            crown.castShadow = true;
            cityGroup.add(crown);
          }
        }

        // Custom silver EV silhouette assembled from clean, lightweight 3D primitives.
        car = new THREE.Group();
        car.position.set(0.05, 0.12, 2.15);
        car.rotation.y = -0.16;
        scene.add(car);
        const silver = new THREE.MeshPhysicalMaterial({ color: '#b9c5ce', metalness: 0.82, roughness: 0.24, clearcoat: 0.9, clearcoatRoughness: 0.18 });
        const dark = mat('#08131d', 0.28, 0.3);
        const tire = mat('#101820', 0.82);
        const alloy = new THREE.MeshStandardMaterial({ color: '#e8f0f5', metalness: 0.95, roughness: 0.16 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.58, 4.35), silver);
        body.position.y = 0.72;
        body.castShadow = true;
        car.add(body);
        const hood = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.22, 1.12), silver);
        hood.position.set(0, 1.02, -1.38);
        hood.castShadow = true;
        car.add(hood);
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.68, 2.05), glassMat);
        cabin.position.set(0, 1.28, 0.12);
        cabin.castShadow = true;
        car.add(cabin);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.12, 1.85), silver);
        roof.position.set(0, 1.66, 0.12);
        car.add(roof);
        const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.46, 0.055), glassMat);
        frontGlass.position.set(0, 1.34, -0.93);
        frontGlass.rotation.x = -0.18;
        car.add(frontGlass);
        const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 0.055), glassMat);
        rearGlass.position.set(0, 1.34, 1.16);
        rearGlass.rotation.x = 0.18;
        car.add(rearGlass);

        for (const x of [-1.13, 1.13]) {
          for (const z of [-1.38, 1.38]) {
            const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 24), tire);
            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(x, 0.47, z);
            wheel.castShadow = true;
            car.add(wheel);
            const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.255, 20), alloy);
            hub.rotation.z = Math.PI / 2;
            hub.position.set(x * 1.01, 0.47, z);
            car.add(hub);
            wheelMeshes.push(wheel, hub);
          }
        }

        const headlightMat = new THREE.MeshStandardMaterial({ color: '#f5ffff', emissive: '#d7f3ff', emissiveIntensity: 2.4 });
        for (const x of [-0.72, 0.72]) {
          const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.04), headlightMat);
          lamp.position.set(x, 0.84, -2.19);
          car.add(lamp);
          const tail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.04), mat('#d74b50', 0.35));
          tail.position.set(x, 0.84, 2.19);
          car.add(tail);
        }

        // Load a detailed, physically based concept EV. The procedural vehicle remains as a graceful fallback.
        const vehicleLoader = new GLTFLoader();
        vehicleLoader.load(
          'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CarConcept/GLB/CarConcept.glb',
          (gltf) => {
            if (disposed) return;
            const model = gltf.scene;
            const removeNodes = [];
            model.traverse((node) => {
              if (/khronos|logo/i.test(node.name || '')) {
                removeNodes.push(node);
                return;
              }
              if (!node.isMesh) return;
              node.castShadow = true;
              node.receiveShadow = true;
              const materials = Array.isArray(node.material) ? node.material : [node.material];
              materials.forEach((material) => {
                if (!material) return;
                const label = `${material.name || ''} ${node.name || ''}`.toLowerCase();
                if (/paint|body|exterior|carros/i.test(label) && material.color) {
                  material.color.set('#d4dde4');
                  material.metalness = 0.78;
                  material.roughness = 0.24;
                  if ('clearcoat' in material) material.clearcoat = 0.9;
                  material.needsUpdate = true;
                }
              });
            });
            removeNodes.forEach((node) => node.parent?.remove(node));
            const bounds = new THREE.Box3().setFromObject(model);
            const size = bounds.getSize(new THREE.Vector3());
            const center = bounds.getCenter(new THREE.Vector3());
            const scale = 4.55 / Math.max(size.x, size.z, 0.001);
            model.scale.setScalar(scale);
            model.position.set(-center.x * scale, -bounds.min.y * scale + 0.12, -center.z * scale + 2.15);
            model.rotation.y = Math.PI;
            scene.add(model);
            loadedCar = model;
            car.visible = false;
          },
          undefined,
          (error) => console.warn('ParkEase concept vehicle model unavailable; using the built-in 3D fallback.', error)
        );

        // A small EV charging marker anchors the vehicle to the ParkEase story.
        const marker = new THREE.Group();
        marker.position.set(-5.2, 0.08, -4.5);
        const markerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24), mat('#102c3b', 0.4));
        markerBase.position.y = 0.08;
        marker.add(markerBase);
        const markerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 12), mat('#25d99a', 0.35));
        markerStem.position.y = 0.58;
        marker.add(markerStem);
        const markerDot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshStandardMaterial({ color: '#32e6a2', emissive: '#159b68', emissiveIntensity: 1.5 }));
        markerDot.position.y = 1.1;
        marker.add(markerDot);
        scene.add(marker);

        const resize = () => {
          if (!host || !renderer) return;
          const width = Math.max(host.clientWidth, 1);
          const height = Math.max(host.clientHeight, 1);
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        };
        resize();
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(host);

        const onPointer = (event) => {
          const rect = host.getBoundingClientRect();
          pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
          pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
        };
        host.addEventListener('pointermove', onPointer);

        const clock = new THREE.Clock();
        const render = () => {
          if (disposed) return;
          const t = clock.getElapsedTime();
          targetX += (pointerY * 0.055 - targetX) * 0.025;
          targetY += (pointerX * 0.075 - targetY) * 0.025;
          cityGroup.rotation.y = targetY * 0.2;
          cityGroup.rotation.x = targetX * 0.15;
          car.position.y = 0.12 + Math.sin(t * 1.2) * 0.025;
          car.rotation.y = -0.16 + Math.sin(t * 0.55) * 0.035 + targetY * 0.18;
          if (loadedCar) {
            loadedCar.position.y = 0.12 + Math.sin(t * 1.2) * 0.018;
            loadedCar.rotation.y = Math.PI + Math.sin(t * 0.42) * 0.025 + targetY * 0.12;
          }
          wheelMeshes.forEach((wheel) => { wheel.rotation.x += 0.002; });
          markerDot.scale.setScalar(1 + Math.sin(t * 2.1) * 0.08);
          buildings.forEach(({ mesh, base }, index) => {
            const pulse = 0.018 * Math.sin(t * 0.55 + index);
            mesh.scale.y = 1 + pulse;
          });
          renderer.render(scene, camera);
          frame = requestAnimationFrame(render);
        };
        render();

        return () => host.removeEventListener('pointermove', onPointer);
      } catch (error) {
        console.warn('ParkEase 3D city scene could not load; showing the premium fallback.', error);
      }
    };

    const intro = gsap.context(() => {
      gsap.fromTo('.pe-hero-copy > *', { y: 22, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.85, stagger: 0.1, ease: 'power3.out', delay: 0.12,
      });
      gsap.fromTo('.pe-float-card', { y: 16, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.75, stagger: 0.12, ease: 'power3.out', delay: 0.55,
      });
    }, section);

    let removePointer;
    buildScene().then((cleanup) => { removePointer = cleanup; });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      removePointer?.();
      intro.revert();
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, []);

  return (
    <section ref={sectionRef} id="intro" className="pe-hero pe-hero-cinematic relative isolate overflow-hidden">
      <div className="pe-hero-grid" aria-hidden="true" />
      <div className="pe-hero-atmosphere" aria-hidden="true" />
      <div className="pe-hero-copy relative z-10 mx-auto grid w-full max-w-[1440px] items-center gap-5 px-5 pb-10 pt-12 sm:px-8 lg:min-h-[calc(100svh-76px)] lg:grid-cols-[.82fr_1.18fr] lg:gap-0 lg:px-12 lg:pb-14 lg:pt-6">
        <div className="pe-hero-content max-w-[610px]">
          <div className="pe-hero-kicker inline-flex items-center gap-2.5 rounded-full border border-emerald-300/20 bg-emerald-300/[.07] px-4 py-2 text-[9px] font-bold uppercase tracking-[.2em] text-emerald-200 backdrop-blur-xl">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span>
            Smart mobility · Mumbai Metropolitan Region
          </div>
          <p className="mt-9 font-mono text-[10px] font-semibold uppercase tracking-[.3em] text-sky-300/80">PARK SMART. LIVE EASY.</p>
          <h1 className="mt-5 max-w-[680px] font-display text-[clamp(3.6rem,7.3vw,7.6rem)] font-semibold leading-[.88] tracking-[-.085em] text-white">
            The city<br />moves. <span className="pe-hero-gradient-text">You flow.</span>
          </h1>
          <p className="mt-7 max-w-[440px] text-[15px] leading-7 text-slate-300/85 sm:text-[17px] sm:leading-8">
            Parking, reimagined as part of the journey. Discover verified spaces, see bay availability and reserve your place across the MMR.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link to="/explorer" className="pe-hero-primary group inline-flex min-h-12 items-center gap-3 rounded-full px-6 py-3.5 text-sm font-bold text-[#061a22]">
              Explore parking <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
            </Link>
            <a href="#how-it-works" className="pe-hero-secondary inline-flex min-h-12 items-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold text-white">
              Discover ParkEase <span aria-hidden="true">↗</span>
            </a>
          </div>
          <div className="mt-12 grid max-w-[480px] grid-cols-3 border-t border-white/10 pt-6">
            <div><p className="font-display text-[clamp(1.35rem,2.5vw,2rem)] font-semibold tracking-[-.05em] text-white">MMR</p><p className="mt-1 text-[9px] font-semibold uppercase tracking-[.15em] text-slate-400">Focused network</p></div>
            <div className="border-l border-white/10 pl-5"><p className="font-display text-[clamp(1.35rem,2.5vw,2rem)] font-semibold tracking-[-.05em] text-white">Smart</p><p className="mt-1 text-[9px] font-semibold uppercase tracking-[.15em] text-slate-400">Bay discovery</p></div>
            <div className="border-l border-white/10 pl-5"><p className="font-display text-[clamp(1.35rem,2.5vw,2rem)] font-semibold tracking-[-.05em] text-white">Seamless</p><p className="mt-1 text-[9px] font-semibold uppercase tracking-[.15em] text-slate-400">Reservations</p></div>
          </div>
        </div>

        <div className="pe-hero-visual relative min-h-[390px] sm:min-h-[510px] lg:min-h-[700px]">
          <div className="pe-hero-orbit pe-hero-orbit-one" aria-hidden="true" />
          <div className="pe-hero-orbit pe-hero-orbit-two" aria-hidden="true" />
          <div ref={sceneRef} className="pe-city-scene absolute inset-0" aria-label="Cinematic 3D silver electric vehicle moving through an illuminated smart city" />
          <div className="pe-scene-vignette pointer-events-none absolute inset-0" />
          <div className="pe-float-card pe-location-card absolute left-0 top-[13%] z-10 sm:left-2">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300"><MapPin className="h-4 w-4" /></span>
              <div><p className="text-[8px] font-bold uppercase tracking-[.17em] text-slate-400">Connected region</p><p className="text-[11px] font-bold text-white">Mumbai Metropolitan Region</p></div>
            </div>
          </div>
          <div className="pe-float-card pe-status-card absolute bottom-[12%] right-0 z-10 sm:right-2">
            <div className="flex items-center justify-between gap-7">
              <div><p className="text-[8px] font-bold uppercase tracking-[.17em] text-slate-400">Network intelligence</p><p className="mt-1 text-sm font-bold text-white">Parking, connected.</p></div>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-400/10 text-sky-300"><Navigation className="h-4 w-4" /></span>
            </div>
            <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3 text-[9px] font-semibold text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Demo telemetry preview</div>
          </div>
          <div className="pe-float-card pe-ev-card absolute right-[2%] top-[47%] z-10 hidden sm:flex">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-300"><Zap className="h-4 w-4" /></span>
            <div><p className="text-[8px] font-bold uppercase tracking-[.17em] text-slate-400">EV corridor</p><p className="text-[11px] font-bold text-white">Charge & move</p></div>
          </div>
          <div className="absolute bottom-2 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap font-mono text-[8px] font-semibold uppercase tracking-[.22em] text-slate-400/75">A smarter way through the city · 19°04′N 72°52′E</div>
        </div>
      </div>
      <div className="pe-hero-bottom-fade pointer-events-none absolute bottom-0 left-0 right-0 h-20" />
    </section>
  );

}
