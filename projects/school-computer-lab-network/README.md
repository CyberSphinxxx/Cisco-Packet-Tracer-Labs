# School Computer Lab Network

> **Capstone** · Cisco Packet Tracer 9.0.1 · VLANs, EtherChannel and DHCP relay

## 1. The exam page is down

Two computer rooms cannot open the exam page. Repair the campus network, renew both PCs’ leases and test the page by IP address and by name.

Work on a copy of the starter file. Use a phone to follow the steps alongside Packet Tracer on your computer. [Jump to the verification guide](verification.md) to compare your results.

## 2. Follow the two paths

![School network with two classrooms, the core switch and Exam-Srv](assets/topology.png)

```text
PC-LabA       PC-LabB
VLAN 10       VLAN 20
    \           /
       SW-LabA
          ||
       Po1 LACP
          ||
       SW-Core
       /     \
  Exam-Srv   R1-DHCP
  VLAN 30    Relay target
```

Both rooms share the uplink. Lease requests travel from the core to R1-DHCP. Once a PC has an address, its DNS and web requests go from the core to Exam-Srv.

## 3. Address plan

| Device / VLAN | Interface | IPv4 Address | Subnet Mask | Assignment |
|---|---|---|---|---|
| **PC-LabA (VLAN 10)** | `Fa0` | `10.10.10.11+` | `255.255.255.0` | DHCP Relayed |
| **PC-LabB (VLAN 20)** | `Fa0` | `10.10.20.11+` | `255.255.255.0` | DHCP Relayed |
| **SW-Core (VLAN 10)** | `Vlan10` | `10.10.10.1` | `255.255.255.0` | Lab A SVI |
| **SW-Core (VLAN 20)** | `Vlan20` | `10.10.20.1` | `255.255.255.0` | Lab B SVI |
| **SW-Core (VLAN 30)** | `Vlan30` | `10.10.30.1` | `255.255.255.0` | Exam Server SVI |
| **Exam-Srv (VLAN 30)** | `Fa0` | `10.10.30.10` | `255.255.255.0` | DNS + HTTP |
| **SW-Core** | `Gi0/1` | `10.99.30.1` | `255.255.255.252` | Relay Link |
| **R1-DHCP** | `Gi0/0` | `10.99.30.2` | `255.255.255.252` | Central DHCP |

---

## 4. Repair the network

Use these labs if you need to revisit a step.

- [PTL-0006: LACP EtherChannel Trunk](../../labs/switching/etherchannel-lacp/README.md)
- [PTL-0019: Layer 3 Switch SVIs](../../labs/routing/layer-3-switch-svis-and-routed-ports/README.md)
- [PTL-0012: Configuring Cisco IOS DHCPv4 Server and Relay Agent](../../labs/network-services/dhcp-server-and-relay/README.md)

### Repair checklist

1. On `SW-Core`, enable `ip routing`. Under `interface Port-channel1`, enter `no shutdown`.
2. Configure `ip helper-address 10.99.30.2` on both `Vlan10` and `Vlan20`.
3. Wait for both classroom VLANs to forward on the trunk. Renew DHCP on both PCs, then check DNS and HTTP.

### Compare the classrooms

In the starter, PC-LabA selected `169.254.230.26`. That address falls outside both school pools. Start at the desk, even if the browser reports a server error.

| Checkpoint | Lab A | Lab B | Check |
|---|---|---|---|
| Desk on SW-LabA | Fa0/10 in VLAN 10 | Fa0/20 in VLAN 20 | A single misplaced desk affects one room. |
| Shared uplink | Po1 carries VLAN 10 | Po1 carries VLAN 20 | Fa0/1 and Fa0/2 should both be bundled. A working channel can still exclude one VLAN. |
| Relay on SW-Core | Vlan10, 10.10.10.1 | Vlan20, 10.10.20.1 | Both forward to 10.99.30.2. The incoming SVI identifies the client subnet. |
| DHCP decision | LAB_A_POOL | LAB_B_POOL | R1-DHCP returns traffic for both networks through 10.99.30.1. |
| Application path | Via 10.10.10.1 | Via 10.10.20.1 | Both cross the core to VLAN 30 and leave Fa0/10 on SW-Core. DHCP is no longer in the data path. |

### Check the uplink

1. Run `show etherchannel summary`. Look for `Po1(SU)` with both Fa0/1 and Fa0/2 marked `P`.
2. Run `show interfaces trunk`. Look for **10,20** in the last list, the VLANs forwarding and not pruned. The allowed list alone is insufficient.
3. Check that R1-DHCP has a route back to both rooms via `10.99.30.1` with `show ip route`.

### Renew the leases

On each PC, select DHCP under Desktop → IP Configuration. Run `ipconfig /release` followed by `ipconfig /renew`.

Compare the physical address in `ipconfig /all` with the binding in `show ip dhcp binding` on R1-DHCP. Press Space to advance past `--More--` before entering another command.

**If you still see 169.254.x.x**, check the forwarding list and return routes again. In our run the first renewal after bringing up Po1 failed in both rooms. Once we confirmed forwarding, a second `ipconfig /renew` succeeded without more configuration changes.

### Test DNS and HTTP

1. Ping the assigned gateway, then `10.10.30.10`.
2. In the PC’s simulated web browser, open `http://10.10.30.10/`.
3. Run `nslookup exam.school.local` in Command Prompt. Look for the answer `10.10.30.10`.
4. Open `http://exam.school.local/`. Both URLs should show **Cisco Packet Tracer** and the same list of links. The server uses the simulator’s default index page as the exam page.

### If the page still fails

- If the IP page loads and lookup fails, compare the lease's DNS address and the server's A record.
- If lookup returns the correct IP but neither page opens, check HTTP service and TCP port 80. Repeating the DNS change cannot start the web service.
- If both rooms fail even by IP, test their own gateways, the VLAN 30 interface and the server's return gateway in that order.

### Isolate a web service failure

On a disposable copy, leave DNS running and switch only HTTP off on Exam-Srv. Predict which tests still work, reopen the browser and compare with a fresh lookup. The name should still resolve, while a new HTTP request should fail. Restore HTTP and repeat from the other room. Record both results before leaving the activity.

**Verified on 18 December 2026.** Both rooms retrieved the same page by IP address and by name in the completed file and the repaired starter. Compare your results with the [classroom checks](verification.md) or inspect the [simulator record](../../verification/simulator/PRJ-SCHOOL-SIMULATOR-RESULTS.md).

---

## 5. Core switch commands

```ios
SW-Core(config)# ip routing
SW-Core(config)# interface Port-channel1
SW-Core(config-if)# no shutdown
SW-Core(config-if)# exit
SW-Core(config)# interface Vlan10
SW-Core(config-if)# ip helper-address 10.99.30.2
SW-Core(config-if)# exit
SW-Core(config)# interface Vlan20
SW-Core(config-if)# ip helper-address 10.99.30.2
SW-Core(config-if)# end
```

- **Starter Activity:** [assets/starter.pkt](assets/starter.pkt)
- **Completed Reference:** [assets/completed.pkt](assets/completed.pkt)
- **Topology Capture:** [assets/topology.png](assets/topology.png)
- **Device Configurations:** [SW-LabA.txt](configs/SW-LabA.txt), [SW-Core.txt](configs/SW-Core.txt), [R1-DHCP.txt](configs/R1-DHCP.txt)
- **Verification Matrix:** [verification.md](verification.md)
- **Simulator Verification Receipt:** [PRJ-SCHOOL-SIMULATOR-RESULTS.md](../../verification/simulator/PRJ-SCHOOL-SIMULATOR-RESULTS.md)
