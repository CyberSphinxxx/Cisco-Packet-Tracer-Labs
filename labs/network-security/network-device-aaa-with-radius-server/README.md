# PTL-0063: Network Device AAA Authentication with RADIUS

> **Category:** network-security · **Difficulty:** advanced · **Lab ID:** PTL-0063 · **Document:** reviewed · **Simulator:** tested pass

Deploy centralized AAA login authentication (`aaa new-model`) backed by a RADIUS server (`Server-PT` AAA daemon) with a named `VTY_RADIUS group radius local` method list and local fallback over SSH.

## Learning Objectives
- Enable the RADIUS/ACS daemon on `RADIUS-Srv` and register `R1-Edge` (`192.168.10.1`) with shared secret `RadSecret123`
- Configure `aaa new-model`, RADIUS host parameters, and named method list `VTY_RADIUS group radius local`
- Bind `login authentication VTY_RADIUS` under VTY lines while retaining local administrative fallback

## Prerequisites

- [PTL-0003 · Securing Switch Management with SSH](../secure-switch-ssh/README.md)

## Topology
![Network Device AAA Authentication with RADIUS Topology](assets/topology.png)

```text
[R1-Edge] 192.168.10.1/24 --- Gi0/1 [SW1] (Vlan1: 192.168.10.2)
                                     +--- Fa0/1 --- [RADIUS-Srv] 192.168.10.50
                                     +--- Fa0/2 --- [Admin-PC]   192.168.10.10
```

`R1-Edge` authenticates SSH management sessions against `RADIUS-Srv` (`UDP 1645`/`1812`) with local user fallback.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Default Gateway |
|---|---|---|---|---|
| **R1-Edge** | `Gi0/0` | `192.168.10.1` | `255.255.255.0` | N/A |
| **SW1** | `Vlan1` | `192.168.10.2` | `255.255.255.0` | `192.168.10.1` |
| **Admin-PC** | `Fa0` | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` |
| **RADIUS-Srv** | `Fa0` | `192.168.10.50` | `255.255.255.0` | `192.168.10.1` |

## Lab Tasks

**Distinguish rejection from unavailability.** Keep a working console session open in the simulator. Identify the router address the AAA server expects as its client, then trace a remote login from the workstation to the router and on to the authentication service. The workstation itself is not the RADIUS client here.

1. On `RADIUS-Srv` -> `Services -> AAA`, turn Service **ON**, add Network Client `R1-Edge` (`192.168.10.1`, secret `RadSecret123`, Server Type `Radius`), and add User `netadmin` (`RadiusPass123`).
2. On `R1-Edge`, configure `aaa new-model`, RADIUS host `192.168.10.50`, and `aaa authentication login VTY_RADIUS group radius local`.
3. Verify SSH from `Admin-PC` (`ssh -l netadmin 192.168.10.1`).

## Configuration Walkthrough

The named login list has to be selected on the VTY lines. Local fallback is for an unavailable method. An explicit rejection of invalid credentials should not silently grant another opportunity with the local database.

```ios
R1-Edge(config)# aaa new-model
R1-Edge(config)# radius-server host 192.168.10.50 key RadSecret123
R1-Edge(config)# aaa authentication login VTY_RADIUS group radius local
R1-Edge(config)# line vty 0 4
R1-Edge(config-line)# login authentication VTY_RADIUS
R1-Edge(config-line)# transport input ssh
```

Keep a console session open in the simulated device. Check whether the server recognizes the router's source address, then confirm the named authentication list is actually applied to the VTY lines. Defining a list and selecting it for remote logins are separate operations.

## Verification

**Targets for your run**

- `show running-config` displays `aaa new-model` and `aaa authentication login VTY_RADIUS group radius local`.
- `RADIUS-Srv` AAA daemon reports active with `192.168.10.1::R:R1-Edge`.

Compare an incorrect lab password with an unavailable server on a disposable copy. An explicit rejection ends the method list. A server error can advance to local authentication. Restore the service and test a fresh authorized login before closing the console.

## Troubleshooting

If the SSH connection never opens, investigate the router address and SSH service. If it opens and waits, verify the server return path and client registration. If a valid session works, try a deliberately incorrect password once in the isolated file and confirm rejection.

## Key Takeaways
- Named AAA method lists prevent locking out console recovery while enforcing centralized RADIUS verification on VTY lines.

## References
- https://www.cisco.com/c/en/us/td/docs/routers/ios-xe/security-vpn/security-vpn/m_sec-cfg-authentifcn-0.html

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1-Edge.txt](configs/R1-Edge.txt), [SW1.txt](configs/SW1.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0063-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0063-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
