# Verification Guide: PTL-0062 — IPv6 ACL Policy and Diagnostic Matrix

## Overview
Live Packet Tracer 9.0.1 verification matrix for **PTL-0062: IPv6 ACL Policy and Diagnostic Matrix**.

## Positive Verification (`completed.pkt`)
Compare your output with the target. In either table, an archived excerpt summarizes only the visible portion of a past run. A starter PASS means the planned fault was observed.

| Test ID | Command / Action | Observation | Target | Evidence |
|---|---|---|---|---|
| **POS-01** | `Corp-PC> ping 2001:DB8:30::100` | The excerpt shows a reply from 2001:DB8:30::100. Check the final packet totals. | 0% loss (authorized) | Archived excerpt |
| **POS-02** | `Guest-PC> ping 2001:DB8:10::10` | The excerpt shows a reply from 2001:DB8:10::10. Check the final packet totals. | 0% loss (permitted) | Archived excerpt |
| **POS-03** | `Guest-PC> ping 2001:DB8:30::100` | A gateway returned an unreachable message. Check the policy counters before attributing the block to a rule. | 100% loss (blocked by GUEST_V6_POLICY) | Archived excerpt |
| **POS-04** | `R1-Edge# show ipv6 access-list` | IPv6 access list GUEST_V6_POLICY /     deny ipv6 2001:DB8:20::/64 2001:DB8:30::/64 (4 match(es)) /     permit ipv6 any any (4 match(es)) | GUEST_V6_POLICY rules active | PASS |

## Negative / Starter Fault Verification (`starter.pkt`)
| Test ID | Fault / Initial State | Observation | Remediation | Evidence |
|---|---|---|---|---|
| **NEG-01** | Policy unbound: Guest-PC reaches Srv-IPv6 | A reply is visible from 2001:DB8:30::100. Check the final totals. | Bind ipv6 traffic-filter GUEST_V6_POLICY in | Archived excerpt |
| **NEG-02** | Inspect Gi0/0.20 for the inbound filter | Gi0/0.20 is up with IPv6 enabled. The excerpt ends before the policy details. | Verify inbound ACL binding | Archived excerpt |

## Reload Verification
- **Completed Reload:** Reopened completed.pkt; Corp->Srv passed and Guest->Srv blocked.
- **Starter Reload:** Reopened starter.pkt; Guest->Srv bypassed enforcement as expected.

[View the original simulator record](../../../verification/simulator/PTL-0062-SIMULATOR-RESULTS.md).
