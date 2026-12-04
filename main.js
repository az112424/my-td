      const canvas = document.getElementById("game");
      const ctx = canvas.getContext("2d");
      const wrap = document.getElementById("canvasWrap");
      const overlay = document.getElementById("overlay");
      const title = document.getElementById("title");
      const subtitle = document.getElementById("subtitle");
      const startButton = document.getElementById("startButton");
      const scoreEl = document.getElementById("score");
      const bestEl = document.getElementById("best");

      let width = 0;
      let height = 0;
      let dpr = 1;
      let running = false;
      let lastTime = 0;
      let score = 0;
      let best = Number(localStorage.getItem("neonDriftBest") || 0);
      let spawnTimer = 0;
      let time = 0;
      let shake = 0;
      let particles = [];
      let enemies = [];
      let keys = {};

      const player = {
        x: 0,
        y: 0,
        radius: 12,
        trail: []
      };

      bestEl.textContent = formatScore(best);

      function formatScore(value) {
        return String(Math.floor(value)).padStart(4, "0");
      }

      function resize() {
        const rect = wrap.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (!running) {
          player.x = width / 2;
          player.y = height * 0.76;
        }
      }

      function resetGame() {
        score = 0;
        time = 0;
        spawnTimer = 0;
        shake = 0;
        particles = [];
        enemies = [];
        player.x = width / 2;
        player.y = height * 0.76;
        player.trail = [];
        scoreEl.textContent = "0000";
        running = true;
        overlay.classList.add("hidden");
        lastTime = performance.now();
      }

      function endGame() {
        running = false;
        shake = 14;
        burst(player.x, player.y, "#4deeea", 28);

        if (score > best) {
          best = Math.floor(score);
          localStorage.setItem("neonDriftBest", String(best));
          bestEl.textContent = formatScore(best);
        }

        title.innerHTML = "Run<br />Ended";
        subtitle.textContent = `Score ${formatScore(score)} · Best ${formatScore(best)}`;
        startButton.textContent = "Run Again";
        overlay.classList.remove("hidden");
      }

      function spawnEnemy() {
        const edge = Math.random();
        let x;
        let y;
        let vx;
        let vy;
        const speed = 85 + Math.min(time * 7, 190);
        const radius = 9 + Math.random() * 15;

        if (edge < 0.78) {
          x = radius + Math.random() * (width - radius * 2);
          y = -radius - 20;
          vx = (player.x - x) * 0.12 + (Math.random() - 0.5) * 45;
          vy = speed;
        } else {
          const fromLeft = Math.random() < 0.5;
          x = fromLeft ? -radius - 20 : width + radius + 20;
          y = radius + Math.random() * height * 0.55;
          vx = (fromLeft ? 1 : -1) * speed * 0.75;
          vy = (player.y - y) * 0.12;
        }

        enemies.push({ x, y, vx, vy, radius, rotation: Math.random() * Math.PI });
      }

      function burst(x, y, color, count) {
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 40 + Math.random() * 180;
          particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0.35 + Math.random() * 0.55,
            maxLife: 0.9,
            size: 1.5 + Math.random() * 3,
            color
          });
        }
      }

      function update(dt) {
        time += dt;
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnEnemy();
          spawnTimer = Math.max(0.18, 0.72 - time * 0.008);
        }

        const move = 310;
        let dx = 0;
        let dy = 0;
        if (keys.ArrowLeft || keys.a) dx -= 1;
        if (keys.ArrowRight || keys.d) dx += 1;
        if (keys.ArrowUp || keys.w) dy -= 1;
        if (keys.ArrowDown || keys.s) dy += 1;
        if (dx && dy) {
          dx *= 0.707;
          dy *= 0.707;
        }

        player.x = Math.max(player.radius, Math.min(width - player.radius, player.x + dx * move * dt));
        player.y = Math.max(player.radius, Math.min(height - player.radius, player.y + dy * move * dt));

        player.trail.unshift({ x: player.x, y: player.y });
        if (player.trail.length > 18) player.trail.pop();

        enemies.forEach((enemy) => {
          enemy.x += enemy.vx * dt;
          enemy.y += enemy.vy * dt;
          enemy.rotation += dt * 2.5;

          const distance = Math.hypot(player.x - enemy.x, player.y - enemy.y);
          if (distance < player.radius + enemy.radius * 0.72) {
            endGame();
          }
        });
        enemies = enemies.filter((enemy) =>
          enemy.x > -100 &&
          enemy.x < width + 100 &&
          enemy.y > -100 &&
          enemy.y < height + 100
        );

        particles.forEach((particle) => {
          particle.life -= dt;
          particle.x += particle.vx * dt;
          particle.y += particle.vy * dt;
          particle.vx *= 0.985;
          particle.vy *= 0.985;
        });
        particles = particles.filter((particle) => particle.life > 0);

        score += dt * 10;
        scoreEl.textContent = formatScore(score);
        if (shake > 0) shake -= dt * 30;
      }

      function drawGrid() {
        ctx.save();
        ctx.strokeStyle = "rgba(77, 238, 234, 0.055)";
        ctx.lineWidth = 1;
        const gridSize = 42;
        const offset = (time * 28) % gridSize;

        for (let y = -gridSize + offset; y < height + gridSize; y += gridSize) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        for (let x = 0; x < width; x += gridSize) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }

        ctx.strokeStyle = "rgba(254, 83, 187, 0.08)";
        ctx.beginPath();
        ctx.moveTo(width / 2, 0);
        ctx.lineTo(width / 2, height);
        ctx.stroke();
        ctx.restore();
      }

      function drawPlayer() {
        player.trail.forEach((point, index) => {
          const alpha = 1 - index / player.trail.length;
          ctx.beginPath();
          ctx.arc(point.x, point.y, player.radius * alpha * 0.62, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(77, 238, 234, ${alpha * 0.12})`;
          ctx.fill();
        });

        ctx.save();
        ctx.translate(player.x, player.y);
        ctx.rotate(time * 2);
        ctx.shadowColor = "#4deeea";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "#dffcff";
        ctx.beginPath();
        ctx.moveTo(player.radius, 0);
        ctx.lineTo(-player.radius * 0.7, player.radius * 0.7);
        ctx.lineTo(-player.radius * 0.35, 0);
        ctx.lineTo(-player.radius * 0.7, -player.radius * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      function drawEnemies() {
        enemies.forEach((enemy) => {
          ctx.save();
          ctx.translate(enemy.x, enemy.y);
          ctx.rotate(enemy.rotation);
          ctx.shadowColor = "#fe53bb";
          ctx.shadowBlur = 16;
          ctx.strokeStyle = "#fe53bb";
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const radius = i % 2 === 0 ? enemy.radius : enemy.radius * 0.55;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        });
      }

      function drawParticles() {
        particles.forEach((particle) => {
          ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
          ctx.fillStyle = particle.color;
          ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
        });
        ctx.globalAlpha = 1;
      }

      function draw() {
        ctx.clearRect(0, 0, width, height);

        ctx.save();
        if (shake > 0) {
          ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        }
        drawGrid();
        drawParticles();
        drawEnemies();
        drawPlayer();
        ctx.restore();
      }

      function loop(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.033);
        lastTime = now;
        if (running) update(dt);
        else if (particles.length) {
          particles.forEach((particle) => {
            particle.life -= dt;
            particle.x += particle.vx * dt;
            particle.y += particle.vy * dt;
          });
          particles = particles.filter((particle) => particle.life > 0);
        }
        draw();
        requestAnimationFrame(loop);
      }

      window.addEventListener("resize", resize);
      window.addEventListener("keydown", (event) => {
        keys[event.key.toLowerCase()] = true;
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(event.key)) {
          event.preventDefault();
        }
        if (!running && event.key === " ") resetGame();
      });
      window.addEventListener("keyup", (event) => {
        keys[event.key.toLowerCase()] = false;
      });

      canvas.addEventListener("pointerdown", (event) => {
        if (!running) return;
        canvas.setPointerCapture(event.pointerId);
        movePointer(event);
      });
      canvas.addEventListener("pointermove", (event) => {
        if (!running) return;
        movePointer(event);
      });

      function movePointer(event) {
        const rect = canvas.getBoundingClientRect();
        player.x = Math.max(player.radius, Math.min(width - player.radius, event.clientX - rect.left));
        player.y = Math.max(player.radius, Math.min(height - player.radius, event.clientY - rect.top));
      }

      startButton.addEventListener("click", resetGame);

      resize();
      requestAnimationFrame(loop);
