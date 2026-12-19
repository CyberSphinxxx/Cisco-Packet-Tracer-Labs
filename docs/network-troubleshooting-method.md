# Structured Network Troubleshooting and Documentation Method

Skilled engineers never troubleshoot by guessing random commands. Combining a repeatable **6-Step Diagnostic Workflow**, an intentional **OSI Isolation Strategy** (bottom-up, top-down, or divide-and-conquer), and **baseline documentation** resolves multi-domain outages in minutes rather than hours. This guide expands upon the quick checklist in [docs/troubleshooting.md](troubleshooting.md) and aligns with **USTP IT222 Module 17** and **CCST Networking Domain 5.0**.

---

## 1. The 6-Step Structured Troubleshooting Workflow

1. **Identify the Problem:** Gather exact symptoms from users, alerts, and logs. What works vs. what fails? Did anything change recently (new ACL, switch replacement, maintenance window)?
2. **Establish a Theory of Probable Cause:** List likely culprits from the affected OSI layer upward—never assume hardware died before verifying configs, cables, or routing.
3. **Test the Theory to Determine Cause:** Run targeted, non-destructive `show`, `ping`, `traceroute`, and `nslookup` checks to prove or eliminate your top hypothesis. If disproven, establish a new theory.
4. **Establish a Plan of Action & Implement the Fix:** Before editing production devices, confirm whether a configuration change could disrupt adjacent users (e.g., forgetting `add` on `switchport trunk allowed vlan` overwrites existing VLANs!). Apply **one controlled change at a time**.
5. **Verify Full System Functionality & Preventive Measures:** Never stop at "ping works from one router." Test **both positive requirements and negative/security constraints** from actual endpoints, and save configs (`copy running-config startup-config`).
6. **Document Findings, Actions, and Outcomes:** Record root cause, exact remediation commands, and verification results in your network runbook or change log so future engineers avoid repeating the same diagnosis.

---

## 2. Choosing an OSI Diagnostic Approach

```text
Layer 7 Application   [ DNS / HTTP / Email / SSH ]   <-- Top-Down (when IP reachability already works)
Layer 4 Transport     [ TCP 3-way handshake / Ports ]
Layer 3 Network       [ IP, Subnet Mask, Gateway, Routes, ACLs ] <-- Divide-and-Conquer (Ping Gateway!)
Layer 2 Data Link     [ VLANs, 802.1Q Trunks, STP, MAC, ARP ]
Layer 1 Physical      [ Cable type, Link light, Speed/Duplex, Shutdown ] <-- Bottom-Up (Port down/no link)
```

- **Bottom-Up (`L1 -> L7`):** Best when an interface shows `down/down` or a new desk drop fails completely. Check cables, `show interfaces status`, VLAN membership, trunks, gateway ARP, then routes.
- **Top-Down (`L7 -> L1`):** Best when a single web app or DNS lookup fails while `ping <IP>` works cleanly.
- **Divide-and-Conquer (`Start at Layer 3`):** Fastest method for real Packet Tracer and NOC tickets! From the failing host, **ping its default gateway**:
  - If **Gateway Ping Fails:** Fault is at Layer 1–2 (cabling, access VLAN, trunk pruning, STP blocked port, port-security `err-disabled`, or wrong subnet mask/gateway IP on the PC).
  - If **Gateway Ping Succeeds** (but remote host fails): Local L1/L2 is healthy! Jump immediately upward to Layer 3–7 (missing route, asymmetric return route, NAT inside/outside error, ACL blocking port, DNS).

---

## 3. Essential Verification Command Reference (Quick Matrix)

| Symptom Domain | High-Signal Commands | What to Verify |
|---|---|---|
| **Layer 1 / Interfaces** | `show ip interface brief`, `show interfaces <int>` | Look for `administratively down` vs `up/down` (L1/L2 mismatch), duplex mismatch, or `err-disabled`. |
| **Layer 2 Switching** | `show vlan brief`, `show interfaces trunk`, `show spanning-tree` | Confirm port is in intended VLAN, trunk carries the VLAN on *both* sides, native VLAN matches, no unexpected `BLK` ports. |
| **L2 Security** | `show port-security interface`, `show ip dhcp snooping`, `show ip arp inspection` | Confirm port isn't `err-disabled`, DHCP uplink is `trusted`, and ARP binding exists. |
| **Layer 3 Routing & FHRP** | `show ip route`, `show ipv6 route`, `show ip ospf neighbor`, `show standby brief` | Verify `O` / `S` / `C` routes exist in *both* forward and reverse directions; OSPF states `FULL`; Active HSRP router is expected. |
| **Services & Filtering** | `show ip dhcp binding`, `show ip nat translations`, `show access-lists` | Check pool exhaustion vs missing helper; confirm inside/outside NAT roles; inspect ACL hit counts (`matches`) top-down! |

---

## 4. Network Baseline & Change Documentation Habits

Troubleshooting only feels fast when you already know what "healthy" looks like:
- Maintain an up-to-date **Logical Topology Diagram** and **Addressing Table** (VLAN ID, CIDR, Gateway, Purpose).
- Store clean **TFTP/versioned startup backups** (`write memory` before/after major lab milestones).
- Never save changes blindly over an active troubleshooting fault until all positive tests pass—and always verify **reload persistence** so fixes survive a reboot.

---

## 5. Hands-on Exploration in Packet Tracer

Apply this structured methodology across realistic multi-fault Packet Tracer challenges:
- Trace local vs. gateway forwarding breaks in [PTL-0014: Default Gateway Operation and Troubleshooting](../labs/network-fundamentals/default-gateway-troubleshooting/README.md).
- Diagnose trunk, STP, OSPF, DHCP, NAT, and ACL faults in [PTL-0044](../labs/switching/vlan-trunk-allowed-list-troubleshooting/README.md), [PTL-0031](../labs/routing/ospfv2-neighbor-adjacency-troubleshooting/README.md), [PTL-0043](../labs/network-services/nat-and-pat-troubleshooting-challenge/README.md), and [PTL-0041](../labs/network-security/ipv4-acl-troubleshooting-with-traffic-matrix/README.md).
- Tackle a 4-domain branch outage end-to-end in [PTL-0055: Integrated Branch Network Troubleshooting Challenge](../labs/routing/integrated-branch-network-troubleshooting-challenge/README.md).

---

## 6. Knowledge Check

### Question 1
A host at `192.168.10.25/24` fails to reach a corporate server at `10.0.50.100`, so the engineer runs `ping 192.168.10.1` (default gateway) and gets immediate `0% loss` replies. Under Divide-and-Conquer troubleshooting, what should the engineer inspect next?
- A) Replace the Ethernet patch cable on PC1
- B) Inspect Layer 3 routing paths (forward & return), NAT, ACLs, and server-side connectivity
- C) Re-crimp the RJ-45 connector with T568B pinouts
- D) Check local PC ARP broadcast flooding on the same access port

**Answer:** B  
**Explanation:** Pinging the default gateway proves Layer 1 cabling, switch access VLAN, and local ARP/MAC reachability work. Focus shifts immediately to Layer 3 routing, ACLs, NAT, or Layer 4/7 services beyond the gateway.

### Question 2
While fixing a pruned 802.1Q trunk on `Switch-1` that needs VLAN 30 added alongside existing VLANs 10 and 20, which command safely preserves VLANs 10 and 20?
- A) `switchport trunk allowed vlan 30`
- B) `switchport trunk allowed vlan add 30`
- C) `switchport access vlan 30`
- D) `switchport nonegotiate`

**Answer:** B  
**Explanation:** Omitting the `add` keyword replaces the entire allowed-VLAN list with only VLAN 30, causing an immediate outage on VLANs 10 and 20.

### Question 3
During Step 5 of the 6-Step Troubleshooting Methodology ("Verify Full System Functionality"), why is testing **negative / security cases** just as important as testing `ping`?
- A) Removing an entire ACL or disabling port security might restore `ping` while accidentally breaking security compliance
- B) Negative tests make routers run faster by clearing NVRAM
- C) Negative tests are only required on IPv6 networks
- D) Negative tests disable STP convergence

**Answer:** A  
**Explanation:** An engineer could "fix" an ACL outage by removing the whole ACL (`no ip access-group`), which restores connectivity but leaves sensitive internal subnets exposed. Full verification proves intended traffic works *and* prohibited traffic remains blocked.

### Question 4
Which `show ip interface brief` interface state specifically points to a **Layer 1 physical or cable/shutdown** fault rather than a Layer 2 protocol mismatch?
- A) `up / up`
- B) `administratively down / down` or `down / down`
- C) `up / down`
- D) `standby / active`

**Answer:** B  
**Explanation:** The first column reflects Layer 1 (physical link / `shutdown`), while the second reflects Layer 2 line protocol. `up / down` is a Layer 2 mismatch, whereas `down / down` or `administratively down / down` indicates a Layer 1 or administrative shutdown state.

### Question 5
After fixing a routing outage across three routers, why must you check `copy running-config startup-config` (`write memory`) on every device before closing the ticket?
- A) Without saving to NVRAM, any power outage or reload reverts devices to their pre-fix broken configuration
- B) Cisco IOS discards ARP entries unless NVRAM is rewritten every hour
- C) Saving to startup-config converts static routes into OSPF routes
- D) It is required for ICMP Echo Replies to exit a router interface

**Answer:** A  
**Explanation:** Runtime configuration changes live only in volatile RAM (`running-config`) until copied to non-volatile NVRAM (`startup-config`).

---

## 7. References
- [Cisco IOS command line basics](https://www.cisco.com/en/US/docs/ios-xml/ios/fundamentals/configuration/15-2s/cf-cli-basics.pdf)
- [NetWaypoint Quick Diagnostic Checklist](troubleshooting.md)
- [NetWaypoint Cisco IOS Cheatsheet](cisco-ios-cheatsheet.md)
