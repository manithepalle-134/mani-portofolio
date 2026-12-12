document.addEventListener("DOMContentLoaded", () => {
    const cursorDot = document.getElementById("cursor-dot");
    const cursorRing = document.getElementById("cursor-ring");
    const tiltCards = document.querySelectorAll("[data-tilt]");

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;

    // =========================================================================
    // 0. 3D CINEMATIC NEON MOTION BACKGROUND (Perspective Grid + Warp Stars +
    //    Floating 3D Neon Wireframe Polyhedra + Interactive Camera Parallax)
    // =========================================================================
    const canvas = document.getElementById("bg-canvas");
    const ctx = canvas.getContext("2d");

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    window.addEventListener("resize", () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });

    const neonPalette = ["#00f3ff", "#ff007f", "#00ff88", "#9d00ff"];

    // 3D Warp Particles
    const particles = Array.from({ length: 140 }, () => ({
        x: (Math.random() - 0.5) * 2400,
        y: (Math.random() - 0.5) * 1600,
        z: Math.random() * 2000 + 100,
        size: Math.random() * 2.2 + 0.8,
        color: neonPalette[Math.floor(Math.random() * neonPalette.length)]
    }));

    // 3D Wireframe Geometric Shapes (Octahedrons & Cubes)
    const shapes = Array.from({ length: 7 }, (_, i) => ({
        x: (Math.random() - 0.5) * 1500,
        y: (Math.random() - 0.5) * 900,
        z: 350 + i * 240,
        radius: 45 + Math.random() * 55,
        rotX: Math.random() * Math.PI,
        rotY: Math.random() * Math.PI,
        rotZ: Math.random() * Math.PI,
        dRotX: (Math.random() - 0.5) * 0.015,
        dRotY: (Math.random() - 0.5) * 0.015,
        dRotZ: (Math.random() - 0.5) * 0.012,
        speedZ: 1.4 + Math.random() * 1.2,
        color: neonPalette[i % neonPalette.length],
        type: i % 2 === 0 ? "octahedron" : "cube"
    }));

    function project3D(x, y, z, camX, camY) {
        const fov = 550;
        const scale = fov / (fov + z);
        return {
            x: width / 2 + (x - camX) * scale,
            y: height / 2 + (y - camY) * scale,
            scale
        };
    }

    function rotateVertex(v, rx, ry, rz) {
        let { x, y, z } = v;
        // Rotate X
        let y1 = y * Math.cos(rx) - z * Math.sin(rx);
        let z1 = y * Math.sin(rx) + z * Math.cos(rx);
        y = y1;
        z = z1;
        // Rotate Y
        let x2 = x * Math.cos(ry) + z * Math.sin(ry);
        let z2 = -x * Math.sin(ry) + z * Math.cos(ry);
        x = x2;
        z = z2;
        // Rotate Z
        let x3 = x * Math.cos(rz) - y * Math.sin(rz);
        let y3 = x * Math.sin(rz) + y * Math.cos(rz);
        return { x: x3, y: y3, z };
    }

    function drawWireframeShape(shape, camX, camY) {
        const r = shape.radius;
        let vertices = [];
        let edges = [];

        if (shape.type === "octahedron") {
            vertices = [
                { x: 0, y: -r, z: 0 },
                { x: 0, y: r, z: 0 },
                { x: -r, y: 0, z: 0 },
                { x: r, y: 0, z: 0 },
                { x: 0, y: 0, z: -r },
                { x: 0, y: 0, z: r }
            ];
            edges = [
                [0, 2], [0, 3], [0, 4], [0, 5],
                [1, 2], [1, 3], [1, 4], [1, 5],
                [2, 4], [4, 3], [3, 5], [5, 2]
            ];
        } else {
            const s = r * 0.72;
            vertices = [
                { x: -s, y: -s, z: -s }, { x: s, y: -s, z: -s },
                { x: s, y: s, z: -s }, { x: -s, y: s, z: -s },
                { x: -s, y: -s, z: s }, { x: s, y: -s, z: s },
                { x: s, y: s, z: s }, { x: -s, y: s, z: s }
            ];
            edges = [
                [0, 1], [1, 2], [2, 3], [3, 0],
                [4, 5], [5, 6], [6, 7], [7, 4],
                [0, 4], [1, 5], [2, 6], [3, 7]
            ];
        }

        const projected = vertices.map((v) => {
            const rot = rotateVertex(v, shape.rotX, shape.rotY, shape.rotZ);
            return project3D(shape.x + rot.x, shape.y + rot.y, shape.z + rot.z, camX, camY);
        });

        const alpha = Math.max(0, Math.min(0.65, 1 - shape.z / 2100));
        ctx.save();
        ctx.strokeStyle = shape.color;
        ctx.shadowColor = shape.color;
        ctx.shadowBlur = 14;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 1.4;

        ctx.beginPath();
        edges.forEach(([a, b]) => {
            ctx.moveTo(projected[a].x, projected[a].y);
            ctx.lineTo(projected[b].x, projected[b].y);
        });
        ctx.stroke();
        ctx.restore();
    }

    let gridOffset = 0;
    let camX = 0;
    let camY = 0;

    function render3DBackground() {
        ctx.clearRect(0, 0, width, height);

        // Smooth camera parallax synced with cursor/touch & scroll
        const targetCamX = (mouseX - width / 2) * 0.45;
        const targetCamY = (mouseY - height / 2) * 0.35 + window.scrollY * 0.15;
        camX += (targetCamX - camX) * 0.05;
        camY += (targetCamY - camY) * 0.05;

        // 1. 3D Cinematic Neon Cyber-Grid Floor & Ceiling
        gridOffset = (gridOffset + 2.2) % 100;
        const horizonY = height * 0.52 - camY * 0.12;

        ctx.save();
        ctx.strokeStyle = "rgba(0, 243, 255, 0.16)";
        ctx.lineWidth = 1;

        // Perspective Vertical Lines (Floor)
        for (let gx = -1800; gx <= 1800; gx += 150) {
            const pNear = project3D(gx, 320, 50, camX * 0.6, 0);
            const pFar = project3D(gx, 320, 2200, camX * 0.6, 0);
            ctx.beginPath();
            ctx.moveTo(pNear.x, Math.max(horizonY, pNear.y));
            ctx.lineTo(pFar.x, horizonY);
            ctx.stroke();
        }

        // Moving Horizontal Depth Lines (Floor)
        for (let gz = 100; gz <= 2200; gz += 100) {
            const zPos = gz - gridOffset;
            if (zPos <= 20) continue;
            const pLeft = project3D(-1800, 320, zPos, camX * 0.6, 0);
            const pRight = project3D(1800, 320, zPos, camX * 0.6, 0);
            const lineAlpha = Math.max(0.02, 0.28 * (1 - zPos / 2200));
            ctx.strokeStyle = `rgba(255, 0, 127, ${lineAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(pLeft.x, pLeft.y);
            ctx.lineTo(pRight.x, pRight.y);
            ctx.stroke();
        }
        ctx.restore();

        // 2. 3D Warp Neon Particles
        particles.forEach((p) => {
            p.z -= 3.2;
            if (p.z <= 20) {
                p.z = 2100;
                p.x = (Math.random() - 0.5) * 2400;
                p.y = (Math.random() - 0.5) * 1600;
            }

            const proj = project3D(p.x, p.y, p.z, camX, camY);
            const prevProj = project3D(p.x, p.y, p.z + 28, camX, camY);
            const alpha = Math.max(0.1, 1 - p.z / 2100);

            ctx.save();
            ctx.strokeStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 10;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = Math.max(0.8, p.size * proj.scale * 1.8);
            ctx.beginPath();
            ctx.moveTo(prevProj.x, prevProj.y);
            ctx.lineTo(proj.x, proj.y);
            ctx.stroke();
            ctx.restore();
        });

        // 3. Floating 3D Rotating Wireframe Objects
        shapes.forEach((s) => {
            s.rotX += s.dRotX;
            s.rotY += s.dRotY;
            s.rotZ += s.dRotZ;
            s.z -= s.speedZ;
            if (s.z <= 40) {
                s.z = 2050;
                s.x = (Math.random() - 0.5) * 1500;
                s.y = (Math.random() - 0.5) * 900;
            }
            drawWireframeShape(s, camX, camY);
        });

        requestAnimationFrame(render3DBackground);
    }
    render3DBackground();

    // =========================================================================
    // 1. SMOOTH CURSOR DOT & TRAILING RING MOVEMENT (MOUSE)
    // =========================================================================
    window.addEventListener("mousemove", (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        cursorDot.style.left = `${mouseX}px`;
        cursorDot.style.top = `${mouseY}px`;
    });

    function animateRing() {
        ringX += (mouseX - ringX) * 0.18;
        ringY += (mouseY - ringY) * 0.18;
        cursorRing.style.left = `${ringX}px`;
        cursorRing.style.top = `${ringY}px`;
        requestAnimationFrame(animateRing);
    }
    animateRing();

    // =========================================================================
    // 2. HAND TOUCH SUPPORT (MOBILE / TOUCHSCREENS) WITH SIMPLE DOT & PULSE
    // =========================================================================
    function spawnTouchDot(x, y) {
        cursorDot.style.left = `${x}px`;
        cursorDot.style.top = `${y}px`;
        cursorRing.style.left = `${x}px`;
        cursorRing.style.top = `${y}px`;

        const pulse = document.createElement("div");
        pulse.className = "touch-pulse";
        pulse.style.left = `${x}px`;
        pulse.style.top = `${y}px`;
        document.body.appendChild(pulse);
        setTimeout(() => pulse.remove(), 600);
    }

    window.addEventListener("touchstart", (e) => {
        const touch = e.touches[0];
        mouseX = touch.clientX;
        mouseY = touch.clientY;
        spawnTouchDot(mouseX, mouseY);
    }, { passive: true });

    window.addEventListener("touchmove", (e) => {
        const touch = e.touches[0];
        mouseX = touch.clientX;
        mouseY = touch.clientY;
        cursorDot.style.left = `${mouseX}px`;
        cursorDot.style.top = `${mouseY}px`;
    }, { passive: true });

    // =========================================================================
    // 3. 3D CINEMATIC TILT PHYSICS ON MOUSE HOVER & HAND TOUCH
    // =========================================================================
    function apply3DTilt(card, clientX, clientY) {
        const rect = card.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        card.style.setProperty("--mouse-x", `${x}px`);
        card.style.setProperty("--mouse-y", `${y}px`);

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        const rotateX = ((y - centerY) / centerY) * -14;
        const rotateY = ((x - centerX) / centerX) * 14;

        card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.03, 1.03, 1.03)`;
        card.classList.add("is-touched");
        cursorDot.classList.add("active-touch");
        cursorRing.classList.add("active-touch");
    }

    function reset3DTilt(card) {
        card.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
        card.classList.remove("is-touched");
        cursorDot.classList.remove("active-touch");
        cursorRing.classList.remove("active-touch");
    }

    tiltCards.forEach((card) => {
        card.addEventListener("mousemove", (e) => {
            apply3DTilt(card, e.clientX, e.clientY);
        });

        card.addEventListener("mouseleave", () => {
            reset3DTilt(card);
        });

        card.addEventListener("touchstart", (e) => {
            const touch = e.touches[0];
            apply3DTilt(card, touch.clientX, touch.clientY);
        }, { passive: true });

        card.addEventListener("touchmove", (e) => {
            const touch = e.touches[0];
            apply3DTilt(card, touch.clientX, touch.clientY);
        }, { passive: true });

        card.addEventListener("touchend", () => {
            reset3DTilt(card);
        });
    });

    // =========================================================================
    // 4. DIGITAL PERCENTAGE COUNTER & PROGRESS BAR ANIMATION ON SCROLL
    // =========================================================================
    const counters = document.querySelectorAll(".counter");
    const progressFills = document.querySelectorAll(".progress-fill");
    let animated = false;

    const eduObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting && !animated) {
                animated = true;

                progressFills.forEach((bar) => {
                    bar.style.width = bar.getAttribute("data-width");
                });

                counters.forEach((counter) => {
                    const target = parseFloat(counter.getAttribute("data-target"));
                    const duration = 1600;
                    const startTime = performance.now();

                    function updateCounter(currentTime) {
                        const elapsed = currentTime - startTime;
                        const progress = Math.min(elapsed / duration, 1);
                        const currentVal = (progress * target).toFixed(1);
                        counter.textContent = currentVal;

                        if (progress < 1) {
                            requestAnimationFrame(updateCounter);
                        } else {
                            counter.textContent = target.toFixed(1);
                        }
                    }
                    requestAnimationFrame(updateCounter);
                });
            }
        });
    }, { threshold: 0.3 });

    const eduSection = document.getElementById("education");
    if (eduSection) eduObserver.observe(eduSection);
});

// =========================================================================
// 5. LIGHTBOX MODAL FUNCTIONS FOR CERTIFICATE IMAGES
// =========================================================================
function openModal(imgSrc, captionText) {
    const modal = document.getElementById("cert-modal");
    const modalImg = document.getElementById("modal-img");
    const modalCaption = document.getElementById("modal-caption");

    modalImg.src = imgSrc;
    modalCaption.textContent = captionText;
    modal.style.display = "flex";
}

function closeModal() {
    document.getElementById("cert-modal").style.display = "none";
}
