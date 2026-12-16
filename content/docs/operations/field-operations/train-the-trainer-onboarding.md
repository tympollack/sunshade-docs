---
title: 3-Stage Train-the-Trainer Onboarding
description: Three-stage field technician progression, practical certification gates, and trainer sign-off standards for Flypack and Peplink SD-WAN deployments.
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

Field operations cannot scale if only the principal architect can raise a pneumatic mast or capture a Peplink `.diag` bundle. This **3-Stage Train-the-Trainer Plan** turns vetted 1099 contractors into self-sufficient Site Leads who can deploy rigs safely, resolve common faults in 60 seconds, and qualify new technicians.

| Stage | Qualification Title | Core Focus | Authority Granted |
| :--- | :--- | :--- | :--- |
| **Stage 1** | **Field Runner / Rigging Apprentice** | Safety perimeter, ballast/guy-lines, load-in & strike | Assists under direct Stage 3 Site Lead supervision |
| **Stage 2** | **Field Network & Power Technician** | LiFePO4 power, SpeedFusion verification, 60s checklist | Operates Flypack power & WAN diagnostics; captures `.diag` |
| **Stage 3** | **Autonomous Site Lead & Trainer** | Full-site command, wind/mast safety authority, crew sign-off | Runs independent deployments and certifies Stage 1–2 techs |

---

## 2. Stage 1 — Safety, Rigging & Shadowing

### Prerequisites
* Completed **Pre-Dispatch Compliance Gate** (1099 MSA, W-9, COI/waiver) under `SOP-OPS-CONTRACTOR-MSA`.
* Read `tactical-field-runbook.md` in full prior to warehouse arrival.

### Training Curriculum
1. **Perimeter & Fall-Zone Discipline:** Laying out the 10-foot guy-wire exclusion zone, cones, and pedestrian cable ramps.
2. **Mechanical Rigging:** Inspecting guy-ring decoupling collars, ballast weights, ground stakes, and chassis grounding straps.
3. **Emergency Retraction Assistance:** Understanding automated solenoid wind-release hazards and smooth manual bleed-valve guidance.
4. **Clean Strike Habits:** Coiling fiber/Cat6a/RF cables without kinks, capping weatherproof M12 and SMA connectors, and logging visible damage.

### Stage 1 Sign-Off Gate
- [ ] Complete **1 full warehouse load-out, event setup, and strike** shadowing a Stage 3 Site Lead with zero safety infractions.

---

## 3. Stage 2 — Power, Multi-WAN & 60-Second Triage

### Prerequisites
* Active **Stage 1** sign-off.
* Completion of **Peplink Certified Associate (PCA)** prep or equivalent SpeedFusion/InControl 2 bench walkthrough.

### Training Curriculum
1. **LiFePO4 Bus Management:** Pre-deployment charge verification, DC breaker sequencing, shore/generator tie-in, and graceful SBC shutdown.
2. **Mast-Head Sensor Array:** Mounting and testing the ultrasonic anemometer (RS485/Modbus), IP67 camera, and 60 GHz PtP alignment.
3. **Peplink & SpeedFusion Verification:** Reading link RSSI/SINR, confirming `Established` SpeedFusion tunnels, and verifying POS VLAN isolation.
4. **60-Second Troubleshooting Drill:** Executing the four-window triage table (`0–15s`, `15–30s`, `30–45s`, `45–60s`) and downloading a `.diag` bundle **before** rebooting hardware.

### Stage 2 Sign-Off Gate
- [ ] **Bench Fault Simulation:** Diagnose two injected faults (e.g., disabled primary SIM + blocked tunnel UDP port) and export a `.diag` bundle within **60 seconds**.
- [ ] **Live Event Validation:** Co-lead setup and active watch on **1 live deployment** under Stage 3 review.

---

## 4. Stage 3 — Autonomous Site Lead & Trainer Certification

### Prerequisites
* Active **Stage 2** sign-off plus at least **2 clean live deployments**.

### Training Curriculum
1. **Call Sheet Command:** Running pre-event briefings, assigning Stage 1/2 crew tasks, and enforcing venue credentialing and PPE gates.
2. **Weather & Go/No-Go Authority:** Making real-time mast elevation or retraction calls against ultrasonic wind telemetry.
3. **Tier-1 Escalation Discipline:** Opening clean P0/P1 incidents with PYM Energy Tier-1 (`15-min` P0 SLA) with `.diag` logs attached.
4. **Structured Coaching ("See One, Do One, Teach One"):** Delivering the Stage 1 safety walkthrough and grading the Stage 2 60-second bench drill accurately.

### Stage 3 Sign-Off Gate
- [ ] Lead **1 full deployment end-to-end** (load-out through strike & escrow log) with Principal Architect audit.
- [ ] Successfully coach and evaluate **1 Stage 1 or Stage 2 candidate** under Principal observation.

---

## 5. Quality Control & Recertification

* **Annual Delta Review:** Stage 2 and Stage 3 leads complete a 30-minute annual refresher covering Peplink firmware changes, new Flypack revisions, and updated wind-load rules.
* **Immediate Safety Hold:** Bypassing the guy-wire exclusion perimeter, raising an ungrounded rig, or ignoring wind-retraction thresholds suspends Stage 2/3 qualification pending mandatory retraining.

---

## 6. Printable Technician Qualification Log

| Technician Name | Stage 1 Passed (Date / Trainer) | Stage 2 Passed (Date / Trainer) | Stage 3 Certified (Date / Principal) | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `[Contractor Name]` | `____ / ____` | `____ / ____` | `____ / ____` | `____________` |
| `[Contractor Name]` | `____ / ____` | `____ / ____` | `____ / ____` | `____________` |
| `[Contractor Name]` | `____ / ____` | `____ / ____` | `____ / ____` | `____________` |
