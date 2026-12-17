# PTL-0065: IP Phone and Voice VLAN Deployment

> **Category:** switching · **Difficulty:** intermediate · **Lab ID:** PTL-0065 · **Document:** reviewed · **Simulator:** tested pass

Configure auxiliary Voice VLAN 20 (`switchport voice vlan 20`) on a Catalyst 3560-24PS PoE switch with Cisco 2811 CallManager Express (`telephony-service`, DHCP `option 150`, and `ephone-dn 1001`) to isolate VoIP signaling from Data VLAN 10.

## Learning Objectives
- Partition Voice (`VLAN 20`) from Data (`VLAN 10`) on an access switchport using `switchport voice vlan 20`
- Configure separate Data and Voice DHCPv4 scopes on Cisco IOS including `option 150 ip 192.168.20.1`
- Initialize CallManager Express (`telephony-service`) and confirm live SCCP registration (`show ephone`)

## Prerequisites
- Completion of PTL-0009 (VLAN Segmentation) and PTL-0010 (Router-on-a-Stick).

## Topology
![IP Phone and Voice VLAN Deployment Topology](assets/topology.png)

```text
[R1-CME (Cisco 2811)] Fa0/0 ==Trunk== Gi0/1 [SW-Voice (3560-24PS PoE)]
                                                 |-- Fa0/1 (Data 10 + Voice 20) -- [IP-Phone1 (7960)]
                                                 +-- Fa0/2 (Data 10) ------------- [Data-PC1 (PC-PT)]
```

`SW-Voice` (`3560-24PS`) provides PoE to `IP-Phone1` (`7960`) and carries tagged Voice frames in VLAN 20 separately from Data VLAN 10.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **R1-CME** | `Fa0/0.10` | `192.168.10.1` | `255.255.255.0` | Data VLAN 10 Gateway |
| **R1-CME** | `Fa0/0.20` | `192.168.20.1` | `255.255.255.0` | Voice VLAN 20 Gateway & Option 150 TFTP |
| **IP-Phone1** | `Switch` | DHCP (`192.168.20.x`) | `255.255.255.0` | Cisco 7960 IP Phone (DN 1001) |
| **Data-PC1** | `Fa0` | DHCP (`192.168.10.x`) | `255.255.255.0` | Data Workstation |

## Lab Tasks
1. Observe in `starter.pkt` that `SW-Voice Fa0/1` shows `Voice VLAN: none` and `VOICE_POOL` lacks `option 150`.
2. Configure `switchport voice vlan 20` on `SW-Voice Fa0/1` and `option 150 ip 192.168.20.1` inside `VOICE_POOL`.
3. Verify `IP-Phone1` leases `192.168.20.11`, registers extension `1001` (`show ephone`), and `Data-PC1` leases `192.168.10.11`.

## Configuration Walkthrough
```ios
SW-Voice(config)# interface FastEthernet0/1
SW-Voice(config-if)# switchport voice vlan 20

R1-CME(config)# ip dhcp pool VOICE_POOL
R1-CME(dhcp-config)# option 150 ip 192.168.20.1
```

## Verification
- `R1-CME# show ephone` reports `REGISTERED in SCCP` with `button 1: dn 1 number 1001`.
- `R1-CME# show ip dhcp binding` lists leases in both `.10.x` and `.20.x`.

## Troubleshooting
- Cisco 7960 phones require PoE (available natively on 3560-24PS, or external adapter on 2960) plus CDP/voice VLAN tagging and `option 150` to download SCCP configuration.

## Key Takeaways
- Auxiliary Voice VLANs keep real-time RTP/SCCP voice packets in a dedicated Layer 2 broadcast domain while sharing physical access switches.

## References
- https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/voice/cme/configuration/xe-16/cme-xe-16-book.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-CME.txt](configs/R1-CME.txt), [SW-Voice.txt](configs/SW-Voice.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0065-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0065-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
