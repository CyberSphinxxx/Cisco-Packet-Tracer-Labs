# Verification Guide: PTL-0082 — HSRP Multi-Group Load Balancing and Tracking

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0082: HSRP Multi-Group Load Balancing and Tracking**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `R1-GW# show standby brief` | The local gateway is active for group 10 and standby for group 20. | Gr 10 Active (192.168.10.1), Gr 20 Standby | Archived excerpt |
| **POS-02** | `R2-GW# show standby brief` | The local gateway is standby for group 10 and active for group 20. | Gr 20 Active (192.168.20.1), Gr 10 Standby | Archived excerpt |
| **POS-03** | `PC-V10 & PC-V20 -> 172.16.50.10` | V10: ping 172.16.50.10 /  / Pinging 172.16.50.10 with 32 bytes of data: /  / Reques \| V20: OK | 4/4 replies for both VLANs | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter HSRP VIPs absent | Only the standby table headings are visible. Check both groups for a virtual IP. | Configure 192.168.10.1 & .20.1 VIPs | Archived excerpt |
| **NEG-02** | PC-V10 -> 172.16.50.10 fails | The probe to 172.16.50.10 shows a timeout. The final packet totals are absent. | Restore HSRP VIPs on both routers | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; dual-group HSRP Active/Standby verified.
- **Starter Reload:** Reopened starter.pkt; PC-V10 failed as expected.

[View the original simulator record](../../../verification/simulator/PTL-0082-SIMULATOR-RESULTS.md).
