# Network Automation Fundamentals: JSON, YAML, REST APIs, and Ansible

Modern enterprise networks outgrow manual router-by-router CLI typing. On **CCNA 200-301 (Domain 6.0 in v1.1 / Domains 2 & 5 in v2.0)**, engineers must read **JSON** and **YAML** payloads, understand **Controller-based SDN (Control vs. Data Plane, Underlay vs. Overlay)**, map **HTTP CRUD verbs to REST APIs**, and compare configuration management tools like **Ansible** and **Terraform**.

> [!NOTE]
> Cisco Packet Tracer supports a basic local Python scripting environment for simulated device scripting, **but does not replace live Cisco Catalyst Center (DNA Center), RESTCONF endpoints, or production Ansible inventories**. Practice real REST/Ansible automation safely against dev-sandboxes (Cisco DevNet / CML / containerlab) while mastering data formats and syntax locally here.

---

## 1. Traditional Device-by-Device CLI vs. Controller-Based SDN

- **Control Plane:** Brain of the device (routing tables, OSPF SPF math, STP elections, ACL rule compilation).
- **Data Plane:** High-speed hardware packet forwarding using CEF/MAC tables populated by the Control Plane.
- **Management Plane:** SSH, SNMP, Syslog, and API endpoints used by operators to monitor and push policies.
- **SDN / Controller Architecture (e.g., Cisco Catalyst Center / SD-Access):** Centralizes policy intent and topology views in a controller connected **southbound** (NETCONF, RESTCONF, OpenFlow, CLI/SNMP) to switches/routers and exposing clean **northbound REST APIs** (`JSON`) to automation scripts, ITSM ticketing portals, or AI operations tools.
- **Underlay vs. Overlay:** The **Underlay** is the physical IP/OSPF routing fabric connecting switches/APs; the **Overlay** is the virtualized tunnel mesh (**VXLAN** data plane + **LISP** control plane in SD-Access) layered on top for micro-segmentation independent of physical rack cabling.

---

## 2. Structured Data Formats: JSON vs. YAML

Automation APIs and playbooks exchange structured variables—primarily **Strings**, **Numbers**, **Booleans**, **Arrays (`[]` / `-`)**, and **Key-Value Objects (`{}`)** rather than unstructured CLI text scraping:

### JSON (JavaScript Object Notation, RFC 8259)
Strict machine-interchange syntax returned by almost all REST APIs (`Content-Type: application/json`):
```json
{
  "device": "Branch-SW1",
  "vlans": [
    { "id": 10, "name": "Staff", "active": true },
    { "id": 20, "name": "Guest", "active": true }
  ]
}
```
*(No trailing commas, double quotes mandatory on all keys and strings, no comments.)*

### YAML (YAML Ain't Markup Language)
Human-friendly indentation-driven format (`spaces` only—**never tabs!**) used in **Ansible playbooks** and OpenAPI specs:
```yaml
---
device: Branch-SW1
vlans:
  - id: 10
    name: Staff
    active: true
  - id: 20
    name: Guest
    active: true
```

---

## 3. REST APIs and HTTP CRUD Operations

**Representational State Transfer (REST)** APIs operate over standard HTTPS using stateless requests, **URI endpoints** (`https://controller.example/dna/intent/api/v1/network-device`), query filters (`?role=ACCESS`), and HTTP status codes (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `500 Server Error`):

| CRUD Operation | HTTP Verb | Purpose | Idempotent? |
|---|---|---|---|
| **Create** | `POST` | Submit a new object (login token or new policy resource) | No (repeated POSTs may duplicate) |
| **Read** | `GET` | Retrieve interface, inventory, or telemetry JSON | **Yes** |
| **Update (Full Replace)** | `PUT` | Replace an entire resource state cleanly | **Yes** |
| **Update (Partial)** | `PATCH` | Modify only specified attributes (e.g., interface description) | Depends (typically yes) |
| **Delete** | `DELETE` | Remove a configured object or token | **Yes** |

---

## 4. Configuration Management: Ansible vs. Terraform

| Attribute | **Ansible** | **Terraform** |
|---|---|---|
| **Agent Required on Router?** | **No (Agentless)** — runs over SSH or NETCONF (`cisco.ios`) | **No (Agentless)** — calls provider APIs directly |
| **Language / Config Format** | **YAML** Playbooks + Jinja2 templates | **HCL** (HashiCorp Configuration Language) |
| **Primary Strength** | Network device config automation (`ios_vlans`, `ios_ospfv2`), procedural + declarative resource modules | Declarative infrastructure state tracking (`terraform state` file) across cloud VPCs, firewalls, and APIs |
| **Idempotency** | Well-written resource modules check target state first and only push deltas when drift exists (`changed=false` if already compliant) | Compares desired HCL graph vs. tracked state file to compute minimal create/modify/destroy plans |

---

## 5. Knowledge Check

### Question 1
What does **idempotency** mean when executing an Ansible `cisco.ios.ios_vlans` playbook against a campus switch three times in a row?
- A) Every run creates duplicate VLANs until the switch crashes
- B) Applying the playbook repeatedly yields the exact same desired switch state without re-applying changes once compliant
- C) Ansible forces an automatic router reload after every task
- D) It converts JSON syntax into Cisco IOS-XE binary firmware

**Answer:** B  
**Explanation:** An idempotent automation task inspects the current state and produces the exact same end configuration whether run once or many times, avoiding unintended duplicate or destructive edits.

### Question 2
Which **HTTP method** corresponds to **Read** in CRUD and should never alter server configuration state?
- A) `POST`
- B) `GET`
- C) `DELETE`
- D) `PUT`

**Answer:** B  
**Explanation:** `GET` retrieves resource representations safely without mutating state.

### Question 3
Which data serialization mistake instantly renders a **JSON** API payload invalid?
- A) Indenting nested objects by 2 spaces
- B) Adding a **trailing comma** after the final key-value pair or using single quotes (`'key'`)
- C) Storing boolean values `true` / `false`
- D) Nesting an array of objects inside a parent key

**Answer:** B  
**Explanation:** RFC 8259 JSON forbids comments, single-quoted keys/strings, and trailing commas after the last array or object element.

### Question 4
In a controller-based SDN deployment, which term describes the API boundary connecting external scripts, dashboards, or ticketing workflows **into the SDN controller**?
- A) Southbound interface
- B) Northbound interface
- C) East-West loopback
- D) Data-plane cross-connect

**Answer:** B  
**Explanation:** Northbound APIs (typically HTTPS REST/JSON) let applications consume the controller, whereas Southbound protocols (NETCONF, RESTCONF, OpenFlow, CLI/SNMP) push configs down to network switches and routers.

### Question 5
Why is **Ansible** widely adopted for automating Cisco IOS/IOS-XE switches and routers without modifying firmware?
- A) It relies purely on agentless connections (such as SSH and NETCONF) from a Linux/WSL control node without needing an agent installed on IOS switches
- B) It runs native Python directly on Catalyst 2960 ROMmon
- C) It replaces OSPF and BGP with YAML hello packets
- D) It disables encryption to speed up provisioning

**Answer:** A  
**Explanation:** Ansible's agentless push architecture connects from a control workstation over standard SSH/NETCONF APIs supported by Cisco devices.

---

## 6. References
- [RFC 8259 — The JavaScript Object Notation (JSON) Data Interchange Format](https://www.rfc-editor.org/info/rfc8259/)
- [RFC 8040 — RESTCONF Protocol](https://www.rfc-editor.org/info/rfc8040/)
- [Ansible Network Automation Documentation (`cisco.ios`)](https://docs.ansible.com/ansible/latest/network/index.html)
