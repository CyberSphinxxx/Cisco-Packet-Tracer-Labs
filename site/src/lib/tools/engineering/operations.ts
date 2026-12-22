import { area, check, choice, numberedLines, num, type Row, type Suite } from './model';
import { capture } from './capture';

// UTC conversion is explicit. Reject calendar rollover and local timestamps without an offset.
function instant(value: string, index: number) {
  const match =
    /^(\d{4}-\d\d-\d\d)(T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d)(?:\.(\d{1,6}))?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.exec(
      value,
    );
  check(match, `Line ${index} needs an RFC 5424 timestamp with a zone and up to 6 fractional digits.`);
  const time = Date.parse(match[1] + match[2] + match[4]);
  check(
    Number.isFinite(time) && new Date(match[1] + 'T00:00:00Z').toISOString().startsWith(match[1]),
    `Check the calendar date and zone on line ${index}.`,
  );
  const fraction = (match[3] ?? '').padEnd(6, '0');
  return {
    us: BigInt(time) * 1000n + BigInt(fraction),
    iso: new Date(time).toISOString().replace('.000Z', '.' + fraction + 'Z'),
  };
}

const commands = [
  ['show ip interface brief', 'show interfaces terse', 'Address and link status'],
  ['show ip route', 'show route table inet.0', 'Default IPv4 routing table'],
  ['show ipv6 route', 'show route table inet6.0', 'Default IPv6 routing table'],
  ['show ip arp', 'show arp', 'IPv4 neighbors'],
  ['show interfaces', 'show interfaces extensive', 'Interface counters and state'],
  ['show ip ospf neighbor', 'show ospf neighbor', 'OSPFv2 neighbors'],
  ['show ip bgp summary', 'show bgp summary', 'BGP session overview'],
  ['show lldp neighbors', 'show lldp neighbors', 'LLDP neighbors'],
  ['show running-config', 'show configuration', 'Active configuration'],
  ['show version', 'show version', 'System software'],
  ['show logging', 'show log messages', 'System messages'],
  ['show ntp associations', 'show ntp associations', 'Time sources'],
  ['show mac address-table', 'show ethernet-switching table', 'Learned switch addresses'],
];

export const operations: Suite = {
  T62: capture,
  T72: {
    fields: [
      area(
        'logs',
        'Syslog records',
        '<165>1 2026-04-02T10:02:00Z edge ospf - - - Neighbor restored\n<131>1 2026-04-02T11:00:00+01:00 edge link - - - Uplink down\n<132>1 2026-04-02T10:00:04Z core ospf - - - Adjacency lost',
        'Use sanitized RFC 5424 records. Include timestamp with zone, host, app, process ID, message ID and structured data. Use - for missing fields other than time. The report omits messages.',
      ),
      num('severity', 'Highest severity number shown', 7, 0, 7),
      num('gap', 'Start a new group after (s)', 60, 0, 86400),
    ],
    alternate: { label: 'Show errors and worse', values: { severity: '3' } },
    run(v) {
      const events = numberedLines(v.logs, 500)
        .map(({ text, number }) => {
          const m =
            /^<(0|[1-9]\d{0,2})>1 (\S{1,32}) ([!-~]{1,255}) ([!-~]{1,48}) [!-~]{1,128} [!-~]{1,32} (?:-(?: |$)|\[)/.exec(
              text,
            );
          check(m && +m[1] <= 191, `Check the priority and RFC 5424 header on line ${number}.`);
          return {
            ...instant(m[2], number),
            host: m[3],
            app: m[4],
            facility: Math.floor(+m[1] / 8),
            severity: +m[1] % 8,
          };
        })
        .filter((e) => e.severity <= +v.severity)
        .sort((a, b) => Number(a.us - b.us));
      let group = 0;
      const rows = events.map((e, i) => {
        const gap = i ? Number(e.us - events[i - 1].us) / 1e6 : 0;
        if (!i || gap > +v.gap) group++;
        return [group, e.iso, gap, e.host, e.app, e.facility, e.severity];
      });
      return {
        stats: {
          Shown: rows.length,
          Groups: group,
          Span: (events.length ? Number(events.at(-1)!.us - events[0].us) / 1e6 : 0) + ' s',
        },
        explanation:
          'Lower severity numbers are more urgent. Time gaps use visible events in UTC. Clock drift can change their apparent order.',
        columns: ['Group', 'Time (UTC)', 'Gap (s)', 'Host', 'App', 'Facility', 'Severity'],
        rows,
      };
    },
  },
  T73: {
    fields: [
      area(
        'config',
        'Sanitized IOS configuration',
        'hostname Branch1\nip ssh version 2\nline vty 0 4\n transport input ssh\n!\nline vty 5 15\n transport input telnet ssh\n!\nlogging host 192.0.2.5\nntp server 192.0.2.6',
        'Use an indented lab excerpt without secrets or banners. Checks are local. Configuration lines are never included in the report.',
      ),
      choice('profile', 'Policy', 'Management and monitoring', 'Management only', 'Monitoring only'),
    ],
    alternate: { label: 'Review monitoring only', values: { profile: 'Monitoring only' } },
    run({ config, profile }) {
      const rows: Row[] = [];
      const all = config.split(/\r?\n/);
      check(
        all.length <= 2000 && !all.some((l) => /^\s*banner\b/i.test(l)),
        'Remove banner blocks and limit the excerpt to 2,000 lines.',
      );
      const normalize = (l: string) => l.trim().toLowerCase().replace(/\s+/g, ' ');
      const globals = all.filter((l) => /^\S/.test(l)).map(normalize);
      // A later negation or replacement overrides earlier text. Track named
      // destinations separately so removing one does not remove every host.
      const last = (directive: RegExp) => globals.filter((l) => directive.test(l)).at(-1) ?? '';
      const hasServer = (directive: 'logging host' | 'ntp server') => {
        const servers = new Set<string>();
        for (const line of globals) {
          const remove = /^(no|default) /.test(line);
          const statement = line.replace(/^(no|default) /, '');
          if (remove && statement === directive) servers.clear();
          if (!statement.startsWith(directive + ' ')) continue;
          const parts = statement.substring(directive.length + 1).split(' ');
          const address = parts[0] === 'vrf' ? parts[2] : parts[0];
          if (!address) continue;
          const key = parts[0] === 'vrf' ? parts[1] + ' ' + address : address;
          if (remove) servers.delete(key);
          else servers.add(key);
        }
        return servers.size > 0;
      };
      const review = (name: string, ok: boolean, note: string) =>
        rows.push([name, ok ? 'Present' : 'Review', note]);
      if (profile !== 'Monitoring only') {
        review(
          'Device identity',
          /^hostname \S+$/.test(last(/^(?:(?:no|default) )?hostname\b/)),
          'Explicit hostname',
        );
        review(
          'SSH version',
          last(/^(?:(?:no|default) )?ip ssh version\b/) === 'ip ssh version 2',
          'Explicit SSH v2 selection',
        );
        let count = 0;
        for (let i = 0; i < all.length; i++) {
          if (!/^\S/.test(all[i]) || !/^line vty\b/.test(normalize(all[i]))) continue;
          const range = /^line vty (\d+)(?: (\d+))?$/.exec(normalize(all[i]));
          check(range && (!range[2] || +range[1] <= +range[2]), `Invalid VTY range on line ${i + 1}.`);
          count++;
          let transport = '';
          for (let j = i + 1; j < all.length && !/^\S/.test(all[j]); j++) {
            const instruction = normalize(all[j]);
            if (/^(?:(?:no|default) )?transport input\b/.test(instruction)) transport = instruction;
          }
          review(
            'VTY block at line ' + (i + 1),
            transport === 'transport input ssh',
            'Only SSH as input transport',
          );
        }
        if (!count) review('VTY blocks', false, 'No explicit VTY ranges found');
      }
      if (profile !== 'Management only') {
        review(
          'Remote logging',
          hasServer('logging host') && !/^(no|default) /.test(last(/^(?:(?:no|default) )?logging on$/)),
          'Explicit logging host',
        );
        review(
          'Log timestamps',
          /^service timestamps log datetime(?: |$)/.test(
            last(/^(?:(?:no|default) )?service timestamps log\b/),
          ),
          'Date and time on log events',
        );
        review('Time source', hasServer('ntp server'), 'Explicit NTP server');
      }
      const count = rows.filter((r) => r[1] === 'Review').length;
      return {
        stats: { Checks: rows.length, 'Needs review': count },
        columns: ['Control', 'Evidence', 'Expected'],
        rows,
        explanation:
          'Checks explicit directives in a running configuration snapshot. Verify defaults, all line ranges, effective policy and service state separately.',
      };
    },
  },
  T75: {
    fields: [
      choice('direction', 'Translation', 'IOS to Junos', 'Junos to IOS'),
      area(
        'commands',
        'Operational commands',
        'show ip interface brief\nshow ip route\nshow ip ospf neighbor',
        'One complete show command per line. Enter ? to browse the supported commands. Omit device prompts and filters.',
      ),
    ],
    alternate: { label: 'Browse command pairs', values: { commands: '?' } },
    run({ commands: raw, direction }) {
      const src = direction === 'IOS to Junos' ? 0 : 1;
      const list =
        raw.trim() === '?'
          ? commands.map((c, i) => ({ text: c[src], number: i + 1 }))
          : numberedLines(raw, 64);
      let matched = 0;
      const rows = list.map(({ text: line, number }) => {
        const pair = commands.find((c) => c[src] === line.toLowerCase().replace(/\s+/g, ' '));
        if (!pair) return [`Line ${number}`, 'Unsupported', 'Use ? for supported syntax'];
        matched++;
        return [pair[src], pair[1 - src], pair[2]];
      });
      return {
        stats: { Matched: matched, Unsupported: rows.length - matched },
        rows,
        columns: src ? ['Junos', 'Cisco IOS', 'Intent'] : ['Cisco IOS', 'Junos', 'Intent'],
        explanation:
          'These are equivalent inspection tasks. Output columns, routing instances and permissions vary by platform. No commands are executed.',
      };
    },
  },
};
