---
title: 2027 Client Delivery SOP
description: Standard operating procedures for async client intake, $500 Systems Audits, implementation sprints, Peplink SD-WAN deployments, and structured offboarding.
lastUpdated: 2026-12-16
---

# PYM Energy, LLC — 2027 Client Delivery SOP

| Field | Specification |
| :--- | :--- |
| **Contracting Entity** | PYM Energy, LLC (Cincinnati, OH) |
| **Principal Architect** | Tymz Pollack, MBA, BSIT, PCSS, PCA |
| **Document ID** | `SOP-PYM-DELIVERY-2027` |
| **Effective Cycle** | Q1–Q4 2027 |
| **Companion Playbook** | `retainer-playbook-2027.md` |

---

## 1. Operating Posture & Commercial Offerings

PYM Energy, LLC is an **async-first** systems architecture consultancy and Authorized Peplink Silver Value-Added Reseller (VAR). We do not run exploratory sales calls. Organizations submit system parameters through our intake portal, receive documented architectural verdicts, and engage around concrete operational outcomes.

| Engagement Tier | Standard Rate | Primary Deliverable | Standard Turnaround |
| :--- | :--- | :--- | :--- |
| **1. Systems & Operations Audit** | **$500 flat** | Custom Loom video diagnosis + 2–3 page Style A Action Brief | **48 business hours** |
| **2. Implementation Sprint** | **Fixed-scope SOW** | Custom integrations, SOP automation, or physical/digital workflow rebuild | **2–4 weeks** |
| **3. Fractional Operations Retainer** | **$1,500 / month** | Ongoing async systems leadership, monthly review, quarterly audit | **Rolling monthly** |
| **4. Enterprise Network Architecture** | **Hardware + Engineering SOW** | Peplink SpeedFusion SD-WAN design, InControl 2 fleet orchestration, authorized hardware procurement | **Scoped per site** |

---

## 2. SOP-01: Async Triage & $500 Systems Audit

### Step 1: Intake Submission
1. Prospects submit their operational bottleneck, primary software platforms, and corporate contact details at `https://pymenergy.com/audit`.
2. Automated reconnaissance compiles a structured company and stack profile so review time goes straight into problem-solving rather than basic discovery.

### Step 2: Payment & Pre-Diagnosis Review
1. Deep technical analysis begins once the **$500 flat audit fee** and intake parameters are confirmed.
2. PYM Energy audits software handoffs, manual data bottlenecks, staffing architecture, and network resilience points.

### Step 3: 48-Hour Deliverable Package
Within **48 business hours**, the client receives a private delivery link containing:
1. **Executive Loom Video Diagnosis (8–15 minutes):** A direct walkthrough of root bottlenecks and recommended fixes.
2. **2–3 Page Action Brief (PDF / Markdown):**
   * **Core Problem Summary:** Plain-language breakdown of where time, margin, or reliability is leaking.
   * **Style A Prioritized Quick Wins:** Three immediate steps the client can execute internally:
     * **Critical (High Urgency / High Priority):** Active operational failure or revenue risk.
     * **Essential (Medium Urgency / Medium Priority):** Recurring friction draining weekly team velocity.
     * **Strategic (Low Urgency / Low Priority):** Process cleanup and documentation hardening.
   * **Implementation Roadmap:** A clear, optional scope for transitioning into either the **$1,500/month Fractional Operations Retainer** or a fixed-scope **Implementation Sprint**.

### Step 4: Post-Delivery Follow-Up
1. Seven calendar days after delivery, PYM Energy sends one brief async check-in to confirm whether the client will execute internally or activate an ongoing engagement.
2. If no follow-up is requested by Day 14, the diagnostic file closes cleanly with zero follow-up pressure.

---

## 3. SOP-02: Implementation Sprints & Enterprise SD-WAN

### A. Systems & Operations Sprints (2–4 Weeks)
Executed under a signed Statement of Work (SOW) with explicit deliverables and acceptance criteria:
1. **Phase 1 — Digital Infrastructure & Tech Stack:** Audit software connectors, data pipelines, and security boundaries.
2. **Phase 2 — Human Architecture & Physical Flow:** Align reporting structures, SOPs, and physical workspace or retail customer flow.
3. **Phase 3 — Financial Impact Modeling:** Model CapEx/OpEx trade-offs and measurable ROI before deployment.
4. **Phase 4 — Handoff:** Deliver production workflows, plain-language SOPs, and a recorded walkthrough brief.

### B. Enterprise Network Architecture (Peplink Silver VAR)
All commercial Peplink hardware procurement, SpeedFusion multi-WAN bonding (5G/LTE, Starlink, and wireline), and InControl 2 fleet orchestration contract through **PYM Energy, LLC**:
1. **Pre-Staging & Provisioning:** Router configurations, SpeedFusion tunnel profiles, VLAN segmentation, and InControl 2 organization groups are staged and validated prior to site handoff.
2. **Tier-1 Support & Escalation Path:**
   * **Tier-1 (PYM Energy):** Initial triage, `.diag` diagnostic bundle capture, and configuration remediation.
     * **P0 (Critical Outage):** 15-minute response SLA during active operations.
     * **P1 (Degraded Link / Performance):** 1-hour response SLA.
     * **P2 (Administrative / Config Change):** 4-hour response SLA.
   * **Tier-2 (Authorized Distributor — Frontier Computer Corp):** Hardware RMA and distributor engineering escalation.
   * **Tier-3 (Peplink TAC):** Manufacturer engineering escalation.

---

## 4. SOP-03: Renewal & Clean Offboarding

### T-14 Day Renewal Gate
Fourteen days before a fixed-scope sprint or deep-dive concludes, PYM Energy delivers a 1-page **Outcome Proof Sheet** comparing baseline friction against completed results, offering a clear choice between transitioning to the **$1,500/month Retainer** or closing the engagement.

### Clean Offboarding Checklist
- [ ] Deliver final architecture diagrams, SOPs, and written admin handoff summary.
- [ ] Verify client administrative ownership of all third-party accounts, InControl 2 groups, and credentials.
- [ ] Confirm final invoice settlement under PYM Energy, LLC.
- [ ] Revoke temporary guest workspace permissions and archive project workspaces.

---

## 5. Contracting & Data Isolation Standards

* **Entity Separation:** Management consulting, systems architecture, and Peplink Silver VAR hardware sales contract exclusively through **PYM Energy, LLC**. Mobile event rigging and field production services contract separately through **SunShade Systems, LLC**.
* **Client Confidentiality:** Every client engagement runs inside an isolated workspace governed by a signed Master Services Agreement (MSA) and Mutual Non-Disclosure Agreement (NDA).
* **AI-Assisted Deliverable Disclosure:** Where automated analysis or code-generation tooling accelerates delivery, all final architectural specs, workflows, and deployments undergo principal review and require client sign-off against SOW acceptance criteria.
