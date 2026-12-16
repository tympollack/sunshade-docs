---
title: 1099 Contractor MSA & Call Sheets
description: Independent contractor Master Services Agreement framework, $1M COI gate, Ohio legal clauses, and complete Event SOW Call Sheet templates.
lastUpdated: 2026-12-16
---

# 1099 Contractor MSA & Technician Call Sheets

| Field | Specification |
| :--- | :--- |
| **Field Contracting Entity** | SunShade Systems, LLC (Event Rigging & Field Production) |
| **Engineering Entity (Separate)** | PYM Energy, LLC (Systems Architecture & Peplink VAR Work Orders) |
| **Document ID** | `SOP-OPS-CONTRACTOR-MSA` |
| **Classification** | 1099 Independent Contractor Standard |
| **Companion SOP** | `train-the-trainer-onboarding.md` |

> **Doc vs. Contract Boundary:** This page defines the operational 1099 MSA framework and printable Event SOW / Call Sheet template for Living Binder use. The legally executable SignWell contractor agreement package is maintained separately under `TASK-PYM-LEGAL-CONTAINER-GUSTO-SIGNWELL`.

---

## 1. Entity Separation & 1099 Posture

Field technicians and specialist riggers engage strictly as **1099 independent contractors** under per-event or per-project Work Orders—never as W-2 employees.

* **SunShade Systems, LLC** contracts field rigging, Flypack transport, pneumatic mast setup, and on-site event support.
* **PYM Energy, LLC** contracts separate network engineering, InControl 2 staging, or systems advisory subcontracts under its own MSA.
* **Contractor Autonomy:** Contractors control their own trade methods within site safety boundaries, supply personal hand tools and standard PPE, invoice against completed Work Orders, and remain free to serve other clients.

---

## 2. Pre-Dispatch Compliance Gate

No technician may be added to an active event Call Sheet until all four items are verified and filed:

- [ ] **Executed 1099 Master Services Agreement (MSA)** signed via SignWell.
- [ ] **Completed IRS Form W-9** on file for annual 1099-NEC reporting.
- [ ] **Certificate of Insurance (COI):** Active Commercial General Liability policy with a **minimum $1,000,000 per-occurrence limit** plus commercial/personal auto coverage (or approved contractor risk addendum where permitted by venue rules).
- [ ] **Stage 1 Safety & Bench Sign-Off** recorded under `SOP-OPS-TRAIN-TRAINER`.

---

## 3. Standard 1099 MSA Core Clauses

Every field contractor MSA incorporates the following operational and legal terms:

1. **Scope via Call Sheet / Work Order:** Each engagement is defined by a written **Technician Call Sheet** functioning as an Event SOW specifying site GPS coordinates, call times, deliverables, and flat day-rate, overtime, and per-diem terms.
2. **Compensation & Settlement:** Invoices are submitted within 5 business days after strike with sign-off on any approved incidentals and settled **Net-15** via ACH under the contracting LLC.
3. **Intellectual Property (IP) Assignment:** All field SOPs, site topology diagrams, custom scripts, and configuration notes authored under a Work Order are works-made-for-hire and are irrevocably assigned to the contracting entity upon creation.
4. **General Liability Indemnification:** Contractor agrees to defend, indemnify, and hold harmless the contracting entity and host venue from third-party bodily injury, property damage, or regulatory claims arising out of contractor negligence, willful misconduct, or breach of site safety rules.
5. **Governing Law & Venue:** Agreement and all Work Orders are governed by the laws of the **State of Ohio**, with exclusive venue in state or federal courts sitting in **Hamilton County, Ohio**.
6. **Safety & Crowd Zone Authority:** Contractors must immediately comply with 35 mph wind-retraction holds, electrical lockouts, and 10-foot exclusion perimeter rules. Impairment on site triggers immediate removal without further day-rate accrual.
7. **Confidentiality & Credentials:** Network topologies, InControl 2 tenant details, client POS VLAN 10 configurations, and venue security layouts remain confidential; temporary field credentials expire at strike.
8. **Equipment Care & Damage Reporting:** Contractors report chassis, mast, cable, or RF faults immediately during setup or strike so parts enter the **Hardware Repair Reserve Escrow** workflow rather than silent deferral.
9. **Non-Solicitation:** During the term and for 12 months following an engagement, contractors will not directly solicit the contracting entity's venue or commercial client for competing field network deployments.

---

## 4. Standardized Technician Call Sheet (Event SOW)

Print one copy per deployment into the **Living Binder** and distribute digitally 48 hours prior to load-in.

### A. Deployment Header & GPS Coordinates

| Field | Entry |
| :--- | :--- |
| **Event / Site Name** | `[Event Name & Venue City]` |
| **Contracting Entity** | `SunShade Systems, LLC` / `PYM Energy, LLC` |
| **Call Sheet / Event SOW ID** | `[YYYYMMDD-SITE-CODE]` |
| **Venue Gate GPS Coordinates** | `[Lat, Lon — Load-In Gate]` |
| **Contractor Parking Coordinates** | `[Lat, Lon — Staging / Lot Name + Permit Pass]` |
| **Site Lead / Principal** | `Tymz Pollack — [Primary Phone / Dispatch Channel]` |
| **P0 Network Escalation** | `PYM Energy Tier-1 (15-min SLA)` |
| **Assigned Hardware** | `[e.g., SunShade Node 1 (Pelican 12U) + Starlink + Peplink]` |

### B. Per-Diem & Overtime Terms

| Term | Standard Rule | Event Override (If Applicable) |
| :--- | :--- | :--- |
| **Standard Call Window** | **10-hour call window** (flat day rate covers load-in through strike up to 10 hours) | `[ ] Standard 10h   [ ] Custom: ___h` |
| **Overtime Trigger & Rate** | Billed at `1.5x` hourly equivalent (`Day Rate / 10 × 1.5`) after **Hour 10**, pre-approved by Site Lead | `Approved By: ____________` |
| **Per-Diem Allowance** | `$[Amount]/day` meal & travel per-diem for deployments > 60 miles from Greater Cincinnati | `[ ] N/A (Local)   [ ] Authorized: $____` |

### C. Schedule & Call Times

| Window | Milestone | Location / Gate | Notes |
| :--- | :--- | :--- | :--- |
| `HH:MM` | Staging Check & Ramp Load-In | Warehouse / Staging Bay | Verify 100% LiFePO4 SoC, caster locks, 4-pt D-ring straps |
| `HH:MM` | Venue Credentialing & Arrival | `[Venue Gate GPS]` | Carry venue pass & `$1M` COI copy |
| `HH:MM` | Rigging, 20ft Mast & Green-Light | `[Assigned Pad / Compound]` | All 4 green-light targets passed before doors |
| `HH:MM` | Active Event Watch Window | `[On-Site / Standby Zone]` | Monitor wind telemetry (`35 mph` → `10ft` rule) |
| `HH:MM` | Strike, Escrow Log & Tie-Down | `[Assigned Pad / Compound]` | Bleed mast, cap connectors, 4-pt strap load-out |

### D. Crew Roster & Day-Rate Summary

| Contractor Name | Role | Stage | Call Window (10h Base) | Agreed Rate | Check-In |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `[Name]` | Field Lead / Mast Rigger | Stage 3 | `HH:MM–HH:MM` | `$[Flat Day Rate]` | `[ ]` |
| `[Name]` | Network / WAN Tech | Stage 2 | `HH:MM–HH:MM` | `$[Flat Day Rate]` | `[ ]` |
| `[Name]` | Strike / Runner Support | Stage 1 | `HH:MM–HH:MM` | `$[Flat Day Rate]` | `[ ]` |

### E. Required Contractor PPE & Tooling

- [ ] High-visibility vest (required during load-in/strike vehicle movement)
- [ ] Steel-toe or composite-toe closed boots and work gloves
- [ ] Weather protection, headlamp, and charged mobile radio/phone
- [ ] Personal multimeter, insulated driver set, and flush cutters

### F. End-of-Shift Sign-Off

| Field | Verification |
| :--- | :--- |
| **Total Hours Worked & Overtime** | `Base: ___h   OT (>10h): ___h   Per-Diem: $_____` |
| **Equipment Returned Intact** | `[ ] Yes   [ ] No (Log Repair Ticket ID: ________)` |
| **Approved Reimbursable Incidentals** | `$________ (Attach receipts per Repair Escrow SOP)` |
| **Contractor Signature & Date** | `________________________________` |
| **Site Lead Approval & Date** | `________________________________` |
