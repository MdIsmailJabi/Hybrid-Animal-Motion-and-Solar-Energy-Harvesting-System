import type {State} from '../lib/socket'
export default function Hud({state}:{state:State|null}){
 const s=state; const rows=[
  ['Solar',s?.sources.solar_w??0,'#eab308'],
  ['Piezoelectric',s?.sources.piezoelectric_w??0,'#60a5fa'],
  ['Triboelectric',s?.sources.triboelectric_w??0,'#c084fc'],
  ['Kinetic',s?.sources.kinetic_w??0,'#34d399']
 ] as const;
 return <div className="hud">
  <div className="metrics">
   <div className="metric"><small>HYBRID BUS</small><strong>{(s?.bus_power_w??0).toFixed(4)} <i>W</i></strong></div>
   <div className="metric"><small>BATTERY SOC</small><strong>{((s?.battery.soc??.55)*100).toFixed(1)} <i>%</i></strong><div className="bar"><span style={{width:`${(s?.battery.soc??.55)*100}%`}}/></div></div>
   <div className="metric"><small>HARVESTED ENERGY</small><strong>{(s?.metrics.harvested_energy_wh??0).toFixed(5)} <i>Wh</i></strong></div>
   <div className="metric"><small>IRRADIANCE</small><strong>{(s?.environment.irradiance_w_m2??0).toFixed(0)} <i>W/m²</i></strong></div>
  </div>
  <div className="source-list">{rows.map(([name,v,c])=><div className="source" key={name}><span><b style={{background:c}}/>{name}</span><strong>{v.toFixed(5)} W</strong></div>)}</div>
  <div className="submetrics"><span>Animal: {s?.animal.activity ? 'Walking' : 'Resting'}</span><span>Gait: {(s?.animal.gait_frequency_hz??0).toFixed(2)} Hz</span><span>Velocity: {(s?.animal.velocity_m_s??0).toFixed(3)} m/s</span><span>Temperature: {(s?.environment.temperature_c??0).toFixed(1)} °C</span></div>
 </div>
}
