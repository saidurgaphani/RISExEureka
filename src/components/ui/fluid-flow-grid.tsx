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
        let isVisible = true;

        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // Position state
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

            if (relX >= 0 && relX <= width && relY >= 0 && relY <= height) {
                if (!isHovered) {
                    posX = relX;
                    posY = relY;
                }
                targetX = relX;
                targetY = relY;
                isHovered = true;
            } else {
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

        const resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(container);

        window.addEventListener('resize', handleResize);
        window.addEventListener('mousemove', handleMouseMove, { passive: true });
        container.addEventListener('touchmove', handleTouchMove, { passive: true });
        container.addEventListener('touchend', handlePointerLeave, { passive: true });
        document.addEventListener('mouseleave', handlePointerLeave);

        // Pause animation when scrolled off-screen
        const intersectionObserver = new IntersectionObserver(
            ([entry]) => {
                isVisible = entry.isIntersecting;
            },
            { threshold: 0.05 }
        );
        intersectionObserver.observe(container);

        let time = 0;
        const spacing = 28;

        const drawFrame = () => {
            ctx.clearRect(0, 0, width, height);

            if (!prefersReducedMotion) {
                if (isHovered) {
                    hoverIntensity += (1 - hoverIntensity) * 0.12;
                    posX += (targetX - posX) * 0.14;
                    posY += (targetY - posY) * 0.14;
                } else {
                    hoverIntensity += (0 - hoverIntensity) * 0.08;
                }
            }

            for (let x = spacing / 2; x < width; x += spacing) {
                for (let y = spacing / 2; y < height; y += spacing) {
                    let angle = Math.sin(x * 0.005 + time) * Math.cos(y * 0.005 + time) * Math.PI;

                    let isNear = false;
                    let force = 0;

                    if (!prefersReducedMotion && hoverIntensity > 0.005) {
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
        };

        const render = () => {
            if (isVisible) {
                time += 0.012;
                drawFrame();
            }

            if (!prefersReducedMotion) {
                animationFrameId = requestAnimationFrame(render);
            }
        };

        if (prefersReducedMotion) {
            drawFrame();
        } else {
            render();
        }

        return () => {
            cancelAnimationFrame(animationFrameId);
            resizeObserver.disconnect();
            intersectionObserver.disconnect();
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
                height: height || '100%',
                overflow: 'hidden',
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
                    pointerEvents: 'none',
                    zIndex: 0,
                }}
            />
            <div style={{ position: 'relative', zIndex: 1, height: '100%' }}>
                {children}
            </div>
        </div>
    );
}
