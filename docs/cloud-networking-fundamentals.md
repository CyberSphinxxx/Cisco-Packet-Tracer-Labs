# Cloud Networking Fundamentals: VPCs, Subnets, Gateways, and Hybrid Connectivity

Cloud providers (AWS, Microsoft Azure, Google Cloud) virtualize switches, routers, and firewalls inside multi-tenant **Virtual Private Clouds (VPCs) / Virtual Networks (VNets)**. Even though cloud consoles abstract away physical RJ-45 cables, every cloud architecture still relies directly on **CIDR planning**, **route tables**, **NAT Gateways**, and **stateful vs. stateless traffic filters**.

> [!NOTE]
> Cisco Packet Tracer simulates physical/logical Cisco IOS topologies (`Cloud-PT` acts as a virtual bridge/WAN link into local host NICs or sub-links), **not real AWS VPC route tables, Security Groups, or cloud APIs**. Learn cloud constructs conceptually here and validate hands-on inside dedicated cloud free-tier sandboxes.

---

## 1. VPC / VNet CIDR Planning and Overlap Prevention

When creating a cloud **VPC** or **VNet**, you assign a primary RFC 1918 CIDR block (for instance `10.50.0.0/16` or `172.24.0.0/16`) partitioned across **Availability Zones (AZs)** into smaller subnets (`10.50.1.0/24`, `10.50.2.0/24`):
- **Critical Hybrid Rule:** Never choose a VPC CIDR that **overlaps** with your on-premises campus/branch subnets or another peered VPC! If both HQ and cloud use `192.168.1.0/24`, connecting them over **Site-to-Site VPN** or **Direct Connect / ExpressRoute** fails without complex double-NAT workarounds.
- Notice most cloud providers reserve **4–5 IPs per subnet** (network ID, cloud virtual router `.1`, internal DNS `.2`, reserved future `.3`, and broadcast) instead of traditional RFC `/32` + broadcast 2-address subtraction.

---

## 2. Public Subnets vs. Private Subnets (`IGW` vs. `NAT Gateway`)

What makes a cloud subnet **"Public"** vs. **"Private"** is **not its IP range** (both use private RFC 1918 blocks!)—it is the **default route (`0.0.0.0/0`)** attached to that subnet's route table:

| Component | Purpose | Typical Route Table Target |
|---|---|---|
| **Internet Gateway (IGW)** | Horizontally scaled 1:1 NAT edge mapping instances with public IPs directly to the Internet | **Public Subnet:** `0.0.0.0/0 -> IGW` (inbound web load balancers / bastion hosts) |
| **NAT Gateway** *(sits inside a Public Subnet!)* | Outbound-only Many-to-One **PAT** allowing Private instances to download OS patches without receiving unsolicited Internet connections | **Private Subnet:** `0.0.0.0/0 -> NAT Gateway` (app servers & databases) |
| **VPC Peering / Transit Gateway** | Private Layer 3 interconnection routing RFC 1918 prefixes across multiple VPCs | Explicit CIDR targets (`10.60.0.0/16 -> tg-attach`) |

---

## 3. Cloud Firewalls: Security Groups (Stateful) vs. Network ACLs (Stateless)

| Control Layer | Scope | Stateful or Stateless? | Default Behavior |
|---|---|---|---|
| **Security Group** *(VM/NIC level)* | Wraps virtual network interfaces (`ENI` / NIC) | **Stateful** — permitting inbound `TCP 443` **automatically permits return traffic** to client ephemeral ports! | Explicit **allow-only** rules (cannot write explicit `deny`; implicit deny everything else). |
| **Network ACL (NACL)** *(Subnet boundary)* | Filters traffic crossing into or out of a **Subnet** (just like a Cisco IOS router ACL!) | **Stateless** — must explicitly allow **both** inbound requests AND outbound **ephemeral return ports (`1024–65535` / `49152–65535`)**! | Supports numbered top-down **`ALLOW` AND `DENY`** rules. |

---

## 4. Connecting On-Premises Cisco Networks to the Cloud

- **Site-to-Site IPsec VPN:** Encrypted IPsec tunnels over the public Internet between your on-premises branch/HQ router (using IKEv1/IKEv2 + BGP or static routes) and a cloud Virtual Private Gateway—quick and low-cost, subject to public Internet jitter.
- **Dedicated Private Circuit (AWS Direct Connect / Azure ExpressRoute / Cloud Interconnect):** Dedicated physical Layer 2/Layer 3 fiber cross-connect via a colocation carrier offering consistent bandwidth and predictable low latency without crossing public ISP congestion.

---

## 5. Knowledge Check

### Question 1
What architectural setting determines whether a cloud VPC subnet (`10.20.1.0/24`) behaves as a **Public Subnet** versus a **Private Subnet**?
- A) Assigning a public Class A address directly to every VM OS
- B) Whether the subnet's associated Route Table directs `0.0.0.0/0` directly to an **Internet Gateway (IGW)**
- C) Disabling VLAN tagging on Ethernet frames
- D) Setting Security Groups to stateless mode

**Answer:** B  
**Explanation:** Cloud subnets use RFC 1918 addresses internally; a subnet becomes "public" when its route table points default traffic (`0.0.0.0/0`) to an IGW so instances with attached public IPs can exchange Internet packets directly.

### Question 2
An engineer configures a stateless **Subnet Network ACL (NACL)** allowing inbound `TCP 443` from the Internet (`0.0.0.0/0`) to web servers, but forgets to permit outbound ephemeral TCP ports (`1024–65535`). What happens when a user connects over HTTPS?
- A) HTTPS succeeds normally because NACLs are stateful
- B) Server SYN-ACK return packets are dropped at the outbound NACL boundary because stateless rules do not track return connections
- C) The Security Group rewrites the NACL automatically
- D) DNS queries switch to UDP 69

**Answer:** B  
**Explanation:** Stateless subnet ACLs evaluate inbound and outbound packets independently—like classic Cisco IOS standard/extended ACLs without `established`—requiring explicit return ephemeral port rules.

### Question 3
Why must a cloud architect check an enterprise's on-premises IP addressing plan (e.g., `10.10.0.0/16`) **before** provisioning a new cloud VPC that will join over a Site-to-Site VPN?
- A) Overlapping IPv4 prefixes prevent clean bidirectional routing across the VPN without complex NAT translation
- B) Cloud VPCs prohibit using RFC 1918 `10.0.0.0/8` prefixes
- C) BGP cannot advertise `/16` networks
- D) IPSec ESP requires identical source and destination subnets

**Answer:** A  
**Explanation:** Routing tables break when both sides of a VPN claim the exact same subnet space; non-overlapping CIDR blocks make hybrid connectivity straightforward.

### Question 4
Where must a cloud **NAT Gateway** be placed so Private Subnet databases (`10.20.2.0/24`) can download security patches without exposing inbound ports to the public Internet?
- A) Inside the Private Subnet with no IGW route
- B) Inside a **Public Subnet** with an Elastic/Public IP and route to the Internet Gateway
- C) Directly inside the on-premises campus Switch-1 VLAN 1
- D) Between Security Groups on the same host

**Answer:** B  
**Explanation:** A NAT Gateway needs a route out through the Internet Gateway (`0.0.0.0/0 -> IGW`) to reach the public Internet, so it resides in a Public Subnet while Private Subnets point their `0.0.0.0/0` route to the NAT Gateway.

### Question 5
Which hybrid connectivity option provides a **dedicated private physical link** (bypassing public Internet congestion and unpredictable latency) between an enterprise datacenter and a cloud provider?
- A) Carrier-Grade NAT (RFC 6598)
- B) Dedicated Interconnect (such as AWS Direct Connect or Azure ExpressRoute)
- C) Plain GRE over residential broadband
- D) Telnet over VTY lines

**Answer:** B  
**Explanation:** Cloud direct interconnect circuits terminate private fiber links at colocation facilities to bypass the public Internet path.

---

## 6. References
- [RFC 1918 — Private Address Allocation](https://www.rfc-editor.org/info/rfc1918/)
- [CCNA 200-301 Official Topics — Cloud & Virtualization Fundamentals](https://learningnetwork.cisco.com/s/ccna-exam-topics)
