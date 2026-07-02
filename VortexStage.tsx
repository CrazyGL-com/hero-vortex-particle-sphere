import * as React from 'react';

/* ─────────────────────────────────────────────────────────────────────────
   VortexStage — the Three.js scene for the Vortex Particle Sphere hero.
   Lazy-loaded via React.lazy so the rest of the gallery isn't penalised with
   the three.js bundle. `import * as THREE` happens inside this module.

   Physics statement
     • Distribution — N points spread evenly on a unit sphere via the
       Fibonacci spiral (golden-angle lattice). For point i in [0,N):
           y     = 1 - 2*(i+0.5)/N         // -1..+1, even in y
           r     = sqrt(1 - y*y)           // ring radius at that y
           theta = i * goldenAngle         // goldenAngle = PI*(3-sqrt5)
           p     = (r*cos theta, y, r*sin theta)
       This is the canonical even-area sphere sampling (Saff & Kuijlaars
       1997; "Fibonacci lattice on the sphere", M. Roberts / extremelearning).
       Even-area is what makes the dot field read as uniform, no pole clumps.

     • Vortex / accretion — a unit pull axis 'pullDir' defines a focus just
       off the sphere on the pull side. For each base point we compute its
       proximity to the pull direction, w = smoothstep over dot(pos,pullDir).
       Points near the pull direction (w -> 1) are (a) ROTATED tangentially
       about the pull axis by an angle that grows with w and inversely with
       their distance to the focus (theta_dot ~ 1/r — faster swirl near the
       focus, the accretion signature), and (b) pulled radially toward the
       focus and allowed to streak slightly past it. Far-side points (w -> 0)
       stay on the clean sphere. Net read: dense, streaked log-spiral
       in-fall converging on one focus, sparse on the far side — exactly the
       WorldQuant Foundry background. Ref: visual model of accretion / black-
       hole in-fall as logarithmic-spiral streamlines.

     • Rendering — a single THREE.Points, additive blending, depthWrite off
       (additive doesn't need sorting). gl_PointSize attenuates with 1/z
       (perspective). The fragment draws a soft ROUND disc (circular alpha
       mask + glow falloff), never a square. Near-focus distances are guarded
       with an epsilon so the 1/r swirl never blows up to NaN.

   Coordinate spaces
     • unitSphere — base Fibonacci positions, |p| = 1.
     • local      — unitSphere * sphereScale, vortex displacement applied,
                    then the group is rotated (slow spin + pointer parallax).
     • world      — three.js world; group at (positionX,0,0), camera on +Z.
     • screen     — pixels after camera projection + DPR (capped at 2).
     • u_pointer  — runtime pointer in 0..1, top-left origin (Y flipped vs NDC).
   ───────────────────────────────────────────────────────────────────────── */

export type VortexStageProps = {
	particleCount: number;
	pointSize: number;
	dotColor: string;
	rotateSpeed: number;
	vortexStrength: number;
	vortexTightness: number;
	glow: number;
	sphereScale: number;
	positionX: number;
	pointerGlow: number;
	backgroundColor: string;
	transparent: boolean;
	pointerX: number; // 0..1
	pointerY: number; // 0..1
	pointerActive: boolean; // true once the real pointer has moved (first event in)
	isStatic: boolean;
	reducedMotion: boolean;
	rootRef: React.RefObject<HTMLElement>;
};

function parseHex(hex: string): [number, number, number] {
	const h = String(hex || '').replace('#', '');
	const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
	const n = parseInt(full || '000000', 16);
	return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

// Frame-rate-independent exponential approach.
function approach(cur: number, target: number, dt: number, response = 0.18) {
	const k = 1 - Math.exp(-dt / Math.max(1e-3, response));
	return cur + (target - cur) * k;
}

// Max particles we ever allocate buffers for. The count slider sub-selects
// via geometry.setDrawRange so dragging it never reallocates GPU buffers.
const MAX_PARTICLES = 10000;

/* Build the Fibonacci-sphere base positions + a per-point seed, once, for the
   full MAX_PARTICLES budget. Returns Float32Arrays the geometry references. */
function buildFibonacciSphere(count: number) {
	const positions = new Float32Array(count * 3);
	const seeds = new Float32Array(count); // 0..1 per-point phase jitter
	const golden = Math.PI * (3 - Math.sqrt(5)); // golden angle
	for (let i = 0; i < count; i++) {
		const y = 1 - 2 * (i + 0.5) / count; // -1..+1
		const r = Math.sqrt(Math.max(0, 1 - y * y));
		const theta = i * golden;
		positions[i * 3 + 0] = r * Math.cos(theta);
		positions[i * 3 + 1] = y;
		positions[i * 3 + 2] = r * Math.sin(theta);
		// Deterministic per-index seed (hash of i) — no Math.random (SSR-safe,
		// stable across reloads). Keeps the streak jitter reproducible.
		const s = Math.sin(i * 12.9898) * 43758.5453;
		seeds[i] = s - Math.floor(s);
	}
	return { positions, seeds };
}

const VERTEX_SHADER = /* glsl */ `
	precision highp float;

	// Coordinate spaces:
	//   position  — base Fibonacci unit-sphere point, |position| = 1.
	//   aSeed     — per-point 0..1 phase jitter (varies streak start).
	//   p         — displaced LOCAL point (after vortex), before view matrix.
	//   u_pull    — unit pull axis; the focus sits on the +u_pull side.

	attribute float aSeed;

	uniform float u_time;
	uniform float u_sphereScale;
	uniform float u_vortexStrength;
	uniform float u_vortexTightness;
	uniform float u_pointSize;
	uniform vec3  u_pull;        // unit pull direction
	uniform float u_dpr;
	uniform vec2  u_pointer;     // cursor 0..1, top-left origin
	uniform float u_aspect;      // canvas width / height
	uniform float u_poke;        // pointer-disturbance strength (eased)
	uniform float u_pokeRadius;  // lens radius in aspect-corrected NDC

	varying float v_intensity;   // brightness multiplier (streak fade + depth)
	varying float v_poke;        // pointer-disturbance falloff at this point

	// Rotate vector v around unit axis k by angle a (Rodrigues' rotation).
	vec3 rotateAxis(vec3 v, vec3 k, float a) {
		float c = cos(a);
		float s = sin(a);
		return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c);
	}

	void main() {
		vec3 base = normalize(position);          // guard: ensure unit length
		vec3 sp   = base * u_sphereScale;         // point on the scaled sphere

		// Proximity of this point to the pull direction, in [0,1].
		//   align = -1 (far side) .. +1 (right at the focus side).
		// tightness sharpens the smoothstep window so the funnel narrows.
		float align = dot(base, u_pull);
		float tight = u_vortexTightness;
		// Window edge moves toward +1 as tightness rises => narrower funnel.
		// Even at min tightness the window starts well into the near hemisphere
		// so the pull is clearly visible, not a whole-sphere wobble.
		float edge0 = mix(-0.55, 0.35, clamp((tight - 0.2) / 2.8, 0.0, 1.0));
		float w = smoothstep(edge0, 1.0, align);  // 0 far side, 1 at focus

		// The focus sits just BEYOND the sphere surface on the pull side. Points
		// spiral in toward it; some streak slightly past it.
		vec3 focus = u_pull * (u_sphereScale * 1.20);

		// Decompose sp into a component ALONG the pull axis and a TANGENTIAL
		// component (the ring radius around the axis). The swirl winds the
		// tangential part; the in-fall shrinks it AND slides the point toward
		// the focus plane — together that traces a logarithmic-spiral in-fall.
		float axial   = dot(sp, u_pull);              // position along the axis
		vec3  radial  = sp - u_pull * axial;          // vector out from the axis
		float ringR   = length(radial) + 1e-4;        // distance from axis (guard)

		// --- Tangential swirl (the spiral arms) ---
		// Angular speed grows toward the focus (1/ringR — Keplerian-style faster
		// inner swirl) and with w. We wind SEVERAL turns near the core so the
		// arms read as a true vortex, not a nudge. aSeed jitters each point's
		// phase so the arms have thickness rather than being razor lines.
		// Small per-point phase jitter (0.18 turn) keeps the arms as readable
		// LINES with thickness, rather than smearing them into a uniform haze.
		float swirl = u_vortexStrength * (
			  w * (2.6 + 2.1 / ringR)                 // proximity + inner speed-up
			+ u_time * (0.18 + 1.6 * w)               // ongoing rotation, faster inner
		) + aSeed * 6.2831 * 0.18;
		vec3 swirled = rotateAxis(sp, u_pull, swirl);

		// --- Radial in-fall toward the focus, then STREAK PAST it ---
		// pullAmt ramps steeply with w so only the near cap collapses; a
		// per-point streak factor spreads the collapse over depth so the arms
		// streak INTO the focus rather than snapping there as a flat disc.
		float streak  = 0.45 + 0.55 * aSeed;
		float pullAmt = pow(w, 1.4) * u_vortexStrength * 1.05 * streak;
		float tIn     = clamp(pullAmt, 0.0, 1.0);
		vec3 p = mix(swirled, focus, tIn);

		// Overshoot: points that reach the focus keep going, fanning OUT past it
		// into long radial streaks — the accretion jet/disc fan in the reference.
		// over>0 only once pullAmt passes 1 (the point has "arrived"). The streak
		// direction blends the point's inward velocity with the pull axis, so the
		// whole fan leans consistently OUTWARD past the focus (a cometary splay)
		// while each streak keeps its own angle — a fan, not a single spike.
		float over   = max(0.0, pullAmt - 1.0);
		vec3  inDir  = normalize(focus - swirled + 1e-4);
		vec3  fanDir = normalize(mix(inDir, u_pull, 0.55) + 1e-4);
		p += fanDir * over * (1.4 + 2.2 * aSeed) * u_sphereScale;

		// --- Brightness shaping (sparse far side, bright streaked arms) ---
		// Far side dims so the sphere reads sparse there (reference look). The
		// spiral band brightens toward the focus; the streaks past the core stay
		// bright so the fan reads; the dead-centre knot is held back from a blob.
		float atCore = smoothstep(0.82, 1.0, tIn) * (1.0 - smoothstep(0.0, 0.15, over));
		v_intensity  = mix(0.5, 1.0, w);                        // far side dimmer
		v_intensity *= (1.0 + 1.1 * w * u_vortexStrength);      // arms brighter
		v_intensity *= (1.0 - 0.5 * atCore);                    // core knot, not blob
		v_intensity *= (1.0 + 0.6 * smoothstep(0.0, 0.6, over)); // streak fan bright

		// --- Pointer disturbance (independent of spin / vortex) ---
		// A glowing lens that tracks the cursor over the sphere: particles near
		// the projected cursor bump OUTWARD along their sphere normal and LIFT
		// toward the camera, then flare bright — a luminous bulge of dust that
		// follows the pointer. We project once to measure each point's screen
		// distance to the cursor, displace, then re-project.
		float g = 0.0;
		if (u_poke > 0.0001) {
			vec4 clip0 = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
			vec2 sndc = clip0.xy / clip0.w;                       // point in NDC
			vec2 pndc = vec2(u_pointer.x * 2.0 - 1.0, -(u_pointer.y * 2.0 - 1.0));
			vec2 dd = (sndc - pndc) * vec2(u_aspect, 1.0);        // round lens
			g = exp(-dot(dd, dd) / max(u_pokeRadius * u_pokeRadius, 1e-4)) * u_poke;
			p += base * (g * 0.9 * u_sphereScale);                // bump out along normal
		}
		vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
		mvPosition.z += g * 1.5;                                  // lift toward camera
		gl_Position = projectionMatrix * mvPosition;
		v_poke = g;
		v_intensity *= (1.0 + g * 4.0);                          // flare at the cursor

		// Perspective size attenuation: closer points (smaller -z) are bigger.
		// -mvPosition.z is positive in front of the camera; guard near zero.
		float depth = max(0.2, -mvPosition.z);
		gl_PointSize = u_pointSize * u_dpr * (10.0 / depth) * (1.0 + g * 1.8);
		gl_PointSize = clamp(gl_PointSize, 0.5, 96.0);

		// Depth dimming — far points dim toward the background for real depth.
		float depthDim = clamp(1.0 - (depth - 2.0) * 0.16, 0.35, 1.0);
		v_intensity *= depthDim;
	}
`;

const FRAGMENT_SHADER = /* glsl */ `
	precision highp float;

	uniform vec3  u_color;
	uniform float u_glow;
	uniform float u_transparent;

	varying float v_intensity;
	varying float v_poke;

	void main() {
		// gl_PointCoord is [0,1] across the sprite; centre it.
		vec2 uv = gl_PointCoord - 0.5;
		float d = length(uv) * 2.0;          // 0 at centre, 1 at sprite edge
		if (d > 1.0) discard;                // round sprite, never a square

		// Crisp solid core + soft additive halo whose reach grows with glow.
		// The pointer bloom (v_poke) widens the halo so disturbed motes read as
		// soft glowing light rather than hard dots.
		float core = 1.0 - smoothstep(0.0, 0.55, d);
		float halo = pow(1.0 - clamp(d, 0.0, 1.0), 2.2 - 0.9 * clamp(v_poke, 0.0, 1.0));
		float a = core + halo * (0.25 + 0.75 * u_glow + 0.6 * v_poke);
		a *= v_intensity;

		// Warm-white bloom toward the cursor so the lens reads as energised dust.
		vec3 col = u_color * (1.0 + 0.6 * u_glow * core);
		col += vec3(0.55, 0.45, 0.3) * v_poke * core;

		// Premultiplied-style output works for both additive (opaque-ish bg)
		// and the transparent canvas path; alpha carries the dot coverage.
		float outA = clamp(a, 0.0, 1.0);
		if (u_transparent > 0.5) {
			gl_FragColor = vec4(col * outA, outA);
		} else {
			gl_FragColor = vec4(col, outA);
		}
	}
`;

export default function VortexStage(props: VortexStageProps) {
	const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

	// Live props read inside the rAF loop without re-subscribing the loop.
	const propsRef = React.useRef(props);
	propsRef.current = props;

	const stateRef = React.useRef<any>({
		ready: false,
		THREE: null,
		renderer: null,
		scene: null,
		camera: null,
		group: null,        // holds the Points; we rotate this
		points: null,
		geometry: null,
		material: null,
		bgPlane: null,
		bgMat: null,
		// Smoothed pointer for buttery pull-direction tracking.
		cursorX: 0.5,
		cursorY: 0.5,
		// Eased poke strength (0..1). Starts fully OFF so a freshly-mounted hero
		// has NO phantom glow sitting at the default cursor (0.5,0.5); it eases
		// in only once the pointer is genuinely active.
		pokeStrength: 0,
		// Rising-edge tracker for pointer activity. When the pointer goes from
		// inactive -> active we SNAP the smoothed cursor to the real target
		// instead of easing across the screen (kills the "fly-in").
		wasActive: false,
		// Animation clocks — kept separately so rotateSpeed=0 still flows the
		// vortex, and so we can freeze rotation while letting the static pose
		// settle at a flattering accretion phase.
		spinAngle: 0,
		vortexTime: 6.0, // start mid-swirl so the first frame already reads
		lastT: 0,
		dpr: 1,
		resizeObserver: null as ResizeObserver | null,
		rafHandle: 0,
		_pullVec: null,
	});

	const [ready, setReady] = React.useState(false);

	/* ── Three.js init ───────────────────────────────────────────────── */
	React.useEffect(() => {
		let cancelled = false;
		const canvas = canvasRef.current;
		if (!canvas) return;

		(async () => {
			let THREE: any;
			try {
				THREE = await import('three');
			} catch (err) {
				console.error('[vortex-particle-sphere] three import failed:', err);
				return;
			}
			if (cancelled) return;

			const state = stateRef.current;
			state.THREE = THREE;

			const renderer = new THREE.WebGLRenderer({
				canvas,
				antialias: true,
				alpha: true,
				premultipliedAlpha: true,
				powerPreference: 'high-performance',
			});
			renderer.outputColorSpace = THREE.SRGBColorSpace;
			renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); // cap DPR at 2
			state.dpr = Math.min(window.devicePixelRatio || 1, 2);
			state.renderer = renderer;

			const scene = new THREE.Scene();
			scene.background = null;
			state.scene = scene;

			// 34° FOV gives the sphere a gentle perspective so the near dots
			// read clearly bigger than the far ones — sells the depth without
			// fish-eye. Camera straight on; sphere centred at origin (group
			// carries the positionX offset so heading copy sits beside it).
			const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.05, 100);
			camera.position.set(0, 0, 5.4);
			camera.lookAt(0, 0, 0);
			state.camera = camera;

			/* ── Background plane (flat colour / vignette) ─────────────── */
			// A screen-locked plane behind the points. Setting scene.background
			// to a colour would also tint the transparent path; a plane lets us
			// drop it cleanly when transparent. z far back, renderOrder lowest.
			const bgGeom = new THREE.PlaneGeometry(80, 50);
			const bgMat = new THREE.ShaderMaterial({
				uniforms: {
					u_bg: { value: new THREE.Color(0x000000) },
				},
				vertexShader: `
					varying vec2 vUv;
					void main() {
						vUv = uv;
						gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
					}
				`,
				fragmentShader: `
					precision highp float;
					varying vec2 vUv;
					uniform vec3 u_bg;
					// vUv in [0,1]^2, origin bottom-left of the bg plane.
					void main() {
						// Very soft radial lift toward centre so pure-black bg
						// still has a faint sense of depth behind the sphere.
						vec2 c = vUv - 0.5;
						float vd = length(c);
						float lift = (1.0 - smoothstep(0.0, 0.75, vd)) * 0.05;
						vec3 col = u_bg + vec3(lift);
						gl_FragColor = vec4(col, 1.0);
					}
				`,
				depthWrite: false,
				depthTest: false,
				side: THREE.DoubleSide,
			});
			const bgPlane = new THREE.Mesh(bgGeom, bgMat);
			bgPlane.position.set(0, 0, -20);
			bgPlane.renderOrder = -1000;
			scene.add(bgPlane);
			state.bgPlane = bgPlane;
			state.bgMat = bgMat;

			/* ── Particle system (allocate at MAX, sub-select via drawRange) ── */
			const { positions, seeds } = buildFibonacciSphere(MAX_PARTICLES);
			const geometry = new THREE.BufferGeometry();
			geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
			geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
			geometry.setDrawRange(0, MAX_PARTICLES);
			// Big bounding sphere so frustum culling never hides the streaks.
			geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 6);
			state.geometry = geometry;

			const material = new THREE.ShaderMaterial({
				uniforms: {
					u_time: { value: 6.0 },
					u_sphereScale: { value: 1.4 },
					u_vortexStrength: { value: 1.0 },
					u_vortexTightness: { value: 1.0 },
					u_pointSize: { value: 1.6 },
					u_pull: { value: new THREE.Vector3(1, 0, 0) },
					u_dpr: { value: state.dpr },
					u_color: { value: new THREE.Color(0xe8e8ec) },
					u_glow: { value: 0.8 },
					u_transparent: { value: 0.0 },
					u_pointer: { value: new THREE.Vector2(0.5, 0.5) },
					u_aspect: { value: 16 / 9 },
					u_poke: { value: 0.0 },
					u_pokeRadius: { value: 0.36 },
				},
				vertexShader: VERTEX_SHADER,
				fragmentShader: FRAGMENT_SHADER,
				transparent: true,
				depthWrite: false,
				depthTest: false,
				blending: THREE.AdditiveBlending,
			});
			state.material = material;

			const points = new THREE.Points(geometry, material);
			points.frustumCulled = false;
			state.points = points;

			const group = new THREE.Group();
			group.add(points);
			scene.add(group);
			state.group = group;

			state._pullVec = new THREE.Vector3();

			state.ready = true;
			state.lastT = performance.now();
			setReady(true);
		})();

		return () => {
			cancelled = true;
			const state = stateRef.current;
			if (state.rafHandle) cancelAnimationFrame(state.rafHandle);
			if (state.geometry?.dispose) state.geometry.dispose();
			if (state.material?.dispose) state.material.dispose();
			if (state.bgMat?.dispose) state.bgMat.dispose();
			if (state.bgPlane?.geometry?.dispose) state.bgPlane.geometry.dispose();
			if (state.renderer?.dispose) state.renderer.dispose();
			state.ready = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	/* ── Particle-count sync (drawRange only — no reallocation) ──────── */
	React.useEffect(() => {
		const state = stateRef.current;
		if (!state.ready || !state.geometry) return;
		const n = Math.max(1, Math.min(MAX_PARTICLES, Math.round(props.particleCount)));
		state.geometry.setDrawRange(0, n);
	}, [props.particleCount, ready]);

	/* ── Resize observer ─────────────────────────────────────────────── */
	React.useEffect(() => {
		const state = stateRef.current;
		const root = props.rootRef?.current;
		if (!state.ready || !root) return;
		const apply = () => {
			const w = root.clientWidth || 1;
			const h = root.clientHeight || 1;
			state.renderer.setSize(w, h, false);
			state.camera.aspect = w / h;
			state.camera.updateProjectionMatrix();
		};
		const ro = new ResizeObserver(apply);
		ro.observe(root);
		state.resizeObserver = ro;
		apply();
		return () => { ro.disconnect(); state.resizeObserver = null; };
	}, [props.rootRef, ready]);

	/* ── Animation frame loop ────────────────────────────────────────── */
	React.useEffect(() => {
		const state = stateRef.current;
		if (!state.ready) return;
		const THREE = state.THREE;

		const tick = (now: number) => {
			state.rafHandle = requestAnimationFrame(tick);
			const dt = Math.min(0.05, Math.max(0, (now - state.lastT) / 1000));
			state.lastT = now;
			const p = propsRef.current;

			// --- Pointer smoothing + rising-edge snap (kills the init fly-in) ---
			// The poke lens only ever follows the LIVE pointer. In static/poster
			// mode (reduced-motion or a non-pointer interactivity mode) we park
			// the cursor upper-right so the all-defaults poster lands on the
			// dramatic accretion fan (focus at the sphere's right edge).
			//
			// `pokeActive` is true only when the pointer has genuinely moved AND
			// we're not in poster mode. On the RISING EDGE of that flag (first
			// active frame after inactive) we SNAP the smoothed cursor straight
			// to the real target rather than easing — so the glow appears AT the
			// cursor immediately instead of LERPing across the screen from the
			// stale (0.5,0.5) default.
			const pokeActive = p.isStatic ? false : !!p.pointerActive;
			const tx = p.isStatic ? 0.82 : p.pointerX;
			const ty = p.isStatic ? 0.4 : p.pointerY;
			const risingEdge = pokeActive && !state.wasActive;
			if (risingEdge) {
				// Snap — no fly-across on the first real pointer event.
				state.cursorX = tx;
				state.cursorY = ty;
			} else {
				state.cursorX = approach(state.cursorX, tx, dt, 0.18);
				state.cursorY = approach(state.cursorY, ty, dt, 0.18);
			}
			state.wasActive = pokeActive;

			// Advance clocks. Vortex time ALWAYS flows (independent of rotation)
			// so the swirl never freezes when rotateSpeed = 0. Under static /
			// reduced-motion we hold both at their settled pose.
			if (!p.isStatic && !p.reducedMotion) {
				state.spinAngle += dt * p.rotateSpeed * 0.6;
				state.vortexTime += dt;
			}

			// Slow AUTONOMOUS sphere spin — the pointer no longer touches the
			// rotation (it drives the glowing disturbance lens below instead).
			if (state.group) {
				state.group.rotation.y = state.spinAngle;
				state.group.rotation.x = 0.18;
				state.group.position.set(p.positionX, 0, 0);
			}

			// Pull direction: a base axis that slowly orbits ON ITS OWN (no longer
			// cursor-driven). Computed in the sphere's LOCAL frame so it counter-
			// rotates the group spin (the focus stays roughly fixed on screen while
			// the sphere turns through it — the accretion-funnel read).
			const orbit = state.vortexTime * 0.08;
			const az = orbit - state.spinAngle; // cancel group spin so focus stays put
			const el = -0.32;
			const cosEl = Math.cos(el);
			const pull = state._pullVec;
			pull.set(Math.cos(az) * cosEl, Math.sin(el), Math.sin(az) * cosEl);
			pull.normalize();

			// Push uniforms (cheap, every frame so sliders feel instant).
			const mat = state.material;
			if (mat) {
				mat.uniforms.u_time.value = state.vortexTime;
				mat.uniforms.u_sphereScale.value = 1.4 * Math.max(0.1, p.sphereScale);
				mat.uniforms.u_vortexStrength.value = Math.max(0, p.vortexStrength);
				mat.uniforms.u_vortexTightness.value = Math.max(0.2, p.vortexTightness);
				mat.uniforms.u_pointSize.value = Math.max(0.1, p.pointSize);
				mat.uniforms.u_pull.value.copy(pull);
				mat.uniforms.u_dpr.value = state.dpr;
				const c = parseHex(p.dotColor);
				mat.uniforms.u_color.value.setRGB(c[0], c[1], c[2]);
				mat.uniforms.u_glow.value = Math.max(0, p.glow);
				mat.uniforms.u_transparent.value = p.transparent ? 1.0 : 0.0;
				// Pointer disturbance lens (decoupled from rotation).
				mat.uniforms.u_pointer.value.set(state.cursorX, state.cursorY);
				mat.uniforms.u_aspect.value = state.camera ? state.camera.aspect : 16 / 9;

				// --- Poke strength target (fixes the phantom poke + edge clamp) ---
				// glowAmt is the user's intensity. In static/poster mode the lens
				// is deliberately parked at the upper-right rest pose, so it stays
				// on at a slightly softer level. When live, it tracks the pointer.
				const glowAmt = Math.max(0, p.pointerGlow ?? 1);
				let pokeTarget: number;
				if (p.isStatic) {
					// Settled poster: keep the parked lens (no phantom — this is a
					// deliberate composition, not a default-position artefact).
					pokeTarget = 0.6 * glowAmt;
				} else if (pokeActive) {
					// The pointer position is now UNCLAMPED (the hero feeds raw
					// px/py ÷ size, which stay valid past the hero edge), so the
					// screen-space Gaussian in the vertex shader handles the spatial
					// falloff itself: when the cursor is far outside, its projected
					// NDC is off-screen and no dots fall under the lens, so the poke
					// fades on its own with true cursor distance. No edge fade — that
					// would wrongly kill the poke right at the offset sphere's near
					// edge (positionX=1.6 hugs the right border, exactly where the
					// cursor legitimately interacts with the sphere).
					pokeTarget = glowAmt;
				} else {
					// Pointer not active yet (or pointer left): lens fully OFF so
					// there is no phantom disturbance at the default (0.5,0.5) spot.
					pokeTarget = 0;
				}
				// Ease the strength so it fades in/out smoothly (no popping). The
				// rising-edge cursor SNAP above means the lens grows IN PLACE at
				// the real cursor, never flying in from the old position.
				state.pokeStrength = approach(state.pokeStrength, pokeTarget, dt, 0.12);
				mat.uniforms.u_poke.value = state.pokeStrength;
			}

			// Background.
			if (state.bgMat) {
				const bg = parseHex(p.backgroundColor);
				state.bgMat.uniforms.u_bg.value.setRGB(bg[0], bg[1], bg[2]);
				state.bgPlane.visible = !p.transparent;
			}

			state.renderer.setClearColor(0x000000, p.transparent ? 0 : 1);
			state.renderer.render(state.scene, state.camera);
		};
		state.lastT = performance.now();
		state.rafHandle = requestAnimationFrame(tick);
		return () => { cancelAnimationFrame(state.rafHandle); state.rafHandle = 0; };
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ready]);

	return (
		<canvas
			ref={canvasRef}
			className="crazygl-vortex-canvas"
			aria-hidden="true"
		/>
	);
}
