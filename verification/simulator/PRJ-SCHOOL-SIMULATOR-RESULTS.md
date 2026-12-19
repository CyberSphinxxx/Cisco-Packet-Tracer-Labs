# PRJ-SCHOOL — Packet Tracer Simulator Verification: Capstone Project: School Computer Lab Multi-VLAN Network

- **Lab ID:** PRJ-SCHOOL
- **Category / Difficulty:** `capstone` / `capstone`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 22:36:31 UTC)
- **Device Inventory:** SW-LabA (2960-24TT), SW-Core (3560-24PS), R1-DHCP (2911), Exam-Srv (Server-PT), 2x PC-PT
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 109507 | `498e9b86957f87b613b3099013f98a4ab9244e8ae4cc2bd16c4c4c496eec14b1` | Reopened & fault verified |
| `assets/completed.pkt` | 109429 | `bfcc9a55548fa8f17e447c7ca5c7bf2d3188abe004a33ad65180373ab54eb6c5` | Reopened & POS re-verified |
| `assets/topology.png` | 15380 | `dad5bb3537e768f1e4e5f4ef93caab9dd5b8e5d0319df289c1a7e8ee42864ba3` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

School computer lab LACP + 3560 SVI + DHCP relay capstone verified live in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `PC-LabA> ping 10.10.30.10` | ping 10.10.30.10 /  / Pinging 10.10.30.10 with 32 bytes of data: /  / Request timed out. / Reply from 10.10.30.10: bytes=32 time<1ms TTL=127 / Reply from 10.10.30.10: bytes=32 time | Lab A (10.10.10.11) reaches Exam-Srv | PASS |
| POS-02 | `PC-LabB> ping 10.10.30.10` | ping 10.10.30.10 /  / Pinging 10.10.30.10 with 32 bytes of data: /  / Reply from 10.10.30.10: bytes=32 time<1ms TTL=127 / Reply from 10.10.30.10: bytes=32 time<1ms TTL=127 / Reply  | Lab B (10.10.20.11) reaches Exam-Srv | PASS |
| POS-03 | `SW-Core# show etherchannel summary` |   Protocol    Ports / ------+-------------+-----------+---------------------------------------------- /  / 1      Po1(SU)           LACP   Fa0/1(P) Fa0/2(P) | Po1(SU) active LACP trunk | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter Po1 shut & no routing drops DHCP | Got 169.254.230.26 | Enable Po1 & ip routing | PASS |
| NEG-02 | PC-LabA -> 10.10.30.10 fails | ping 10.10.30.10 /  / Pinging 10.10.30.10 with 32 bytes of data: /  / Request timed out. / Request timed out. | Restore Core SVI forwarding | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; LACP Po1 & inter-lab routing verified.
- **Starter PKT Reload:** Reopened starter.pkt; APIPA fallback persisted.

## Limits and Unsupported Features

Simulated and verified live in Cisco Packet Tracer 9.0.1 over localhost IPC.

## Classroom application retest · 18 December 2026

Cisco Packet Tracer 9.0.1, background IPC. All times below are UTC. The working copies matched the two SHA-256 entries above. The configuration changes were made in memory on the starter copy. Neither original activity was saved over. This supplement preserves the earlier observations.

### Starter before and after the repair

At 12:22:57 the two PCs had self-assigned addresses of `169.254.230.26` and `169.254.169.232`. Both initial renewal attempts failed. The switch reported the port channel administratively down.

```text
12:23:08  SW-Core show etherchannel summary
1      Po1(SD)           LACP   Fa0/1(D) Fa0/2(D)
```

```text
12:23:23  PC-LabA ipconfig /renew
ipconfig /renew
DHCP request failed.

C:\>

12:23:23  PC-LabB ipconfig /renew
ipconfig /renew
DHCP request failed.

C:\>
```

On SW-Core the test enabled IP routing, brought up Port-channel1 and applied the helper address 10.99.30.2 to Vlan10 and Vlan20. Both links bundled. The first renewal after that change still failed. The PCs selected 169.254.230.28 and 169.254.169.234. The resolver query timed out and the HTTP clients returned no page.

```text
12:23:46  SW-Core show etherchannel summary
1      Po1(SU)           LACP   Fa0/1(P) Fa0/2(P)
```

```text
12:24:04  PC-LabA ipconfig /renew
ipconfig /renew
DHCP request failed.

C:\>

12:24:04  PC-LabB ipconfig /renew
ipconfig /renew
DHCP request failed.

C:\>
```

```text
12:24:14  R1-DHCP show ip dhcp binding
show ip dhcp binding
IP address       Client-ID/              Lease expiration        Type
                 Hardware address
R1-DHCP#
```

Before the next attempt we inspected the live configuration, routes and trunk. Selected lines from SW-Core and R1-DHCP follow. The first failed renewal alone does not establish a specific cause. No further configuration change preceded the successful renewal.

```text
ip routing
interface Vlan10
 ip helper-address 10.99.30.2
interface Vlan20
 ip helper-address 10.99.30.2
S       10.10.10.0/24 [1/0] via 10.99.30.1
S       10.10.20.0/24 [1/0] via 10.99.30.1
Po1         on           802.1q         trunking      1
Port        Vlans allowed on trunk
Po1         10,20
Port        Vlans allowed and active in management domain
Po1         10,20
Port        Vlans in spanning tree forwarding state and not pruned
Po1         10,20
```

### DHCP and DNS

The output below includes both client renewals, router bindings and DNS answers. The hardware addresses in the FastEthernet0 sections of `ipconfig /all` matched the router bindings. The first gateway command in the completed session was entered at the pager. It returned an invalid command, so the gateway probes were reissued at the prompt.

#### Completed file

```text
12:20:12  PC-LabA ipconfig /renew
ipconfig /renew

   IP Address......................: 10.10.10.11
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 10.10.10.1
   DNS Server......................: 10.10.30.10

C:\>

12:20:12  PC-LabB ipconfig /renew
ipconfig /renew

   IP Address......................: 10.10.20.11
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 10.10.20.1
   DNS Server......................: 10.10.30.10

C:\>
```

```text
12:20:36  R1-DHCP show ip dhcp binding
show ip dhcp binding
IP address       Client-ID/              Lease expiration        Type
                 Hardware address
10.10.10.11      0030.A301.E61A           --                     Automatic
10.10.20.11      0060.4733.A9E8           --                     Automatic
R1-DHCP#
```

```text
12:21:16  PC-LabA nslookup exam.school.local
nslookup exam.school.local

Server: [10.10.30.10]
Address:  10.10.30.10

Non-authoritative answer:
Name:   exam.school.local
Address:   10.10.30.10

C:\>

12:21:16  PC-LabB nslookup exam.school.local
nslookup exam.school.local

Server: [10.10.30.10]
Address:  10.10.30.10

Non-authoritative answer:
Name:   exam.school.local
Address:   10.10.30.10

C:\>
```

#### Repaired starter

```text
12:27:16  PC-LabA ipconfig /renew
ipconfig /renew

   IP Address......................: 10.10.10.11
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 10.10.10.1
   DNS Server......................: 10.10.30.10

C:\>

12:27:16  PC-LabB ipconfig /renew
ipconfig /renew

   IP Address......................: 10.10.20.11
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 10.10.20.1
   DNS Server......................: 10.10.30.10

C:\>
```

```text
12:27:26  R1-DHCP show ip dhcp binding
show ip dhcp binding
IP address       Client-ID/              Lease expiration        Type
                 Hardware address
10.10.10.11      0030.A301.E61A           --                     Automatic
10.10.20.11      0060.4733.A9E8           --                     Automatic
R1-DHCP#
```

```text
12:28:00  PC-LabA nslookup exam.school.local
nslookup exam.school.local

Server: [10.10.30.10]
Address:  10.10.30.10

Non-authoritative answer:
Name:   exam.school.local
Address:   10.10.30.10

C:\>

12:28:00  PC-LabB nslookup exam.school.local
nslookup exam.school.local

Server: [10.10.30.10]
Address:  10.10.30.10

Non-authoritative answer:
Name:   exam.school.local
Address:   10.10.30.10

C:\>
```

### ICMP totals

The first completed-file probes to Exam-Srv each received three replies. A separate reopen repeated the pair of tests below. Each entry is a packet summary from the simulator, including the initial loss.

#### Completed, first check

```text
12:21:10  PC-LabA ping 10.10.30.10
Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),

12:21:10  PC-LabB ping 10.10.30.10
Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),
```

#### Completed, gateway checks

```text
12:22:35  PC-LabA ping 10.10.10.1
Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),

12:22:35  PC-LabB ping 10.10.20.1
Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
```

#### Completed, reopened

```text
12:29:28  PC-LabA ping 10.10.30.10
Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),

12:29:28  PC-LabB ping 10.10.30.10
Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),

12:29:36  PC-LabA ping 10.10.30.10
Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),

12:29:36  PC-LabB ping 10.10.30.10
Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
```

#### Repaired starter

```text
12:27:34  PC-LabA ping 10.10.10.1
Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),

12:27:34  PC-LabB ping 10.10.20.1
Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),

12:27:45  PC-LabA ping 10.10.30.10
Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),

12:27:45  PC-LabB ping 10.10.30.10
Packets: Sent = 4, Received = 3, Lost = 1 (25% loss),

12:27:53  PC-LabA ping 10.10.30.10
Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),

12:27:53  PC-LabB ping 10.10.30.10
Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
```

### HTTP response comparison

We used fresh clients from each workstation's `HttpBackgroundClientManager`. Each began with an empty body. We invoked `go` for each address and compared `getLastPageContent()` with `HttpServer.getPage("index.html")` on Exam-Srv. This checks simulated HTTP content directly. No graphical browser screenshot or HTTP status code was captured. The first multiline automation request timed out at the bridge and was retried with a single-line command.

Exam-Srv returned the default **Cisco Packet Tracer** index. The UTF-8 response text contained 369 bytes with SHA-256 `0abec035558b0d155a02bf9481567a4abe503a7a295c9be8f2f0004eba53c073`.

| UTC | Activity | Source | Requested URL | Body bytes | Comparison |
|---|---|---|---|---|---|
| 12:22:15 | Completed | PC-LabA | `http://10.10.30.10/` | 369 | Identical to index |
| 12:22:15 | Completed | PC-LabB | `http://10.10.30.10/` | 369 | Identical to index |
| 12:22:23 | Completed | PC-LabA | `http://exam.school.local/` | 369 | Identical to index |
| 12:22:23 | Completed | PC-LabB | `http://exam.school.local/` | 369 | Identical to index |
| 12:28:07 | Repaired starter | PC-LabA | `http://10.10.30.10/` | 369 | Identical to index |
| 12:28:07 | Repaired starter | PC-LabB | `http://10.10.30.10/` | 369 | Identical to index |
| 12:28:14 | Repaired starter | PC-LabA | `http://exam.school.local/` | 369 | Identical to index |
| 12:28:14 | Repaired starter | PC-LabB | `http://exam.school.local/` | 369 | Identical to index |
| 12:28:46 | HTTP disabled | PC-LabA | `http://exam.school.local/` | 0 | No body |
| 12:28:46 | HTTP disabled | PC-LabB | `http://exam.school.local/` | 0 | No body |
| 12:28:55 | HTTP restored | PC-LabA | `http://exam.school.local/` | 369 | Identical to index |
| 12:28:55 | HTTP restored | PC-LabB | `http://exam.school.local/` | 369 | Identical to index |

### Service isolation on the repaired starter

At 12:28:19 the HTTP service reported disabled. DNS remained enabled. Both clients received the expected answer below, while their fresh named HTTP requests yielded empty bodies over a 20-second observation window. At 12:28:48 the HTTP service reported enabled again. Both fresh clients returned the same index as before.

```text
12:28:25  PC-LabA nslookup exam.school.local
nslookup exam.school.local

Server: [10.10.30.10]
Address:  10.10.30.10

Non-authoritative answer:
Name:   exam.school.local
Address:   10.10.30.10

C:\>

12:28:25  PC-LabB nslookup exam.school.local
nslookup exam.school.local

Server: [10.10.30.10]
Address:  10.10.30.10

Non-authoritative answer:
Name:   exam.school.local
Address:   10.10.30.10

C:\>
```
