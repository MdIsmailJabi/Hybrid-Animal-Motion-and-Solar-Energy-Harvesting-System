from app.engine import SimulationEngine

def test_step_returns_physical_state():
    e = SimulationEngine()
    s = e.step()
    assert s["time_s"] > 0
    assert s["bus_power_w"] >= 0
    assert 0 <= s["battery"]["soc"] <= 1
    assert set(s["sources"]) == {"solar_w", "piezoelectric_w", "triboelectric_w", "kinetic_w"}

def test_rest_reduces_motion_harvesters():
    e = SimulationEngine()
    e.activity_override = 0
    s = e.step()
    assert s["sources"]["piezoelectric_w"] == 0
    assert s["sources"]["triboelectric_w"] == 0
    assert s["sources"]["kinetic_w"] == 0

def test_clouds_reduce_solar():
    e1 = SimulationEngine()
    e2 = SimulationEngine()
    e1.cloud_override = 0
    e2.cloud_override = 1
    a = e1.step()
    b = e2.step()
    assert a["sources"]["solar_w"] >= b["sources"]["solar_w"]

def test_reset_stops_clock():
    e = SimulationEngine()
    e.step()
    e.reset()
    assert e.t == 0
    assert e.last is None
