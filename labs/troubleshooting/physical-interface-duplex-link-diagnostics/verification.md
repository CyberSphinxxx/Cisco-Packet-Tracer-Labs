# Verification Guide: PTL-0057 — Physical Interface, Duplex and Link Diagnostics

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0057: Physical Interface, Duplex and Link Diagnostics**.

## Positive Verification (`completed.pkt`)
| Test ID | Command / Action | Observed Output | Expected | Result |
|---|---|---|---|---|
| **POS-01** | `SW-Access# show interfaces Fa0/1` | FastEthernet0/1 is up, line protocol is up (connected) /   Hardware is Lance, address is 0060.70b2.6601 (bia 0060.70b2.6601) /  BW 100000 Kbit, DLY 100 usec, /  | Full-duplex, 100Mb/s, up/up | PASS |
| **POS-02** | `SW-Access# show interfaces status` | Port      Name               Status       Vlan       Duplex  Speed Type / Fa0/1                        connected    1          full    100   10/100BaseTX / Fa0/ | Fa0/1 & Gi0/1 connected | PASS |
| **POS-03** | `PC-A> ping 172.16.20.10` | ping 172.16.20.10 /  / Pinging 172.16.20.10 with 32 bytes of data: /  / Request timed out. / Reply from 172.16.20.10: bytes=32 time<1ms TTL=127 / Reply from 172 | 4/4 replies, 0% loss | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observed Behavior | Remediation | Result |
|---|---|---|---|---|
| **NEG-01** | SW-Access Fa0/1 pinned to speed 10 / duplex half | FastEthernet0/1 is up, line protocol is up (connected) /   Hardware is Lance, address is 0060.70b2.6601 (bia 0060.70b2.6601) /  BW 100000 Kbit, DLY 1000 usec, / | Configure speed 100 and duplex full | PASS |
| **NEG-02** | R1 Gi0/1 administratively shut | Interface              IP-Address      OK? Method Status                Protocol  / GigabitEthernet0/0     172.16.10.1     YES manual up                    up   | Execute no shutdown on R1 Gi0/1 | PASS |
| **NEG-03** | PC-A -> PC-B fails before remediation | ping 172.16.20.10 /  / Pinging 172.16.20.10 with 32 bytes of data: /  / Reply from 172.16.10.1: Destination host unreachable. / Reply from 172.16.10.1: Destinat | Restore both ports and verify | PASS |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; PC-A -> 172.16.20.10 passed 4/4.
- **Starter Reload:** Reopened starter.pkt; PC-A -> 172.16.20.10 timed out as expected.
