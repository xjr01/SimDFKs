/* Each clip has a matching MP4 and JPEG named after its ID. Duration is in video seconds. */
(function (root) {
  "use strict";
  const video = (id, width, height, duration, fps, method, role) => ({
    id, width, height, duration, fps, method, role
  });
  const ours = (id, width, height, duration, fps, detail) => ({
    ...video(id, width, height, duration, fps, "SimDFKs", "ours"), detail
  });
  const data = [
    {
      id: "vortices", number: "01", title: "Vortex preservation",
      description: "How long do vortices stay distinct as they pass one another, stretch, and form thin filaments?",
      scenes: [
        {
          id: "leapfrog-2d", number: "01", title: "Leapfrogging vortices", dimension: "2D", field: "Vorticity", layout: "split",
          description: "Two pairs of counter-rotating vortices repeatedly pass through one another. The cores remain distinct until their fifth leap, when like-signed vortices merge.",
          groups: [{ id: "leapfrog-2d-player", layout: "single", videos: [ours("leapfrog-2d-ours", 1152, 1248, 16, 100, "2.5× simulation speed")] }]
        },
        {
          id: "taylor-vortex", number: "02", title: "Taylor vortex", dimension: "2D", field: "Vorticity", layout: "comparison",
          description: "Two like-signed vortices rotate and stretch into thin filaments. Compare their evolution with the vortex-in-cell reference.",
          note: "Euler-512 and Euler-1281 use MAC grids of 512 × 512 and 1,281 × 1,281 cells, respectively.",
          groups: [{ id: "taylor-comparison", layout: "taylor", videos: [
            ours("taylor-ours", 640, 480, 4, 100),
            video("taylor-reference", 640, 480, 4, 100, "Vortex-in-cell", "reference"),
            video("taylor-insr", 640, 480, 4.01, 100, "INSR"),
            video("taylor-euler-512", 640, 480, 4, 100, "Euler-512"),
            video("taylor-euler-1281", 640, 480, 4, 100, "Euler-1281")
          ] }]
        },
        {
          id: "leapfrog-3d", number: "03", title: "Leapfrogging vortex rings", dimension: "3D", field: "Vortex rings", layout: "comparison",
          description: "Two coaxial rings of unequal radii exchange positions as they travel. This comparison tests how long each method preserves coherent rings through successive leaps.",
          note: "All five videos show the first 14.12 seconds, the duration of the shortest recording.",
          groups: [{ id: "rings-comparison", layout: "rings", videos: [
            ours("rings-ours", 1542, 762, 14.12, 50),
            video("rings-covector", 1542, 762, 14.12, 50, "Covector fluids"),
            video("rings-nfm", 1542, 762, 14.12, 50, "Neural Flow Maps (NFM)"),
            video("rings-vpfm", 1542, 762, 14.12, 50, "Vortex Particle Flow Maps (VPFM)"),
            video("rings-gaussian", 1542, 762, 14.12, 50, "Gaussian fluids")
          ] }]
        }
      ]
    },
    {
      id: "boundaries", number: "02", title: "Boundary conditions",
      description: "A fixed cylinder and a rotating cross generate vorticity at their surfaces.",
      scenes: [
        {
          id: "karman", number: "04", title: "Kármán vortex street", dimension: "2D", field: "Vorticity", layout: "comparison",
          description: "A uniform inflow passes a stationary circular obstacle. Vorticity rolls up and sheds alternately from its two sides, forming a staggered wake downstream.",
          note: "Stable and Circulation Preserving Fluids (SCPF) provides the reference. Each video retains its own vorticity color scale.",
          groups: [{ id: "karman-comparison", layout: "two", videos: [
            ours("karman-ours", 1920, 864, 10.05, 20),
            video("karman-reference", 1920, 864, 10.05, 20, "SCPF", "reference"),
            video("karman-gaussian", 1920, 864, 10.05, 20, "Gaussian fluids"),
            video("karman-nmc", 1920, 864, 10.05, 20, "NMC")
          ] }]
        },
        {
          id: "rotating-cross", number: "05", title: "Rotating cross", dimension: "2D", field: "Vorticity", layout: "split",
          description: "A cross rotates inside a closed container with free-slip, no-penetration boundaries. Tip vortices roll into four coherent cores, surrounded by thin filaments.",
          groups: [{ id: "cross-player", layout: "single", videos: [ours("cross-ours", 1152, 1248, 5.02, 100)] }]
        }
      ]
    },
    {
      id: "incompressibility", number: "03", title: "Incompressibility",
      description: "In a closed vessel, the upward flow through the side gaps must balance the volume a descending piston displaces.",
      scenes: [
        {
          id: "piston", number: "06", title: "Piston", dimension: "2D", field: "Vorticity", layout: "comparison",
          description: "As the piston descends, fluid rises through the narrow gaps at both edges and recirculates above the piston. Compare the vortices that form at its upper corners with the covector fluids reference.",
          note: "SimDFKs and covector fluids share a vorticity color scale. Gaussian fluids uses a narrower range.",
          groups: [{ id: "piston-comparison", layout: "three", videos: [
            ours("piston-ours", 1152, 1248, 10.05, 20),
            video("piston-covector", 1152, 1248, 10.05, 20, "Covector fluids", "reference"),
            video("piston-gaussian", 1152, 1248, 10.05, 20, "Gaussian fluids")
          ] }]
        }
      ]
    },
    {
      id: "smoke", number: "04", title: "Buoyant smoke",
      description: "These two experiments track how buoyancy transports smoke in two and three dimensions.",
      scenes: [
        {
          id: "rising-smoke", number: "07", title: "Rising smoke", dimension: "2D", field: "Smoke density", layout: "comparison",
          description: "An initially circular puff rises under buoyancy in a closed square domain and develops a mushroom-shaped plume. The smoke is seeded once, without subsequent reinjection.",
          note: "These short sequences start at 0.25× playback speed for easier inspection.",
          groups: [{ id: "smoke-comparison", layout: "three", rate: 0.25, videos: [
            ours("smoke-ours", 400, 400, 1, 100),
            video("smoke-covector", 370, 370, 1, 100, "Covector fluids"),
            video("smoke-gaussian", 400, 400, 1, 100, "Gaussian fluids")
          ] }]
        },
        {
          id: "smoky-sphere", number: "08", title: "Smoky sphere", dimension: "3D", field: "Smoke density", layout: "comparison",
          description: "A buoyant puff flows around a stationary sphere, wraps around the obstacle, and develops folds and billows as it rises into a widening cloud.",
          variants: [
            { label: "Slow motion · 0.5×", group: { id: "sphere-slow", layout: "cinema", videos: [ours("sphere-slow-ours", 1920, 1080, 4, 25, "0.5× simulation speed")] } },
            { label: "Original speed", group: { id: "sphere-original", layout: "cinema", videos: [ours("sphere-original-ours", 1920, 1080, 2, 50, "1× simulation speed")] } }
          ]
        }
      ]
    },
    {
      id: "harmonic", number: "05", title: "Harmonic components",
      description: "In a fluid region with multiple obstacles, velocity depends on boundary conditions and harmonic components as well as vorticity.",
      scenes: [
        {
          id: "vortices-pass", number: "09", title: "Vortex passage", dimension: "2D", field: "Vorticity", layout: "comparison",
          description: "A counter-rotating vortex pair approaches the gap between two circular obstacles. SimDFKs carries the pair coherently through the gap, while the Biot–Savart vortex-particle baseline separates the cores and sends them around the outer sides.",
          note: "The Biot–Savart baseline uses Kelvin images and a circulation correction. The videos retain their method-specific vorticity color scales.",
          groups: [{ id: "passage-comparison", layout: "two", videos: [
            ours("passage-ours", 1920, 2018, 3.01, 100),
            video("passage-biot-savart", 1920, 2018, 3.01, 100, "Biot–Savart")
          ] }]
        }
      ]
    },
    {
      id: "recovery", number: "06", title: "Simulation recovery",
      description: "Advection links sparse vorticity observations across frames to recover a coherent sequence of flow fields.",
      scenes: [
        {
          id: "taylor-recovery", number: "10", title: "Taylor-vortex sequence recovery", dimension: "2D", field: "Vorticity", layout: "comparison",
          description: "We fit each frame independently using 10% of its vorticity samples. These fits serve as the baseline and initialize 30 rounds of advective filtering and refitting. Filtering and normalization use only the retained observations. We use the complete PFM fields only to evaluate the recovered sequence.",
          note: "From left to right, the panels show the PFM reference, the retained observations, the independent fit, and the recovered sequence.",
          groups: [{ id: "taylor-recovery-player", layout: "single", videos: [
            {
              id: "taylor-recovery-fourway",
              width: 1860, height: 480, duration: 3.333333, fps: 30,
              method: "Observation-only recovery · Four-way comparison",
              detail: "PFM frames 100–199 · 10% observations · 30 filtering rounds · 30 fps"
            }
          ] }]
        }
      ]
    }
  ];
  root.SIMDFKS_DEMOS = data;
  if (typeof module !== "undefined" && module.exports) module.exports = data;
})(typeof window !== "undefined" ? window : globalThis);
