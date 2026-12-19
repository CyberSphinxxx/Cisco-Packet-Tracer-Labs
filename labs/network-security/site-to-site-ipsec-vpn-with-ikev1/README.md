# PTL-0076: Site-to-Site IPsec VPN with IKEv1

> **Category:** network-security · **Difficulty:** advanced · **Lab ID:** PTL-0076 · **Document:** reviewed · **Simulator:** tested pass

Activate Cisco `securityk9` technology licensing on Cisco 2911 routers, establish an IKEv1 ISAKMP Phase 1 policy with AES/SHA pre-shared keys, and apply a crypto map protecting LAN-to-LAN traffic across an unrouted ISP core.

## Learning Objectives
- Enable `license boot module c2900 technology-package securityk9` and reload `2911` routers to unlock crypto commands
- Configure matching `crypto isakmp policy 10`, pre-shared key, `esp-aes esp-sha-hmac` transform set, and ACL `110`
- Verify Phase 1 (`QM_IDLE`) and Phase 2 encapsulation (`show crypto ipsec sa`) across `ISP`

## Prerequisites

- [PTL-0074 · GRE Point-to-Point Tunnel Over WAN](../../wireless-wan/gre-point-to-point-tunnel-over-wan/README.md)

## Topology
![Site-to-Site IPsec VPN with IKEv1 Topology](assets/topology.png)

```text
[PC-HQ] 192.168.100.10/24 --- [R1-Edge] ===(IKEv1/ESP AES-SHA VPN)=== [R2-Remote] --- [PC-Remote] 192.168.200.10/24
                                   \--- 203.0.113.8/30 --- [ISP] --- 198.51.100.8/30 ---/
```

`ISP` carries only public `/30` WAN addresses; `PC-HQ -> PC-Remote` succeeds strictly because `R1-Edge` and `R2-Remote` encrypt private packets inside ESP.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **PC-HQ** | `Fa0` | `192.168.100.10` | `255.255.255.0` | HQ LAN Host |
| **R1-Edge** | `Gi0/0` | `192.168.100.1` | `255.255.255.0` | Interesting LAN |
| **R1-Edge** | `Gi0/1` | `203.0.113.10` | `255.255.255.252` | Crypto Map WAN |
| **ISP** | `Gi0/0` | `203.0.113.9` | `255.255.255.252` | WAN Transit |
| **ISP** | `Gi0/1` | `198.51.100.9` | `255.255.255.252` | WAN Transit |
| **R2-Remote** | `Gi0/0` | `198.51.100.10` | `255.255.255.252` | Crypto Map WAN |
| **R2-Remote** | `Gi0/1` | `192.168.200.1` | `255.255.255.0` | Remote LAN |
| **PC-Remote** | `Fa0` | `192.168.200.10` | `255.255.255.0` | Remote Host |

## Lab Tasks

**Separate transport from tunnel protection.** Use the isolated activity to compare the peer address, protected subnet pair and interface carrying the policy at each site. Record the association state before generating workstation traffic. A router's own WAN probe may never match the protected LAN pair.

1. Observe `PC-HQ -> 192.168.200.10` failing in `starter.pkt` while `R2-Remote` holds a mismatched pre-shared key (`WRONGKEY99`) and lacks `crypto map CMAP-VPN` on `Gi0/0`.
2. Restore `crypto isakmp key VPNSharedKey1 address 203.0.113.10` and bind `crypto map CMAP-VPN` to `R2-Remote Gi0/0`.
3. Trigger traffic from `PC-HQ` and inspect `show crypto isakmp sa` (`QM_IDLE`) and `show crypto ipsec sa`.

## Configuration Walkthrough

Correct the peer agreement and bind the existing map to the intended outside interface. Generate a matching flow and inspect the association and packet counters again. This legacy simulator exercise is for interpreting state, not a deployment recommendation.

```ios
R2-Remote(config)# no crypto isakmp key WRONGKEY99 address 203.0.113.10
R2-Remote(config)# crypto isakmp key VPNSharedKey1 address 203.0.113.10
R2-Remote(config)# interface GigabitEthernet0/0
R2-Remote(config-if)# crypto map CMAP-VPN
```

Use the WAN addresses as a control. Record reachability to the peer, then match the two LAN selectors in opposite directions. After fixing the key and attaching the existing map, take a counter reading before sending any new workstation probes. An idle IKE association by itself says nothing about how many protected packets moved.

| Sample | What to write down | Question |
|---|---|---|
| Before the LAN probe | Peer, local and remote selectors, encapsulated and decapsulated totals | Are you reading the association for these two LANs? |
| Immediately after the probe | Both new totals and reply count | Did the outbound counter rise? Did the return counter rise too? |
| After a WAN-only control | Difference from the previous totals | Should a packet sourced outside the selected LANs have matched? |

## Verification

**Targets for your run**

- `R1-Edge# show crypto isakmp sa` displays `QM_IDLE` `ACTIVE`.
- `R1-Edge# show crypto ipsec sa` increments `#pkts encaps` and `#pkts decaps`.

The archived ping sequence was 0/4, then 2/4, then 4/4. The saved IPsec excerpt ends before the counters. Keep the initial losses and collect your own before-and-after values. If encapsulation rises without decapsulation, check the remote selector and the route back to the originating LAN.

## Troubleshooting

If no association appears, check reachability to the peer and whether the test source is covered. If negotiation succeeds but replies fail, compare the mirrored traffic selectors and routing. Repeat the same test and look for counter changes in both directions.

## Key Takeaways
- Cisco 2911 routers require `securityk9` license activation and a reload before IOS accepts `crypto isakmp` and `crypto ipsec` commands.

## References
- https://www.cisco.com/c/en/us/support/docs/ios-nx-os-software/ios/218432-configure-a-site-to-site-ipsec-ikev1-tun.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [ISP.txt](configs/ISP.txt), [R1-Edge.txt](configs/R1-Edge.txt), [R2-Remote.txt](configs/R2-Remote.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0076-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0076-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
