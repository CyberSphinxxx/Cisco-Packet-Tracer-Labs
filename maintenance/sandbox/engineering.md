# How the sandbox would work

[Plan](README.md) · [Feature research](coverage.md) · [Lab rollout](curriculum.md)

Proposed implementation for review. All test outcomes below are requirements. No new device runs, user studies or performance measurements are claimed.

## The first acceptance test

Use [PTL-0009](../../labs/switching/vlan-segmentation-and-access-ports/README.md), its [assembly and verification guide](../../labs/switching/vlan-segmentation-and-access-ports/verification.md) and [switch configuration](../../labs/switching/vlan-segmentation-and-access-ports/configs/S1.txt). The switch has 24 FastEthernet ports and two Gigabit ports. Connect four hosts to Fa0/1, Fa0/2, Fa0/11 and Fa0/12. No router. Offer two starts.

- **Guided starter.** Prewire those four links as the assembly guide describes. Begin with default VLAN membership. Ask the student to inspect and set the addresses from the table. Confirm the exact prefilled PC state with the lesson owner before release.
- **Build from scratch.** Supply the five devices without links or addresses, or let the student add them. Use this variant when assessing cabling. Never award points for a task the starter did for them.

### What should happen

| Experiment | Evidence to collect | What it rules out |
| --- | --- | --- |
| Apply the two /24 address plans while all ports are in VLAN 1. Clear caches and ping the other faculty PC. | The initial ARP request reaches the three other connected PCs. Only the target replies. The switch learns source addresses on the correct ports. | A drawing that sends every packet directly along a preselected path. |
| Try to reach the other subnet before segmentation. | Without a usable router the attempt fails. A missing gateway means no route. A configured but absent gateway results in unanswered resolution for that gateway. | An incorrect assumption that two IP subnets can always ping just because they share a VLAN. |
| Create and name VLANs 10, 20 and 99. Assign access ranges 1–10 and 11–20. Configure the management interface as specified. | Check every port in each range including empty jacks, the unused ports, VLAN names, interface mode, management address and mask. Inspect both VLAN and switchport views. | Grading only the four connected ports or matching a screenshot. |
| Clear caches. Test both PC pairs and send a fresh ARP request in each group. | Both pairs communicate. Among the other PCs, a request from Fa0/1 reaches only Fa0/2. One from Fa0/11 reaches only Fa0/12. Trace the actual egress ports and deliveries. | False isolation caused by a dead cable, bad IP settings or no gateway. |
| On a disposable copy, change Fa0/11 to VLAN 10 while leaving its IP address unchanged. | The faculty broadcast now reaches Fa0/11. The student's cross-subnet ping can still fail. The checker flags the VLAN leak. Restore the port and repeat. | A grading rule that rewards any timeout. |
| Remove one member of a correct range, reverse one change, disconnect a cable and try an invalid command. | A useful error identifies each new problem. Invalid input leaves the configuration unchanged. Corrections restore the expected traffic. | Canned output, stale checks or invisible state changes. |
| Save the workspace, change a description, save the workspace again and simulate a power cycle without copying that change to startup. | Reopening the workspace preserves the edit. A simulated device reload uses its saved startup settings and the device's separate persistent VLAN state. | Confusing project save with saving configuration on a switch. |

**Two profile questions to settle before release.** Confirm auto-creation and persistence when assigning a nonexistent access VLAN. Model the management interface's configured and operational states separately. The guide places no active port in VLAN 99. A configured address alone does not prove line protocol or reachability. Compare the target profile with [Catalyst SVI conditions](https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst2960xr/software/15_2_6_e/configuration_guide/b_1526e_consolidated_2960xr_cg/configuring_interface_characteristics.pdf) and record any difference. The repo's [existing evidence](../../verification/simulator/PTL-0009-SIMULATOR-RESULTS.md) records a failed ping. Add the broadcast experiment in the new suite without changing that record.

### Six objectives, six kinds of evidence

| Goal from the lab | Proposed observation |
| --- | --- |
| Explain segmentation | Predict which PCs see the next request, then explain the trace. Mark written reasoning for self or teacher review. |
| Create and name VLANs | Query active VLAN records in the switch model and compare IDs and names. |
| Configure access mode | Inspect actual admin and operational membership, including unused target ports. |
| Use a range | Record a semantic range-edit action for the technique objective. Equivalent individual edits still earn correct network-state credit. |
| Verify membership | Observe the student inspecting both relevant views and interpreting a selected port. Equivalent command abbreviations count. |
| Demonstrate isolation | Require correct local reachability and exact broadcast boundaries in both directions. An empty set of recipients fails. |

Run automated probes on a copy of the current network. Record the exact revision, clock, inputs, expected observations and observed events. Use fresh caches for tests about first contact, retained caches for tests about learned behavior. Give timers bounded virtual time. An unsupported feature or expired test budget produces **inconclusive** with an explanation. It cannot be counted as a correct deny.

## Architecture

```text
Astro lab page → Sandbox route → Editor, instructions, terminal, device panels
                                       ↕ typed actions and changes
                                Dedicated browser worker
                                       ↕
                 Device models ↔ virtual clock and event queue ↔ links
                         ↓                     ↓                    ↓
                 configuration          packet history         diagnostics
                         └────────────── snapshot ─────────────────┘
                                  ↙                  ↘
                   local save / project file     isolated check run
```

### Build the model before the animation

Write the simulation as a TypeScript library with no DOM, filesystem, real sockets, browser clock or framework dependency. Run the same engine in headless tests, a [browser worker](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) and, later, an optional shared classroom service. Keep all network decisions in the model. A hidden packet, a slow screen or a disconnected animation must never change the answer.

| Owner | State and responsibilities |
| --- | --- |
| Project | Stable opaque IDs for nodes, modules, ports, links and groups. Logical positions and physical locations reference the same hardware. Names are editable labels. |
| Device profile | Supported modules, interface names and aliases, default states, power budget, media and speed rules, command modes, feature flags, persistent stores and documented simplifications. Version it independently of the project format. |
| Device instance | Running settings, startup configuration, persistent files and VLAN data, live operational state and counters. Keep user session modes separate from device state. |
| Link and physical world | Endpoints, medium, length, faults, capacity, timing, queues, carrier, power, radio conditions and distance. Moving a logical icon alone cannot break a cable. |
| Simulation | Integer virtual time, stable event ordering, seeded random choices, queued actions, protocol timers, generation IDs, event ancestry and bounded trace history. |
| Workspace | Selection, camera, tools, history view, console focus, speed, filters and reduced motion. Rendering never forwards a frame. |
| Activity | Versioned starter, allowed tools, objectives, fresh probes, observations, explanations and hints. No lab-specific branches in switching or routing. |

### A predictable clock

Use a priority queue ordered by **virtual timestamp, then insertion sequence**. Model packet transmission time from frame size and link rate, then add propagation and processing delays. Store the unit and rounding rule in the engine version. [The ns-3 scheduling model](https://www2.nsnam.org/docs/release/3.45/manual/html/events.html) is a useful precedent.

1. Queue user actions at the next safe event boundary, including CLI, GUI, cable moves and faults. Record their order and virtual time. Generate all random choices from the saved seed and generator state.
2. Pop the earliest event. Validate the target's generation, advance time, update local state, append observations and schedule dependent events. Invalidate old timers and in-flight delivery on removed or replaced links. Avoid recursive send calls.
3. Make one step, advance to the next visible decision, run at a selected speed or fast-forward to a deadline. All use the same event processor. Continue processing hidden protocol events. Periodic hellos mean a healthy network may never have an empty queue.
4. Give the worker short execution slices, yield for stop and pause, and send batched state changes with revision numbers. Use [transferable buffers](https://developer.mozilla.org/en-US/docs/Web/API/Worker/postMessage) for measured large payloads. Request a snapshot if revisions skip. Keep the worker as the only writer.
5. Save periodic checkpoints and a bounded action log. Replay from a checkpoint to go backward. Branch if a user edits the past. Explain the earliest retained step. Undo a topology edit by restoring consistent state, including timers and learned tables.
6. Pause solo sessions on tab suspension. Resume at the same virtual time. Time spent asleep should not expire every lease or create a burst of timers. In a shared room, resync to the room clock instead.
7. Cap work per slice, queue size, retained trace bytes and per-check steps. If overwhelmed, pause, show what grew and allow inspection, recovery or reset. Never invent an Ethernet hop limit to hide a switching loop. Until loop prevention works, clearly block unsupported cyclic topologies in the pilot.

## How packets and commands work

### Follow a single ping

- A host uses its interface, address, mask and routes to select the next hop. A local target needs the target's MAC. A remote target needs the gateway's MAC. If neither is possible, report the host decision without drawing a packet on a cable.
- If the neighbor entry is absent, queue the packet, issue ARP or IPv6 neighbor discovery and schedule retries or failure. The switch classifies ingress VLAN and checks port state and policy. It learns the source in the appropriate VLAN. Broadcast and unknown traffic go to eligible ports except ingress. Known destinations use the learned port or are filtered. Apply egress tagging and queue each copy independently.
- The receiver answers only if its state and protocol permit it. A router removes the incoming link header, checks forwarding and lifetime, selects a route and resolves the outgoing neighbor. Give each hop its own link header. Route the reply independently. TTL expiration, an ACL drop and a broken return path must produce distinguishable internal events.
- Each event carries time, parent and packet IDs, node, input and output ports, relevant header changes, rule or table decision and outcome. A trace can show why a drop happened **in the model**. Student console output should expose only what that device would observe. In a troubleshooting challenge hide the explanatory view until requested or allowed.

### Devices and protocols

Treat every new protocol as a module with local state, accepted messages, transitions, timers, observable tables, configuration validation, inspection commands, packet display, save support and tests. Its neighbors learn through delivered messages. Never hand a virtual router the whole topology to calculate an answer that it could not know locally.

| Layer of the model | Implementation sequence and hard cases |
| --- | --- |
| Physical | Resolve compatible jacks, power, port administrative state, cable and transceiver, peer state and negotiation. Track link, line protocol and forwarding eligibility independently. Start with copper and console. Reserve slots and physical coordinates immediately. |
| Switching | Per-VLAN forwarding databases with aging and moves, access/trunk classification, native and allowed lists. Include static trunk settings, negotiation suppression and edge-port startup behavior before dependent stage 2 labs. Later exchange BPDUs, negotiate bundles, distribute VLANs and enforce protections, including timed recovery. |
| Routing | Maintain candidates separately from installed routes and forwarding entries. Resolve next hops, avoid recursive cycles, select eligible routes for each prefix by source preference and that protocol's rules, then use longest-prefix match on the packet. Keep IPv4 and IPv6 separate. Test equal paths and removal. |
| Dynamic control | Implement actual neighbor, election, advertisement, expiry and withdrawal behavior. For OSPF, use per-area databases and shortest paths. For EIGRP track successors and feasibility. For BGP use sessions, path attributes and policy. For gateway redundancy model virtual addresses, timer ownership and failover. A static final table cannot show convergence. |
| Transport and services | Give each host its own listeners, local files, resolver and sessions. Model UDP datagrams and TCP connection setup, sequence progress, retries and closure. Build DHCP transactions and leases, DNS records and cache expiry, then HTTP. Require a functioning transport path for dependent services. |
| Policy | Define processing order per profile and direction, including translation, route lookup, access lists, state tracking and inspection. Log the tuple before and after each decision. Test overlapping rules, expired translations, denied traffic and asymmetric replies. Model security negotiations with invented identities. They confer no real protection. |
| Additional worlds | Connect wireless association to coverage and authentication, phones to power and provisioning, and smart devices to simulated time and environmental inputs. Use separate modules for controller APIs, industrial processes and programmable logic. See the [coverage matrix](coverage.md). |

### One device, two ways to configure it

Use an explicit grammar per profile and mode. A command definition names its tokens, parameter ranges, required privileges, help, valid abbreviations, inverse or default action and handler. Reuse the same typed operations from forms. Preserve the difference between a rejected input and a valid configuration that breaks connectivity.

For the first switch, cover user and privileged sessions, global configuration, VLAN, individual and range interface selection, SVI state, hostname, descriptions, access settings, address and power state, exit and end, relevant `show` commands and the copy prompt. Add console and VTY submodes, banner delimiters, password prompts, saving and reload for PTL-0008. Provide history, contextual help, completion, cancellation, paging and line-by-line paste. Include a way to move keyboard focus out of a terminal that uses Tab.

- Parse and validate before mutation. Reject ambiguous abbreviations and unsupported syntax explicitly. Show the error position and retain the correct mode. Never return success for an ignored command.
- Generate device views and commands from current state. Entering an interface description by CLI must update its panel. Changing a port through the panel must change the configuration readout.
- For a paste, show accepted and rejected lines, stop safely at interactive questions and never run any text as host commands. Keep lab secrets out of command history, diagnostics and shared reports.
- Tests must cover complete workflows, invalid parameter boundaries, collisions between abbreviated tokens, the same commands on different device models, reset, unplug and reload. Compare meaningful fields and ordering where it matters. Use original output formatting and label it simulated.

### Protocol references for implementation

Use the standards and their updates to define expected behavior. Track deliberate teaching simplifications and vendor-specific behavior separately. These sources establish protocol concepts. Each stage still needs a device-specific review.

- Ethernet and aggregation draw on [IEEE 802.1Q](https://1.ieee802.org/maintenance/p802-1q-rev/) and [IEEE 802.1AX](https://1.ieee802.org/tsn/802-1ax-rev/). For first contact use [ARP](https://www.rfc-editor.org/rfc/rfc826.html), [ICMP](https://www.rfc-editor.org/rfc/rfc792.html), [IPv4 hosts](https://www.rfc-editor.org/rfc/rfc1122.html) and [IPv4 routers](https://www.rfc-editor.org/rfc/rfc1812.html).
- Dual stack needs [IPv6](https://www.rfc-editor.org/rfc/rfc8200.html), [neighbor discovery](https://www.rfc-editor.org/rfc/rfc4861.html), [SLAAC](https://www.rfc-editor.org/rfc/rfc4862.html), [DHCPv4](https://www.rfc-editor.org/rfc/rfc2131.html) and [DHCPv6](https://www.rfc-editor.org/rfc/rfc9915.html).
- Services build on [UDP](https://www.rfc-editor.org/rfc/rfc768.html), [TCP](https://www.rfc-editor.org/rfc/rfc9293.html), [DNS](https://www.rfc-editor.org/rfc/rfc1035.html), [traditional NAT](https://www.rfc-editor.org/rfc/rfc3022.html) and [UDP NAT behavior](https://www.rfc-editor.org/rfc/rfc4787.html).
- Review [RIPv2](https://www.rfc-editor.org/rfc/rfc2453.html), [RIPng](https://www.rfc-editor.org/rfc/rfc2080.html), [OSPFv2](https://www.rfc-editor.org/rfc/rfc2328.html), [OSPFv3](https://www.rfc-editor.org/rfc/rfc5340.html), the [informational EIGRP description](https://www.rfc-editor.org/rfc/rfc7868.html), [BGP](https://www.rfc-editor.org/rfc/rfc4271.html) and [VRRP](https://www.rfc-editor.org/rfc/rfc9568.html) as each module starts.

## Where it fits in NetWaypoint

All new paths below are proposals. The [current site design](../../site/README.md) keeps canonical educational sources outside Astro's source directory.

| Location | Planned change |
| --- | --- |
| `labs/<category>/<slug>/sandbox.json` and `projects/<slug>/sandbox.json` | An optional, reviewed definition beside the guide. Store device and port IDs, layout, starter settings, faults, requirements, objective references and check definitions. Reference existing prose and assets. |
| `site/src/lib/content/` | Extend the [repository reader](../../site/src/lib/content/repository.ts) and schemas to validate definitions and versioned capability requirements. Build a small public catalog and only the approved learner data. Missing optional file means download-only. A malformed declared activity fails the build. |
| `site/src/components/DownloadPanel.astro` and lab/project pages | Add a sibling sandbox action using the existing base URL helper. Preserve the [starter download, solution disclosure and checksums](../../site/src/components/DownloadPanel.astro). Keep the desktop action available without JavaScript. |
| `site/src/pages/sandbox/` | Static landing page and workspace. Resolve a stable public lesson ID from the catalog. Keep project state, credentials and names out of URLs. A bad identifier offers the catalog and blank workspace. |
| `site/src/lib/sandbox/` | Separate model, engine, devices, protocols, command grammar, project migrations and activity checks. No UI imports. One public command and event interface. |
| `site/src/scripts/sandbox/` and `site/src/components/sandbox/` | Worker adapter, accessible editor, terminal, panels, timeline, storage and recovery. Use [Vite's module worker support](https://vite.dev/guide/features.html#web-workers) and same-origin assets. Verify built paths for root and subpath deployments. |
| `site/tests/unit/` and `site/tests/e2e/` | Headless behavior, browser interaction, fixtures, migrations, offline recovery and regression tests. Keep author review records and gap notes in `maintenance/`. |
| Validation, help and privacy pages | Extend repository and distribution checks before launch. Explain local data, temporary mode, export, deletion and grading limits. Include only public instructional pages in search and indexing. Exclude active workspaces from speculative loading and indexing. |

### Reuse without coupling the tools

- Test [IPv4](../../site/src/lib/tools/ipv4.ts) and [IPv6](../../site/src/lib/tools/ipv6.ts) parsing against the model. Store large addresses as canonical strings on disk. Reuse the [device illustrations](../../site/src/components/NetworkDeviceIcon.astro), site tokens and accessible playback patterns.
- Compare simple cases with [route lookup and ACL tools](../../site/src/lib/tools/cisco-advanced.ts), [STP calculations](../../site/src/lib/tools/stp-simulator.ts) and [header descriptions](../../site/src/lib/tools/protocol-tools.ts). The current route exercise caps inputs at 30. A calculated spanning tree cannot substitute for exchanging messages over time. Retain independently specified expectations.
- The [IOS linter](../../site/src/lib/tools/ios-linter.ts) can suggest improvements. It cannot decide whether a command changed a device. [Network Explorer](../../site/src/lib/network-explorer.ts) contains scripted instructional sequences. Actual packet animation must follow the worker's event stream.
- Keep the existing [manual progress controls](../../site/src/lib/lab-progress.ts), theme and [Practice Center storage](../../site/src/lib/practice/storage.ts) untouched. An explicit user action can call the existing progress interface. A simulation test must never write `tested_pass` or create a Packet Tracer evidence file.

## Project, activity and safety rules

### Three files with different jobs

| Record | Fields to design first | Rule |
| --- | --- | --- |
| Reviewed activity | `activityId`, `revision`, guide ID, profile versions, required behaviors, starter nodes and links, initial faults, tools, scoring rules and reflection prompts | Author once per exercise. Validate references, ranges, cable occupancy and supported behavior before publishing. Allow explicitly declared teaching faults. |
| Editable project | `formatVersion`, `engineVersion`, profile versions, optional activity reference, workspace, hardware, configurations, device files, virtual time, random state, pending timers, in-flight packets and bounded history | Save a consistent event boundary. Preserve logical and physical positions. Distinguish normal resume from a deliberate cold start. |
| Results report | Activity and engine revisions, project revision, checks, observations, limitations, time and optional student explanation | A portable study record. Recompute on the instructor's copy using the trusted activity. Never accept embedded scores or rules from a submission. |

Use strict schemas, explicit migrations, stable IDs and plain UTF-8 JSON for the initial `.nwp` file. An editor may open an unmatched activity as free practice with an explicit warning and no official grade. If the device or engine version is incompatible, preserve the original and offer only supported, clearly explained conversions. Never silently drop a device, setting or pending event.

### Saving and recovery

- Keep projects in a new IndexedDB database such as `netwaypoint-sandbox`. Coalesce frequent edits. Use transactions with a current and previous revision, periodic checkpoints and optimistic revision checks. A second editing tab must request control or save its own copy. Show **Saving**, **Saved on this device**, **Temporary** or **Save failed** accurately.
- Autosave accepted edits promptly. Do not depend on the browser closing cleanly. Restore the most recent consistent revision after a worker crash. Warn before reset, overwrite, destructive import or leaving with unsaved edits. Keep an export available even when IndexedDB is blocked.
- [Browser data can be evicted](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). Prompt for a portable copy before handoff, especially in private mode or on shared machines. Offer temporary work without persistent history and deletion of sandbox data independently of practice records. No silent cloud sync.
- Add offline startup once version migration works. A [separately scoped service worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers) under `/sandbox/` caches the selected starter, necessary public instruction data and matching engine assets only. Handle the configured base path. Test an offline reload after first download, failed updates and rollback. Never clear other caches or take over `/practice/`.
- Treat `.pkt` as a future adapter. It has no bearing on the internal schema. Keep the existing binaries byte-identical. Offer a text handoff for supported commands with per-device mapping, excluded secrets and an explicit list of settings to enter manually.

### Boundaries for a student-facing application

| Risk | Control and test |
| --- | --- |
| Accidental contact with real systems | A simulated IP, website, DNS query, email, terminal, controller or file transfer only reaches objects inside the model. Deny host network and OS operations in the model API. Test with instrumented browser requests after assets load. A worker can still make requests, so isolate its code dependencies and verify the built policies. |
| Untrusted project files | Cap byte length before parsing, then depth, text, device and event counts. Rebuild from allowed types, reject unknown references and unsafe keys, validate imported events and never run imported code. Preview a copy before replacement. Initially reject executable assets, archives and remote media. Render untrusted text as [plain text](https://developer.mozilla.org/en-US/docs/Web/API/Element/innerHTML). |
| Student scripts and virtual websites | Start with declarative actions. Later use a reviewed interpreter or instruction-limited virtual machine with isolated memory, allowed virtual APIs only, deterministic time, output and memory limits and a stop control. A worker by itself is insufficient isolation. Never give a project the site's JavaScript context. |
| Credentials and reports | Require fictional lab credentials, mask prompts and exclude secrets from history, trace exports and reports. Explain that editable projects may contain simulated configuration values. Provide a share-safe copy, warn about any changed behavior and avoid collecting personal details. |
| Misleading grading | Local checks are for practice. Public client logic can be inspected. Use official activity definitions outside the student's file. If trusted classroom results are required, replay validated actions against the assigned starter in an isolated service with resource limits and teacher review. |
| Site regressions | Preserve the [generated CSP](../../site/scripts/write-headers.mjs), same-origin worker rules, no dynamic code evaluation, disabled ads, default-deny inventory, preview noindex and production canonicals. No student projects in logs, URLs, Pagefind or static output. |

### Classroom expansion

Begin with portable files and teacher-led demonstrations. When live work is justified, prototype two separate experiences. In a **shared desk**, students operate one network with roles and permissions. In **linked desks**, each student owns a separate network connected by approved simulated links.

Use a room coordinator to order accepted edits, virtual ticks and cross-desk frames. Include room, actor, sequence, version and revision. Enforce permissions, deduplicate retries and restore a snapshot plus later actions on reconnect. Compare state digests periodically. Do not merge conflicting device commands by timestamp alone. A late joiner needs the current network and pending timers. Link loss should produce a defined virtual fault.

[Cloudflare Durable Objects with WebSockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets/) are a candidate for coordination. Measure active CPU, memory, connection duration, messages, storage and reconnect costs with a 30-person class before selecting a host. Batch high-rate events and render animations locally. If a busy simulation outgrows room limits, keep room coordination separate from bounded simulation workers. Verify transport under the actual CSP. Preserve offline solo mode if the room service fails. Do not enable real-time sharing until access control, retention, abuse limits and classroom privacy have been reviewed.

## Release checks

### Proposed test and performance targets

These proposed budgets need measurement. Record hardware, operating system, browser, engine revision and test workload for every comparison.

| Test | Initial gate |
| --- | --- |
| Correctness | Starter, known-good solution, alternate solution, partial solution and deliberate fault for every activity. Repeat with different labels, ports and addresses when allowed. No known false passes for required checks. |
| Repeatability | For a fixed seed and ordered actions, compare semantic traces and final state in headless tests, real-time playback, stepping and save/reopen. Test 100 repeated runs of small fixtures. Normalize display-only differences. |
| Safety invariants | No frame arrives on a disconnected port, no leaked VLAN broadcast, no rejected command changes state, no duplicate active DHCP allocation from a single pool, no unauthorized cross-room edits. |
| Scale and response | Start with the five-device pilot, then a 30-device mixed campus and a 100-device stress network. On a named low-end school laptop target under 100 ms at the 95th percentile from ordinary edit to visible acknowledgement on the campus case. A later stress limit must be visible and recoverable. |
| Resource limits | Start by measuring 5,000 retained trace events and a 5 MiB maximum uncompressed pilot import. Stress a loop, excessive timers, a large paste and invalid input. Bound queues, report truncation and keep pause responsive. Adjust before larger labs. |
| Browser and access | Chromium, Firefox and WebKit automation plus manual school Chromebook, Windows, iOS and Android checks. Test keyboard, screen reader, 200% zoom, touch, both themes and reduced motion. Provide a port list, click-to-connect, move buttons and a trace transcript under [WCAG 2.2](https://www.w3.org/TR/WCAG22/). No drag-only or color-only tasks. |
| Integration | No simulator bundle on ordinary lab views. Test catalog routing under a subpath and root, original downloads and checksums, worker startup with production headers, storage denial, two tabs, corrupt file, old project, offline update, no JavaScript and no impact on study progress. |

### First implementation sequence

1. **Profiles and fixtures.** Inventory the pilot's actions and edge cases. Define a PC and 24-port access switch, ports, links, event types and capability IDs. Agree on the two starts and review provenance. Start the release matrix empty.
2. **Headless experiment.** In a test runner, cable two PCs, resolve an address, learn MAC entries, ping, disconnect and restore. Repeat with no predefined lab, change addresses and prove identical results under replay. Reject invalid actions without mutation.
3. **Workspace.** Connect the worker to an accessible HTML device list, SVG links and a keyboard-friendly terminal. Add the CLI and GUI through one command interface. Use the site's tokens and original artwork. Only add a canvas rendering layer if measurements justify it.
4. **Five-device pilot.** Add VLAN ranges, management interface, trace details, check isolation, feedback, save/reopen and the two launch choices. Exercise all six objectives above. Verify with a networking instructor before enabling the link.
5. **First expansion.** Add console and startup details, then a basic router, MAC aging, gateway decisions and the remaining three activities. Recheck the first lab after each module. Time how long a new author takes to prepare an exercise.
6. **Delivery gate.** Run the [repository validation suite](../../AGENTS.md), browser tests against the built site, a manual device review and closed pilot. Compare all downloads to source. Publish a profile/version support table and classroom limitations. A failed feature gate keeps the affected lab download-only.
7. **Rollback.** Use an independent catalog flag per lab plus a global launch switch. Retain a way to export existing projects. Roll back the engine only with compatible migration and offline cache behavior. Disable a faulty checker independently of editing and downloads. Record browser evidence separately from simulator verification.
