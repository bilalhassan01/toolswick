/* Toolswick Glass Motion v5 — Three.js 3D Hero Emblem + GSAP ScrollTrigger Animations */
(function () {
  "use strict";

  var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) return;

  function initHero3D() {
    if (!document.body || document.body.getAttribute("data-home") !== "1") return;
    if (!window.THREE) return;

    var header = document.querySelector(".desk-header .desk-title-row > div");
    if (!header || document.getElementById("twHero3d")) return;

    var box = document.createElement("div");
    box.id = "twHero3d";
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = "width:96px;height:96px;margin:0 auto 8px;pointer-events:none;position:relative;";
    header.insertBefore(box, header.firstChild);

    try {
      var THREE = window.THREE;
      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      camera.position.z = 3.5;

      var renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(96, 96);
      box.appendChild(renderer.domElement);

      var group = new THREE.Group();
      scene.add(group);

      // Core faceted gem (icosahedron)
      var geo = new THREE.IcosahedronGeometry(0.92, 0);
      var mat = new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.35,
        metalness: 0.45,
        roughness: 0.18,
        flatShading: true
      });
      var mesh = new THREE.Mesh(geo, mat);
      group.add(mesh);

      // Wireframe highlight cage
      var wireGeo = new THREE.IcosahedronGeometry(0.96, 0);
      var wireMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        wireframe: true,
        transparent: true,
        opacity: 0.45
      });
      group.add(new THREE.Mesh(wireGeo, wireMat));

      // Orbital ring
      var ringGeo = new THREE.TorusGeometry(1.32, 0.032, 12, 48);
      var ringMat = new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x7c3aed,
        emissiveIntensity: 0.4,
        metalness: 0.6,
        roughness: 0.2
      });
      var ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2.6;
      ring.rotation.y = Math.PI / 6;
      group.add(ring);

      // Lighting
      scene.add(new THREE.AmbientLight(0xffffff, 0.85));
      var l1 = new THREE.DirectionalLight(0x38bdf8, 1.8);
      l1.position.set(3, 4, 4);
      scene.add(l1);
      var l2 = new THREE.DirectionalLight(0xc084fc, 1.4);
      l2.position.set(-4, -2, 2);
      scene.add(l2);

      var t = 0;
      function tick() {
        t += 0.012;
        group.rotation.y = t;
        group.rotation.x = Math.sin(t * 0.7) * 0.22;
        ring.rotation.z = -t * 0.6;
        renderer.render(scene, camera);
        requestAnimationFrame(tick);
      }
      tick();
    } catch (e) {
      if (box.parentNode) box.parentNode.removeChild(box);
    }
  }

  function initScrollAnimations() {
    if (!window.gsap || !window.ScrollTrigger) return;
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // Animate sections coming in on scroll
    var sections = document.querySelectorAll(".tool-category-section, .prose, .tool-chain-section");
    sections.forEach(function (sec) {
      if (sec.hidden) return;
      var rect = sec.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) return;
      gsap.from(sec, {
        y: 24,
        opacity: 0,
        duration: 0.52,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: sec,
          start: "top 90%",
          once: true
        }
      });
    });

    // Batch fade-in for cards on scroll
    var cards = Array.prototype.slice.call(document.querySelectorAll(".cards .card"));
    var belowFold = cards.filter(function (c) {
      return c.getBoundingClientRect().top >= window.innerHeight * 0.95;
    });
    if (belowFold.length) {
      gsap.set(belowFold, { opacity: 0, y: 18 });
      ScrollTrigger.batch(belowFold, {
        start: "top 92%",
        once: true,
        onEnter: function (batch) {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            duration: 0.42,
            stagger: 0.03,
            ease: "power2.out",
            clearProps: "transform,opacity"
          });
        }
      });
    }
  }

  window.addEventListener("DOMContentLoaded", function () {
    initHero3D();
    initScrollAnimations();
  });
})();
