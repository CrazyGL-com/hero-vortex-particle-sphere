import * as React from 'react';
import CrazyGLWrapper, {
	useContent,
	useHeroReady,
	type HeroComponentProps,
} from '@crazygl/core';
import metadata from './metadata.json';
import './style.css';

/* ─────────────────────────────────────────────────────────────────────────
   Vortex Particle Sphere

   Thousands of small white dots are spread evenly over a unit sphere via the
   Fibonacci spiral, rendered as a single THREE.Points draw call. A vortex
   field in the vertex shader swirls each point tangentially around a pull
   axis AND drags it toward a focal point just off the sphere on the pull
   side — so the dots spiral, streak, and bunch up like matter falling into
   an accretion disc, sparse on the far side. The whole sphere slowly rotates.

   • Input mode is `pointer`. The cursor nudges the pull direction (so the
     vortex focus drifts toward the cursor) and gently parallax-tilts the
     sphere. In 'none' mode (or reducedMotion) the rotation + swirl freeze at
     a flattering accretion pose so the static capture still reads as a
     finished poster.
   • The Three.js scene lives in VortexStage.tsx and is React.lazy'd so the
     rest of the gallery isn't penalised with the three.js bundle weight.
   ───────────────────────────────────────────────────────────────────────── */

const VortexStage = React.lazy(() => import('./VortexStage'));

function VortexParticleSphereHero(props: HeroComponentProps) {
	const {
		rootRef,
		input,
		size,
		reducedMotion,
		particleCount = 6000,
		pointSize = 1.6,
		dotColor = '#e8e8ec',
		rotateSpeed = 0.15,
		vortexStrength = 0.23,
		vortexTightness = 1.0,
		glow = 0.67,
		sphereScale = 1.12,
		positionX = 1.6,
		pointerGlow = 0.2,
		backgroundColor = '#000000',
		transparent = false,
	} = props as any;

	const content = useContent(props as any);
	useHeroReady(props);

	const pointer = (props as any).pointer;
	const inputMode = input?.mode ?? 'pointer';
	const inputActive = !!input?.active;
	// Use the UNCLAMPED pointer position. pointer.px/py are raw pixel offsets from
	// the hero's top-left and stay valid even when the cursor is OUTSIDE the hero
	// (they go < 0 or > size), so the poke lens tracks the true cursor and fades
	// naturally past the edge — instead of input.x/y, which clamp to 0..1 and pin
	// the poke to the hero border when the cursor is well outside.
	const w = size?.width || 1;
	const h = size?.height || 1;
	const inputX = inputMode === 'pointer' && pointer && typeof pointer.px === 'number'
		? pointer.px / w
		: (typeof input?.x === 'number' ? input.x : 0.5);
	const inputY = inputMode === 'pointer' && pointer && typeof pointer.py === 'number'
		? pointer.py / h
		: (typeof input?.y === 'number' ? input.y : 0.5);

	// `isStatic` = the hero is a frozen poster (reduced-motion or a non-pointer
	// mode). It must NOT include "pointer hasn't moved yet" — that's a transient
	// pre-interaction state, not a poster. We pass the pointer-active flag
	// SEPARATELY so the stage can tell "settled poster" from "waiting for the
	// first pointer event" and only park the poke glow in the former.
	const isStatic = reducedMotion || inputMode === 'none';

	const stageProps = {
		particleCount: Math.round(particleCount),
		pointSize,
		dotColor,
		rotateSpeed,
		vortexStrength,
		vortexTightness,
		glow,
		sphereScale,
		positionX,
		pointerGlow,
		backgroundColor,
		transparent: !!transparent,
		pointerX: inputX,
		pointerY: inputY,
		pointerActive: inputActive,
		isStatic,
		reducedMotion: !!reducedMotion,
		rootRef,
	};

	return (
		<>
			<crazygl-stage />
			<React.Suspense fallback={null}>
				<VortexStage {...(stageProps as any)} />
			</React.Suspense>
			<crazygl-content>
				<div className="crazygl-vortex-copy">{content.node}</div>
			</crazygl-content>
		</>
	);
}

export default function VortexParticleSphere(props: any) {
	return <CrazyGLWrapper hero={VortexParticleSphereHero} metadata={metadata as any} {...props} />;
}
export { metadata };
