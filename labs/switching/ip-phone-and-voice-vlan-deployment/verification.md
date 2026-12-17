# Verification Guide: PTL-0065 — IP Phone and Voice VLAN Deployment

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0065: IP Phone and Voice VLAN Deployment**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `Data-PC1> ipconfig /renew` | ipconfig /renew /  /    IP Address......................: 192.168.10.11 /    Subnet Mask.....................: 255.255.255.0 /    Default Gateway............. | Leases 192.168.10.x in Data VLAN 10 | PASS |
| **POS-02** | `R1-CME# show ip dhcp binding` | IP address       Client-ID/              Lease expiration        Type /                  Hardware address / 192.168.10.11    0040.0B8E.A0DB           --   | Both 192.168.10.x & 192.168.20.x leased | PASS |
| **POS-03** | `R1-CME# show ephone` | ephone-1 Mac:0007.ECA7.9932 TCP socket:[1] activeLine:0 REGISTERED in SCCP ver 12 and Server in ver 8 / mediaActive:0 offhook:0 ringing:0 reset:0 reset_ | 7960 REGISTERED in SCCP (DN 1001) | PASS |
| **POS-04** | `SW-Voice# show int Fa0/1 switchport` | Voice VLAN: 20 | Auxiliary Voice VLAN active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter SW-Voice Fa0/1 missing voice vlan | Voice VLAN: none | Add switchport voice vlan 20 | PASS |
| **NEG-02** | Starter VOICE_POOL missing DHCP Option 150 | option 150 absent | Add option 150 ip 192.168.20.1 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; 7960 registered in SCCP on VLAN 20.
- **Starter Reload:** Reopened starter.pkt; Fa0/1 Voice VLAN remained none.
