# Verification Guide: PTL-0065 — IP Phone and Voice VLAN Deployment

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0065: IP Phone and Voice VLAN Deployment**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `Data-PC1> ipconfig /renew` | Data-PC1 acquired 192.168.10.11/24. Compare its subnet with the voice pool. | Leases 192.168.10.x in Data VLAN 10 | Archived excerpt |
| **POS-02** | `R1-CME# show ip dhcp binding` | The data binding maps 192.168.10.11 to 0040.0B8E.A0DB. Locate the phone lease separately. | Both 192.168.10.x & 192.168.20.x leased | Archived excerpt |
| **POS-03** | `R1-CME# show ephone` | The phone at 0007.ECA7.9932 reports REGISTERED over SCCP. | 7960 REGISTERED in SCCP (DN 1001) | Archived excerpt |
| **POS-04** | `SW-Voice# show int Fa0/1 switchport` | Voice VLAN: 20 | Auxiliary Voice VLAN active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Starter SW-Voice Fa0/1 missing voice vlan | Voice VLAN: none | Add switchport voice vlan 20 | PASS |
| **NEG-02** | Starter VOICE_POOL missing DHCP Option 150 | option 150 absent | Add option 150 ip 192.168.20.1 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; 7960 registered in SCCP on VLAN 20.
- **Starter Reload:** Reopened starter.pkt; Fa0/1 Voice VLAN remained none.

[View the original simulator record](../../../verification/simulator/PTL-0065-SIMULATOR-RESULTS.md).
