---
title: 3-Stage Train-the-Trainer Onboarding
description: Three-stage technician certification ladder covering staging-lab bench tests, SunShade OS CLI checks, and the 2-hour autonomous deployment benchmark.
lastUpdated: 2026-12-16
---

# 3-Stage "Train-the-Trainer" Technical Onboarding Plan

| Field | Specification |
| :--- | :--- |
| **Field Operations Entity** | SunShade Systems, LLC |
| **Network Certification Partner** | PYM Energy, LLC (Peplink Silver VAR) |
| **Document ID** | `SOP-OPS-TRAIN-TRAINER` |
| **Target Audience** | 1099 Field Technicians, Riggers & Site Leads |
| **Companion SOPs** | `tactical-field-runbook.md`, `contractor-msa-and-call-sheets.md` |

---

## 1. Objective & Progression Ladder

Field operations cannot scale if only the principal architect can raise a pneumatic mast or verify QoS on the command line. This **3-Stage Train-the-Trainer Plan** combines staging-lab bench validation with live deployments so vetted 1099 contractors achieve full autonomy within a **2-hour setup-to-strike benchmark** and can certify incoming crew.

| Stage | Qualification Title | Core Focus | Authority Granted |
| :--- | :--- | :--- | :--- |
| **Stage 1** | **Field Runner / Rigging Apprentice** | Staging-lab bench tests, ramp tie-down, mast valving & safety | Assists under direct Stage 3 Site Lead supervision |
| **Stage 2** | **Field Network & Power Technician** | SunShade OS CLI checks, SpeedFusion & 60-second fault triage | Operates Flypack power & WAN diagnostics; captures `.diag` |
| **Stage 3** | **Autonomous Site Lead & Trainer** | 2-hour solo setup/failover/strike benchmark & crew coaching | Runs independent deployments and certifies Stage 1–2 techs |

---

## 2. Stage 1 — Staging-Lab Bench Testing & Safety Shadowing

### Prerequisites
* Completed **Pre-Dispatch Compliance Gate** (1099 MSA, W-9, `$1M` COI/waiver) under `SOP-OPS-CONTRACTOR-MSA`.
* Read `tactical-field-runbook.md` in full prior to staging-lab arrival.

### Lab Bench & Field Curriculum
1. **Ramp Rolling & Transit Tie-Down:** Safely rolling the Pelican 12U Flypack up folding aluminum ramps (two-person incline control), locking all four casters, and securing **4-point ratchet straps** to vehicle floor D-rings.
2. **Pneumatic Mast Valving:** Pressurizing to 20 ft, locking mechanical collar clamps, performing a 360° sway check, executing a controlled manual bleed down to **10 ft safe height**, and verifying the emergency pressure-release solenoid.
3. **Battery BMS & PDU Inspection:** Checking **EcoFlow / LiFePO4** state-of-charge and BMS cell-balance telemetry, and confirming nominal voltage across the **1U Switched PDU**.
4. **Perimeter & Clean Strike Discipline:** Laying the 10-foot guy-wire exclusion perimeter, coiling RF/Cat6a lines without kinks, capping M12/SMA connectors, and logging `<20%` spares usage.

### Stage 1 Sign-Off Gate
- [ ] Pass **staging-lab bench check** (ramp load/tie-down, pneumatic mast valving, and EcoFlow/LiFePO4 BMS + 1U PDU inspection).
- [ ] Complete **1 live event load-in, setup, and strike** shadowing a Stage 3 Site Lead with zero safety infractions.

---

## 3. Stage 2 — Power, SunShade OS CLI & 60-Second Triage

### Prerequisites
* Active **Stage 1** sign-off.
* Completion of **Peplink Certified Associate (PCA)** prep or equivalent SpeedFusion/InControl 2 bench walkthrough.

### Technical Curriculum & 3 Core SunShade OS CLI Checks
1. **SunShade OS CLI — WAN Failover Status:** Verify active/standby WAN promotion across Dual 5G SA modems, Starlink, and venue Ethernet, confirming SpeedFusion tunnel `Established` state and `<1%` packet loss.
2. **SunShade OS CLI — VLAN 10 QoS Verification:** Confirm POS **VLAN 10 ping latency `<15ms`** and verify **DSCP 46** (Expedited Forwarding) priority packet marking end-to-end.
3. **SunShade OS CLI — NVMe Blackbox Check:** Verify mirrored NVMe mount health, RAID/sync status, and active telemetry/blackbox log writes on the industrial edge SBC.
4. **60-Second Troubleshooting Drill:** Execute the four-window triage sequence (`0–15s`, `15–30s`, `30–45s`, `45–60s`) and export a Peplink `.diag` bundle **before** power-cycling hardware.

### Stage 2 Sign-Off Gate
- [ ] **CLI & Fault Bench Drill:** Run all **3 SunShade OS CLI checks** cleanly, isolate two injected faults (e.g., disabled primary 5G SIM + blocked tunnel UDP port), and export a `.diag` bundle within **60 seconds**.
- [ ] **Live Event Validation:** Co-lead setup and active watch on **1 live deployment** under Stage 3 review.

---

## 4. Stage 3 — Autonomous Site Lead & 2-Hour Benchmark

### Prerequisites
* Active **Stage 2** sign-off plus at least **2 clean live deployments**.

### Command & Trainer Curriculum
1. **Call Sheet & Event SOW Command:** Executing pre-event briefs from GPS coordinates, managing the 10-hour call window, and enforcing `$1M` COI and PPE compliance.
2. **Weather & Wind Authority:** Calling the **25 mph** watch, **35 mph → 10 ft** retraction, and **45+ mph** full nest gates against live RS485 anemometer data.
3. **Tier-1 Escalation & N+1 Handoff:** Opening clean P0/P1 tickets with PYM Energy Tier-1 (`15-min` P0 SLA) with `.diag` bundles attached, and triggering **N+1 hot-spare** swaps when Tier B/C/D hardware faults occur.
4. **Structured Coaching ("See One, Do One, Teach One"):** Leading the Stage 1 lab bench checks and grading the Stage 2 CLI/60-second fault drill accurately.

### Stage 3 Sign-Off Gate (2-Hour Autonomy Benchmark)
- [ ] **2-Hour Autonomous Field Benchmark:** Contractor independently completes **full setup (ramp unload, grounding, 20 ft mast, all 4 green-light targets), live failover simulation, and full strike + 4-point tie-down within the 2-hour target window with zero founder intervention**.
- [ ] **Trainer Evaluation:** Successfully coach and evaluate **1 Stage 1 or Stage 2 candidate** under Principal observation.

---

## 5. Quality Control & Recertification

* **Annual Delta Review:** Stage 2 and Stage 3 leads complete a 30-minute annual refresher covering Peplink firmware changes, SunShade OS CLI updates, and wind-load rules.
* **Immediate Safety Hold:** Bypassing the 10-foot guy-wire perimeter, transporting an unstrapped Flypack, raising an ungrounded rig, or ignoring the 35 mph wind-retraction gate suspends Stage 2/3 qualification pending mandatory retraining.

---

## 6. Printable Technician Qualification Log

| Technician Name | Stage 1 Lab + Shadow (Date / Trainer) | Stage 2 CLI + 60s Drill (Date / Trainer) | Stage 3 2-Hr Benchmark (Date / Principal) | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `[Contractor Name]` | `____ / ____` | `____ / ____` | `____ / ____` | `____________` |
| `[Contractor Name]` | `____ / ____` | `____ / ____` | `____ / ____` | `____________` |
| `[Contractor Name]` | `____ / ____` | `____ / ____` | `____ / ____` | `____________` |
