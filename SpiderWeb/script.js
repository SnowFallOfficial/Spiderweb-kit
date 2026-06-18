const progressFill = document.querySelector('[data-progress-fill]');
const loadingText = document.querySelector('[data-loading-text]');
const loadingScreen = document.querySelector('[data-loading-screen]');
const binaryRain = document.querySelector('.binary-rain');
const loadingScreenRain = document.querySelector('[data-loading-screen-rain]');
const loaderBinaryRain = document.querySelector('[data-loader-binary]');
const loadingGlobeMount = document.querySelector('[data-loading-globe]');

function createBinaryColumn(height) {
  let output = '';

  for (let index = 0; index < height; index += 1) {
    output += Math.random() > 0.5 ? '1' : '0';
    output += index === height - 1 ? '' : '\n';
  }

  return output;
}

function populateBinaryRain(target = binaryRain, columnCount = 24) {
  if (!target) {
    return;
  }

  for (let index = 0; index < columnCount; index += 1) {
    const column = document.createElement('span');
    column.className = 'binary-column';
    column.textContent = createBinaryColumn(24);
    column.style.left = `${(index / columnCount) * 100}%`;
    column.style.animationDelay = `${-(Math.random() * 12).toFixed(2)}s`;
    column.style.setProperty('--fall-duration', `${10 + Math.random() * 8}s`);
    column.style.opacity = target === binaryRain ? '0.45' : '0.4';
    target.appendChild(column);
  }
}

async function initLoadingGlobe() {
  if (!loadingGlobeMount) {
    return;
  }

  const THREE = await import('https://esm.sh/three@0.136.0');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearAlpha(0);
  renderer.setSize(loadingGlobeMount.clientWidth, loadingGlobeMount.clientHeight, false);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  loadingGlobeMount.appendChild(renderer.domElement);

  const globeGroup = new THREE.Group();
  globeGroup.rotation.z = 0.22;
  globeGroup.rotation.x = 0.32;
  scene.add(globeGroup);

  const radius = 5;
  const pointCount = 12000;
  const positions = [];
  const colors = [];
  const pointColor = new THREE.Color();
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let index = 0; index < pointCount; index += 1) {
    const y = 1 - (index / (pointCount - 1)) * 2;
    const ringRadius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = index * goldenAngle;
    const x = Math.cos(theta) * ringRadius;
    const z = Math.sin(theta) * ringRadius;

    positions.push(x * radius, y * radius, z * radius);

    const mix = Math.abs(y);
    const hue = mix > 0.6 ? 0.57 : 0.43;
    const saturation = mix > 0.6 ? 0.7 : 0.45;
    const lightness = 0.22 + Math.random() * 0.24 + (mix > 0.7 ? 0.08 : 0);
    pointColor.setHSL(hue + (Math.random() - 0.5) * 0.03, saturation, lightness);
    colors.push(pointColor.r, pointColor.g, pointColor.b);
  }

  const globeGeometry = new THREE.BufferGeometry();
  globeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  globeGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const pointTexture = document.createElement('canvas');
  pointTexture.width = 64;
  pointTexture.height = 64;
  const textureContext = pointTexture.getContext('2d');
  const gradient = textureContext.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.95)');
  gradient.addColorStop(0.7, 'rgba(255,255,255,0.22)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  textureContext.fillStyle = gradient;
  textureContext.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(pointTexture);
  texture.needsUpdate = true;

  const pointMaterial = new THREE.PointsMaterial({
    size: 0.12,
    map: texture,
    alphaMap: texture,
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    opacity: 0.95,
    sizeAttenuation: true
  });

  const globePoints = new THREE.Points(globeGeometry, pointMaterial);
  globeGroup.add(globePoints);

  const wireframe = new THREE.Mesh(
    new THREE.IcosahedronGeometry(radius, 1),
    new THREE.MeshBasicMaterial({
      color: 0x7f9a9a,
      wireframe: true,
      transparent: true,
      opacity: 0.55
    })
  );
  globeGroup.add(wireframe);

  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.01, 40, 40),
    new THREE.MeshBasicMaterial({
      color: 0x0c2231,
      transparent: true,
      opacity: 0.12
    })
  );
  globeGroup.add(shell);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resizeGlobe() {
    const width = loadingGlobeMount.clientWidth;
    const height = loadingGlobeMount.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  window.addEventListener('resize', resizeGlobe);
  resizeGlobe();

  function renderFrame(time) {
    globeGroup.rotation.y = time * 0.00022;
    globeGroup.rotation.x = 0.32 + Math.sin(time * 0.0006) * 0.05;
    globeGroup.rotation.z = 0.22 + Math.sin(time * 0.0004) * 0.02;

    renderer.render(scene, camera);

    if (!reducedMotion) {
      requestAnimationFrame(renderFrame);
    }
  }

  if (reducedMotion) {
    renderer.render(scene, camera);
  } else {
    requestAnimationFrame(renderFrame);
  }
}

// Only run loading progress when loader elements are present
if (progressFill && loadingText && loadingScreen) {
  let progress = 0;
  let loadingComplete = false;

  function renderProgress() {
    progressFill.style.width = `${progress}%`;
    loadingText.textContent = `Loading website... ${progress}%`;
  }

  function finishLoading() {
    if (loadingComplete) return;
    loadingComplete = true;
    setTimeout(() => {
      document.body.classList.add('is-loaded');
      loadingScreen.setAttribute('aria-hidden', 'true');
      // Reveal and focus the main home area
      const home = document.querySelector('[data-home]');
      if (home) {
        try {
          home.scrollIntoView({ behavior: 'smooth' });
          home.setAttribute('tabindex', '-1');
          home.focus();
          // remove focus immediately so browsers don't draw a persistent focus box
          setTimeout(() => {
            try {
              home.blur();
              home.removeAttribute('tabindex');
            } catch (e) {
              // ignore
            }
          }, 50);
        } catch (e) {
          // ignore
        }
      } else {
        // If home is on a different page, navigate there after short delay
        setTimeout(() => { window.location = 'index.html'; }, 300);
      }
    }, 450);
  }

  const interval = window.setInterval(() => {
    const remaining = 100 - progress;
    const step = Math.max(1, Math.ceil(remaining / 18));

    progress = Math.min(100, progress + step);
    renderProgress();

    if (progress >= 100) {
      window.clearInterval(interval);
      finishLoading();
    }
  }, 65);

  renderProgress();
}

// Populate any `.binary-rain` containers found on the page (home + auth pages)
document.querySelectorAll('.binary-rain').forEach((el) => {
  if (!el) return;
  if (el.dataset && el.dataset.populated) return;
  populateBinaryRain(el, 24);
  if (el.dataset) el.dataset.populated = '1';
});

// loader-scoped binary layers
populateBinaryRain(loadingScreenRain, 18);
populateBinaryRain(loaderBinaryRain, 14);

initLoadingGlobe().catch(() => {
  // Keep the loader usable even if the globe module fails to load.
});

async function initHomeGlobe() {
  const mount = document.getElementById('homeGlobe');
  if (!mount) return;

  try {
    const THREE = await import('https://esm.sh/three@0.136.0');
    const { OrbitControls } = await import('https://esm.sh/three@0.136.0/examples/jsm/controls/OrbitControls.js');
    const { CSS2DRenderer, CSS2DObject } = await import('https://esm.sh/three@0.136.0/examples/jsm/renderers/CSS2DRenderer.js');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0.5, 0.5, 1).setLength(14);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearAlpha(0);
    renderer.setSize(mount.clientWidth, mount.clientHeight, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    mount.appendChild(renderer.domElement);

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(mount.clientWidth, mount.clientHeight);
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0px';
    labelRenderer.domElement.style.pointerEvents = 'none';
    mount.appendChild(labelRenderer.domElement);

    const controls = new OrbitControls(camera, labelRenderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 6;
    controls.maxDistance = 15;
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed *= 0.25;

    const globeGroup = new THREE.Group();
    globeGroup.rotation.z = 0.22;
    globeGroup.rotation.x = 0.32;
    scene.add(globeGroup);

    // Points (globe)
    const radius = 5;
    const pointCount = 12000;
    const positions = [];
    const colors = [];
    const pointColor = new THREE.Color();
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < pointCount; i++) {
      const y = 1 - (i / (pointCount - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = i * goldenAngle;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      positions.push(x * radius, y * radius, z * radius);

      const mix = Math.abs(y);
      const hue = mix > 0.6 ? 0.57 : 0.43;
      const sat = mix > 0.6 ? 0.7 : 0.45;
      const light = 0.22 + Math.random() * 0.24 + (mix > 0.7 ? 0.08 : 0);
      pointColor.setHSL(hue + (Math.random() - 0.5) * 0.03, sat, light);
      colors.push(pointColor.r, pointColor.g, pointColor.b);
    }

    const globeGeometry = new THREE.BufferGeometry();
    globeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    globeGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

    const pointTexture = document.createElement('canvas');
    pointTexture.width = 64;
    pointTexture.height = 64;
    const tx = pointTexture.getContext('2d');
    const g = tx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.7, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    tx.fillStyle = g;
    tx.fillRect(0, 0, 64, 64);
    const texture = new THREE.CanvasTexture(pointTexture);
    texture.needsUpdate = true;

    const pointMaterial = new THREE.PointsMaterial({ size: 0.12, map: texture, alphaMap: texture, transparent: true, vertexColors: true, depthWrite: false, opacity: 0.95, sizeAttenuation: true });
    const globePoints = new THREE.Points(globeGeometry, pointMaterial);
    globeGroup.add(globePoints);

    const wireframe = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 1), new THREE.MeshBasicMaterial({ color: 0x647f7f, wireframe: true }));
    globeGroup.add(wireframe);

    const shell = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.01, 40, 40), new THREE.MeshBasicMaterial({ color: 0x0c2231, transparent: true, opacity: 0.12 }));
    globeGroup.add(shell);

    // Markers (instanced)
    const markerCount = 30;
    const markerInfo = [];
    const gMarker = new THREE.PlaneGeometry(1, 1);
    const mMarker = new THREE.MeshBasicMaterial({ color: 0xff3232, side: THREE.DoubleSide });
    mMarker.defines = { USE_UV: ' ' };
    // add phase attribute shader for ripple effect
    mMarker.onBeforeCompile = (shader) => {
      shader.uniforms.time = { value: 0 };
      shader.vertexShader = `attribute float phase; varying float vPhase; ${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex> vPhase = phase;`);
      shader.fragmentShader = `uniform float time; varying float vPhase; ${shader.fragmentShader}`.replace('vec4 diffuseColor = vec4( diffuse, opacity );', `vec2 lUv = (vUv - 0.5) * 2.; float val = 0.; float lenUv = length(lUv); val = max(val, 1. - step(0.25, lenUv)); val = max(val, step(0.4, lenUv) - step(0.5, lenUv)); float tShift = fract(time * 0.5 + vPhase); val = max(val, step(0.4 + (tShift * 0.6), lenUv) - step(0.5 + (tShift * 0.5), lenUv)); if (val < 0.5) discard; vec4 diffuseColor = vec4( diffuse, opacity );`);
    };

    const markers = new THREE.InstancedMesh(gMarker, mMarker, markerCount);
    const dummy = new THREE.Object3D();
    const phase = [];
    for (let i = 0; i < markerCount; i++) {
      dummy.position.randomDirection().setLength(radius + 0.1);
      dummy.lookAt(dummy.position.clone().setLength(radius + 1));
      dummy.updateMatrix();
      markers.setMatrixAt(i, dummy.matrix);
      phase.push(Math.random());
      markerInfo.push({ id: i + 1, mag: THREE.MathUtils.randInt(1, 10), crd: dummy.position.clone() });
    }
    gMarker.setAttribute('phase', new THREE.InstancedBufferAttribute(new Float32Array(phase), 1));
    scene.add(markers);

    // Label element
    const labelDiv = document.getElementById('markerLabel');
    const closeBtn = document.getElementById('closeButton');
    if (closeBtn) closeBtn.addEventListener('pointerdown', () => labelDiv.classList.add('hidden'));
    const label = new CSS2DObject(labelDiv);
    label.userData = { cNormal: new THREE.Vector3(), cPosition: new THREE.Vector3(), mat4: new THREE.Matrix4(), trackVisibility() { const ud = label.userData; ud.cNormal.copy(label.position).normalize().applyMatrix3(globePoints.normalMatrix); ud.cPosition.copy(label.position).applyMatrix4(ud.mat4.multiplyMatrices(camera.matrixWorldInverse, globePoints.matrixWorld)); let d = ud.cPosition.negate().normalize().dot(ud.cNormal); d = (Math.max(0, Math.min(1, (d - 0.2) / (0.7 - 0.2)))); d = d * d * (3 - 2 * d); label.element.style.opacity = d; } };
    scene.add(label);

    // Interaction
    const pointer = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const divID = document.getElementById('idNum');
    const divMag = document.getElementById('magnitude');
    const divCrd = document.getElementById('coordinates');
    window.addEventListener('pointerdown', (event) => {
      // Ignore clicks outside mount area
      const rect = mount.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) return;
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = - ((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      let intersects = raycaster.intersectObject(markers).filter(m => {
        return (m.uv && m.uv.subScalar(0.5).length() * 2) < 0.25;
      });
      if (intersects.length > 0) {
        const iid = intersects[0].instanceId;
        const mi = markerInfo[iid];
        if (divID) divID.innerHTML = `ID: <b>${mi.id}</b>`;
        if (divMag) divMag.innerHTML = `Mag: <b>${mi.mag}</b>`;
        if (divCrd) divCrd.innerHTML = `X: <b>${mi.crd.x.toFixed(2)}</b>; Y: <b>${mi.crd.y.toFixed(2)}</b>; Z: <b>${mi.crd.z.toFixed(2)}</b>`;
        label.position.copy(mi.crd);
        label.element.classList.remove('hidden');
      }
    });

    const clock = new THREE.Clock();
    function renderFrame(time) {
      const t = clock.getElapsedTime();
      // update marker shader time (if present)
      if (mMarker && mMarker.uniforms && mMarker.uniforms.time) mMarker.uniforms.time.value = t;
      label.userData.trackVisibility();
      controls.update();
      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(renderFrame);
    }

    renderFrame();

  } catch (err) {
    // fail silently
    console.error('initHomeGlobe error', err);
  }
}

initHomeGlobe().catch(() => {});
