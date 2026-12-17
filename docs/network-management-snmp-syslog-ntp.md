# Network Management and Telemetry: SNMPv3, Syslog Severities, and NTP

Managing more than two or three switches requires centralized visibility: synchronized **Network Time Protocol (NTP)** clocks, categorized **Syslog (RFC 5424)** event streams, and structured **SNMP (v2c / v3)** polling and traps. Together these protocols answer *what happened*, *which device logged it*, and *the exact millisecond it occurred* (**CCNA 200-301 Domain 4.0 in v1.1 / Domain 5.0 in v2.0**).

---

## 1. Network Time Protocol (NTP — UDP Port 123)

Without synchronized device clocks, correlating an interface down event on `Switch-1` with an OSPF timeout on `R1` becomes guesswork—and X.509 certificates or log forensics break completely.
- **Hierarchy (`Stratum 0 – 15`):** Atomic clocks/GPS receivers sit at **Stratum 0**; directly attached time servers are **Stratum 1**; clients syncing from Stratum 1 become **Stratum 2**, incrementing per hop (`16` = unsynchronized!).
- **Cisco IOS Key Commands:**
  ```text
  Router(config)# ntp server 10.0.1.100         ! Sync clock from central NTP server
  Router(config)# ntp authenticate              ! Optional MD5 symmetric auth
  Router(config)# ntp trusted-key 1
  Router(config)# service timestamps log datetime msec
  ```
- **Verify:** `show ntp associations` and `show ntp status` (confirm `Clock is synchronized`).

---

## 2. Syslog Severity Levels (RFC 5424 — Levels `0` to `7`)

Cisco devices generate log notifications (`logging host 10.0.1.100`, sent over **UDP port 514** by default). Setting **`logging trap <level>`** captures that numeric level **and every lower (more severe) number (`0` through `N`)**:

| Level | Keyword | Meaning | Example Network Event |
|---|---|---|---|
| **0** | `emergencies` | System unusable | Kernel panic / fatal hardware lockup |
| **1** | `alerts` | Immediate action needed | Dual redundant power supply failure |
| **2** | `critical` | Critical conditions | Fatal memory allocation fault |
| **3** | `errors` | Non-fatal error conditions | Interface hardware FCS failure threshold |
| **4** | `warnings` | Warning conditions | Root Guard blocked port, native VLAN warning |
| **5** | `notifications` | Normal but significant | **`%LINEPROTO-5-UPDOWN`** interface up/down! |
| **6** | `informational` | Informational messages | **`%OSPF-5-ADJCHG`**, ACL log summary, reload notice |
| **7** | `debugging` | Verbose developer debug | **`debug ip ospf adj`** output (avoid leaving enabled in prod!) |

> **Exam Mnemonic:** *"Every Awesome Cisco Engineer Will Need Icecream Daily"* (`0` Emergencies -> `7` Debugging). Configuring `logging trap warnings` (`4`) captures levels `0, 1, 2, 3, 4`—which **misses** normal `notifications` (`5`) like interface UP/DOWN transitions! Use `logging trap informational` (`6`) in standard operations.

---

## 3. SNMP Architecture (`v2c` vs. `v3`) and MIBs

**Simple Network Management Protocol (SNMP)** monitors CPU temperature, interface octets (`ifInOctets`), and link faults using a hierarchical database of **MIB (Management Information Base)** variables identified by numeric **OIDs**:
- **Polling (`GET` / `GETNEXT` / `GETBULK` on UDP 161):** The SNMP Manager (NMS) actively queries Router/Switch SNMP agents.
- **Asynchronous Alerts (`TRAP` / `INFORM` on UDP 162):** The agent immediately pushes alerts when an interface drops; **`INFORM`** requests an acknowledgment from the manager whereas `TRAP` is unacknowledged.

| Version | Authentication | Encryption | Security Posture |
|---|---|---|---|
| **SNMPv1 / SNMPv2c** | Plaintext **Community String** (`RO` / `RW`) | **None (Cleartext!)** | Legacy/lab only; always protect with a tight ACL and avoid `RW` community strings on untrusted nets. |
| **SNMPv3 (`authPriv`)** | Username + HMAC (`SHA` / `MD5`) | **AES / 3DES** payload encryption | **Production standard** (`noAuthNoPriv` < `authNoPriv` < **`authPriv`**). |

---

## 4. Hands-on Exploration in Packet Tracer

- Configure synchronized NTP time and centralized Syslog logging in [PTL-0023: NTP and Syslog Network Monitoring](../labs/network-services/ntp-and-syslog-network-monitoring/README.md).
- Pair logging with secure out-of-band management in [PTL-0053: Secure Management Network Design](../labs/network-security/secure-management-network-design/README.md).

---

## 5. Knowledge Check

### Question 1
An administrator configures `logging trap 4` (`warnings`) on a branch router pointing to a central Syslog server. Which Syslog severities will the server actually receive from that router?
- A) Only level `4` (`warnings`)
- B) Levels `4`, `5`, `6`, and `7`
- C) Levels `0`, `1`, `2`, `3`, and `4` (`emergencies` through `warnings`)
- D) All `8` levels (`0–7`)

**Answer:** C  
**Explanation:** Syslog thresholds are cumulative from `0` (most severe) up through the configured level (`N`), so `logging trap warnings` (`4`) sends levels `0` through `4` and omits `5`–`7`.

### Question 2
Which **SNMPv3** security level ensures **both** cryptographic authentication (integrity) and encryption (confidentiality) of MIB polling payloads?
- A) `SNMPv2c RO`
- B) `noAuthNoPriv`
- C) `authNoPriv`
- D) `authPriv`

**Answer:** D  
**Explanation:** `authPriv` combines authentication hashing (`auth`) with symmetric encryption such as AES (`priv`).

### Question 3
In an NTP hierarchy, if an enterprise core router `Core-R1` synchronizes directly from a public **Stratum 1** atomic time source, what NTP Stratum value does `Core-R1` report to downstream access switches?
- A) `Stratum 0`
- B) `Stratum 1`
- C) `Stratum 2`
- D) `Stratum 16`

**Answer:** C  
**Explanation:** Each NTP hop increments Stratum by `1`; a peer synced directly from a Stratum 1 server operates at **Stratum 2** (`16` indicates unsynchronized).

### Question 4
What differentiates an **SNMP `Inform`** notification from a standard **SNMP `Trap`** sent on **UDP port 162**?
- A) `Inform` uses TCP port 22 instead of UDP
- B) `Inform` requires the SNMP Manager to return an acknowledgment receipt back to the sending network device
- C) `Trap` encrypts community strings automatically while `Inform` cannot
- D) `Inform` disables MIB polling

**Answer:** B  
**Explanation:** Traps are unacknowledged one-way datagrams, whereas `InformRequest` waits for a manager `Response` acknowledgment and retries if lost.

### Question 5
What critical addition ensures Cisco IOS syslog lines show accurate real-world clock times down to milliseconds rather than raw router uptime seconds?
- A) `service timestamps log datetime msec`
- B) `ip route 0.0.0.0 0.0.0.0 Null0`
- C) `no ip domain-lookup`
- D) `spanning-tree portfast default`

**Answer:** A  
**Explanation:** Adding `service timestamps log datetime msec` prefixes every log entry with the synchronized calendar date, time, and milliseconds.

---

## 6. References
- [RFC 5424 — The Syslog Protocol](https://www.rfc-editor.org/info/rfc5424/)
- [RFC 5905 — Network Time Protocol Version 4 (NTPv4)](https://www.rfc-editor.org/info/rfc5905/)
- [RFC 3414 — User-based Security Model (USM) for SNMPv3](https://www.rfc-editor.org/info/rfc3414/)
