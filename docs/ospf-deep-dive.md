# OSPF Deep Dive: Neighbor States, LSAs, DR/BDR Elections, and Multi-Area Design

**Open Shortest Path First version 2 (OSPFv2, RFC 2328 for IPv4)** and **OSPFv3 (RFC 5340 for IPv6)** are standards-based **link-state** interior gateway protocols. Unlike distance-vector protocols that blindly repeat neighbor rumors, OSPF routers exchange Link-State Advertisements (**LSAs**), build an identical **Link-State Database (LSDB)** topology map per area, and independently run **Dijkstra's Shortest Path First (SPF)** algorithm to guarantee loop-free paths.

---

## 1. Neighbor Adjacency Requirements and States (`Down -> Full`)

Two OSPF routers form an adjacency over Hello packets (`224.0.0.5` AllSPFRouters / `ff02::5`) only when **six core parameters match**:
1. Same **Area ID** on the shared link
2. Identical **Hello & Dead Intervals** (default `10s / 40s` on broadcast/point-to-point)
3. Matching **Subnet Mask** (IPv4) & same subnet
4. Unique **32-bit Router ID (`RID`)** across the topology
5. Matching **Stub Area flag** & **Authentication** (if enabled)
6. Matching **IP MTU** (`ExStart` stalls otherwise)

**Lifecycle States:** `Down` -> `Init` -> **`2-Way`** (neighbors see their own RID in neighbor Hellos; `DROTHER` peers stay cleanly at `2-Way`!) -> `ExStart` (Master/Slave DBD negotiation) -> `Exchange` -> `Loading` -> **`Full`** (LSDB fully synchronized).

---

## 2. Multi-Access DR/BDR Elections vs. Point-to-Point Links

On shared Ethernet segments, forming full `N*(N-1)/2` meshes creates excessive LSA flooding. OSPF elects a **Designated Router (DR)** (`224.0.0.6` listener) and **Backup Designated Router (BDR)**:
- **Election Order:** Highest **`ip ospf priority`** (`0–255`; default `1`; `0` never participates) -> tie-broken by highest **32-bit Router ID** (`router-id` command > highest active `Loopback` IP > highest active physical IP).
- **Non-Preemptive Behavior:** Once a DR/BDR is elected, adding a higher-priority router later **does not preempt** the active DR until OSPF restarts or the DR fails.
- **Optimization:** Configuring `ip ospf network point-to-point` on direct two-router Ethernet WAN links skips DR/BDR elections entirely and converges faster.

---

## 3. OSPF Cost Calculation and Passive Interfaces

Cisco calculates interface cost as:

```text
Interface Cost = max(1, floor(Reference Bandwidth / Interface Bandwidth))
Default Reference Bandwidth = 100 Mbps (10^8 bps) -> BOTH FastEthernet (100M) and GigabitEthernet (1G) tie at Cost 1!
Fix across ALL routers: router ospf 1 -> auto-cost reference-bandwidth 10000  (10 Gbps ref -> 1G = Cost 10, 100M = Cost 100)
```

On user-facing LANs with zero OSPF peers, suppress unnecessary Hello traffic and prevent unauthorized neighbor injection with `passive-interface <if>` (or best practice: `passive-interface default` followed by `no passive-interface <transit-link>`).

---

## 4. Multi-Area OSPF (`Area 0` Backbone & ABRs)

All non-backbone areas (`Area 1`, `Area 2`) must connect physically or logically to the **`Area 0` Backbone** via an **Area Border Router (ABR)**:
- **Intra-Area Routes (`O`):** Learned from **Type 1 (Router)** and **Type 2 (Network)** LSAs inside the same area.
- **Inter-Area Routes (`O IA`):** Summarized across areas by an ABR using **Type 3 (Summary) LSAs**—isolating SPF recalculations when a flap happens inside a single branch area.
- **External Routes (`O E2` / `O E1`):** Redistributed routes (such as `default-information originate`) advertised by an **ASBR** via **Type 5 LSAs**.

---

## 5. Hands-on Exploration in Packet Tracer

- Start with basic Area 0 configuration in [PTL-0011: Single-Area OSPFv2 Configuration](../labs/routing/single-area-ospfv2/README.md).
- Master elections, neighbor suppression, and diagnostics in [PTL-0029: OSPFv2 DR and BDR Elections](../labs/routing/ospfv2-dr-bdr-elections/README.md), [PTL-0030: OSPFv2 Passive Interfaces](../labs/routing/ospfv2-passive-interfaces-and-neighbor-control/README.md), and [PTL-0031: OSPFv2 Neighbor Adjacency Troubleshooting](../labs/routing/ospfv2-neighbor-adjacency-troubleshooting/README.md).
- Deploy IPv6 link-state routing in [PTL-0034: Single-Area OSPFv3 for IPv6](../labs/routing/single-area-ospfv3-for-ipv6/README.md).

---

## 6. Knowledge Check

### Question 1
Four routers share an Ethernet broadcast segment. `R1` has `ip ospf priority 100` (`RID 1.1.1.1`), `R2` has `ip ospf priority 200` (`RID 2.2.2.2`), `R3` has `ip ospf priority 0` (`RID 3.3.3.3`), and `R4` has default priority `1` (`RID 4.4.4.4`). Assuming all boot together, what state do `R1` and `R4` settle into relative to each other?
- A) `R1` is BDR and `R4` is DR
- B) `R2` is DR, `R1` is BDR, and `R3` (`priority 0`) settles in **`2-Way/DROTHER`** with `R4`
- C) `R3` wins DR because `3.3.3.3` > `2.2.2.2`
- D) All four remain stuck in `ExStart`

**Answer:** B  
**Explanation:** Highest priority `200` (`R2`) wins DR, second-highest `100` (`R1`) wins BDR, priority `0` (`R3`) never becomes DR/BDR, and `R3` & `R4` (both `DROTHER`s) settle cleanly in `2-Way` adjacency with each other while staying `Full` with the DR and BDR.

### Question 2
By default on Cisco IOS (`auto-cost reference-bandwidth 100`), what OSPF cost does IOS assign to a `100 Mbps` FastEthernet link vs. a `1 Gbps` GigabitEthernet link?
- A) `10` and `1`
- B) Both tie at cost `1`
- C) `19` and `4`
- D) `100` and `1000`

**Answer:** B  
**Explanation:** Since `100 / 100 = 1` and `100 / 1000 = 0.1` (floored up to minimum cost `1`), FastEthernet and GigabitEthernet tie unless you increase `auto-cost reference-bandwidth`.

### Question 3
Which OSPF interface command suppresses outgoing Hello packets on access LANs while still advertising the connected subnet into Area 0?
- A) `no network 192.168.10.0 0.0.0.255 area 0`
- B) `passive-interface GigabitEthernet0/0`
- C) `shutdown`
- D) `ip ospf priority 0`

**Answer:** B  
**Explanation:** Marking a LAN interface as `passive-interface` stops OSPF Hello packets from leaving that port while keeping its connected prefix advertised in Type 1 Router LSAs.

### Question 4
If an administrator adds a brand-new router with `ip ospf priority 255` to a broadcast LAN where `R2` (`priority 200`) is already elected as the active DR, what happens immediately?
- A) The new router immediately preempts `R2` as DR
- B) `R2` stays DR because OSPF DR/BDR elections are **non-preemptive**
- C) All routers drop to `Down`
- D) BDR automatically drops from the area

**Answer:** B  
**Explanation:** OSPF DR/BDR roles do not preempt an already active DR/BDR until the DR fails or the OSPF process is manually cleared.

### Question 5
In a Multi-Area OSPFv2 topology, what LSA type does an **Area Border Router (ABR)** originate to advertise routes from Area 1 into Area 0 (shown as `O IA` in the routing table)?
- A) Type 1 Router LSA
- B) Type 2 Network LSA
- C) Type 3 Summary LSA
- D) Type 5 External LSA

**Answer:** C  
**Explanation:** ABRs generate Type 3 Summary LSAs to carry summarized inter-area prefix reachability between Area 0 and attached non-backbone areas.

---

## 7. References
- [RFC 2328 — OSPF Version 2](https://www.rfc-editor.org/info/rfc2328/)
- [RFC 5340 — OSPF for IPv6 (OSPFv3)](https://www.rfc-editor.org/info/rfc5340/)
