# Packet Tracer comparison

The December 20, 2026 run opened both files for **101 labs and ten capstones** in Packet Tracer 9.0.1.0858 on Windows. All 222 files exposed a device inventory. The test driver used the local Builder IPC interface on scratch copies and left the source files alone. It recorded the file digest, observation time, device and link counts, selected command outcomes, ping summaries and selected wireless settings. It did not collect passwords. The [sample data](packet-tracer-samples.json) stays outside the site build.

This is a spot check. It does not certify whole activities or change any simulator verification status. No proprietary binaries, extracted program logic or full console transcripts are part of the fixture.

## Ping results

The original run had 317 matching paths, three different outcomes and six incomplete comparisons. A follow-up opened six checksum-matched files in a separate, non-displayed Packet Tracer session. All nine probes returned complete summaries in three consecutive rounds. The [follow-up observations](packet-tracer-rechecks.json) keep the UTC times, replies, timeouts and unreachable responses. The two incomplete summaries in the original capture remain unchanged.

The original immediate comparison agreed on reachability after the nine rechecks, but only 235 of 326 reply counts matched. The primary comparison now uses the same default timing selector and packet dispatcher as **Ping** for all 326 probes. It sends 300 IPv4 probes with ARP discovery, 10 IPv4 and 11 IPv6 probes with immediate forwarding, and five during protocol startup. A separate check repeats all three rounds of the nine follow-up observations.

| Files | Probes | Same reachability | Exact counts with forced simultaneous starts | Exact counts with default timing |
| --- | ---: | ---: | ---: | ---: |
| 111 starters | 161 | 161 | 159 | 161 |
| 111 completed | 165 | 165 | 160 | 165 |
| Total | 326 | 326 | 319 | 326 |

Reachability means at least one reply to four requests. An exact count compares the number of replies. Neither measure tests the precise order of losses, latency or cause of each timeout.

A headless Chromium check opened the production sandbox with the 205 project variants that have ping samples. It chose the PCs and destinations in capture order and left the timing controls untouched. The displayed counts matched all 326 first attempts and the 18 retries from the nine follow-up probes. The other 17 variants have no ping samples. A separate save and reload check found no change in grading after the pings in the 191 workshop variants with samples.

### ARP and concurrent pings

In the ping dialog, **Resolve ARP as packets arrive** sends four individual IPv4 requests. When a router needs a new address mapping, the trace shows the ARP exchange and the interrupted request times out. Later requests can reuse the entry. Two PCs can start together or 50 ms apart. Both share forwarding tables and learn from actual traffic. Established neighbors and DHCP relay traffic can already have populated some entries. Static NAT may require a separate proxy ARP lookup. In PTL-0021 the ISP and R1 use the /29 observed in both files, which includes the published address.

PC console commands retain their single-source burst for quick checks. Use the **Ping** dialog for the timed comparisons. Learning and aging ARP entries never changes the grading target.

The **Automatic** setting uses the activity's paired traffic plan when the two original PCs ping the same designated host. It displays which PC starts first. Reversing the selection keeps that order and reports each result against the selected PC. Other pairs start together in selection order. Choosing either manual timing overrides the plan, including a zero delay. A single PC always sends its own requests without an extra station.

These schedules are **inferred inputs**. Packet Tracer did not record exact send times. The activity plans specify the equipment slots, send order and gap. The forwarding engine still evaluates the live network and ARP tables for every request. In a workshop, the starter schedule applies while the guided settings match their original values. Changing those settings selects the edited schedule if defined. A saved comparison baseline and grading results have no effect. PTL-0014 uses the same schedule before and after the gateway repair.

The primary test passes the sources in capture order with no timing argument. A separate control forces simultaneous starts in that order. The control still reproduces 89 of the 91 partial counts and differs on [seven probes](packet-tracer-differences.json) overall. The table lists the schedules that account for those differences.

| File | First PC | Second PC | Second start |
| --- | --- | --- | --- |
| PTL-0014 completed | PC2 | PC1 | 50 ms later |
| PTL-0022 starter | PC-2 | PC-1 | 50 ms later |
| PTL-0022 completed | PC-1 | PC-2 | 50 ms later |
| PTL-0041 starter | PC-Sales | PC-HR | 50 ms later |
| PTL-0047 completed | PC-Sales1 | PC-Eng1 | Together, reversed queue order |
| School computer lab completed | PC-LabA | PC-LabB | 50 ms later |

The [second capture](packet-tracer-arp-rechecks.json) covers 54 probes in 32 checksum-matched files, including 41 of the 91 partial pings. The driver inspected available ARP tables, sent the probes together and repeated them on the same open copy. It stopped before completing the next file. Seven first-round counts changed across five files. For example, in PTL-0047 the two stations traded the two-reply and three-reply results. All 54 retries were either fully successful or still blocked. The regression test compares both rounds, using the capture order and simultaneous starts except for the PTL-0022 starter, where it starts PC-1 first and PC-2 50 ms later. Each row gives source, target, first replies and retry replies. The original observation files have not been edited.

### Repeated observations

The numbers below are replies out of four per round. The sandbox reproduced all 27 counts using the clock checkpoints described below.

| File | Source and destination | Initial | Retry | Settled |
| --- | --- | ---: | ---: | ---: |
| PTL-0046 starter | PC-1 to 192.168.20.20 | 0 | 0 | 0 |
| PTL-0046 starter | PC-2 to 192.168.20.20 | 0 | 4 | 4 |
| PTL-0050 starter and completed | PC-Faculty and PC-Student to 203.0.113.53, four probes | 0 | 0 | 0 |
| PTL-0074 completed | PC-HQ to 192.168.20.10 | 0 | 4 | 4 |
| PTL-0076 completed | PC-HQ to 192.168.200.10 | 0 | 2 | 4 |
| PTL-0091 completed | PC1 to 2001:DB8:20::53 | 0 | 4 | 4 |

The simulator driver fast-forwarded four times after opening each copy, then polled for a fresh four-packet summary before issuing another ping. It fast-forwarded twice per poll and five times between rounds. These operations do not provide precise simulated packet timestamps.

On a fresh project at time zero, the PTL-0046 starter and edited PTL-0074, PTL-0076 and PTL-0091 networks default to **Start protocol timers and send now**. The first burst samples live protocol state. The clock advances two seconds and lets any LACP and spanning-tree transitions finish. Each subsequent ping sends four requests one second apart, so an IPsec negotiation can finish halfway through a retry. PTL-0050 uses normal ARP discovery and remains blocked. Setting timers manually takes priority. Grading evaluates a copy of the converged configuration while an automatic startup is in progress, leaving the student's negotiation intact.

The independent stepped-clock check still starts timers manually, sends a burst and retries at the same checkpoints. It waits another ten seconds before a final burst. These checks test recovery and partial delivery during IKE negotiation. They do not establish identical latency or prove the reason Packet Tracer dropped each packet.

## IOS results

| Files | IOS command samples | Output on both | Rejected on both | No matching device |
| --- | ---: | ---: | ---: | ---: |
| Starters | 309 | 277 | 4 | 28 |
| Completed | 306 | 272 | 4 | 30 |
| Total | 615 | 549 | 8 | 58 |

The IOS comparison checks whether the selected command produced output or was rejected. It also compares active user VLAN IDs in PTL-0009, full OSPF neighbor IDs in PTL-0068, DHCP snooping state in PTL-0038 and source MAC validation in PTL-0039. Matching command support does not establish identical formatting, field values or IOS coverage.

## How to interpret individual cases

- The driver fast-forwarded the simulator after loading each file. It used selected endpoints from the verification reports and wireless or management checks, then fell back to a peer or router address if no named probe was available. A denied ping can be intentional.
- The sandbox starts from the editable activity. For a completed network it applies a valid guided configuration. The nine original activities use their reference console commands or equivalent repairs. The simulator files and the guided plans can start from different faults.
- Client names are matched case-insensitively. An IPv4 address can identify a differently named client only if it is unique on both sides. The single console switch in PTL-0008 starts as `Switch` before the student sets its name. Its completed console did not expose a privileged prompt for the automated commands. The completed file contributed an inventory only. The [previous authenticated console exercise](../../verification/simulator/PTL-0008-SIMULATOR-RESULTS.md) is separate evidence.
- PTL-0035, PTL-0036, PTL-0067, PTL-0088 and the home office and hotel capstones replay observed radio settings. The PTL-0035 starter also has DHCP enabled. A freshly opened protected WLAN can have laptops still configured for the open `Default` network. The wireless dialog lets a student try the saved radio settings, observe a link-local address and repair the profile. The normal PTL-0035 lesson requires Laptop-1 to reach the wired server while Laptop-2 fails key confirmation.
- PTL-0046 starts with an active LACP member on Fa0/1 and a mismatched access port on SW-2 Fa0/2. PC-2 can reach PC-4 over the surviving member once it forwards. PC-1 has no gateway between the two VLANs. Shut Fa0/1, repair Fa0/2 as a trunk carrying VLANs 10, 20 and 99 with native VLAN 99, and repeat the same tests.
- PTL-0050 contains two disconnected networks. PC-Faculty and Corp-PC both use 192.168.10.10. Only Corp-PC has a path to the public server. The sandbox models all 13 connected devices and 11 links in the file. It omits 18 disconnected devices. Across the inventory, device counts matched in 185 of 222 files.
- In stepped mode the [GRE](../../verification/simulator/PTL-0074-SIMULATOR-RESULTS.md) path waits for the physical next-hop ARP entries. The [IPsec](../../verification/simulator/PTL-0076-SIMULATOR-RESULTS.md) path needs interesting traffic to start IKE. The [SLAAC](../../verification/simulator/PTL-0091-SIMULATOR-RESULTS.md) path needs a router advertisement and a resolved IPv6 next hop. In immediate mode the same routes are usable as soon as the configuration and physical path are valid.

## Checks students can repeat

- In the completed PTL-0076 configuration, open Live protocols and start timers. Ping 192.168.200.10 from PC-HQ. Advance the clock twice by one second. In the ping dialog, choose **Advance the clock 1 s between requests** under **Request timing**. Two replies should arrive during that retry. The next burst should get four.
- In PTL-0004, learn the authorized PC's address, then swap the cable on Fa0/1 to the spare laptop. Send traffic and inspect `show port-security interface Fa0/1`. Reconnect the original PC and use `shutdown` followed by `no shutdown` to recover.
- In PTL-0038, inspect the first client's initial lease from the server on Fa0/24. Enable snooping for VLAN 10, trust the uplink, omit option 82 and renew. Check both the offered gateway and the switch bindings.
- In PTL-0066, bring up SW-PoE Fa0/1 and ping the controller. Configure `option 43 ip 192.168.100.5` in the CAPWAP_MGMT pool and enable the WLAN. In PTL-0089, Fa0/10 leads to the authentication server. Test that path separately from controller discovery.
- In PTL-0067 the controller and LED stay on the wired IoT VLAN. Move the access point on Fa0/13 to VLAN 30, test the mobile client, then apply the inbound policy and test the corporate database. The hotel capstone has a separate guest access point on each floor.
- The browser uses a model of the protocol states. SSH, wireless authentication and IPsec checks exercise reachability, parameters, timeouts and outcomes. They do not establish real encrypted connections.

## Repeat the comparison without opening Packet Tracer

Run `npx vitest run tests/unit/sandbox-packet-tracer.test.ts` in `site/`. The [test](../../site/tests/unit/sandbox-packet-tracer.test.ts) checks each source file's SHA-256 digest and runs the browser engine on fresh project copies. It fails on a newly different ping, a newly missing mapping, an IOS acceptance change or a mismatch in the selected fields. The [open differences](packet-tracer-differences.json) are listed by activity, file and endpoint so existing gaps remain visible. Keep the fixture separate from runtime code and grading.

For a per-probe report, set `NWP_COMPARE_REPORT` to a local output filename in an existing scratch folder before running the test. The `probes` rows compare captured counts with the default results. The `parallel` arrays preserve the simultaneous control. A default mismatch fails the test even when the probe is listed in `timingSensitive`. Rows with stepped-clock observations append the retry, settled and immediate counts. The adjacent `.gaps` file records current exceptions. Review each change against the original observations before updating the list. This offline check does not launch Packet Tracer or open its progress windows.

The sample file uses one key per lab ID or project slug. Each file has an observation timestamp in UTC and a checksum of the source `.pkt`. IOS entries contain the device name, command, outcome and optional selected fields. Ping entries contain the client, target, selection method, replies and unique source IPv4 address when available. Radio entries contain the device, role, SSID, raw channel index, authentication and cipher codes, association flag and link-local flag. The radio controls display one-based channels.
