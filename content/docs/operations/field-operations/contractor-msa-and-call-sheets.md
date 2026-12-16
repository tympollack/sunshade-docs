---
title: 1099 Contractor MSA & Call Sheets
description: Independent contractor Master Services Agreement framework, compliance gates, and standardized field technician call sheet templates for live deployments.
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
- [ ] **Proof of Commercial General Liability / Auto Coverage** (or approved contractor risk addendum where permitted by venue rules).
- [ ] **Stage 1 Safety & Mast Briefing Sign-Off** recorded under `SOP-OPS-TRAIN-TRAINER`.

---

## 3. Standard 1099 MSA Core Clauses

Every field contractor MSA incorporates the following operational terms:

1. **Scope via Call Sheet / Work Order:** Each engagement is defined by a written **Technician Call Sheet** specifying site location, call times, deliverables, and flat day-rate or milestone fee.
2. **Compensation & Settlement:** Invoices are submitted within 5 business days after strike with sign-off on any approved incidentals and settled **Net-15** via ACH under the contracting LLC.
3. **Safety & Crowd Zone Authority:** Contractors must immediately comply with wind-retraction holds, electrical lockouts, and exclusion perimeter rules. Impairment on site triggers immediate removal without further day-rate accrual.
4. **Confidentiality & Credentials:** Network topologies, InControl 2 tenant details, client POS configurations, and venue security layouts remain confidential; temporary field credentials expire at strike.
5. **Equipment Care & Damage Reporting:** Contractors report chassis, mast, cable, or RF faults immediately during setup or strike so parts enter the **Hardware Repair Reserve Escrow** workflow rather than silent deferral.
6. **Non-Solicitation:** During the term and for 12 months following an engagement, contractors will not directly solicit the contracting entity's venue or commercial client for competing field network deployments.

---

## 4. Standardized Technician Call Sheet Template

Print one copy per deployment into the **Living Binder** and distribute digitally 48 hours prior to load-in.

### A. Deployment Header

| Field | Entry |
| :--- | :--- |
| **Event / Site Name** | `[Event Name & Venue City]` |
| **Contracting Entity** | `SunShade Systems, LLC` / `PYM Energy, LLC` |
| **Call Sheet ID** | `[YYYYMMDD-SITE-CODE]` |
| **Site Lead / Principal** | `Tymz Pollack — [Primary Phone / Dispatch Channel]` |
| **P0 Network Escalation** | `PYM Energy Tier-1 (15-min SLA)` |
| **Assigned Hardware** | `[e.g., SunShade Node 1 (Pelican 12U) + Starlink + Peplink]` |

### B. Schedule & Call Times

| Window | Milestone | Location / Gate | Notes |
| :--- | :--- | :--- | :--- |
| `HH:MM` | Staging Check & Load-Out | Warehouse / Staging Bay | Verify 100% LiFePO4 SoC & spares kit |
| `HH:MM` | Venue Credentialing & Load-In | `[Vendor Gate / Loading Dock]` | Carry venue pass & COI copy |
| `HH:MM` | Rigging, Mast & WAN Sign-Off | `[Assigned Pad / Compound]` | SpeedFusion tunnel verified before doors |
| `HH:MM` | Active Event Watch Window | `[On-Site / Standby Zone]` | Monitor wind telemetry & 60s checklist |
| `HH:MM` | Strike & Post-Event Audit | `[Assigned Pad / Compound]` | Bleed mast, cap connectors, log damages |

### C. Crew Roster & Day-Rate Summary

| Contractor Name | Role | Cert / Stage | Call Window | Agreed Rate | Check-In |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `[Name]` | Field Lead / Mast Rigger | Stage 3 | `HH:MM–HH:MM` | `$[Flat Day Rate]` | `[ ]` |
| `[Name]` | Network / WAN Tech | Stage 2 | `HH:MM–HH:MM` | `$[Flat Day Rate]` | `[ ]` |
| `[Name]` | Strike / Runner Support | Stage 1 | `HH:MM–HH:MM` | `$[Flat Day Rate]` | `[ ]` |

### D. Required Contractor PPE & Tooling

- [ ] High-visibility vest (required during load-in/strike vehicle movement)
- [ ] Steel-toe or composite-toe closed boots and work gloves
- [ ] Weather protection, headlamp, and charged mobile radio/phone
- [ ] Personal multimeter, insulated driver set, and flush cutters

### E. End-of-Shift Sign-Off

| Field | Verification |
| :--- | :--- |
| **Equipment Returned Intact** | `[ ] Yes   [ ] No (Log Repair Ticket ID: ________)` |
| **Approved Reimbursable Incidentals** | `$________ (Attach receipts per Repair Escrow SOP)` |
| **Contractor Signature & Date** | `________________________________` |
| **Site Lead Approval & Date** | `________________________________` |
