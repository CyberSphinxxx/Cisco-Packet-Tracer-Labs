# Verification Guide: PTL-0066 — Wireless LAN Controller and Managed AP

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0066: Wireless LAN Controller and Managed AP**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `Admin-PC> ping 192.168.100.5` | ping 192.168.100.5 /  / Pinging 192.168.100.5 with 32 bytes of data: /  / Request timed out. / Reply from 192.168.100.5: bytes=32 time=1ms TTL=255 / Reply from  | WLC1 reachable (0% loss) | PASS |
| **POS-02** | `R1-Core# show ip dhcp binding` | IP address       Client-ID/              Lease expiration        Type /                  Hardware address / 192.168.100.21   0030.F206.CC01           --   | LAP-Floor1 leased 192.168.100.21 | PASS |
| **POS-03** | `Admin-PC> ping LAP-Floor1` | ping 192.168.100.21 /  / Pinging 192.168.100.21 with 32 bytes of data: /  / Reply from 192.168.100.21: bytes=32 time<1ms TTL=255 / Reply from 192.168.100.21: by | LAP-Floor1 reachable | PASS |
| **POS-04** | `R1-Core# show ip dhcp pool` | Pool CAPWAP_MGMT : /  Utilization mark (high/low)    : 100 / 0 /  Subnet size (first/next)       : 0 / 0  /  Total addresses                : 254 /  Leased ad | CAPWAP_MGMT pool active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | Starter SW-PoE Fa0/1 shutdown blocks WLC1 | ping 192.168.100.5 /  / Pinging 192.168.100.5 with 32 bytes of data: /  / Request timed out. / Request timed out. | Run no shutdown on SW-PoE Fa0/1 | PASS |
| **NEG-02** | Starter CAPWAP_MGMT omits Option 43 | option 43 absent in running-config | Configure option 43 ip 192.168.100.5 | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; Admin-PC pinged WLC1 192.168.100.5 cleanly.
- **Starter Reload:** Reopened starter.pkt; WLC1 remained unreachable as expected.
