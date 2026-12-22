import { remoteLogin, remoteDevice, PasswordRequired } from '../../lib/sandbox/protocols/applications';
import { removeSession } from '../../lib/sandbox/protocols/sessions';
import { clientCommand, resolveTarget } from '../../lib/sandbox/protocols/services';
import { usesProtocols } from '../../lib/sandbox/protocols/shared';
import { traceRoute } from '../../lib/sandbox/ethernet';
import { labCommand } from '../../lib/sandbox/networks/parameters';
import { execute, prompt, suggestions, openConsole, type Session } from '../../lib/sandbox/cli';
import { type Project, type Device, getDevice, macOf, mark } from '../../lib/sandbox/model';
import type { Probe } from '../../lib/sandbox/ethernet';
import { el, field, problem } from './dom';
import type { Change } from './controls';

interface ConsoleState {
  pending?: { ip: string; user: string };
  remote?: { ip: string; prompt: string };
  history: string[];
  cursor: number;
  draft: string;
  session: Session;
  text: string;
}

export class Terminal {
  private states = new Map<number, ConsoleState>();
  private current = 0;
  private input = field('command');
  private log = el('log');
  constructor(
    private change: Change,
    private device: () => Device | undefined,
    private send: (source: number, target: string) => void,
    private locked: (device: Device) => boolean,
  ) {
    el('line').onsubmit = (e) => {
      e.preventDefault();
      this.run([this.input.value]);
    };
    el('help').onclick = () => this.run([this.input.value + '?']);
    this.input.onpaste = (e) => {
      const text = e.clipboardData?.getData('text/plain') ?? '';
      if (!/[\n\r]/.test(text)) return;
      e.preventDefault();
      if (text.length > 32000 || text.split(/\r?\n/).length > 400) {
        problem(new Error('Paste up to 400 commands at once.'));
        return;
      }
      this.run(text.split(/\r?\n/));
    };
    this.input.oninput = () => {
      const state = this.states.get(this.current);
      if (state && this.input.type !== 'password') state.draft = this.input.value;
    };
    this.input.onkeydown = (e) => {
      const state = this.states.get(this.current);
      if (!state) return;
      const d = this.device();
      if (!d) return;
      if (this.input.type === 'password') return;
      if (e.key === '?' && d.type !== 'pc' && !/^banner /i.test(this.input.value)) {
        e.preventDefault();
        const partial = this.input.value;
        this.run([partial + '?']);
        state.draft = this.input.value = partial;
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        state.cursor = Math.max(0, Math.min(state.history.length, state.cursor + (e.key === 'ArrowUp' ? -1 : 1)));
        this.input.value = state.history[state.cursor] ?? '';
      } else if (e.key === 'Tab' && !e.shiftKey && this.input.value && d.type !== 'pc') {
        const matches = suggestions(state.session, this.input.value, d.type === 'router');
        if (matches.length === 1 && this.input.value !== matches[0] + ' ') {
          e.preventDefault();
          this.input.value = matches[0] + ' ';
          state.draft = this.input.value;
          this.change((p) => mark(p, 'completion'));
        }
      } else if (e.key === 'Escape') this.input.value = '';
      state.draft = this.input.value;
    };
  }

  reset() {
    this.states.clear();
  }
  private state(d: Device) {
    let state = this.states.get(d.id);
    if (!state) {
      const welcome =
        d.type === 'pc'
          ? 'PC terminal · ipconfig, ping <address>, tracert <address>, arp -a, arp -d, wifi scan, netstat, ssh -l <user> <host>'
          : 'Simulated ' +
            d.type +
            ' CLI · Type ? for help or paste commands.\nStart with enable, then configure terminal.';
      const opening = d.type === 'pc' ? null : openConsole(d);
      state = {
        history: [],
        cursor: 0,
        draft: '',
        session: opening?.session ?? { mode: 'user' },
        text: opening?.output || welcome,
      };
      this.states.set(d.id, state);
    }
    return state;
  }

  display() {
    const d = this.device();
    const locked = d && this.locked(d);
    const state = d && this.state(d);
    const secret = !!state?.pending || state?.session.mode === 'login' || state?.session.mode === 'secret';
    this.input.disabled = !d || !!locked;
    if (this.input.type === 'password' && !secret) this.input.value = '';
    this.input.type = secret ? 'password' : 'text';
    this.input.autocomplete = secret ? 'new-password' : 'off';
    el<HTMLButtonElement>('enter').disabled = this.input.disabled;
    el<HTMLButtonElement>('help').disabled = this.input.disabled || secret;
    this.current = d?.id ?? 0;
    if (locked) {
      el('prompt').textContent = 'Console offline';
      this.log.textContent = 'Connect the PC RS-232 port to the switch console, then open the serial terminal.';
      this.input.value = '';
      return;
    }
    const prefix =
      !d || !state
        ? ''
        : d.type === 'pc'
          ? state.pending
            ? 'Password:'
            : (state.remote?.prompt ?? 'C:\\>')
          : prompt(d, state.session);
    el('prompt').textContent = prefix;
    if (this.input.value !== (state?.draft ?? '')) this.input.value = state?.draft ?? '';
    this.log.textContent = state?.text ?? 'Select or add a device to open its terminal.';
    this.log.scrollTop = this.log.scrollHeight;
  }

  recordPing(d: Device, target: string, probe: Probe) {
    const state = this.state(d);
    const { sent, replies, reason } = probe;
    const statistics =
      'Ping statistics for ' +
      target +
      ':\n    Packets: Sent = ' +
      sent +
      ', Received = ' +
      replies +
      ', Lost = ' +
      (sent - replies) +
      ' (' +
      Math.round(((sent - replies) * 100) / sent) +
      '% loss)';
    state.text = (
      state.text +
      '\n' +
      statistics +
      '\nPing ' +
      target +
      ' · ' +
      replies +
      '/' +
      sent +
      ' replies · ' +
      reason
    ).slice(-50000);
    this.display();
  }

  private run(lines: string[]) {
    const d = this.device();
    if (!d || this.locked(d)) return;
    const state = this.state(d);
    state.draft = '';
    let target = '';
    this.change((net: Project) => {
      const node = getDevice(net, d.id);
      for (const line of lines) {
        const cmd = line.trim();
        const challenge = !!state.pending || state.session.mode === 'login' || state.session.mode === 'secret';
        const sensitive = challenge || /(?:password|secret|isakmp\s+key|snmp-server\s+community)\s+/i.test(cmd);
        if (
          !challenge &&
          (cmd.startsWith('!') || (!cmd && !['copy', 'closed', 'reload', 'modulus'].includes(state.session.mode)))
        )
          continue;
        if (cmd && !sensitive) {
          state.history = [...state.history, cmd].slice(-80);
          state.cursor = state.history.length;
        }
        const prefix =
          node.type !== 'pc'
            ? prompt(node, state.session)
            : state.pending
              ? 'Password:'
              : (state.remote?.prompt ?? 'C:\\>');
        state.text += '\n' + prefix + ' ' + (challenge ? '' : sensitive ? '[training value hidden]' : cmd);
        try {
          let output = '';
          if (node.type !== 'pc') {
            const result = execute(net, node, state.session, challenge ? line : cmd);
            state.session = result.session;
            output = result.output;
          } else if (state.pending) {
            const { ip, user } = state.pending;
            state.pending = undefined;
            try {
              const peer = remoteLogin(net, node, ip, user, line);
              const account = peer.running.control?.accounts?.find((a) => a.user === user.toLowerCase());
              state.session = { mode: account?.privilege === 15 ? 'exec' : 'user' };
              state.remote = { ip, prompt: prompt(peer, state.session) };
              output = 'SSH channel open · ' + peer.running.name;
            } catch (error) {
              if (error instanceof PasswordRequired) {
                state.pending = { ip, user };
                output = '% Login invalid';
              } else throw error;
            }
          } else if (state.remote) {
            if (/^(exit|logout)$/i.test(cmd) && ['user', 'exec'].includes(state.session.mode)) {
              removeSession(net, 'SSH', node.id);
              state.remote = undefined;
              state.session = { mode: 'user' };
              output = 'SSH session closed.';
            } else {
              const peer = remoteDevice(net, node, state.remote.ip);
              const result = execute(net, peer, state.session, challenge ? line : cmd);
              state.session = result.session;
              state.remote.prompt = prompt(peer, state.session);
              output = result.output;
            }
          } else if ((net.exercise || !net.lesson) && /^ssh /i.test(cmd)) {
            const login = /^ssh (?:-l ([\w.-]+) |([\w.-]+)@)(\S+)$/i.exec(cmd);
            if (!login) throw new Error('Use ssh -l <training identity> <address>.');
            const ip = resolveTarget(net, node, login[3]);
            const user = login[1] ?? login[2];
            try {
              const peer = remoteLogin(net, node, ip, user);
              state.session = { mode: 'user' };
              state.remote = { ip, prompt: prompt(peer, state.session) };
              output = 'SSH channel open · ' + peer.running.name;
            } catch (error) {
              if (!(error instanceof PasswordRequired)) throw error;
              state.pending = { ip, user };
            }
          } else if (net.exercise && /^(?:show lab|lab set .+|lab test)$/i.test(cmd)) {
            output = labCommand(net, cmd) ?? 'Use show lab to list protocol settings.';
          } else if (
            (net.exercise || !net.lesson) &&
            /^(?:ipconfig \/(?:renew|release)6?|ipconfig \/(?:displaydns|flushdns)|nslookup|https?|mail|pop3|tcp|udp|netstat|wifi|register|answer|call|hangup|iot|tftp|ftp|show (?:files|logs|mail))\b/i.test(
              cmd,
            )
          ) {
            output =
              clientCommand(net, node, cmd) ??
              'Use ipconfig /renew, nslookup <name>, http <host>, mail <address> <message>, pop3, tcp or udp <host> <port>.';
          } else if (/^ipconfig(?: \/all)?$/i.test(cmd)) {
            const a = node.address;
            mark(net, 'inspect-ip');
            output = `IPv4 address    ${a.ip || 'Unassigned'}\nSubnet mask     ${a.mask}\nDefault gateway ${a.gateway || '0.0.0.0 (unset)'}\nMAC address     ${macOf(node.id)}`;
            if (a.v6)
              output +=
                '\nIPv6 address    ' + a.v6 + '/' + (a.prefix6 ?? 64) + '\nIPv6 gateway    ' + (a.gateway6 ?? 'unset');
          } else if (/^arp -a$/i.test(cmd)) {
            mark(net, net.arp.some((e) => e.device === d.id) ? 'read-arp' : 'empty-arp');
            output =
              net.arp
                .filter((e) => e.device === d.id)
                .map((e) => e.ip + '  ' + macOf(e.source, e.sourcePort) + '  dynamic')
                .join('\n') || 'No ARP entries.';
          } else if (/^arp -d$/i.test(cmd)) {
            if (net.arp.some((e) => e.device === d.id)) mark(net, 'clear-arp');
            net.arp = net.arp.filter((e) => e.device !== d.id);
            output = 'ARP cache cleared.';
          } else if (/^tracert \S+$/i.test(cmd)) {
            const host = cmd.split(/\s+/)[1];
            const path = traceRoute(net, node.id, usesProtocols(net) ? resolveTarget(net, node, host) : host);
            output = path.map((ip, i) => `${i + 1}   ${ip}`).join('\n');
            mark(net, 'traced');
          } else if (/^ping \S+$/i.test(cmd)) {
            target = usesProtocols(net) ? resolveTarget(net, node, cmd.slice(5)) : cmd.slice(5);
            break;
          } else output = 'Supported commands: ipconfig, ping <address>, tracert <address>, arp -a, arp -d';
          if (output) state.text += '\n' + output;
        } catch (error) {
          if (state.remote && error instanceof Error && error.message.startsWith('SSH session closed')) {
            state.remote = undefined;
            state.session = { mode: 'user' };
          }
          state.text +=
            '\n% ' +
            (error instanceof Error && error.name !== 'ZodError'
              ? error.message
              : 'Use a short name starting with a letter.');
          if (lines.length > 1) state.text += ' Paste stopped.';
          break;
        }
      }
      state.text = state.text.slice(-50000);
    });
    if (target) {
      try {
        this.send(d.id, target);
      } catch (error) {
        problem(error);
      }
    }
    this.input.focus({ preventScroll: true });
  }
}
