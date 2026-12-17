# AI in Network Operations (NetOps): Agentic Workflows, Data Governance, and Safety

Beginning **February 3, 2027**, **CCNA 200-301 v2.0 Domain 5 (AI and Network Operations and Management)** brings artificial intelligence directly into foundational network engineering. Using AI effectively in production **NetOps** requires understanding **predictive vs. generative/agentic AI**, **RAG telemetry grounding**, **prompt and data privacy boundaries**, and **human-in-the-loop (HITL) change governance**.

> [!IMPORTANT]
> **Packet Tracer Boundary Note:** AI triage assistants, RAG pipelines, and telemetry correlation cannot be simulated natively by Cisco Packet Tracer routers. Packet Tracer provides safe sandbox validation for *testing* AI-proposed Cisco IOS commands offline before applying anything to live networks!

---

## 1. Predictive vs. Generative vs. Agentic AI in NetOps

| AI Paradigm | Primary NetOps Use Case | Operational Boundary |
|---|---|---|
| **Predictive / Classic ML** | Baseline traffic forecasting, interface saturation alerts, optical power anomaly scoring | Outputs numeric scores/anomalies from structured telemetry (SNMP/Streaming Telemetry); does not write CLI configs directly. |
| **Generative AI (LLMs)** | Summarizing dense syslog bursts, explaining `show` outputs, drafting starter IOS/Ansible snippets | Can **hallucinate nonexistent CLI keywords**, subtle syntax mismatches (`2960` vs `9300`), or wrong wildcard inversions if unverified. |
| **Agentic AI Workflows** | Multi-step automated investigation: query controller inventory APIs -> correlate logs -> draft root-cause report + remediation plan | **Never grant autonomous production write permissions** (`configure terminal` / `shutdown`) without strict scope guardrails and human change approval! |

---

## 2. Grounding Outputs with Telemetry & Retrieval-Augmented Generation (RAG)

An ungrounded language model guesses plausible IOS configurations from generic training data. Production NetOps assistants use **RAG (Retrieval-Augmented Generation)** and read-only tool calls to ground answers in *your actual network state*:
- **Syslog + SNMP + Streaming Telemetry Context:** Feeding timestamped **NTP-synchronized** events alongside live `show ip ospf neighbor` and running topologies helps correlate *causes* rather than isolated symptoms.
- **Deterministic Read-Only First:** Let AI assistants invoke read-only `GET` REST APIs or `show` commands first; separate investigation (`read-only`) strictly from execution (`change window`).

---

## 3. Data Classification & Prompt Hygiene (Never Leak Secrets!)

Pasting raw router configs into an external cloud AI tool creates an immediate security breach if sensitive material is not scrubbed first:

| Sensitive Material (Must Redact/Exclude) | Safe Alternative |
|---|---|
| `enable secret`, local user password hashes, `$9$`/`$5$` digests | Strip or replace with `<REDACTED_SECRET>` before external queries |
| SNMPv2c community strings (`private`/`secret123`), SNMPv3 auth/priv keys | Redact credentials or use self-hosted enterprise-approved AI endpoints |
| RADIUS/TACACS+ shared keys, IPsec Pre-Shared Keys (PSKs), TLS private keys | Keep keys solely inside approved vaults |
| Public/internal topology maps & unapproved proprietary diagrams | Follow organizational data-classification policy (`Public` vs. `Confidential` vs. `Restricted`) |

---

## 4. Human-in-the-Loop Validation Before Any Production Push

Before applying any AI-generated router, switch, or ACL change:
1. **Verify Hardware & IOS Version Syntax:** Confirm commands apply to your exact platform (e.g., Catalyst 2960 vs. ISR 4321 vs. IOS-XE 17).
2. **Audit Blast Radius:** Watch closely for destructive omissions such as forgetting `add` on `switchport trunk allowed vlan` or applying `permit ip any any` / removing management VTY `access-class`.
3. **Stage in Simulation / Lab First:** Test starter vs. target behavior safely inside **Packet Tracer**, **Cisco CML**, or **EVE-NG**—and ensure a **pre-change startup backup** and rollback plan exist!

---

## 5. Knowledge Check

### Question 1
An agentic AI NetOps tool inspects syslog alerts across 12 branch routers and proposes pushing a modified OSPF Area ID configuration immediately during business hours. What governance control should the network engineer enforce?
- A) Grant the AI agent automated `privilege 15` write access across all WAN links
- B) Require human-in-the-loop review, verify IOS syntax/blast radius in a lab/staging sandbox, and schedule an approved change window with rollback steps
- C) Paste unredacted `enable secret` hashes into a public chat window to double-check syntax
- D) Disable NTP timestamps so logs appear in alphabetical order

**Answer:** B  
**Explanation:** AI suggestions can hallucinate platform flags or underestimate routing reconvergence impact; human verification, staging validation, and change control remain essential.

### Question 2
Which technique prevents an ungrounded LLM from fabricating generic Cisco IOS commands by pulling verified, real-time device documentation and live `show` inventory context into its prompt?
- A) Dynamic ARP Inspection
- B) Retrieval-Augmented Generation (RAG)
- C) Static NAT Overload
- D) Split-Horizon Distance Vector

**Answer:** B  
**Explanation:** RAG retrieves authoritative internal runbooks, vendor docs, or live read-only telemetry before generating recommendations, dramatically reducing syntax hallucinations.

### Question 3
Which lines from a Cisco router `show running-config` output **must** be stripped or sanitized before pasting diagnostics into a non-approved external AI prompt?
- A) Interface descriptions (`description Uplink to SW1`)
- B) Password hashes, SNMP community strings, RADIUS shared keys, and IPsec PSKs
- C) Standard IEEE 802.1Q encapsulation keywords
- D) Loopback interface subnet masks in documentation space

**Answer:** B  
**Explanation:** Authentication secrets, SNMP strings, and cryptographic shared keys violate confidentiality if exposed to external third-party services.

### Question 4
Why is synchronized **NTP** across all routers and switches vital before feeding Syslog/SNMP events to an AI correlation pipeline?
- A) NTP encrypts Syslog traffic with AES-256 automatically
- B) Consistent timestamps allow correlation engines to distinguish the root trigger event from cascading downstream alerts accurately
- C) NTP disables Spanning Tree recalculations
- D) AI models cannot parse IPv4 addresses without NTP

**Answer:** B  
**Explanation:** Without accurate synchronized clocks, an interface flap at `10:00:01` might sort *after* the resulting BGP/OSPF timeout at `10:00:05` on an unsynchronized router, misleading root-cause analysis.

### Question 5
An AI assistant generates `switchport trunk allowed vlan 50` to grant a new department access across an active core trunk already carrying VLANs `10` and `20`. What critical error would occur if applied blindly?
- A) Existing VLANs `10` and `20` are immediately overwritten and dropped from the trunk (`add` keyword was missing)
- B) The switch doubles bandwidth on VLAN `50`
- C) Native VLAN automatically becomes `50`
- D) SSHv2 RSA keys are regenerated

**Answer:** A  
**Explanation:** Omitting `add` wipes previously permitted VLANs (`10` and `20`)—a classic high-blast-radius mistake caught during human review.

---

## 6. References
- [Cisco CCNA 200-301 v2.0 Exam Topics (Domain 5)](https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf)
- [NIST AI Risk Management Framework (AI RMF)](https://www.nist.gov/itl/ai-risk-management-framework)
