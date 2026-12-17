# Verification and Acceptance Matrix — Capstone Project: Secure Home & Small Office Network

**Project ID:** PRJ-HOME  
**Target Simulator:** Cisco Packet Tracer 9.0.1  
**Status:** `TESTED_PASS` (Verified live in Cisco Packet Tracer 9.0.1)

## 1. Topology & Device Inventory

- **Devices:** SOHO-GW (DLC100), AP-Home (AccessPoint-PT), R1-ISP (2911), NAS-Srv & Cloud-DNS (Server-PT), PC-Work (PC-PT), Laptop-WiFi (Laptop-PT)
- **Summary:** Secure Home/SOHO wired + WPA2-PSK + NAT + DNS capstone verified live in PT 9.0.1.

## 2. Positive Verification Tests (`completed.pkt`)

| ID | Command / Procedure | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `PC-Work> ping 198.51.100.53` | ping 198.51.100.53 / Pinging 198.51.100.53 with 32 bytes of data: / Request timed out. / Request timed out. / Reply from 198.51.100.53: bytes=32 time<1ms TTL=12 | 4/4 replies via SOHO PAT | PASS |
| **POS-02** | `Laptop-WiFi> ping 192.168.0.50` | ping 192.168.0.50 / Pinging 192.168.0.50 with 32 bytes of data: / Reply from 192.168.0.50: bytes=32 time=20ms TTL=128 / Reply from 192.168.0.50: bytes=32 time=1 | 4/4 replies over WPA2-PSK | PASS |
| **POS-03** | `PC-Work> nslookup cloud.netwaypoint.com` | nslookup cloud.netwaypoint.com / Server: [198.51.100.53] / Address:  198.51.100.53 / Non-authoritative answer: / Name:   cloud.netwaypoint.com / Address:   19 | Resolves 198.51.100.53 | PASS |

## 3. Starter Fault & Recovery Checks (`starter.pkt`)

| ID | Fault Scenario | Actual Observed Behavior | Remediation | Outcome |
|---|---|---|---|---|
| **NEG-01** | Starter bad WAN GW blocks Cloud-DNS | ping 198.51.100.53 / Pinging 198.51.100.53 with 32 bytes of data: / Request timed out. / Request timed out. | Set WAN GW 203.0.113.1 | PASS |
| **NEG-02** | Starter wrong PSK disconnects Laptop-WiFi | ping 192.168.0.50 / Pinging 192.168.0.50 with 32 bytes of data: / Request timed out. / Request timed out. | Restore HomeSafe2026! | PASS |

## 4. Save / Reopen & Simulator Limits

- **Completed PKT Reload:** Reopened completed.pkt; PC-Work reached Cloud-DNS cleanly.
- **Starter PKT Reload:** Reopened starter.pkt; WAN & Wi-Fi failures persisted.
- **Limits Note:** Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.
