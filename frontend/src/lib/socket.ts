export type State = {
 time_s:number; hour:number;
 animal:{activity:number;gait_frequency_hz:number;position_x:number;position_z:number;velocity_m_s:number;excitation_force_n:number;oscillator_displacement_m:number};
 environment:{irradiance_w_m2:number;cloud_cover:number;temperature_c:number};
 sources:{solar_w:number;piezoelectric_w:number;triboelectric_w:number;kinetic_w:number};
 bus_power_w:number;load_power_w:number;
 battery:{soc:number;stored_energy_wh:number};
 metrics:{harvested_energy_wh:number;load_energy_wh:number;net_power_w:number};
}
export class SimSocket {
 ws:WebSocket|null=null; onState:(s:State)=>void=()=>{}; onStatus:(s:string)=>void=()=>{}; retry=0; closed=false;
 connect(){
  this.closed=false;
  const proto=location.protocol==='https:'?'wss':'ws';
  this.ws=new WebSocket(`${proto}://${location.host}/ws`);
  this.ws.onopen=()=>{this.retry=0;this.onStatus('Connected')};
  this.ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.type==='state')this.onState(m.data)};
  this.ws.onerror=()=>this.onStatus('Connection error');
  this.ws.onclose=()=>{this.onStatus('Reconnecting…');if(!this.closed)setTimeout(()=>this.connect(),Math.min(5000,500*Math.pow(2,this.retry++)))};
 }
 send(cmd:string){if(this.ws?.readyState===WebSocket.OPEN)this.ws.send(JSON.stringify({cmd}));}
 disconnect(){this.closed=true;this.ws?.close();}
}
