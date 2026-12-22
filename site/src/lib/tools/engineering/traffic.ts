import { check, choice, num, type Row, type Suite } from './model';

export const traffic: Suite = {
  T59: {
    fields: [
      choice('scheduler', 'Scheduler', 'Strict priority', 'Weighted round robin'),
      num('voice', 'Voice arrivals per tick', 4, 0, 100),
      num('data', 'Data arrivals per tick', 8, 0, 100),
      num('rate', 'Packets served per tick', 10, 1, 100),
      num('limit', 'Buffer per class (packets)', 12, 1, 1000),
      {
        ...num('weight', 'Voice turns per data turn', 2, 1, 10),
        active: (v) => v.scheduler === 'Weighted round robin',
      },
      num('ticks', 'Ticks', 8, 1, 60),
    ],
    alternate: {
      label: 'Try weighted service under load',
      values: { scheduler: 'Weighted round robin', voice: '10' },
    },
    run(v) {
      let voice = 0,
        data = 0,
        turn = 0,
        drops = 0,
        sentV = 0,
        sentD = 0;
      const rows: Row[] = [],
        values: number[] = [];
      for (let t = 1; t <= +v.ticks; t++) {
        voice += +v.voice;
        data += +v.data;
        const overflow = Math.max(0, voice - +v.limit) + Math.max(0, data - +v.limit);
        drops += overflow;
        voice = Math.min(voice, +v.limit);
        data = Math.min(data, +v.limit);
        let a = 0,
          b = 0;
        for (let n = 0; n < +v.rate && voice + data; n++) {
          const preferVoice = v.scheduler === 'Strict priority' || turn < +v.weight;
          if (voice && (preferVoice || !data)) {
            voice--;
            a++;
          } else {
            data--;
            b++;
          }
          turn = (turn + 1) % (+v.weight + 1);
        }
        sentV += a;
        sentD += b;
        rows.push([t, a, b, voice, data, overflow]);
        values.push(voice + data);
      }
      return {
        stats: { 'Voice sent': sentV, 'Data sent': sentD, Dropped: drops, 'Still queued': voice + data },
        explanation:
          'Equal-size packets arrive together before each service interval. Full queues drop new arrivals. Either class can use otherwise idle service slots.',
        columns: ['Tick', 'Voice sent', 'Data sent', 'Voice left', 'Data left', 'Drops'],
        rows,
        chart: { label: 'Packets waiting after each tick', values },
        steps: rows.map(
          (r) => `Tick ${r[0]} served ${r[1]} voice and ${r[2]} data packets. ${r[5]} dropped.`,
        ),
      };
    },
  },
  T60: {
    fields: [
      num('size', 'Transfer (bytes)', 10000, 1, 10000000),
      num('mss', 'MSS (bytes)', 1000, 1, 65000),
      num('window', 'Receive window (bytes)', 4000, 0, 10000000),
      num('cwnd', 'Congestion window (segments)', 6, 1, 10000),
      num('ack', 'Segments acknowledged per round', 2, 1, 10000),
    ],
    alternate: { label: 'Close the receive window', values: { window: '0' } },
    run(v) {
      const cap = Math.min(+v.window, +v.cwnd * +v.mss);
      let una = 1,
        next = 1;
      const rows: Row[] = [],
        steps: string[] = [],
        values: number[] = [];
      const pending: number[] = [];
      while (una <= +v.size && rows.length < 64) {
        const edge = Math.min(una + cap, +v.size + 1);
        const start = next;
        while (next < edge) {
          next = Math.min(next + +v.mss, edge);
          pending.push(next);
        }
        const before = una;
        una = pending.splice(0, +v.ack).at(-1) ?? una;
        values.push(next - before);
        rows.push([
          rows.length + 1,
          before,
          next > start ? `${start}–${next - 1}` : cap ? 'Awaiting ACKs' : 'Paused',
          next,
          una,
          next - una,
        ]);
        steps.push(
          `Start at SND.UNA ${before}. ${next - before} bytes in flight before ACK ${una}. ${next - una} remain outstanding.`,
        );
        if (!cap) break;
      }
      return {
        stats: {
          'Send limit': cap + ' B',
          Acknowledged: una - 1 + ' B',
          Status: !cap ? 'Zero window' : una > +v.size ? 'Complete' : 'First 64 rounds',
        },
        explanation: cap
          ? 'Byte 1 starts the stream. Each cumulative ACK names the next byte expected. Both windows stay fixed. Partial segments are allowed at the window edge.'
          : 'No new bytes can be sent. The receiver must open its window before this transfer can proceed. Persist probes are excluded.',
        columns: ['Round', 'Base', 'New bytes', 'Next', 'ACK', 'In flight after ACK'],
        rows,
        steps,
        chart: { label: 'Bytes in flight before ACK', values },
      };
    },
  },
  T61: {
    fields: [
      num('initial', 'Initial cwnd (MSS)', 2, 1, 1000),
      num('threshold', 'Initial ssthresh (MSS)', 8, 2, 10000),
      num('rounds', 'Round trips', 12, 2, 60),
      choice('loss', 'Loss indication', 'Triple duplicate ACK', 'Timeout', 'No loss'),
      { ...num('event', 'Loss round', 6, 1, 60), active: (v) => v.loss !== 'No loss' },
    ],
    alternate: { label: 'Trigger a timeout', values: { loss: 'Timeout' } },
    run(v) {
      let cwnd = +v.initial,
        threshold = +v.threshold;
      check(v.loss === 'No loss' || +v.event <= +v.rounds, 'Choose a loss round within the simulation.');
      const values: number[] = [],
        rows: Row[] = [],
        steps: string[] = [];
      for (let t = 1; t <= +v.rounds; t++) {
        const start = cwnd;
        let phase = 'Congestion avoidance';
        if (t === +v.event && v.loss !== 'No loss') {
          const timeout = v.loss === 'Timeout';
          check(
            timeout || cwnd >= 4,
            'Triple duplicate ACKs need at least four segments in flight. Move the loss later or use timeout.',
          );
          threshold = Math.max(2, Math.floor(cwnd / 2));
          cwnd = timeout ? 1 : threshold;
          phase = timeout ? 'Timeout' : 'Fast recovery → full ACK';
        } else if (cwnd < threshold) {
          phase = 'Slow start';
          cwnd = Math.min(threshold, 2 * cwnd);
        } else cwnd++;
        rows.push([t, phase, start, cwnd, threshold]);
        steps.push(`RTT ${t} · ${phase}. Window ${start} → ${cwnd} MSS. Threshold ${threshold} MSS.`);
        values.push(cwnd);
      }
      return {
        stats: {
          'Final cwnd': cwnd + ' MSS',
          'Peak end window': Math.max(...values) + ' MSS',
          ssthresh: threshold + ' MSS',
        },
        explanation:
          'Whole-MSS Reno model with a full flight and one ACK per segment. Slow start stops at the threshold. At or above it, the window grows by one MSS per round. Loss halves the flight, rounded down with a two-MSS floor for ssthresh. Fast recovery includes the full ACK.',
        columns: ['RTT', 'Phase', 'Start', 'End', 'ssthresh'],
        rows,
        steps,
        chart: { label: 'Congestion window after each RTT (MSS)', values },
      };
    },
  },
  T70: {
    fields: [
      num('vni', 'VXLAN network identifier', 5000, 0, 16777215),
      num('inner', 'Inner IP packet (bytes)', 1500, 46, 65000),
      choice('outer', 'Outer IP', 'IPv4', 'IPv6'),
      choice('tag', 'Inner Ethernet', 'Untagged', '802.1Q'),
      num('mtu', 'Underlay IP MTU (bytes)', 1500, 68, 65535),
    ],
    alternate: { label: 'Try IPv6 with jumbo frames', values: { outer: 'IPv6', mtu: '9000' } },
    run(v) {
      const ip = v.outer === 'IPv4' ? 20 : 40,
        eth = v.tag === 'Untagged' ? 14 : 18;
      check(ip !== 40 || +v.mtu >= 1280, 'IPv6 requires a link MTU of at least 1,280 bytes.');
      const overhead = ip + 8 + 8 + eth,
        total = +v.inner + overhead;
      const hex = (+v.vni).toString(16).padStart(6, '0').match(/../g)!.join(' ').toUpperCase();
      const rows: Row[] = [
        ['Outer Ethernet', 14, 'Outside IP MTU'],
        [v.outer, ip, 'VTEP to VTEP'],
        ['UDP', 8, 'Destination 4789'],
        ['VXLAN', 8, `08 00 00 00 ${hex} 00`],
        ['Inner Ethernet', eth, v.tag],
        ['Inner IP', +v.inner, 'Tenant packet'],
      ];
      return {
        stats: {
          'Outer IP size': total + ' B',
          'MTU margin': +v.mtu - total + ' B',
          'Max inner IP': +v.mtu - overhead < 46 ? 'No modeled packet fits' : +v.mtu - overhead + ' B',
          'VNI bytes': hex,
        },
        explanation: `${total > +v.mtu ? 'Exceeds the underlay MTU.' : 'Fits the underlay MTU.'} The outer Ethernet header sits outside the IP budget. No FCS, IP options or extension headers are counted.${eth === 18 ? ' Retaining an inner VLAN tag requires explicit VTEP support.' : ''}`,
        columns: ['Layer', 'Bytes', 'Field'],
        rows,
        layers: rows.map((r) => [String(r[0]), r[1] + ' B']),
      };
    },
  },
};
