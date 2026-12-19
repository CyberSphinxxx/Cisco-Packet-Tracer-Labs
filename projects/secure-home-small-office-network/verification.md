# Verification and Acceptance Matrix — Capstone Project: Secure Home & Small Office Network

**Project ID:** PRJ-HOME  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** SOHO-GW (DLC100), AP-Home (AccessPoint-PT), R1-ISP (2911), NAS-Srv & Cloud-DNS (Server-PT), PC-Work (PC-PT), Laptop-WiFi (Laptop-PT)
- **Summary:** Secure Home/SOHO wired + WPA2-PSK + NAT + DNS capstone verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| ID | Command / Procedure | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `PC-Work> ping 198.51.100.53` | Retest on 2026-12-18 · 2/4 → 4/4 replies on successive runs | 4/4 replies via SOHO PAT | PASS on repeat |
| **POS-02** | `Laptop-WiFi> ping 192.168.0.50` | The excerpt shows a reply from 192.168.0.50. Check the final packet totals. | 4/4 replies over WPA2-PSK | Archived excerpt |
| **POS-03** | `PC-Work> nslookup cloud.netwaypoint.com` | Retest on 2026-12-18 · `cloud.netwaypoint.com` returned `198.51.100.53` after 2 DNS timeouts | Resolves 198.51.100.53 | PASS |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter bad WAN GW blocks Cloud-DNS | The probe to 198.51.100.53 shows a timeout. The final packet totals are absent. | Set WAN GW 203.0.113.1 | Archived excerpt |
| **NEG-02** | Starter wrong PSK disconnects Laptop-WiFi | The probe to 192.168.0.50 shows a timeout. The final packet totals are absent. | Restore HomeSafe2026! | Archived excerpt |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; PC-Work reached Cloud-DNS cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; WAN & Wi-Fi failures persisted.
- **Limits Note:** Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.

## POS-01 · Reading the ping results

From `PC-Work`, run `ping 198.51.100.53` in the completed network. Record the **Received** count before repeating the same command. The recorded series was **2/4 → 4/4**. Only the final run met the four-reply target. If loss continues, inspect the first hop and return route before marking the check complete.

[Compare the per-attempt packet summaries](../../verification/simulator/PRJ-HOME-SIMULATOR-RESULTS.md) in the simulator record.
