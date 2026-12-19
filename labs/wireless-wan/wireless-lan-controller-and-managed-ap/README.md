# PTL-0066: Wireless LAN Controller and Managed AP

> **Category:** wireless-wan · **Difficulty:** advanced · **Lab ID:** PTL-0066 · **Document:** reviewed · **Simulator:** tested pass

Deploy a centralized `WLC-PT` controller and PoE-powered Lightweight AP (`LAP-PT`) over a switched management VLAN with Cisco IOS DHCP Option 43 (`option 43 ip`) controller discovery.

## Learning Objectives
- Configure `SW-PoE` (`3560-24PS`) access/PoE ports connecting `WLC1` (`WLC-PT`), `LAP-Floor1` (`LAP-PT`), and `Admin-PC`
- Configure DHCP scope `CAPWAP_MGMT` (`192.168.100.0/24`) with `option 43 ip 192.168.100.5` so lightweight APs discover `WLC1`
- Verify `LAP-Floor1` DHCP lease assignment and reachability to `WLC1` (`192.168.100.5`) from `Admin-PC`

## Prerequisites

- [PTL-0036 · Wireless VLAN Separation and Guest Access](../wireless-vlan-separation-and-guest-access/README.md)
- [PTL-0012 · Configuring Cisco IOS DHCPv4 Server and Relay Agent](../../network-services/dhcp-server-and-relay/README.md)

## Topology
![Wireless LAN Controller and Managed AP Topology](assets/topology.png)

```text
[R1-Core] Gi0/0 --- Gi0/1 [SW-PoE (3560-24PS)]
                             |-- Fa0/1 --- [WLC1 (WLC-PT)]       (192.168.100.5)
                             |-- Fa0/2 --- [LAP-Floor1 (LAP-PT)] (DHCP + Option 43)
                             +-- Fa0/3 --- [Admin-PC]            (192.168.100.15)
```

`SW-PoE` (`3560-24PS`) supplies PoE to `LAP-Floor1`; `R1-Core` serves DHCP leases with `option 43 ip 192.168.100.5` pointing directly at `WLC1`.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Role |
|---|---|---|---|---|
| **R1-Core** | `Gi0/0` | `192.168.100.1` | `255.255.255.0` | Gateway & DHCP + Option 43 Server |
| **WLC1** | `Vlan1` | `192.168.100.5` | `255.255.255.0` | WLC Management IP |
| **Admin-PC** | `Fa0` | `192.168.100.15` | `255.255.255.0` | Management Station |
| **LAP-Floor1** | `Gi0` | DHCP (`192.168.100.x`) | `255.255.255.0` | PoE Lightweight AP |

## Lab Tasks

**Separate controller access from AP discovery.** Start with the management workstation and trace the path to 192.168.100.5. Then sketch a second path from the access point to the same destination. Which part of the first path could remain broken even if the AP received a valid lease?

1. Diagnose why `WLC1` (`192.168.100.5`) is unreachable from `Admin-PC` in `starter.pkt` (`SW-PoE Fa0/1` shutdown) and why `CAPWAP_MGMT` lacks `option 43`.
2. Re-enable `SW-PoE Fa0/1` and configure `option 43 ip 192.168.100.5` in `R1-Core` DHCP pool `CAPWAP_MGMT`.
3. Open `WLC1` Config -> Wireless LANs GUI tab (or `http://192.168.100.5` Web GUI on `WLC-2504`) to bind SSID profiles once AP discovery succeeds.

## Configuration Walkthrough

Restore the controller-facing link and test it before changing the pool. The controller address supplied in the management pool is a discovery hint for the AP. Record the AP lease and controller registration separately.

```ios
SW-PoE(config)# interface FastEthernet0/1
SW-PoE(config-if)# no shutdown

R1-Core(config)# ip dhcp pool CAPWAP_MGMT
R1-Core(dhcp-config)# option 43 ip 192.168.100.5
```

First test the controller from Admin-PC after bringing up Fa0/1. Check for a management lease on the lightweight AP. Option 43 belongs in the pool used by the AP, so changing a wireless client pool cannot repair AP discovery.

## Verification

**Targets for your run**

- `Admin-PC> ping 192.168.100.5` and `ping <LAP-IP>` pass.
- `R1-Core# show ip dhcp binding` shows the `LAP-Floor1` lease.

Renew the AP lease and look for its identity on the controller. Record the lease and the join as separate observations. If you can ping the controller but the AP remains absent, verify the address offered to the AP and its return path.

## Troubleshooting

If an administrator can open the controller but the AP is missing, inspect the AP port VLAN and lease. Renew after changing the pool and verify the controller address. If the AP appears but clients fail, move on to WLAN status and client VLAN mapping.

## Key Takeaways
- Centralized WLC topologies separate management control (`Option 43` + CAPWAP) from wireless SSID distribution configured inside the controller GUI.

## References
- https://www.cisco.com/c/en/us/support/docs/wireless-mobility/wireless-lan-wlan/97066-dhcp-option-43-00.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Core.txt](configs/R1-Core.txt), [SW-PoE.txt](configs/SW-PoE.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0066-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0066-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
