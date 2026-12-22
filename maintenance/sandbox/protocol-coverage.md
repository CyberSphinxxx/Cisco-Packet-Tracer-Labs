# Sandbox protocol coverage

The browser runs local TypeScript models. This inventory describes the behavior implemented in the repository. It records no Cisco Packet Tracer runs. Keep Packet Tracer status and evidence separate under [verification/simulator](../../verification/simulator/).

## Reproduce a routing failure

1. Open PTL-0068 at `/sandbox/?lab=PTL-0068` in a local preview. In the task controls set both direct-link costs to 100, keep the upstream default on and enable origination.
2. Select R1. In **Protocols**, inspect **Routes and peers**. The path to `10.30.0.0/24` goes through `10.0.12.2` with metric 21.
3. In the R1 console enter the following commands.

```text
enable
configure terminal
interface Gi0/1
ip ospf hello-interval 15
end
show ip ospf neighbor
show ip ospf database
show ip route ospf
```

4. R1 and R2 disagree on the hello interval. R1 now reaches the destination via `10.0.13.2` with metric 101. A ping can still work while **Check results** flags the path.
5. Restore the interval to 10 on the same interface. Verify the route, grade and return traffic. Save a copy, reopen the project and repeat the show commands.

## Run a timed experiment

Start from the restored PTL-0068 configuration above. Select **Protocols → Start timers**. The clock belongs to the project and advances with traffic and explicit steps. Use **Next event** for the next scheduled transition or interval. Large jumps combine repeated successful renewals and polls. The event log keeps the most recent 96 entries.

1. Advance 5 seconds. R1 should have an OSPF route to `10.30.0.0/24` through R2.
2. In privileged mode on R2 enter `simulation pause ospf`. Advance 40 seconds. Check R1 for the alternate path through R3.
3. Enter `simulation resume ospf` on R2 and advance another 5 seconds. Inspect the route on R1 and the project event log.
4. **Stop timers** restores immediate convergence. This clears paused transmissions, election history and pending negotiations. The nine original activities keep their original clocks.

Other exercises to reproduce

- In PTL-0088 choose a laptop, open **Protocols → Wireless** and select Auto for the access point. Move the laptop across the canvas and inspect `wifi status` and the dashed link. A pinned profile stays with its selected AP. Disable the RADIUS listener in PTL-0089 to test enterprise admission failure.
- In PTL-0076 start timers and send private traffic. Inspect `show crypto isakmp sa`, advance four seconds and send again. Compare both gateways with `show crypto ipsec sa`. A mismatched proposal, selector or peer can stop the exchange. Use `clear crypto sa` to start over.
- In PTL-0022 choose DNS-Server, add an A record in **Services** pointing to Web-Server and give it a short TTL. Set the web server certificate name to the new name and enable HTTPS in **Listeners**. On PC-1 use `https <name>`, `ipconfig /displaydns` and `netstat`. Stop DNS and compare the result before and after TTL expiry.
- In PTL-0003 use `ssh -l admin 192.168.1.2` after configuring SSH, local login and the SVI. Enter `enable`, inspect `show ssh` and use `exit` to return to the PC. PTL-0063 distinguishes an explicit RADIUS rejection from a timeout with local fallback. Use only fictional profile labels.
- In PTL-0065 enter `register` on each phone, call `1002` from the first with `call 1002`, enter `answer` on the second and finish with `hangup`. In PTL-0067 use `iot register 192.168.30.21` on the controller before `iot on 192.168.30.21`.

## What each test establishes

| Area | Reproducible behavior | Limits |
| --- | --- | --- |
| Switching | PTL-0006 suspends passive/passive LACP. PTL-0017 selects a spanning tree and changes the root when bridge priorities change. A surviving member can forward after the other cable is removed. | Timed mode adds STP and rapid transitions, BPDU loss and LACP expiry. PTL-0080 exchanges VLAN revisions through live trunks. VTP pruning and per-flow hashing are outside this model. |
| OSPF and OSPFv3 | PTL-0029 elects a DR and BDR. PTL-0068 changes path cost. PTL-0069 summarizes. PTL-0092 can lose its IPv6 adjacency while retaining IPv4. | Per-area SPF, summary and external routes use in-memory advertisements. Hello and dead timers affect adjacencies. LSA encoding, flooding and retransmission queues remain abstracted. |
| EIGRP and BGP | PTL-0070–0073 exercise summary routes, composite metrics, AS and K-value mismatches, process state and redistribution. PTL-0077 checks a peer AS, exact prefix origination, AS path and withdrawal. | EIGRP holds and BGP keepalives use the project clock. EIGRP shows reported distances and feasible alternates. Full DUAL query handling, BGP policy attributes, route reflectors and multipath are outside this implementation. |
| Gateway redundancy | PTL-0032 uses simulated time to observe loss and preemption. PTL-0082 tracks an uplink and selects different active gateways per group. | Hello intervals and hold deadlines are calculated from project time. Individual multicast frames are omitted. |
| Tunnels | PTL-0074–0076 require working underlying links in both directions. Traces identify outer endpoints. Interesting traffic updates IPsec counters. | Explicit site-to-site maps also support routed peer addresses and directly connected remote LANs in free practice. IKE phases and lifetimes use training profiles. No keys are generated or packets encrypted. |
| ACLs, NAT and firewall | PTL-0041 distinguishes web traffic from other ports. PTL-0020 allocates distinct PAT ports. PTL-0084 maps two published services. PTL-0086 and PTL-0087 exercise inspection, expiry and unsolicited inbound traffic. | The simulator evaluates a flow and its return path. TCP, UDP and ICMP tests omit packet loss, retransmissions, fragmentation and full transport state machines. |
| Address assignment and access | PTL-0059 allocates, renews, releases and expires leases. PTL-0052 requires a relay and return path. PTL-0038 checks offer trust and rate limits. PTL-0039 checks source bindings. IPv6 exercises model solicitation, advertisement, address selection and neighbor discovery. | Timed clients renew at T1 and attempt rebinding at T2. Existing lab clients may start with a planned address. Explicit renewal exercises the server. Pools, DHCPv6 options, duplicate detection and binding models cover selected cases. |
| Applications | PTL-0022 resolves an alias and contacts a separate HTTP service. PTL-0060 stores and retrieves an actual message within the project. PTL-0025 copies and restores a validated virtual configuration file. | End devices can override listeners, resolvers, records, pages, pools and mail accounts. HTTPS checks a simulated certificate name. Page bodies and virtual files are inert text. No external connections are made. |
| Management, wireless, voice and IoT | SSH uses the remote device state. VTY ACLs, RADIUS admission, NTP polls, Syslog and read-only SNMP depend on reachability. AP choice depends on distance, channel overlap, controller reachability and security mode. Phone calls and IoT controls have per-device state. | Several objectives use guide rules. The simulator does not implement complete AAA exchanges, radio propagation, call processing, device firmware or arbitrary IoT programs. |

## Regression checks

From `site/` run `npx vitest run tests/unit/sandbox`, `npm run build` and `npx playwright test tests/e2e/sandbox`. The [network suite](../../site/tests/unit/sandbox-networks.test.ts) tests editable networks, restored projects and missing links. The [protocol suite](../../site/tests/unit/sandbox-protocols.test.ts) changes individual inputs and checks the resulting tables and traffic. The [extension tests](../../site/tests/unit/sandbox-extensions.test.ts) include positive and negative protocol cases. The [browser workflows](../../site/tests/e2e/sandbox-extensions.spec.ts) cover timed failover, wireless repair, remote sessions and HTTPS. The [browser tests](../../site/tests/e2e/sandbox-protocols.spec.ts) exercise the interactive console and protocol panel.

Guide checks include configuration requirements. An end-to-end ping alone cannot verify a routing protocol or prove a policy was enforced. Check the selected route, return path, neighbor states and relevant service or drop counters. Grading uses copies so a check cannot generate student leases or silently repair their network.
