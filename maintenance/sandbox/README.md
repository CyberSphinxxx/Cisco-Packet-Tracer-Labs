# NetWaypoint Sandbox

The [Packet Tracer comparison](packet-tracer-comparison.md) covers the starter and completed files for 111 activities. It includes an offline regression check, measured differences and the limits of the sample.

**Research and proposed delivery plan · 19 December 2026**

The [implementation notes](../../site/README.md#network-sandbox-sandbox) describe the editable workspace for all 101 labs and ten capstones. The 92 labs and ten capstones that started as focused exercises now have editable networks, protocol controls and combined checks. The [editor regression suite](../../site/tests/unit/sandbox-networks.test.ts) covers rebuilding, cabling, forwarding, grading and importing older saves. The [protocol coverage inventory](protocol-coverage.md) lists observable behavior and remaining gaps. The [protocol engine tests](../../site/tests/unit/sandbox-protocols.test.ts) exercise routing, switching, translation, DHCP, application services and fault recovery. The [browser checks](../../site/tests/e2e/sandbox-protocols.spec.ts) compare CLI and panel state. The engine recalculates routes on demand. Protocol timers, packet formats, management, security handshakes and device-specific commands have partial coverage. Browser scenarios model selected learning objectives. Only authentic Packet Tracer runs count toward simulator verification. The sandbox saves NetWaypoint project files and has no Cisco file conversion. The rest of this plan covers the longer-term target.

A student opens a lab, chooses **Start in browser** or **Download for Packet Tracer**, and follows the same learning objectives either way. A student who just wants to experiment can start with an empty desk, add devices, break the network and figure out what happened.

The goal is to cover the full range of things a student or teacher can do in Packet Tracer. We will keep a separate record of what we can actually demonstrate. A working browser version of all our labs would be a major milestone along the way. Cisco file compatibility comes later.

| Read next | What it answers |
| --- | --- |
| [First lab and engineering design](engineering.md) | What happens when a student types a command, how to prove the network works, where the code goes and how to protect student work |
| [Feature coverage and research](coverage.md) | What matching Packet Tracer involves, which parts need servers or separate permission, and how to test each area |
| [Lab-by-lab rollout](curriculum.md) | A proposed build order and a specific test for every one of the 101 labs and 10 capstones |

## What a student will see

1. **Choose.** On supported lessons show both choices together, with the required Packet Tracer version next to the download. Keep the reference solution folded away. On other lessons keep the existing download working. Never send a student into a half-finished activity.
2. **Start.** Open the original exercise beside its editable starting network. Offer a blank workspace and a fresh copy of the exercise. A repair exercise must start with the fault still present. On a phone, switch between instructions, devices, console and trace without losing a command.
3. **Try.** Connect ports, change a setting or type a command. The picture, device settings and terminal show the same network. Students can try different solutions, including ones we never wrote down.
4. **See why.** Run normally, pause or advance one step at a time. Select a packet to see where it went and what changed. A failed test can say “The PC has no gateway for this destination” when the evidence supports it. Offer a hint separately from the fix.
5. **Check.** Test the actual network. Show which goals work, which still need attention and which call for an explanation. Keep the student's changes intact. Let students decide when to mark the lesson complete.
6. **Keep the work.** Autosave on this device when available. Offer **Save a copy** and **Open project** using a portable NetWaypoint file, provisionally `.nwp`. Give shared-computer users a temporary session. A teacher can reopen a submitted copy and repeat the checks.
7. **Switch tools knowingly.** The Packet Tracer download always opens the original starter. Browser edits stay in the browser project. Offer per-device text configurations and an addressing sheet for manual transfer. If the school requires a `.pkt` submission, say so before the student starts and recommend the Packet Tracer path.

## The first useful test

Start with [PTL-0009, VLAN segmentation](../../labs/switching/vlan-segmentation-and-access-ports/README.md). One switch and four PCs are enough to test the editor, cables, device commands, packet movement, troubleshooting, saving and grading.

Ask a student to put the two faculty PCs together and the two student PCs together. Send a broadcast from a faculty PC. Only the other faculty PC should see it among the other three PCs. Move one student port into the faculty group. That PC should now see the broadcast, the checker should catch the error and moving it back should repair the network.

This matters because the two groups already have different IP subnets and there is no router between them. A failed cross-group ping alone could give the student credit even with every port in the default VLAN. [The pilot test design](engineering.md#the-first-acceptance-test) closes that gap.

Then add [console setup](../../labs/network-fundamentals/ios-navigation-and-initial-config/README.md), [MAC learning and ARP](../../labs/network-fundamentals/mac-learning-and-arp/README.md) and [gateway troubleshooting](../../labs/network-fundamentals/default-gateway-troubleshooting/README.md). Together these four labs have 21 learning objectives. Their build order is independent of the order in which students take them.

## How to grow without starting over

| Milestone | What becomes possible | Evidence before expanding |
| --- | --- | --- |
| Foundation | A blank desk, two PCs and a switch. Cable them, set IPs and watch a ping travel and return. | Disconnect a cable, get a different result, reconnect and reproduce the same trace after reopening a project. |
| 1. First classroom pilot | The four beginner exercises above, including the five-device VLAN lab. | A student can finish or troubleshoot each with keyboard or touch, get accurate feedback and resume on another computer from a file. |
| 2. Connected networks | Many switches and routers, trunks, static routing, IPv6, address planning and link faults. | Break one direction or one address family. The other path must still work when expected. |
| 3. Services and policy | Automatic addressing, names, websites, email, management, access rules and address translation. | A web request must depend on the working links, name lookup, return route and policy. Verify both allowed and blocked traffic. |
| 4. Networks that adapt | Loop prevention, link bundles, dynamic routing, gateway failover, tunnels and complex repair tickets. | Pull a live link. See the change over time, recovery and the effect on existing traffic. |
| 5. Specialist labs | Wi-Fi, controller-managed access points, phones, smart devices, VPNs and firewall appliances. | Complete the remaining labs and capstones including their fault scenarios. Recheck earlier lessons for regressions. |
| Beyond our library | Full physical workspaces, deeper device models, remaining protocols, instructor authoring, programmable devices, industrial systems and shared networks. | Publish independent demonstrations and gaps for each feature family. Recheck against a named Packet Tracer version. |
| Later interoperability | Evaluate transferring browser work to Cisco formats as a separate project. | Confirm a permitted route and verify the exported network in actual supported versions before offering a save button. |

Every milestone adds reusable abilities to the blank workspace. Begin the physical data model, activity checks and replay history in the foundation. Start deeper physical layouts, teacher tools and collaboration research as soon as those foundations are stable. They need not wait for all 101 labs.

## What we should fund first

Build the single-student experience in the student's browser. NetWaypoint already serves static pages. We can keep them and load a separate simulator only when requested. Normal individual practice needs no account, paid device images or running server per student. Hosting, downloads, development, testing and support still cost time or money. Shared live classes and trusted assessment would add operating costs.

**Initial estimate for planning only.** Assume two full-time engineers, one focused on network behavior and one on the workspace, plus a part-time networking instructor and access to representative student devices. These are proposed effort ranges, with no measured velocity yet.

| Sequential investment | Working estimate | Decision at the end |
| --- | --- | --- |
| Define the first device profiles, review reuse options and build the three-device experiment | 2–3 weeks | Can we explain both success and failure from the same model on a low-end device? |
| Make PTL-0009 usable end to end, including file recovery and the alternate download | 4–7 additional weeks | Can a learner complete it independently and can the checker reject convincing wrong solutions? |
| Add the other three pilots, test with learners and fix accessibility, storage and performance issues | 5–9 additional weeks | Is the lab format repeatable and is the saved work safe to use in a class? |

That is **11–19 elapsed weeks for the four-lab pilot** under those assumptions. Re-estimate after the first experiment. A smaller team, an unproven dependency, extensive command differences or school device restrictions can change this considerably. Full feature coverage is a multi-year product goal. There is no defensible completion date yet.

Track the time to add a new device or protocol separately from time to prepare a lab with existing features. After each milestone, group remaining labs by missing behavior, estimate that shared work once, then add authoring and review per lab. Also track version changes, maintenance and student support. Multiplying the first lab's duration by 101 would count the same engine repeatedly.

## First review with students

Try the pilot with a small group of beginners and an instructor on a school laptop, a shared PC and a phone. Ask them to choose the right format for an assignment, solve the lab, find a misplaced cable, close and resume, and hand a copy to the instructor. Observe where help is needed with permission, without uploading their terminal histories.

**Hold a release** if an incorrect network earns full credit, student work disappears silently, a required action is inaccessible, the browser attempts real network traffic from the simulation, or the Packet Tracer download changes. Keep the desktop path available while addressing the issue. Label every simplified behavior clearly.

## Decisions still open

- Confirm which Packet Tracer builds and device families instructors require first. The [coverage baseline](coverage.md#what-counts-as-covered) separates the versions used by our catalog from newer published features.
- Confirm whether instructors will accept a NetWaypoint project and a repeatable results report. Until then, a class requiring `.pkt` should use the original download.
- Check Cisco permissions before using its software or related documentation for an independent service or courseware. Use independently authored materials, public standards and reviewed rights. No hosted Cisco software, copied device art or Cisco format integration is assumed.
- Measure real classroom device limits and ask whether offline installation and live shared classes should move earlier. Individual practice stays usable without those services.
