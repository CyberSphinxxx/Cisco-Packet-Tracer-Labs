# School network verification

**PRJ-SCHOOL** · Cisco Packet Tracer 9.0.1 · Retested 18 December 2026

## 1. Results by classroom

Both PCs received a lease and opened the same page by address and by name. These readings matched in the completed activity and in a repaired copy of the starter.

| Check | Lab A | Lab B |
|---|---|---|
| DHCP lease | `10.10.10.11/24` | `10.10.20.11/24` |
| Gateway | `10.10.10.1` | `10.10.20.1` |
| DHCP server | `10.99.30.2` | `10.99.30.2` |
| DNS server | `10.10.30.10` | `10.10.30.10` |
| DNS answer for `exam.school.local` | `10.10.30.10` | `10.10.30.10` |
| HTTP by IP | Index matched | Index matched |
| HTTP by name | Index matched | Index matched |

The first ten addresses are reserved in each classroom subnet. A different lease can be valid. Match the PC’s physical address in `ipconfig /all` to the entry on R1-DHCP.

## 2. Reproduce the repair

The starter reopened with PC-LabA at `169.254.230.26` and PC-LabB at `169.254.169.232`. Neither had a usable school lease. On SW-Core, Po1 was down and both physical links showed `D`.

1. Enable routing and bring up Port-channel1. Check that both classroom interfaces relay to `10.99.30.2`.
2. Check for `Po1(SU)` with both members marked `P`. Confirm that **both VLANs are forwarding** under `show interfaces trunk`.
3. On R1-DHCP check the return routes to the classroom subnets through `10.99.30.1`.
4. Renew each lease and run `show ip dhcp binding`. In this run the first post-repair request failed on both clients. The next renewal succeeded without a configuration change.

| Stage | PC-LabA | PC-LabB |
|---|---|---|
| First renewal after repair | `169.254.230.28` | `169.254.169.234` |
| Successful binding | `0030.A301.E61A` at `10.10.10.11` | `0060.4733.A9E8` at `10.10.20.11` |
| Gateway ping | 4 of 4 replies | 4 of 4 replies |
| Exam-Srv ping | 3 of 4, then 4 of 4 | 3 of 4, then 4 of 4 |

## 3. Verify the application

Run these checks from both desktops. Keep the first attempt, including timeouts.

1. In Command Prompt run `nslookup exam.school.local`. Check the name and address in the answer section. The resolver itself has the same address as the website.
2. In Web Browser open `http://10.10.30.10/`. Look for the **Cisco Packet Tracer** heading and the list of links.
3. Open `http://exam.school.local/`. Expect the same heading and links. This activity uses the default Server-PT home page.

Packet Tracer’s background HTTP clients returned the same 369-byte index page as Exam-Srv for every successful check. The comparison used the response content. A ping alone cannot verify the page.

### Separate DNS from HTTP

On a working copy switch off HTTP on Exam-Srv, leave DNS running and test again. In both classrooms the name still resolved, but a fresh client received no page within the 20-second observation window. After HTTP was restored, both clients retrieved the original index again.

## 4. Evidence and scope

The [simulator record](../../verification/simulator/PRJ-SCHOOL-SIMULATOR-RESULTS.md) preserves the original excerpts and the new checks on separate working copies. The starter repair was made in memory. Neither download changed.
