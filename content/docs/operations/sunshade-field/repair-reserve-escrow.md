---
title: Hardware Repair Reserve Escrow & Incidentals
description: Automated $150-$250 per-event hardware repair reserve rules, <20% spares replenishment trigger, N+1 hot-spare swap tie-in, and incidentals accounting.
lastUpdated: 2026-12-16
---

# Hardware Repair Reserve Escrow & Incidentals Accounting

| Field | Specification |
| :--- | :--- |
| **Field Reserve Holder** | SunShade Systems, LLC (Dedicated Repair Escrow Sub-Account) |
| **VAR Warranty & RMA Partner** | PYM Energy, LLC (Peplink Hardware & Distributor RMA Handling) |
| **Document ID** | `SOP-OPS-REPAIR-ESCROW` |
| **Funding Rule** | **$150 – $250 per deployed node per event** |
| **Spares Reorder Trigger** | **`<20%` remaining par stock** |
| **Companion SOPs** | `tactical-field-runbook.md`, `contractor-msa-and-call-sheets.md` |

---

## 1. Purpose & Reserve Model

Mobile event rigs endure weather, transport vibration, and high-tempo load-ins. Waiting until a mast seal or LiFePO4 charger fails to budget for replacement creates cashflow shocks and delays future deployments.

The **Hardware Repair Reserve Escrow** pre-funds wear-and-tear maintenance, `<20%` spares replenishment, and rapid **N+1 hot-spare** readiness automatically on every deployed event.

---

## 2. Escrow Funding & Entity Separation

### Automated Per-Event Sweep
* Upon settlement of every field deployment invoice under **SunShade Systems, LLC**, an automated banking rule transfers **$150 to $250 per deployed Flypack node per event** into a dedicated **Repair Reserve Escrow** sub-account.
* Reserve balances remain ring-fenced from general operating payroll, marketing, and discretionary expenses.

### Entity Ledger Separation

| Expense / Warranty Class | Responsible Entity | Accounting Bucket |
| :--- | :--- | :--- |
| **Flypack Chassis, Mast Seals, LiFePO4 Cells, Sensors, Guy-Lines & Cables** | **SunShade Systems, LLC** | Hardware Repair Reserve Escrow |
| **Peplink Router Manufacturer Warranty, PrimeCare & Frontier Computer Corp RMAs** | **PYM Energy, LLC** | VAR Support & RMA Ledger (`SOP-PYM-DELIVERY-2027`) |
| **Event Consumables, Ballast Fuel, Hardware Store Emergency Runs** | **SunShade Systems, LLC** | Field Incidentals Expense (Call Sheet Reimbursable) |

---

## 3. Incidentals Accounting & Approval Thresholds

Field crews occasionally need immediate consumables or emergency hardware (zip ties, ratchet straps, desiccant packs, fuel, parking/tolls, or replacement RJ45 couplers) to keep a site online.

| Spend Tier | Authorization Requirement | Documentation Needed | Settlement Timing |
| :--- | :--- | :--- | :--- |
| **Up to $75 / event** | Stage 3 Site Lead pre-authorized | Itemized receipt + Call Sheet line entry | Net-15 on contractor invoice |
| **$75.01 – $250** | Verbal/async approval from Principal | Itemized receipt + photo of replaced part/context | Net-15 on contractor invoice |
| **Over $250** | Written Principal purchase order | Direct corporate card or approved PO | Paid directly by LLC; never out-of-pocket |

* Unreceipted claims or personal meals outside Call Sheet per-diem terms are excluded from reimbursement.

---

## 4. Strike Damage, N+1 Hot-Spare Swap & Spares Replenishment

### Strike Damage & N+1 Hot-Spare Policy
1. **Strike Log:** During post-event tear-down (`SOP-OPS-FIELD-RUNBOOK`), the Site Lead records any damaged, missing, or degraded component on the Call Sheet sign-off block.
2. **N+1 Hot-Spare Node Tie-In:** Whenever a **Tier B, C, or D** fault prevents a Flypack node from passing all four green-light checks, swap in the **N+1 hot-spare node** immediately to protect the event uptime SLA while the primary chassis enters escrow repair, distributor RMA, or insurance recovery.
3. **Triage Classification (Within 24 Hours):**
   * **Tier A — Consumable / Minor Swap (< $100):** Replenish from warehouse spares bin; log cost against Field Incidentals or Escrow.
   * **Tier B — Field Repair / Subassembly ($100 – $1,000):** Issue repair ticket; draw funds directly from the **Repair Reserve Escrow** sub-account to restore full readiness before the next event.
   * **Tier C — Peplink / Distributor RMA:** Route `.diag` bundle and serial number through **PYM Energy, LLC** to **Frontier Computer Corp** / Peplink TAC; deploy the N+1 hot-spare node during RMA transit.
   * **Tier D — Major Casualty (> $1,000):** Evaluate against **Inland Marine** mobile transit insurance deductible before authorizing full unit replacement while the N+1 hot-spare covers scheduled commitments.

### `<20%` Spares & Consumables Replenishment Trigger
During every post-event strike check and on the **1st of each month**, verify warehouse and Flypack spares bins against par stock. Whenever any core consumable drops **below 20% par stock**, execute an automatic replenishment order from the Repair Reserve / consumables budget:

* **Neutrik pass-throughs** (etherCON / opticalCON / powerCON chassis & inline couplers)
* **Anderson Powerpole connectors** (housing kits, contacts, and crimping spares)
* **RJ45 terminations** (shielded Cat6a pass-through plugs and strain boots)
* **Guy-wires** (pre-terminated mast tether lines, thimbles, and turnbuckles)
* **Ground stakes** (heavy-duty anchor stakes and copper grounding clamps)
* **Gaffer tape** (high-visibility perimeter tape and matte black stage gaffer rolls)

---

## 5. Living Binder Repair & Incidentals Log

| Date | Event / Call Sheet ID | Node ID | Category (Escrow / Incidental / RMA / Spares) | Item & Fault Summary | Amount | Approved By | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `YYYY-MM-DD` | `[SITE-CODE]` | `Node 1` | `Escrow` | `[e.g., Replacement M12 anemometer whip]` | `$0.00` | `T. Pollack` | `Closed` |
| `YYYY-MM-DD` | `[SITE-CODE]` | `Node 1` | `Spares (<20%)` | `[e.g., Restock RJ45 & Anderson Powerpole bin]` | `$0.00` | `Site Lead` | `Settled` |
