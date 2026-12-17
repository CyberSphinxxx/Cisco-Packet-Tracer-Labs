# Verification Guide: PTL-0082 — HSRP Multi-Group Load Balancing and Tracking

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0082: HSRP Multi-Group Load Balancing and Tracking**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `R1-GW# show standby brief` |    Virtual IP / Gig         10   110 P Active   local           192.168.10.3    192.168.10.1    / Gig         20   90    Standby  192.168.20.3    local          | Gr 10 Active (192.168.10.1), Gr 20 Standby | PASS |
| **POS-02** | `R2-GW# show standby brief` |    Virtual IP / Gig         10   90    Standby  192.168.10.2    local           192.168.10.1    / Gig         20   110 P Active   local           192.168.20.2   | Gr 20 Active (192.168.20.1), Gr 10 Standby | PASS |
| **POS-03** | `PC-V10 & PC-V20 -> 172.16.50.10` | V10: ping 172.16.50.10 /  / Pinging 172.16.50.10 with 32 bytes of data: /  / Reques \| V20: OK | 4/4 replies for both VLANs | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter HSRP VIPs absent | P indicates configured to preempt. /                      \| / Interface   Grp  Pri P State    Active          Standby         Virtual IP | Configure 192.168.10.1 & .20.1 VIPs | PASS |
| **NEG-02** | PC-V10 -> 172.16.50.10 fails | ping 172.16.50.10 /  / Pinging 172.16.50.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore HSRP VIPs on both routers | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; dual-group HSRP Active/Standby verified.
- **Starter Reload:** Reopened starter.pkt; PC-V10 failed as expected.
