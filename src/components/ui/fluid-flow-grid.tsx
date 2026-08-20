import React, { useEffect, useRef } from 'react';

interface FluidFlowGridProps {
  children?: React.ReactNode;
  className?: string;
  height?: string;
}

export default function FluidFlowGrid({ children, className = '', height }: FluidFlowGridProps) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;

        const ctx = canvas.getContext('2d', { alpha: true });
        if (!ctx) return;

        let animationFrameId: number;
        let width = 0;
        let height = 0;

        // Position state — starts in center or neutral, not top-left
        let posX = -9999;
        let posY = -9999;
        let targetX = -9999;
        let targetY = -9999;
        let isHovered = false;
        let hoverIntensity = 0;

        const handleResize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const rect = container.getBoundingClientRect();
            width = rect.width;
            height = rect.height;
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.scale(dpr, dpr);
        };

        const updateMousePosition = (clientX: number, clientY: number) => {
            const rect = container.getBoundingClientRect();
            const relX = clientX - rect.left;
            const relY = clientY - rect.top;

            // Check if cursor is within container bounds
            if (relX >= 0 && relX <= width && relY >= 0 && relY <= height) {
                if (!isHovered) {
                    // Smooth pickup without jumping from past coords
                    posX = relX;
                    posY = relY;
                }
                targetX = relX;
                targetY = relY;
                isHovered = true;
            } else {
                // Out of bounds: keep target at the last known exit point and fade intensity
                isHovered = false;
            }
        };

        const handleMouseMove = (e: MouseEvent) => {
            updateMousePosition(e.clientX, e.clientY);
        };

        const handleTouchMove = (e: TouchEvent) => {
            if (e.touches.length > 0) {
                updateMousePosition(e.touches[0].clientX, e.touches[0].clientY);
            }
        };

        const handlePointerLeave = () => {
            isHovered = false;
        };

        handleResize();
        const resizeObserver = new ResizeObserver(() => handleResize());
        resizeObserver.observe(container);

        window.addEventListener('resize', handleResize);
        window.addEventListener('mousemove', handleMouseMove, { passive: true });
        container.addEventListener('touchmove', handleTouchMove, { passive: true });
        container.addEventListener('touchend', handlePointerLeave);
        document.addEventListener('mouseleave', handlePointerLeave);

        let time = 0;

        const render = () => {
            time += 0.002;

            // Smooth interpolation toward target
            if (isHovered || hoverIntensity > 0.001) {
                posX += (targetX - posX) * 0.05;
                posY += (targetY - posY) * 0.05;
            }

            // Smoothly fade intensity to 0 when cursor exits, or to 1 when hovered
            hoverIntensity += ((isHovered ? 1 : 0) - hoverIntensity) * 0.05;

            // Clean white background
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);

            const spacing = 32;
            const cols = Math.ceil(width / spacing) + 1;
            const rows = Math.ceil(height / spacing) + 1;

            for (let i = 0; i < cols; i++) {
                for (let j = 0; j < rows; j++) {
                    const x = i * spacing;
                    const y = j * spacing;

                    // Gentle, natural fluid turbulence angle
                    let angle = Math.sin(x * 0.0025 + time) + Math.cos(y * 0.0025 + time);

                    let isNear = false;
                    let force = 0;

                    if (hoverIntensity > 0.005) {
                        const dx = posX - x;
                        const dy = posY - y;
                        const dist = Math.sqrt(dx * dx + dy * dy);

                        if (dist < 220 && dist > 0) {
                            isNear = true;
                            const pushAngle = Math.atan2(dy, dx) + Math.PI;
                            force = (1 - dist / 220) * hoverIntensity;
                            angle = angle * (1 - force) + pushAngle * force;
                        }
                    }

                    const lineLen = isNear ? 18 + force * 5 : 13;
                    const x2 = x + Math.cos(angle) * lineLen;
                    const y2 = y + Math.sin(angle) * lineLen;

                    // Base color: refined charcoal; Near cursor: interactive focus
                    if (isNear && force > 0.02) {
                        const alpha = (0.42 + force * 0.45);
                        ctx.strokeStyle = `rgba(10, 19, 23, ${alpha})`;
                        ctx.lineWidth = 1.5;
                    } else {
                        const waveAlpha = 0.14 + Math.sin(x * 0.006 + y * 0.006 + time) * 0.05;
                        ctx.strokeStyle = `rgba(10, 19, 23, ${waveAlpha})`;
                        ctx.lineWidth = 1.15;
                    }

                    ctx.beginPath();
                    ctx.moveTo(x, y);
                    ctx.lineTo(x2, y2);
                    ctx.stroke();
                }
            }

            animationFrameId = requestAnimationFrame(render);
        };

        render();

        return () => {
            cancelAnimationFrame(animationFrameId);
            resizeObserver.disconnect();
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('mousemove', handleMouseMove);
            container.removeEventListener('touchmove', handleTouchMove);
            container.removeEventListener('touchend', handlePointerLeave);
            document.removeEventListener('mouseleave', handlePointerLeave);
        };
    }, []);

    return (
        <div
            ref={containerRef}
            className={`fluid-flow-container ${className}`}
            style={{
                position: 'relative',
                width: '100%',
                overflow: 'hidden',
                backgroundColor: '#ffffff',
                ...(height ? { minHeight: height, height } : {}),
            }}
        >
            <canvas
                ref={canvasRef}
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    display: 'block',
                    pointerEvents: 'none',
                    zIndex: 0,
                }}
            />

            {children ? (
                <div style={{ position: 'relative', zIndex: 1, width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                    {children}
                </div>
            ) : (
                <div style={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: '100vh',
                    textAlign: 'center',
                    padding: '0 1rem',
                    color: 'var(--color-ink-deep, #0a1317)',
                }}>
                    <h1 style={{ fontSize: '4rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '-2px' }}>
                        CURRENT
                    </h1>
                    <p style={{ marginTop: '1rem', fontSize: '0.875rem', maxWidth: '32rem', color: '#5b6b7a' }}>
                        Smooth directional flow field rendered in matte black and light grey tones.
                    </p>
                </div>
            )}
        </div>
    );
}
