---
title: Tactical Field Runbook & 60-Second Checklist
description: Field deployment SOP, pneumatic mast safety gates, SpeedFusion uplink verification, and rapid 60-second troubleshooting checklist for Flypack and SD-WAN rigs.
lastUpdated: 2026-12-16
---

# Tactical Field Runbook & 60-Second Troubleshooting Checklist

| Field | Specification |
| :--- | :--- |
| **Field Operations Entity** | SunShade Systems, LLC (Mobile Event Rigging & Production) |
| **Network & Engineering Partner** | PYM Energy, LLC (Peplink Silver VAR & Tier-1 Escalation) |
| **Document ID** | `SOP-OPS-FIELD-RUNBOOK` |
| **Target Hardware** | Pelican 12U Flypack (SunShade Node 1) & Peplink SD-WAN Rigs |
| **Companion SOP** | `train-the-trainer-onboarding.md` |

---

## 1. Purpose & Operating Standard

Live event deployments leave zero margin for guesswork. Every technician on site follows this runbook from warehouse load-out through final strike so power, mast rigging, and multi-WAN connectivity come online in a repeatable order.

---

## 2. Pre-Deployment Load-Out Gate (T-24 Hours)

Complete every check before a Flypack leaves staging:

- [ ] **LiFePO4 Power Subsystem:** Verify primary battery bank is at 100% state of charge and BMS telemetry reads normal cell balance.
- [ ] **Peplink Pre-Staging:** Confirm router firmware, SpeedFusion tunnel profiles, and VLAN assignments match the site package in **InControl 2**.
- [ ] **Edge Compute & Storage:** Confirm the industrial edge SBC boots cleanly and both mirrored NVMe blackbox drives show healthy status.
- [ ] **Mast & Rigging Hardware:** Inspect pneumatic seals, guy-ring decoupling collar, turnbuckles, stakes/ballast, and ground rod clamp for wear.
- [ ] **Telemetry & Sensors:** Bench-verify the ultrasonic anemometer (RS485/Modbus), IP67 mast-head camera feed, and automated pressure-release solenoid.
- [ ] **Spares Kit:** Pack spare weatherproof RJ45 couplers, 5G/LTE SMA pigtails, fuses, grounding strap, and laminated **60-Second Checklist** card.

---

## 3. On-Site Deployment Sequence

### Step 1: Site Survey & Perimeter Lock
1. Select high, level ground clear of overhead power lines, stage rigging swing paths, and pedestrian pinch points.
2. Confirm an unobstructed northern/sky view for Starlink and clean line of sight for any 60 GHz point-to-point bridge links.
3. Establish a **minimum 10-foot guy-wire exclusion perimeter** with high-visibility cones and cable ramps before raising the mast.

### Step 2: Power & Chassis Grounding
1. Drive or clamp the chassis ground before energizing shore power or solar input.
2. Power on the LiFePO4 distribution bus and confirm nominal DC bus voltage on the chassis meter.
3. Power on the Peplink gateway and edge SBC; wait for local management SSID and wired PoE switch ports to initialize.

### Step 3: Mast Elevation & Sensor Arming
1. Attach mast-head sensors (anemometer, 360° IP67 camera, 60 GHz radio, and sector/omni antennas) while the mast is fully nested.
2. Anchor guy-lines to ballast or stakes through the decoupling collar; verify uniform tension as the mast rises.
3. Pressurize the pneumatic mast to target elevation and lock mechanical collar clamps.
4. Confirm live wind-speed telemetry and camera feed on the local dispatch console.

### Step 4: Multi-WAN & SpeedFusion Verification
1. Verify all active WAN links (5G/LTE SIMs, Starlink dish, and venue drop if provided) show green health in the Peplink Web Admin or InControl 2.
2. Confirm SpeedFusion bonded tunnel status shows **Established** with packet loss under 1% across active paths.
3. Run a 60-second POS/client traffic test through the production VLAN before releasing the site to venue operations.

---

## 4. 60-Second Troubleshooting Checklist

Use this rapid triage sequence when an outage or degradation occurs during an active event. **Do not power-cycle the Peplink router before capturing a `.diag` bundle unless power itself has failed.**

| Time Window | Check Step | Pass Condition | Immediate Action on Fail |
| :--- | :--- | :--- | :--- |
| **0–15s** | **Physical & Power Bus** | DC breaker closed, BMS active, PoE link LEDs solid | Reset tripped DC breaker; verify shore/battery Anderson connector seating; switch to backup power input |
| **15–30s** | **WAN & RF Uplink** | Cellular RSSI/SINR healthy, Starlink online, 60 GHz link aligned | Swap primary SIM slot; inspect SMA/N-type RF leads for moisture or loose torque; check Starlink obstruction/power injector |
| **30–45s** | **SpeedFusion & VLANs** | SpeedFusion tunnel `Established`, local DHCP leasing | Toggle degraded WAN priority in Peplink Web Admin; isolate noisy guest VLAN to protect POS/telemetry traffic |
| **45–60s** | **Capture & Escalate** | Service restored OR fault isolated to hardware/carrier | Download `.diag` bundle via Peplink Web Admin (or InControl 2), log timestamp, and escalate per SLA below |

### Quick Fault Isolation Matrix

| Symptom | Likely Cause | First Field Fix |
| :--- | :--- | :--- |
| **Total unit dark** | Tripped main DC breaker or BMS low-voltage cutoff | Check main breaker and LiFePO4 voltage; connect external shore charger or generator feed |
| **Starlink online, SpeedFusion down** | Tunnel peer unreachable or UDP 4500/32015 blocked on venue WAN | Force tunnel over cellular WANs; verify WAN smoothing profile in InControl 2 |
| **POS terminals lose gateway IP** | PoE switch loop or loose trunk patch cable | Inspect trunk between Peplink LAN port and switch uplink; power-cycle PoE port only |
| **Anemometer reads zero / flatline** | RS485 polarity swap or loose waterproof M12 connector | Inspect mast-base junction box; reseat M12 connector without dropping mast |
| **60 GHz link drops in rain** | Rain fade on 60 GHz band | Confirm 5 GHz failover or cellular SpeedFusion path carries traffic automatically |

---

## 5. High-Wind & Emergency Mast Retraction

1. **Alert Threshold:** When sustained wind or peak gusts reach venue/manufacturer limits, trigger automated or manual mast lowering immediately.
2. **Automated Solenoid Release:** If the telemetry daemon triggers the automated pressure-release solenoid, keep all crew clear of the mast drop zone until fully nested.
3. **Manual Override:** Open the manual bleed valve smoothly—never vent abruptly—while guiding guy-lines to prevent collar binding.
4. **Post-Retraction Check:** Keep ground-level WAN (Starlink/5G) running inside the Pelican chassis so site communications stay online during weather holds.

---

## 6. Tier-1 Support & Escalation Boundaries

| Severity | Definition | Response SLA | Escalation Path |
| :--- | :--- | :--- | :--- |
| **P0 (Critical)** | Complete site connectivity loss or safety/mast hazard during live event | **15 minutes** | Field Lead → PYM Energy Tier-1 (`SOP-PYM-DELIVERY-2027`) → Frontier Computer Corp / Peplink TAC |
| **P1 (Degraded)** | Single WAN link drop with SpeedFusion still holding traffic | **1 hour** | Field Lead captures `.diag` bundle and opens InControl 2 ticket with PYM Energy |
| **P2 (Admin)** | Non-urgent VLAN, SSID, or reporting adjustment | **4 hours** | Async workspace ticket queued for next maintenance window |

---

## 7. Strike & Post-Event Tear-Down Checklist

- [ ] Export NVMe blackbox logs and event `.diag` snapshots if any P0/P1 incident occurred.
- [ ] Bleed pneumatic mast cleanly, coil guy-lines without kinks, and cap all exposed RF and M12 connectors with dust caps.
- [ ] Power down edge SBC gracefully before cutting main LiFePO4 bus power.
- [ ] Inspect chassis, cables, and sensors for physical damage; log any repair or consumable replacement for the **Hardware Repair Reserve Escrow**.
