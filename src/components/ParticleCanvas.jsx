import { useEffect, useRef } from 'react';

// Animated golden particles + white petals falling
export default function ParticleCanvas() {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    function resize() {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    // Create particles
    const particles = [];
    const COUNT = 38;

    function rand(min, max) { return Math.random() * (max - min) + min; }

    function createParticle() {
      const isPetal = Math.random() < 0.45;
      return {
        x: rand(0, canvas.width),
        y: rand(-100, -10),
        size: isPetal ? rand(4, 10) : rand(1.5, 3.5),
        speedY: rand(0.4, 1.2),
        speedX: rand(-0.4, 0.4),
        opacity: rand(0.3, 0.75),
        angle: rand(0, Math.PI * 2),
        angleSpeed: rand(-0.012, 0.012),
        isPetal,
        color: isPetal
          ? `rgba(255,255,255,${rand(0.4, 0.7)})`
          : `rgba(201,168,76,${rand(0.4, 0.75)})`,
        sway: rand(0.6, 1.8),
        swayOffset: rand(0, Math.PI * 2),
      };
    }

    for (let i = 0; i < COUNT; i++) {
      const p = createParticle();
      p.y = rand(0, window.innerHeight); // scatter initial positions
      particles.push(p);
    }

    let time = 0;

    function drawPetal(ctx, x, y, size, angle, color) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.55, size, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }

    function animate() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      time += 0.016;

      for (const p of particles) {
        p.y += p.speedY;
        p.x += p.speedX + Math.sin(time * p.sway + p.swayOffset) * 0.35;
        p.angle += p.angleSpeed;

        if (p.y > canvas.height + 20) {
          Object.assign(p, createParticle());
        }

        if (p.isPetal) {
          drawPetal(ctx, p.x, p.y, p.size, p.angle, p.color);
        } else {
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
          // sparkle cross
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 0.5;
          ctx.globalAlpha = p.opacity * 0.5;
          ctx.beginPath();
          ctx.moveTo(p.x - p.size * 2, p.y);
          ctx.lineTo(p.x + p.size * 2, p.y);
          ctx.moveTo(p.x, p.y - p.size * 2);
          ctx.lineTo(p.x, p.y + p.size * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      rafRef.current = requestAnimationFrame(animate);
    }

    animate();

    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      id="particles-canvas"
      style={{ pointerEvents: 'none', position: 'fixed', top: 0, left: 0, zIndex: 1 }}
      aria-hidden="true"
    />
  );
}
