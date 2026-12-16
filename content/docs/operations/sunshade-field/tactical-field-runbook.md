---
title: Tactical Field Runbook & 60-Second Checklist
description: Field deployment SOP, vehicle transit tie-down, hard green-light pass targets, wind retraction thresholds, and rapid 60-second troubleshooting checklist.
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

Live event deployments leave zero margin for guesswork. Every technician on site follows this runbook from warehouse load-out and vehicle transit through final strike so power, mast rigging, and multi-WAN connectivity hit locked green-light tolerances in a repeatable order.

---

## 2. Pre-Deployment Load-Out Gate (T-24 Hours)

Complete every check before a Flypack leaves staging:

- [ ] **EcoFlow / LiFePO4 Power Subsystem:** Verify primary battery bank is at 100% state of charge, BMS telemetry reads normal cell balance, and **1U Switched PDU** outputs read nominal.
- [ ] **Peplink Pre-Staging:** Confirm router firmware, SpeedFusion tunnel profiles, and VLAN 10 QoS/DSCP 46 rules match the site package in **InControl 2**.
- [ ] **Edge Compute & Storage:** Confirm the industrial edge SBC boots cleanly and both mirrored NVMe blackbox drives show healthy status.
- [ ] **Mast & Rigging Hardware:** Inspect pneumatic seals, guy-ring decoupling collar, turnbuckles, stakes/ballast, and ground rod clamp for wear.
- [ ] **Telemetry & Sensors:** Bench-verify the ultrasonic anemometer (RS485/Modbus), IP67 mast-head camera feed, and automated pressure-release solenoid.
- [ ] **Spares Kit:** Pack spare Neutrik pass-throughs, Anderson Powerpole connectors, RJ45 terminations, guy-wires, ground stakes, gaffer tape, 5G/LTE SMA pigtails, and laminated **60-Second Checklist** card.

---

## 3. Vehicle Load-In & Transit Tie-Down

Never transport a Flypack unsecured or roll a 12U rack solo on an incline:

- [ ] **Folding Aluminum Ramp Loading:** Deploy folding aluminum loading ramps rated above chassis gross weight; maintain **two-person control** (one pushing/guiding, one spotting braking line) up into the transport bay.
- [ ] **Caster-Lock Check:** Engage **all four caster locks** immediately after positioning the Pelican 12U chassis against the bulkhead or bay anchor zone.
- [ ] **4-Point Ratchet Strap Tie-Down:** Secure the chassis with **4-point ratchet straps** anchored directly to **vehicle floor D-rings** (cross-strapped fore and aft to eliminate lateral shift or tip-over during hard braking).
- [ ] **Secondary Gear Restraint:** Strap down pneumatic mast tubes, ballast weights, and spares bins separately before the vehicle moves.

---

## 4. On-Site Deployment & Green-Light Sequence

### Step 1: Site Survey & Perimeter Lock
1. Select high, level ground clear of overhead power lines, stage rigging swing paths, and pedestrian pinch points.
2. Confirm an unobstructed northern/sky view for Starlink and clean line of sight for any 60 GHz point-to-point bridge links.
3. Establish a **minimum 10-foot guy-wire exclusion perimeter** with high-visibility cones and cable ramps before raising the mast.

### Step 2: Power & Chassis Grounding
1. Drive or clamp the chassis ground before energizing shore power or solar input.
2. Power on the **EcoFlow / LiFePO4** bus and confirm **1U Switched PDU** nominal voltage across all active outlets.
3. Power on the Peplink gateway and edge SBC; wait for local management SSID and wired PoE switch ports to initialize.

### Step 3: Mast Elevation & Sensor Arming
1. Attach mast-head sensors (anemometer, 360° IP67 camera, 60 GHz radio, and sector/omni antennas) while the mast is fully nested.
2. Anchor guy-lines to ballast or stakes through the decoupling collar; verify uniform tension as the mast rises.
3. Pressurize the pneumatic mast to **20 ft target elevation**, lock mechanical collar clamps, and perform a **360° sway check** confirming uniform guy-line tension and zero collar binding.
4. Confirm live wind-speed telemetry and camera feed on the local dispatch console.

### Step 4: Locked Green-Light Pass Gates
All four tolerances must pass before releasing the site to venue operations:

| Subsystem | Hard Green-Light Target | Verification Method |
| :--- | :--- | :--- |
| **Power Rail** | **EcoFlow / LiFePO4 → 1U Switched PDU nominal** | PDU voltage/load readout + DC bus telemetry |
| **Mast Stability** | **20 ft mast → 360° sway check clear** | Physical guy-line tension & optical sway check |
| **Cellular & Multi-WAN** | **Dual 5G SA RSRP validated** + Starlink/venue link green + SpeedFusion `Established` | Peplink Web Admin / InControl 2 + SunShade OS CLI |
| **POS Traffic QoS** | **POS VLAN 10 ping latency `<15ms`** with **DSCP 46** priority marking | SunShade OS CLI QoS & latency probe |

---

## 5. 60-Second Troubleshooting Checklist

Use this rapid triage sequence when an outage or degradation occurs during an active event. **Do not power-cycle the Peplink router before capturing a `.diag` bundle unless power itself has failed.**

| Time Window | Check Step | Pass Condition | Immediate Action on Fail |
| :--- | :--- | :--- | :--- |
| **0–15s** | **Physical & Power Bus** | DC breaker closed, BMS active, 1U Switched PDU nominal | Reset tripped DC breaker; verify Anderson Powerpole seating; switch to backup power input |
| **15–30s** | **WAN & RF Uplink** | Dual 5G SA RSRP healthy, Starlink online, 60 GHz link aligned | Swap primary SIM slot; inspect SMA/N-type RF leads for moisture or loose torque; check Starlink injector |
| **30–45s** | **SpeedFusion & VLAN 10** | SpeedFusion tunnel `Established`, VLAN 10 `<15ms` / DSCP 46 | Toggle degraded WAN priority in Peplink Web Admin; isolate noisy guest VLAN to protect POS traffic |
| **45–60s** | **Capture & Escalate** | Service restored OR fault isolated to hardware/carrier | Download `.diag` bundle via Peplink Web Admin (or InControl 2), log timestamp, and escalate per SLA below |

### Quick Fault Isolation Matrix

| Symptom | Likely Cause | First Field Fix |
| :--- | :--- | :--- |
| **Total unit dark** | Tripped main DC breaker or BMS low-voltage cutoff | Check main breaker and LiFePO4 voltage; connect external shore charger or generator feed |
| **Starlink online, SpeedFusion down** | Tunnel peer unreachable or UDP 4500/32015 blocked on venue WAN | Force tunnel over Dual 5G SA cellular WANs; verify WAN smoothing profile in InControl 2 |
| **POS VLAN 10 latency > 15ms** | Missing DSCP 46 marking or PoE switch loop | Confirm VLAN 10 QoS queue in SunShade OS CLI; inspect trunk cable between Peplink LAN and PDU/switch |
| **Anemometer reads zero / flatline** | RS485 polarity swap or loose waterproof M12 connector | Inspect mast-base junction box; reseat M12 connector without dropping mast |
| **60 GHz link drops in rain** | Rain fade on 60 GHz band | Confirm 5 GHz failover or Dual 5G SA SpeedFusion path carries traffic automatically |

---

## 6. High-Wind & Emergency Mast Retraction

1. **Wind Watch (25 mph sustained / gusts):** Place crew on standby near the mast base, verify exclusion perimeter cones, and monitor RS485 ultrasonic anemometer telemetry continuously.
2. **Mandatory Safe-Height Retraction (35 mph sustained or microburst squall):** Trigger automated or manual bleed **down to 10 ft safe height** immediately. Keep all personnel outside the mast drop zone if the automated pressure-release solenoid activates.
3. **Full Nesting (45+ mph severe gusts or lightning within 10 miles):** Bleed mast completely to nested transport height, lock travel collar, and keep ground-level WAN (Starlink/5G) powered inside the Pelican chassis so site communications stay online during weather holds.
4. **Manual Bleed Technique:** Open the manual bleed valve smoothly—never vent abruptly—while guiding guy-lines to prevent collar binding.

---

## 7. Tier-1 Support & Escalation Boundaries

| Severity | Definition | Response SLA | Escalation Path |
| :--- | :--- | :--- | :--- |
| **P0 (Critical)** | Complete site connectivity loss or safety/mast hazard during live event | **15 minutes** | Field Lead → PYM Energy Tier-1 (`SOP-PYM-DELIVERY-2027`) → Frontier Computer Corp / Peplink TAC |
| **P1 (Degraded)** | Single WAN link drop with SpeedFusion still holding traffic | **1 hour** | Field Lead captures `.diag` bundle and opens InControl 2 ticket with PYM Energy |
| **P2 (Admin)** | Non-urgent VLAN, SSID, or reporting adjustment | **4 hours** | Async workspace ticket queued for next maintenance window |

---

## 8. Strike & Post-Event Tear-Down Checklist

- [ ] Export NVMe blackbox logs and event `.diag` snapshots if any P0/P1 incident occurred.
- [ ] Bleed pneumatic mast cleanly, coil guy-lines without kinks, and cap all exposed RF and M12 connectors with dust caps.
- [ ] Power down edge SBC gracefully before cutting **EcoFlow / LiFePO4** and **1U Switched PDU** power.
- [ ] Inspect chassis, cables, and sensors for physical damage; log any repair or `<20%` consumable drawdown for the **Hardware Repair Reserve Escrow**.
- [ ] Load via folding aluminum ramps, lock all four casters, and re-secure **4-point ratchet straps** to vehicle floor D-rings prior to departure.
