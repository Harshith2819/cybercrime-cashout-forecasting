import React, { useEffect, useRef } from "react";

/**
 * LiquidCausticsBackground
 * Real-time optical caustics & chromatic dispersion canvas simulation
 * inspired by iyinchao/liquid-glass-studio.
 * Renders refractive light waves, caustic concentrations, and chromatic fringing.
 */
export default function LiquidCausticsBackground({ 
  intensity = 1.0, 
  speed = 1.0, 
  colorMode = "light", // 'light' | 'obsidian' | 'azure'
  interactive = true 
}) {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;
    let width = 0;
    let height = 0;
    let time = 0;

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    handleResize();
    window.addEventListener("resize", handleResize);

    const handleMouseMove = (e) => {
      if (!interactive) return;
      mouseRef.current.targetX = e.clientX / width;
      mouseRef.current.targetY = e.clientY / height;
    };
    window.addEventListener("mousemove", handleMouseMove);

    // Color palettes for caustics refraction
    const palettes = {
      light: {
        bgTop: "#f5f3ef",
        bgBottom: "#e6eaf5",
        causticTint: [225, 238, 255],
        highlight: [255, 255, 255],
        ambientBlob1: "rgba(195, 220, 255, 0.45)",
        ambientBlob2: "rgba(255, 218, 185, 0.35)",
        ambientBlob3: "rgba(215, 240, 235, 0.4)",
      },
      obsidian: {
        bgTop: "#0b0e14",
        bgBottom: "#131824",
        causticTint: [65, 120, 220],
        highlight: [160, 210, 255],
        ambientBlob1: "rgba(28, 55, 110, 0.35)",
        ambientBlob2: "rgba(110, 50, 95, 0.25)",
        ambientBlob3: "rgba(20, 75, 90, 0.3)",
      },
      azure: {
        bgTop: "#0d1b2a",
        bgBottom: "#1b263b",
        causticTint: [40, 180, 220],
        highlight: [200, 245, 255],
        ambientBlob1: "rgba(0, 119, 182, 0.35)",
        ambientBlob2: "rgba(114, 9, 183, 0.25)",
        ambientBlob3: "rgba(72, 202, 228, 0.3)",
      }
    };

    const render = () => {
      time += 0.008 * speed;

      // Mouse smooth interpolation
      mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.05;
      mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.05;

      const pal = palettes[colorMode] || palettes.light;

      // 1. Base Gradient
      const grad = ctx.createLinearGradient(0, 0, width * 0.5, height);
      grad.addColorStop(0, pal.bgTop);
      grad.addColorStop(1, pal.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // 2. Soft Ambient Fluid Blobs (Dynamic backdrop for liquid glass to refract)
      const mx = mouseRef.current.x * width;
      const my = mouseRef.current.y * height;

      // Blob 1 - Follows mouse smoothly with delay
      const b1x = mx * 0.4 + width * 0.3 + Math.sin(time * 0.8) * 120;
      const b1y = my * 0.4 + height * 0.3 + Math.cos(time * 0.6) * 100;
      const rad1 = ctx.createRadialGradient(b1x, b1y, 10, b1x, b1y, Math.min(width, height) * 0.45);
      rad1.addColorStop(0, pal.ambientBlob1);
      rad1.addColorStop(1, "transparent");
      ctx.fillStyle = rad1;
      ctx.fillRect(0, 0, width, height);

      // Blob 2 - Counter movement
      const b2x = width * 0.7 - mx * 0.2 + Math.cos(time * 0.5) * 140;
      const b2y = height * 0.6 - my * 0.2 + Math.sin(time * 0.7) * 120;
      const rad2 = ctx.createRadialGradient(b2x, b2y, 10, b2x, b2y, Math.min(width, height) * 0.5);
      rad2.addColorStop(0, pal.ambientBlob2);
      rad2.addColorStop(1, "transparent");
      ctx.fillStyle = rad2;
      ctx.fillRect(0, 0, width, height);

      // Blob 3 - Ambient center refraction
      const b3x = width * 0.5 + Math.sin(time * 0.4) * 160;
      const b3y = height * 0.45 + Math.cos(time * 0.5) * 90;
      const rad3 = ctx.createRadialGradient(b3x, b3y, 20, b3x, b3y, Math.min(width, height) * 0.38);
      rad3.addColorStop(0, pal.ambientBlob3);
      rad3.addColorStop(1, "transparent");
      ctx.fillStyle = rad3;
      ctx.fillRect(0, 0, width, height);

      // 3. Optical Caustics Overlay (Water / Liquid Glass refraction lines)
      // We generate fluid caustic meshes by drawing soft refractive wave curves
      ctx.save();
      ctx.globalCompositeOperation = colorMode === "light" ? "overlay" : "screen";
      ctx.globalAlpha = 0.22 * intensity;

      const waveCount = 5;
      for (let w = 0; w < waveCount; w++) {
        ctx.beginPath();
        const freq = 0.0018 + w * 0.0008;
        const phase = time * (1.2 + w * 0.4);
        const yOffset = height * (0.2 + (w / waveCount) * 0.7);

        ctx.moveTo(0, yOffset);
        for (let x = 0; x <= width; x += 30) {
          // Dual harmonic wave + mouse ripple distortion
          const distToMouse = Math.hypot(x - mx, yOffset - my);
          const mouseRipple = Math.sin(distToMouse * 0.012 - time * 2) * Math.max(0, 28 - distToMouse * 0.04);

          const y = yOffset +
            Math.sin(x * freq + phase) * 28 +
            Math.cos(x * freq * 1.5 - phase * 0.8) * 18 +
            mouseRipple;

          ctx.lineTo(x, y);
        }

        ctx.lineWidth = 14 + w * 4;
        ctx.strokeStyle = `rgba(${pal.causticTint[0]}, ${pal.causticTint[1]}, ${pal.causticTint[2]}, 0.35)`;
        ctx.lineCap = "round";
        ctx.stroke();

        // High-frequency specular center caustic beam
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = `rgba(${pal.highlight[0]}, ${pal.highlight[1]}, ${pal.highlight[2]}, 0.55)`;
        ctx.stroke();
      }

      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [intensity, speed, colorMode, interactive]);

  return (
    <canvas
      ref={canvasRef}
      className="liquid-caustics-canvas"
      aria-hidden="true"
    />
  );
}
