import json, math
from pathlib import Path
import numpy as np

CONFIG_PATH = Path(__file__).resolve().parents[1] / "config" / "default.json"

def load_config():
    return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))

class SimulationEngine:
    def __init__(self, config=None, seed=42):
        self.cfg = config or load_config()
        self.rng = np.random.default_rng(seed)
        self.reset()

    def reset(self):
        self.t = 0.0
        self.soc = float(self.cfg["battery"]["initial_soc"])
        self.x = 0.0
        self.v = 0.0
        self.last = None
        self.total_harvested_wh = 0.0
        self.total_load_wh = 0.0
        self.mode = "auto"
        self.activity_override = None
        self.load_override = None
        self.cloud_override = None
        self.speed = 1.0

    @staticmethod
    def clamp(x, lo, hi):
        return max(lo, min(hi, x))

    def _activity(self):
        if self.activity_override is not None:
            return self.activity_override
        # Automatic schedule: active during daylight; rest intervals are deterministic.
        phase = self.t % 180.0
        if self.mode == "manual":
            return float(self.cfg["animal"]["activity"])
        return 0.0 if 115.0 <= phase < 140.0 else float(self.cfg["animal"]["activity"])

    def step(self, dt=None):
        c = self.cfg
        dt = float(dt or c["dt"])
        self.t += dt
        activity = self._activity()
        gait = float(c["animal"]["gait_frequency_hz"])
        if self.mode == "auto" and activity > 0:
            gait *= 1.0 + 0.08 * math.sin(self.t * 0.07)

        # Generic gait excitation and reduced-order mechanical oscillator.
        osc = c["oscillator"]
        force = c["animal"]["stride_force_n"] * activity * (1.0 + 0.18 * math.sin(2*math.pi*gait*self.t))
        accel = (force - osc["damping_ns_m"]*self.v - osc["stiffness_n_m"]*self.x) / osc["mass_kg"]
        self.v += accel * dt
        self.x += self.v * dt
        mechanical_power = max(0.0, abs(force * self.v))

        # Reduced-order harvester models. Coefficients are calibration parameters.
        pz = c["piezo"]
        piezo_w = pz["efficiency"] * (mechanical_power**2) / (pz["power_scale_w2"] + mechanical_power**2) if activity > 0 else 0.0
        piezo_v = math.sqrt(max(0.0, piezo_w * pz["load_ohm"]))
        piezo_i = piezo_v / pz["load_ohm"]

        tr = c["tribo"]
        tribo_i = tr["charge_per_cycle_c"] * gait * activity
        tribo_w = min((tr["voltage_v"]**2 / tr["load_ohm"]), tr["voltage_v"]*tribo_i) * tr["efficiency"]

        kin = c["kinetic"]
        kinetic_w = min(kin["max_power_w"], mechanical_power * kin["efficiency"]) if activity > 0 else 0.0

        # Solar: daylight profile + cloud attenuation + temperature correction.
        env = c["environment"]
        hour = (env["start_hour"] + self.t / 3600.0) % 24.0
        solar_elevation_factor = max(0.0, math.sin(math.pi * (hour - 6.0) / 12.0))
        cloud = self.cloud_override if self.cloud_override is not None else env["cloud_cover"]
        irradiance = env["irradiance_peak_w_m2"] * solar_elevation_factor * (1.0 - 0.78*cloud)
        temp = c["solar"]["ambient_temp_c"] + 18.0 * (irradiance / 1000.0)
        pv = c["solar"]
        pv_w = pv["rated_power_w"] * (irradiance/1000.0) * (1 + pv["temperature_coefficient_per_c"]*(temp-25.0)) * pv["system_efficiency"]
        pv_w = self.clamp(pv_w, 0.0, pv["rated_power_w"])

        # Conditioning efficiency and hybrid bus.
        eta_conditioning = {"solar": 0.94, "piezo": 0.78, "tribo": 0.72, "kinetic": 0.86}
        source = {
            "solar": pv_w * eta_conditioning["solar"],
            "piezo": piezo_w * eta_conditioning["piezo"],
            "triboelectric": tribo_w * eta_conditioning["tribo"],
            "kinetic": kinetic_w * eta_conditioning["kinetic"],
        }
        bus_w = sum(source.values())

        # Rule-based load manager: critical load first; defer flexible base load under low SOC.
        bat = c["battery"]
        load_cfg = c["load"]
        requested_load = self.load_override if self.load_override is not None else load_cfg["base_power_w"]
        critical = load_cfg["critical_power_w"]
        flexible = max(0.0, requested_load - critical)
        if self.soc < 0.22:
            served_load = critical
        elif self.soc < 0.38:
            served_load = critical + 0.35*flexible
        else:
            served_load = requested_load

        net = bus_w - served_load
        capacity = bat["capacity_wh"]
        if net >= 0:
            charge_w = min(net, bat["max_charge_w"])
            self.soc += charge_w * dt / 3600.0 * bat["charge_efficiency"] / capacity
        else:
            demand_w = min(-net, bat["max_discharge_w"])
            self.soc -= demand_w * dt / 3600.0 / (bat["discharge_efficiency"] * capacity)
        self.soc = self.clamp(self.soc, bat["min_soc"], bat["max_soc"])

        self.total_harvested_wh += bus_w * dt / 3600.0
        self.total_load_wh += served_load * dt / 3600.0
        self.last = {
            "time_s": round(self.t, 4), "hour": round(hour, 4),
            "animal": {"activity": round(activity, 4), "gait_frequency_hz": round(gait, 4),
                       "position_x": round(12.0*math.sin(self.t*0.025), 4),
                       "position_z": round(12.0*math.cos(self.t*0.025), 4),
                       "velocity_m_s": round(abs(self.v), 4), "excitation_force_n": round(force, 4),
                       "oscillator_displacement_m": round(self.x, 6)},
            "environment": {"irradiance_w_m2": round(irradiance, 3), "cloud_cover": round(cloud, 3),
                            "temperature_c": round(temp, 3)},
            "sources": {"solar_w": round(source["solar"], 6), "piezoelectric_w": round(source["piezo"], 6),
                        "triboelectric_w": round(source["triboelectric"], 6), "kinetic_w": round(source["kinetic"], 6)},
            "raw_sources": {"solar_w": round(pv_w, 6), "piezoelectric_w": round(piezo_w, 6),
                            "triboelectric_w": round(tribo_w, 6), "kinetic_w": round(kinetic_w, 6)},
            "bus_power_w": round(bus_w, 6), "load_power_w": round(served_load, 6),
            "battery": {"soc": round(self.soc, 6), "stored_energy_wh": round(self.soc*capacity, 6)},
            "metrics": {"harvested_energy_wh": round(self.total_harvested_wh, 8),
                        "load_energy_wh": round(self.total_load_wh, 8),
                        "net_power_w": round(net, 6)}
        }
        return self.last

    def snapshot(self):
        return self.last or self.step()
