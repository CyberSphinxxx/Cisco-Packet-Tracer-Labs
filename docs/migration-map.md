# Find a lab from an older course reference

Use the skill in your notes to pick a current lab. Older numbers are navigation clues. NetWaypoint exercises use independent topologies and instructions, so addresses, port numbers and device names can differ from your course.

| Reference in your notes | Skill to practice | Open the lab | Check your result |
|---|---|---|---|
| 2.3.7 or 2.5.5 | Move between IOS modes | [First switch configuration](../labs/network-fundamentals/ios-navigation-and-initial-config/README.md) | Reopen the switch and check its saved hostname. |
| 1.4.7 | Bring up a routed interface | [Router interfaces](../labs/ip-addressing/router-interface-configuration/README.md) | Check the address and both interface states. |
| 2.7.6 | Read directly connected routes | [Connected networks](../labs/ip-addressing/verify-connected-networks/README.md) | Match each connected prefix to its outgoing interface. |
| 11.1.10 | Limit learned addresses | [Port security](../labs/network-security/port-security/README.md) | Compare the learned address and violation counter before and after a device change. |

## When the numbering differs

If your worksheet asks you to configure access ports, begin with [VLAN membership](../labs/switching/vlan-segmentation-and-access-ports/README.md). If local pairs already communicate but two switches disagree about a VLAN, move to [trunk troubleshooting](../labs/switching/vlan-trunk-allowed-list-troubleshooting/README.md).

For a routing exercise, first decide whether the next hop is entered by hand or learned from a neighbor. Use [static routes](../labs/routing/dual-stack-static-routing/README.md) for the first case and [single-area OSPF](../labs/routing/single-area-ospfv2/README.md) for the second.

Use the [coverage matrix](coverage-matrix.md) to find a skill by outcome or the [lab index](lab-index.md) to find an activity by its stable PTL number.
