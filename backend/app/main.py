import asyncio, json
from pathlib import Path
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from .engine import SimulationEngine, load_config
from .schemas import StartRequest, ControlRequest

app = FastAPI(title="HAMSEDT 3D Digital Twin API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True,
                   allow_methods=["*"], allow_headers=["*"])

engine = SimulationEngine()
running = False
session_mode = "auto"
clients = set()
lock = asyncio.Lock()

@app.get("/health")
async def health():
    return {"status": "ok", "service": "HAMSEDT", "version": "1.0.0"}

@app.get("/api/v1/config")
async def config():
    return load_config()

@app.get("/api/v1/terrain")
async def terrain():
    # Lightweight procedural heightfield; browser can render this directly.
    import math
    size, span = 96, 100.0
    heights = []
    for iz in range(size):
        row = []
        z = (iz/(size-1)-0.5)*span
        for ix in range(size):
            x = (ix/(size-1)-0.5)*span
            hills = 2.6*math.sin(x*0.075)*math.cos(z*0.062)
            ridge = 5.2*math.exp(-((x-24)**2)/210.0) * math.cos(z*0.035)
            mountain = 9.0*math.exp(-(((x+28)**2)/260.0 + ((z-8)**2)/900.0))
            field = 0.25*math.sin(x*0.19)*math.sin(z*0.16)
            row.append(round(hills+ridge+mountain+field, 3))
        heights.append(row)
    return {"size": size, "span": span, "heights": heights}

@app.post("/api/v1/start")
async def start(req: StartRequest):
    global running, engine, session_mode
    async with lock:
        engine = SimulationEngine(seed=req.seed)
        engine.mode = req.mode
        engine.speed = req.speed
        session_mode = req.mode
        running = True
    return {"status": "running", "mode": req.mode, "speed": req.speed}

@app.post("/api/v1/pause")
async def pause():
    global running
    running = False
    return {"status": "paused"}

@app.post("/api/v1/resume")
async def resume():
    global running
    running = True
    return {"status": "running"}

@app.post("/api/v1/reset")
async def reset():
    global running, engine
    running = False
    engine = SimulationEngine()
    return {"status": "reset"}

@app.post("/api/v1/control")
async def control(req: ControlRequest):
    if req.activity is not None: engine.activity_override = req.activity
    if req.gait_frequency_hz is not None: engine.cfg["animal"]["gait_frequency_hz"] = req.gait_frequency_hz
    if req.cloud_cover is not None: engine.cloud_override = req.cloud_cover
    if req.load_power_w is not None: engine.load_override = req.load_power_w
    if req.mode is not None: engine.mode = req.mode
    if req.speed is not None: engine.speed = req.speed
    return {"status": "updated"}

@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()
    clients.add(ws)
    try:
        await ws.send_json({"type": "connected", "message": "HAMSEDT simulation stream ready"})
        while True:
            try:
                msg = await asyncio.wait_for(ws.receive_text(), timeout=0.01)
                data = json.loads(msg)
                cmd = data.get("cmd")
                if cmd == "start":
                    global running
                    running = True
                elif cmd == "pause": running = False
                elif cmd == "resume": running = True
                elif cmd == "reset":
                    running = False
                    engine.reset()
            except asyncio.TimeoutError:
                pass
            if running:
                state = engine.step(engine.cfg["dt"] * engine.speed)
                await ws.send_json({"type": "state", "data": state})
            else:
                await asyncio.sleep(0.05)
    except WebSocketDisconnect:
        pass
    finally:
        clients.discard(ws)
