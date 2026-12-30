# HAMSEDT 3D Digital Twin — Research Simulation v1.0

A clean, new browser-based 3D research simulator. It couples a procedural 3D landscape and animated generic quadruped with a Python simulation engine. Electrical outputs are calculated from explicit, configurable mathematical models; they are not random dashboard values.

## What this release does

- Three.js scene through React Three Fiber: procedural agricultural terrain, hills, mountain ridges, forest patches, paths, a solar array, a procedural quadruped and camera controls.
- Manual and automatic activity modes; start, pause, resume, reset and simulation speed controls.
- Python/FastAPI authoritative simulation clock and WebSocket state stream.
- Motion-derived mechanical excitation, simplified piezoelectric, triboelectric and electromagnetic kinetic harvester models.
- Solar PV model responding to simulated time, irradiance, cloud cover, panel orientation and temperature.
- Hybrid bus, battery SOC, configurable load, energy accounting and baseline rule-based load controller.
- Live charts, per-source power, cumulative energy, SOC, animal activity and simulation clock.
- Deterministic runs with configurable random seed and JSON configuration.

## Important scientific scope

This is a **simulation**, not measured animal electricity production. The generic gait and harvester coefficients are engineering assumptions that must be calibrated against measured mechanical/electrical data before making empirical claims. The animal is a procedural visual model, not a species-validated anatomical model. The initial solar model is a simplified PV approximation; detailed shading and circuit behaviour are future calibration/validation work.

The four harvesters are modeled as parallel conceptual subsystems. In a physical device, they may compete for the same mechanical input. Do not interpret their summed output as experimentally achievable until mechanical loading and coupling are measured and modeled.

## Requirements

- Python 3.10+
- Node.js 20+ and npm
- Windows 10/11, Linux or macOS

## Run on Windows PowerShell

Open two terminals.

### 1. Backend

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend health: http://127.0.0.1:8000/health  
API docs: http://127.0.0.1:8000/docs

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite (normally http://localhost:5173).

The Vite development server proxies `/api` and `/ws` to the Python backend. Start the backend first.

## Run tests

```powershell
cd backend
pytest -q
```

## Configuration

Edit `backend/config/default.json`. The API accepts simulation controls from the browser. The server is authoritative for physical state. The browser only animates the returned state and never invents power measurements.

## Model summary

- Generic gait excitation: `F(t) = F0 * activity * (1 + 0.18 sin(2π f t))`.
- Mechanical oscillator: `m x¨ + c x˙ + kx = F(t)`, integrated with a semi-implicit Euler step.
- Piezo: a calibrated equivalent transducer approximation `P = ηp * (F v)^2 / (Pscale + (F v)^2)`; voltage/current are derived from configured load resistance. This is a reduced-order model, not a full coupled piezoelectric constitutive solver.
- Triboelectric: contact-cycle charge/current approximation with configurable charge per cycle and load.
- Kinetic: generator output based on damped mechanical power and configured conversion efficiency.
- PV: `Pdc = Prated * (G/1000) * [1 + γ(Tcell - 25)] * ηsystem`, clipped to rated output and nonnegative.
- Battery: energy state updated from bus power minus load, with charge/discharge efficiencies and SOC bounds.

All model coefficients are in the configuration file and should be treated as provisional.

## Project layout

```text
HAMSEDT_3D_DigitalTwin/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── engine.py
│   │   └── schemas.py
│   ├── config/default.json
│   ├── tests/test_engine.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── styles.css
│   │   ├── components/World.tsx
│   │   ├── components/Animal.tsx
│   │   ├── components/Hud.tsx
│   │   └── lib/socket.ts
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
└── README.md
```
