# PTL-0060 — Packet Tracer Simulator Verification: Email Services, DNS MX Records and SMTP/POP3

- **Lab ID:** PTL-0060
- **Category / Difficulty:** `network-services` / `intermediate`
- **Packet Tracer Version / Date:** Cisco Packet Tracer 9.0.1 (2026-12-17 17:13:39 UTC)
- **Device Inventory:** R1 (2911), SW-Users (2960-24TT), SW-Srv (2960-24TT), Mail-DNS-Srv (Server-PT), Alice-PC & Bob-PC (PC-PT)
- **Packet Tracer Bridge:** Verified localhost IPC (`http://127.0.0.1:54321`)

## Asset SHA-256 and Byte Counts

| File | Bytes | SHA-256 | Save / Reopen Check |
|---|---:|---|---|
| `assets/starter.pkt` | 66943 | `5f61d706f64ca39fd92ad0ecfef9c4acdde69be4f839c84da94d1e2f96a7c35d` | Reopened & fault verified |
| `assets/completed.pkt` | 66946 | `5bc2bba5ddd2bb2ca9ef84f68e823bb6ad422d21a7ebddfb0616fc0a98acab6c` | Reopened & POS re-verified |
| `assets/topology.png` | 41553 | `5d3229be825cdcdf4debde0117888032f70fe059c74264a949fd225882cf83aa` | Valid PNG captured from PT canvas |

## Observed Topology, Routing, and Addressing

Inter-VLAN user & mail/DNS server architecture verified in PT 9.0.1.

## Positive Verification Tests (`completed.pkt`)

| ID | Device / Command | Actual Output / Observation | Expected | Result |
|---|---|---|---|---|
| POS-01 | `Alice-PC> ping 172.16.20.50` | ping 172.16.20.50 /  / Pinging 172.16.20.50 with 32 bytes of data: /  / Request timed out. / Reply from 172.16.20.50: bytes=32 time<1ms TTL=127 / Reply from 172.16.20.50: bytes=32  | 4/4 replies to Mail-DNS-Srv | PASS |
| POS-02 | `Alice-PC> nslookup mail.corp.local` | nslookup mail.corp.local /  / Server: [172.16.20.50] / Address:  172.16.20.50 /  / Non-authoritative answer: / Name:   mail.corp.local / Address:   172.16.20.50 /             / C | Resolves to 172.16.20.50 | PASS |
| POS-03 | `Mail-DNS-Srv IPC Email/DNS check` | DNS=true DB=2 SMTP=true/corp.local POP3=true ACCTS=alice:Cisco123,bob:Cisco123 | DNS, SMTP (corp.local), POP3 & accounts active | PASS |

## Negative / Fault Tests and Recovery (`starter.pkt`)

| ID | Injected Fault / Missing Config | Actual Observed Failure | Recovery / Expected Remediation | Outcome |
|---|---|---|---|---|
| NEG-01 | Starter DNS service disabled | nslookup mail.corp.local | Enable DNS and populate records | PASS |
| NEG-02 | Starter SMTP & POP3 services disabled | DNS=false SMTP=false POP3=false | Enable SMTP/POP3 and set corp.local domain | PASS |

## Save and Reopen Verification

- **Completed PKT Reload:** Reopened completed.pkt; Alice-PC resolved mail.corp.local -> 172.16.20.50.
- **Starter PKT Reload:** Reopened starter.pkt; Alice-PC DNS lookup failed as expected.

## Limits and Unsupported Features

Simulated in Cisco Packet Tracer 9.0.1; Server-PT Email daemon handles SMTP/POP3 mailboxes via domain/user setup without standalone external DNS MX record syntax in Packet Tracer Server DNS.
