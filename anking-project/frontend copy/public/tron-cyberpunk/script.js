const canvas = document.getElementById("particle-field");
const ctx = canvas.getContext("2d");
const clock = document.getElementById("clock");
const terminalFeed = document.getElementById("terminalFeed");
const pulseToggle = document.getElementById("pulseToggle");
const metricValues = document.querySelectorAll(".metric-value");

let width = 0;
let height = 0;
let particles = [];
let mouse = { x: 0, y: 0, active: false };

const feedLines = [
  "Handshake accepted: neon corridor aligned.",
  "Energy rails primed across sector 07.",
  "Disc signature verified with zero packet loss.",
  "Horizon scanner reports stable portal bloom.",
  "Grid pulse ready. Awaiting operator input."
];

function resizeCanvas() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  createParticles();
}

function createParticles() {
  const count = Math.min(140, Math.max(54, Math.floor(width / 10)));
  particles = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.42,
    vy: Math.random() * 0.5 + 0.08,
    size: Math.random() * 1.8 + 0.4,
    hue: Math.random() > 0.82 ? 276 : 184,
    alpha: Math.random() * 0.55 + 0.18
  }));
}

function drawParticles() {
  ctx.clearRect(0, 0, width, height);

  particles.forEach((particle, index) => {
    particle.x += particle.vx;
    particle.y += particle.vy;

    if (particle.y > height + 12) particle.y = -12;
    if (particle.x < -12) particle.x = width + 12;
    if (particle.x > width + 12) particle.x = -12;

    if (mouse.active) {
      const dx = mouse.x - particle.x;
      const dy = mouse.y - particle.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 140) {
        particle.x -= dx * 0.0025;
        particle.y -= dy * 0.0025;
      }
    }

    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${particle.hue}, 100%, 62%, ${particle.alpha})`;
    ctx.shadowColor = `hsl(${particle.hue}, 100%, 62%)`;
    ctx.shadowBlur = 12;
    ctx.fill();

    for (let next = index + 1; next < particles.length; next += 1) {
      const other = particles[next];
      const distance = Math.hypot(particle.x - other.x, particle.y - other.y);
      if (distance < 92) {
        ctx.beginPath();
        ctx.moveTo(particle.x, particle.y);
        ctx.lineTo(other.x, other.y);
        ctx.strokeStyle = `rgba(34, 247, 255, ${0.12 * (1 - distance / 92)})`;
        ctx.lineWidth = 1;
        ctx.shadowBlur = 0;
        ctx.stroke();
      }
    }
  });

  requestAnimationFrame(drawParticles);
}

function updateClock() {
  const now = new Date();
  clock.textContent = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function animateMetrics() {
  metricValues.forEach((metric) => {
    const target = Number(metric.dataset.count);
    let value = 0;
    const increment = Math.max(1, Math.ceil(target / 70));

    const tick = () => {
      value = Math.min(target, value + increment);
      metric.textContent = `${value}`;
      if (value < target) requestAnimationFrame(tick);
    };

    tick();
  });
}

function cycleFeed() {
  let index = 0;

  const addLine = () => {
    const line = document.createElement("p");
    line.textContent = `> ${feedLines[index % feedLines.length]}`;
    terminalFeed.prepend(line);

    while (terminalFeed.children.length > 5) {
      terminalFeed.lastElementChild.remove();
    }

    index += 1;
  };

  feedLines.slice(0, 3).forEach((_, offset) => {
    setTimeout(addLine, offset * 280);
  });

  setInterval(addLine, 2600);
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("pointermove", (event) => {
  mouse = { x: event.clientX, y: event.clientY, active: true };
});
window.addEventListener("pointerleave", () => {
  mouse.active = false;
});

pulseToggle.addEventListener("click", () => {
  document.body.classList.toggle("pulse-mode");
});

resizeCanvas();
drawParticles();
updateClock();
setInterval(updateClock, 1000);
animateMetrics();
cycleFeed();
