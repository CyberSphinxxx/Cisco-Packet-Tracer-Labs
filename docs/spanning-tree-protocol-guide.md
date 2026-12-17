# Spanning Tree Protocol (STP & Rapid PVST+): Root Elections, Port Roles, and Edge Safeguards

Redundant physical links between Ethernet switches eliminate single points of failure—but without loop prevention, Layer 2 broadcasts (`FF:FF:FF:FF:FF:FF`) circulate forever in a **broadcast storm**, rapidly saturating links and causing continuous MAC table thrashing. **Spanning Tree Protocol (IEEE 802.1D / RSTP 802.1w / Cisco Rapid PVST+)** constructs a loop-free logical tree by blocking redundant paths while keeping them ready for automatic failover.

---

## 1. Root Bridge Election and Bridge ID Math

Switches exchange **Bridge Protocol Data Units (BPDUs)** every 2 seconds to elect a single **Root Bridge** per VLAN (in PVST+/Rapid PVST+). The switch with the **lowest Bridge ID (BID)** wins:

```text
Bridge ID (8 bytes) = Priority (4 bits) + Extended System ID / VLAN (12 bits) + System MAC (6 bytes)
Example (VLAN 10, base priority 32768): Effective Priority = 32768 + 10 = 32778
```

- Base priorities step in multiples of **4096** (`0`, `4096`, `8192`, ..., `24576`, `28672`, default `32768`, ..., `61440`).
- **Best Practice:** Never leave default `32768` across the network; otherwise the *oldest* switch with the lowest factory MAC on the access edge accidentally becomes Root Bridge, pulling all campus traffic through slow uplinks! Set Primary (`24576` or `root primary`) and Secondary (`28672` or `root secondary`) explicitly on distribution switches.

---

## 2. Port Roles and Path Cost Selection

After electing the Root Bridge, switches compute shortest paths based on cumulative **STP Root Path Cost**:

| Link Speed | IEEE 802.1D / 802.1w Short Cost | 802.1t Long Cost (Multi-Gig) |
|---|---|---|
| `10 Mbps` / `100 Mbps` | `100` / `19` | `2,000,000` / `200,000` |
| `1 Gbps` / `10 Gbps` | `4` / `2` | `20,000` / `2,000` |

1. **Root Port (`RP`):** Every non-root switch picks **exactly one** port offering the lowest cost back to the Root Bridge (tie-breakers: lowest upstream Neighbor BID -> lowest Neighbor Port Priority + Port ID -> lowest local Port ID).
2. **Designated Port (`DP`):** Every physical network segment elects **one** forwarding DP closest to the Root Bridge (every port on the Root Bridge is a `DP`).
3. **Alternate / Blocking Port (`ALT` / `BLK`):** Any non-RP, non-DP link on a switch transitions to **Discarding** (`BLK` in CLI) to break the physical loop.

---

## 3. Classic 802.1D vs. Rapid PVST+ (802.1w) Convergence

| Feature | Classic 802.1D PVST+ | Rapid PVST+ (`spanning-tree mode rapid-pvst`) |
|---|---|---|
| **Convergence Time** | `30–50` seconds (Max Age `20s` + Listening `15s` + Learning `15s`) | Often `< 1–2` seconds via direct proposal/agreement handshakes |
| **Port States** | Disabled, Blocking, Listening, Learning, Forwarding | **Discarding**, **Learning**, **Forwarding** |
| **Port Roles** | Root, Designated, Blocking | Root, Designated, **Alternate** (backup RP), **Backup** (shared segment) |

---

## 4. Access Edge Hardening: PortFast and BPDU Guard

End-host switchports connected to PCs or servers should never wait 30 seconds before passing DHCP requests—nor should an employee plugging a rogue desktop switch into a wall jack trigger a campus topology change:
- **PortFast (`spanning-tree portfast`):** Skips Listening/Learning on confirmed access ports and jumps straight to Forwarding without generating Topology Change Notifications (TCNs).
- **BPDU Guard (`spanning-tree bpduguard enable`):** Monitors PortFast edge ports for incoming BPDUs; if another switch is attached illegally, the port immediately shuts down (`err-disabled`) to protect the STP tree.
- **Root Guard (`spanning-tree guard root`):** Applied on distribution-to-access links to ensure an edge switch can never claim the Root Bridge role (`root-inconsistent` state if superior BPDUs arrive).

---

## 5. Hands-on Exploration in Packet Tracer

- Configure Rapid PVST+, PortFast, and BPDU Guard in [PTL-0017: Rapid STP, PortFast, and BPDU Guard](../labs/switching/rapid-stp-portfast-bpduguard/README.md).
- Diagnose and fix root-bridge inversion and blocked core trunks in [PTL-0045: Spanning Tree Root and Blocked-Port Investigation](../labs/switching/spanning-tree-root-and-blocked-port-investigation/README.md).
- Bundle redundant links cleanly with LACP in [PTL-0006: Configuring Layer 2 EtherChannel](../labs/switching/etherchannel-lacp/README.md).

---

## 6. Knowledge Check

### Question 1
With Cisco PVST+ Extended System ID enabled, `SW-A` has base priority `24576` and MAC `0050.56aa.1111`, while `SW-B` has default priority `32768` and MAC `0000.0c00.0001`. Which switch wins the Root Bridge election for VLAN `20`?
- A) `SW-B`, because it has the lower MAC address
- B) `SW-A`, because its effective priority (`24596`) is lower than `SW-B` (`32788`)
- C) `SW-B`, because default priority `32768` always overrides manual priorities
- D) Neither switch wins; both enter Alternate Discarding state

**Answer:** B  
**Explanation:** STP compares effective priority (`base priority + VLAN ID`) before breaking ties by MAC address. `24596 < 32788`, so `SW-A` becomes Root Bridge.

### Question 2
In Rapid PVST+ (`802.1w`), which three port states replace the five legacy `802.1D` states (`Disabled`, `Blocking`, `Listening`, `Learning`, `Forwarding`)?
- A) Down, Passive, Active
- B) Discarding, Learning, Forwarding
- C) Blocking, Alternate, Forwarding
- D) Listening, Backup, Root

**Answer:** B  
**Explanation:** RSTP (`802.1w`) simplifies port state tracking into Discarding, Learning, and Forwarding.

### Question 3
Why should **BPDU Guard** be paired with **PortFast** on user-facing switchports?
- A) To double link bandwidth to 2 Gbps
- B) To err-disable the port immediately if an unauthorized switch sends BPDUs into an edge access port
- C) To automatically convert the port into an 802.1Q trunk
- D) To allow DHCP servers to bypass VLAN segmentation

**Answer:** B  
**Explanation:** Because PortFast skips normal STP listening states, attaching a switch to a PortFast port can cause transient loops or root hijacking unless BPDU Guard shuts the port down upon receiving a BPDU.

### Question 4
Between two non-root switches connected directly to each other on a shared segment where both have equal STP cost back to the Root Bridge, how does STP choose which switch keeps its port as **Designated Port** (`DP`)?
- A) Highest switch hostname alphabetically
- B) Switch with the lowest **Bridge ID**
- C) Fastest IP routing table entry
- D) First cable plugged in at boot

**Answer:** B  
**Explanation:** If Root Path Cost ties, the segment's Designated Port goes to the switch advertising the lower sender Bridge ID.

### Question 5
What is the canonical base priority increment allowed by Cisco IOS `spanning-tree vlan <id> priority <value>`?
- A) Multiples of `100`
- B) Multiples of `4096` (`0` through `61440`)
- C) Any integer from `1` to `65535`
- D) Multiples of `256`

**Answer:** B  
**Explanation:** Because the 12-bit Extended System ID occupies the lower 12 bits of the 16-bit priority field, base priority steps in increments of `2^12 = 4096`.

---

## 7. References
- [IEEE 802.1w Rapid Spanning Tree Architecture](https://standards.ieee.org/)
- [Cisco Catalyst Rapid PVST+ Configuration Guide](https://www.cisco.com/c/en/us/support/switches/index.html)
