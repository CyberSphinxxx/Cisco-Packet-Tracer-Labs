# Cisco IOS CLI Mastery

Build effortless command-line fluency across Cisco Catalyst switches and ISR routers—from EXEC mode hierarchy, keyboard navigation shortcuts, `show` pipe filtering, and NVRAM/TFTP backups to encrypted SSH access and rapid config recovery (`~14–18 hours` total).

- **Who This Serves:** Students and junior admins moving away from GUI configuration dialogs toward real production CLI workflows.

---

## Stage 1: Command Modes, Syntax Shortcuts & Verification Foundations

Internalize the IOS privilege hierarchy and save time using `?`, `Tab`, `Ctrl+A`/`Ctrl+E`, and `do` from sub-modes.

1. **[Cisco IOS Cheatsheet](../docs/cisco-ios-cheatsheet.md)**
   *Reference:* Master `>`, `#`, `(config)#`, `(config-if)#`, `(config-line)#`, pipe modifiers (`| include`, `| section`), and keyboard shortcuts.
2. **[PTL-0008: Cisco IOS Navigation and Initial Device Configuration](../labs/network-fundamentals/ios-navigation-and-initial-config/README.md)**
   *Lab:* Hostnames, `banner motd`, `service password-encryption`, `enable secret`, console/VTY timeouts (`exec-timeout`), and `write memory`.
3. **[PTL-0002: Configuring Cisco Router Interfaces](../labs/ip-addressing/router-interface-configuration/README.md)**
   *Lab:* Standard interface descriptions, IPv4/IPv6 addressing, `no shutdown`, and `show ip interface brief`.
4. **[PTL-0024: CDP Neighbor Discovery and Topology Audit](../labs/network-fundamentals/cdp-neighbor-discovery-and-topology-audit/README.md)**
   *Lab:* Map an unfamiliar rack quickly using `show cdp neighbors detail` and `show running-config interface`.

*Stage 1 Checkpoint:* Navigate from console login straight into `Gi0/0`, verify IP/mask/description, and save to NVRAM without consulting the cheatsheet.

---

## Stage 2: Remote Management, Monitoring & Configuration Recovery

Administer network gear remotely over encrypted SSHv2, centralize event logs, and recover wiped configurations safely.

5. **[PTL-0003: Securing Switch Management with SSH](../labs/network-security/secure-switch-ssh/README.md)**
   *Lab:* Configure domain name, RSA keys, local credentials, `ip ssh version 2`, and `transport input ssh`.
6. **[SNMP, Syslog, and NTP Guide](../docs/network-management-snmp-syslog-ntp.md)**
   *Concept:* Clock stratum hierarchies, millisecond timestamps, and Syslog severity filtering (`0–7`).
7. **[PTL-0023: NTP and Syslog Network Monitoring](../labs/network-services/ntp-and-syslog-network-monitoring/README.md)**
   *Lab:* Sync device clocks with NTP and stream live IOS events to a central Syslog collector.
8. **[PTL-0025: TFTP Configuration Backup and Restore](../labs/network-services/tftp-configuration-backup-and-restore/README.md)**
   *Lab:* Back up `running-config` to TFTP (`UDP 69`), simulate an accidental wipe/change, and restore cleanly.
9. **[PTL-0053: Secure Management Network Design](../labs/network-security/secure-management-network-design/README.md)**
   *Lab:* Isolate out-of-band management SVIs and lock VTY lines with `access-class` ACL filtering.
