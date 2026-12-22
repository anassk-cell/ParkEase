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
        scene.background = new THREE.Color('#edf3f8');
        scene.fog = new THREE.Fog('#edf3f8', 25, 58);

        const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
        camera.position.set(11.8, 9.2, 15.5);
        camera.lookAt(0, 0.4, 0);

        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.domElement.className = 'pe-city-canvas';
        renderer.setClearColor('#edf3f8', 0);
        host.appendChild(renderer.domElement);

        const hemi = new THREE.HemisphereLight('#ffffff', '#9db2c7', 2.15);
        scene.add(hemi);
        const sun = new THREE.DirectionalLight('#ffffff', 3.1);
        sun.position.set(-8, 15, 8);
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.camera.left = -18;
        sun.shadow.camera.right = 18;
        sun.shadow.camera.top = 18;
        sun.shadow.camera.bottom = -18;
        scene.add(sun);
        const rim = new THREE.DirectionalLight('#b8dcff', 1.4);
        rim.position.set(10, 7, -10);
        scene.add(rim);

        const mat = (color, roughness = 0.82, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
        const groundMat = mat('#e8eef3');
        const roadMat = mat('#aebbc8', 0.96);
        const lineMat = new THREE.MeshBasicMaterial({ color: '#f8fbfd' });
        const glassMat = new THREE.MeshPhysicalMaterial({ color: '#8fb3cc', roughness: 0.2, metalness: 0.18, transparent: true, opacity: 0.72 });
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

        // Low-rise and mid-rise blocks frame the avenue without competing with the car.
        const buildingColors = ['#d8e2eb', '#c8d6e2', '#e1e8ee', '#c1d1df', '#d4e0e9'];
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
            const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, 0.12, depth + 0.08), mat('#f7fafc'));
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

        const treeMat = mat('#6aa88a');
        const trunkMat = mat('#9b826b');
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
        const dark = mat('#172b3d', 0.34, 0.18);
        const tire = mat('#202b35', 0.9);
        const alloy = new THREE.MeshStandardMaterial({ color: '#dfe8ee', metalness: 0.9, roughness: 0.2 });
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

        const headlightMat = new THREE.MeshStandardMaterial({ color: '#f5ffff', emissive: '#c9efff', emissiveIntensity: 1.8 });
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
                  material.color.set('#b9c5ce');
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
        const markerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24), mat('#ffffff', 0.4));
        markerBase.position.y = 0.08;
        marker.add(markerBase);
        const markerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 12), mat('#159b68', 0.45));
        markerStem.position.y = 0.58;
        marker.add(markerStem);
        const markerDot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshStandardMaterial({ color: '#159b68', emissive: '#159b68', emissiveIntensity: 0.5 }));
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
    <section ref={sectionRef} id="intro" className="pe-hero relative isolate overflow-hidden">
      <div className="pe-hero-grid" aria-hidden="true" />
      <div className="pe-hero-copy relative z-10 mx-auto grid w-full max-w-7xl items-center gap-8 px-5 pb-14 pt-12 sm:px-8 lg:min-h-[calc(100svh-76px)] lg:grid-cols-[0.88fr_1.12fr] lg:gap-4 lg:px-10 lg:pb-16 lg:pt-8">
        <div className="max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#159B68]/20 bg-white/80 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.17em] text-[#12345A] shadow-sm backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-[#159B68] shadow-[0_0_0_4px_rgba(21,155,104,0.12)]" />
            Smart parking for the MMR
          </div>
          <p className="mt-7 text-xs font-semibold uppercase tracking-[0.22em] text-[#2475B9]">Park Smart. Live Easy.</p>
          <h1 className="mt-4 font-display text-[clamp(3.1rem,6.3vw,6.4rem)] font-semibold leading-[0.94] tracking-[-0.075em] text-[#12345A]">
            Make room<br />
            for <span className="text-[#159B68]">what</span><br />
            moves you.
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-slate-600 sm:text-lg">
            Discover and reserve smarter parking across Mumbai, Thane and Navi Mumbai — without the search-around.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/explorer" className="group inline-flex items-center gap-3 rounded-full bg-[#12345A] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#12345A]/15 transition hover:-translate-y-0.5 hover:bg-[#0d2949]">
              Explore parking <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <a href="#how-it-works" className="inline-flex items-center gap-2 rounded-full border border-[#12345A]/15 bg-white/80 px-5 py-3.5 text-sm font-semibold text-[#12345A] transition hover:border-[#2475B9]/40 hover:bg-white">
              How it works
            </a>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-[#12345A]/10 pt-5">
            <div><p className="font-display text-2xl font-bold text-[#12345A]">MMR</p><p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Service region</p></div>
            <div className="h-9 w-px bg-[#12345A]/10" />
            <div><p className="font-display text-2xl font-bold text-[#159B68]">Smart</p><p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Slot discovery</p></div>
            <div className="h-9 w-px bg-[#12345A]/10" />
            <div><p className="font-display text-2xl font-bold text-[#2475B9]">Simple</p><p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Reservations</p></div>
          </div>
        </div>

        <div className="pe-hero-visual relative min-h-[360px] sm:min-h-[470px] lg:min-h-[650px]">
          <div ref={sceneRef} className="pe-city-scene absolute inset-0" aria-label="Animated 3D silver electric car in a modern city" />
          <div className="pe-scene-vignette pointer-events-none absolute inset-0" />
          <div className="pe-float-card pe-location-card absolute left-0 top-[12%] z-10 sm:left-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#159B68]/10 text-[#159B68]"><MapPin className="h-4 w-4" /></span>
              <div><p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-400">Service perimeter</p><p className="text-xs font-bold text-[#12345A]">Mumbai Metropolitan Region</p></div>
            </div>
          </div>
          <div className="pe-float-card pe-status-card absolute bottom-[12%] right-0 z-10 sm:right-2">
            <div className="flex items-center justify-between gap-8">
              <div><p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-400">Parking network</p><p className="mt-1 text-sm font-bold text-[#12345A]">MMR demo network</p></div>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2475B9]/10 text-[#2475B9]"><Navigation className="h-4 w-4" /></span>
            </div>
            <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3 text-[10px] font-semibold text-[#159B68]"><span className="h-1.5 w-1.5 rounded-full bg-[#159B68]" /> Demo telemetry preview</div>
          </div>
          <div className="pe-float-card pe-ev-card absolute right-[4%] top-[48%] z-10 hidden sm:flex">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#159B68]/10 text-[#159B68]"><Zap className="h-4 w-4" /></span>
            <div><p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">EV-ready</p><p className="text-xs font-bold text-[#12345A]">Charge & park</p></div>
          </div>
          <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.2em] text-[#12345A]/45">A smarter way through the city</div>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[#f6f8fa] to-transparent" />
    </section>
  );
}
