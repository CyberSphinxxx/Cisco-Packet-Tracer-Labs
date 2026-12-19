# PTL-0060: Email Services with DNS Address Records and SMTP/POP3

> **Category:** network-services · **Difficulty:** intermediate · **Lab ID:** PTL-0060 · **Document:** reviewed · **Simulator:** tested pass

Deploy enterprise email infrastructure combining DNS host/domain records, SMTP domain service, POP3 retrieval, and client mailbox accounts across routed user and server VLANs.

## Learning Objectives
- Configure `mail.corp.local` and `corp.local` DNS A-records on an internal Server-PT appliance
- Activate SMTP (`corp.local`) and POP3 services and provision user accounts (`alice`, `bob`)
- Verify cross-subnet DNS resolution (`nslookup mail.corp.local`) and server reachability from client workstations

## Prerequisites

- [PTL-0022 · DNS Records and HTTP Web Services](../dns-records-and-http-web-services/README.md)

## Topology
![Email Services with DNS Address Records and SMTP/POP3 Topology](assets/topology.png)

```text
[Alice-PC] (192.168.10.10) --\
                              [SW-Users] -- [R1] -- [SW-Srv] -- [Mail-DNS-Srv] (172.16.20.50)
[Bob-PC]   (192.168.10.20) --/
```

`Alice-PC` and `Bob-PC` sit on `192.168.10.0/24`; `Mail-DNS-Srv` sits in the server subnet `172.16.20.0/24`.

## Addressing Table
| Device | Interface | IPv4 Address | Subnet Mask | Default Gateway | DNS |
|---|---|---|---|---|---|
| **R1** | `Gi0/0` | `192.168.10.1` | `255.255.255.0` | N/A | N/A |
| **R1** | `Gi0/1` | `172.16.20.1` | `255.255.255.0` | N/A | N/A |
| **Alice-PC** | `Fa0` | `192.168.10.10` | `255.255.255.0` | `192.168.10.1` | `172.16.20.50` |
| **Bob-PC** | `Fa0` | `192.168.10.20` | `255.255.255.0` | `192.168.10.1` | `172.16.20.50` |
| **Mail-DNS-Srv** | `Fa0` | `172.16.20.50` | `255.255.255.0` | `172.16.20.1` | `172.16.20.50` |

## Lab Tasks

**Test the mail transaction in stages.** Record three independent results for Alice. Can she reach the server address, resolve the configured mail host and send to Bob? Successful name resolution establishes a destination but says nothing about the mailbox or the receiving service.

1. On `Mail-DNS-Srv` -> `Services -> DNS`, enable DNS and add `mail.corp.local` -> `172.16.20.50` and `corp.local` -> `172.16.20.50`.
2. On `Mail-DNS-Srv` -> `Services -> EMAIL`, turn ON SMTP and POP3, set Domain Name to `corp.local`, and add users `alice` and `bob`.
3. From `Alice-PC`, verify `nslookup mail.corp.local` and configure Desktop -> Email (`alice@corp.local`) to exchange test mail with `bob@corp.local`.

## Configuration Walkthrough

The two address records in this simulation let clients find the named server directly. Configure the account domain separately from the host name. The client submission and retrieval steps exercise different services. This exercise does not demonstrate an Internet MX lookup.

Server-PT services enabled in `completed.pkt`:
- **DNS:** On, records `mail.corp.local -> 172.16.20.50`, `corp.local -> 172.16.20.50`
- **EMAIL:** SMTP On (`corp.local`), POP3 On, users `alice` and `bob` (`Cisco123`)

Look up the host name before opening the mail client. Use the returned address to identify the server, then compare the account domain after the @ sign with the domain configured under EMAIL. Changing DNS cannot create a mailbox for Bob.

## Verification

**Targets for your run**

- `Alice-PC> nslookup mail.corp.local` returns `172.16.20.50`.
- `Mail-DNS-Srv` SMTP/POP3 service flags read enabled (`corp.local`).

Give a message a unique subject and send it from Alice to Bob. On a copy, disable only POP3 and try receiving it. Restore retrieval and check for that same subject before sending another message. A successful send and an empty inbox are compatible observations.

## Troubleshooting

If the numeric test works and the name fails, check the client resolver and DNS service. If Bob can send but his inbox stays empty, verify the recipient spelling, incoming server and POP3 credentials. Use a new subject for each attempt so an old message cannot pass the test.

## Key Takeaways
- Email delivery requires reachability to SMTP/POP3 ports plus DNS domain resolution for the target mail server.

## References
- https://www.ietf.org/rfc/rfc5321.txt
- https://www.ietf.org/rfc/rfc1939.txt

## Files and Validation Status
- Starter Packet Tracer Activity: [assets/starter.pkt](assets/starter.pkt)
- Completed Packet Tracer Activity: [assets/completed.pkt](assets/completed.pkt)
- Topology Diagram Capture: [assets/topology.png](assets/topology.png)
- Device Configurations: [R1.txt](configs/R1.txt), [SW-Srv.txt](configs/SW-Srv.txt), [SW-Users.txt](configs/SW-Users.txt)
- Detailed Verification Matrix: [verification.md](verification.md)
- Simulator Test Evidence Receipt: [PTL-0060-SIMULATOR-RESULTS.md](../../../verification/simulator/PTL-0060-SIMULATOR-RESULTS.md)
- Design Quality: **REVIEWED**
- Simulator Status: **TESTED (PASS)** — Verified live in Cisco Packet Tracer 9.0.1.
