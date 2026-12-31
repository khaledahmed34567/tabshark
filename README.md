<p align="center">
  <img src="poster.png" alt="TabShark" width="100%">
</p>

# TabShark

**Every packet, every field, every byte behind it, read in the browser. Nothing is uploaded.**

<p align="center"><a href="https://tabshark.cv"><b>tabshark.cv</b></a></p>

<p align="center">
  <a href="https://tabshark.cv"><b>tabshark.cv</b></a> ·
  <a href="https://tabshark.cv/pricing">Plans</a> ·
  <a href="https://apis.tabshark.cv/docs">API docs</a> ·
  <a href="https://github.com/khaledahmed34567/TabShark-Desktop">Desktop app</a>
</p>

TabShark opens a packet capture in your browser and shows you what is actually on the wire: every packet, every protocol layer, every field, and the bytes behind each field. Open a `.pcap` or `.pcapng`, click a packet, and read it.

It runs entirely on the page. There is no upload, no server call and no external API in the analysis path, so a capture from a client network never leaves the machine it was opened on.

> **Proprietary. Not open source.** This source is published so it can be read, not used. See [LICENSE](LICENSE): all rights reserved, no reuse, and any permission has to come from the author in writing.

![TabShark showing the packet list, protocol tree and hex panes](docs/screenshot.png)

---

## Contents

- [What it is](#what-it-is)
- [Quickstart](#quickstart)
- [How it works](#how-it-works)
- [What it does](#what-it-does)
- [A session, start to finish](#a-session-start-to-finish)
- [Filter reference](#filter-reference)
- [Field reference](#field-reference)
- [Limits and known issues](#limits-and-known-issues)
- [Project layout](#project-layout)
- [Development](#development)
- [Contributing](#contributing)
- [Licence](#licence)

---

## What it is

- **A dissector in a tab.** Point it at a capture file and it decodes each packet down to the field, with the byte range behind every field.
- **Nothing to install and nothing to trust.** The file is read in the page. No upload, no account needed for the core tool.
- **A teaching tool as much as a checker.** Findings explain what is wrong in plain words, in English or Arabic, and the AI explain step is off until you turn it on.

It reads capture files. It does not put an interface into capture mode.

## Quickstart

**Try it without installing anything.** Open [tabshark.cv](https://tabshark.cv), press **Load Sample Capture**, and you have a real capture on screen in one click.

**Run it from this repository.** The root of the repo is the standalone app: three files, no build, no dependencies.

```bash
git clone https://github.com/khaledahmed34567/tabshark.git
cd tabshark
open index.html          # macOS
# xdg-open index.html    # Linux
# start index.html       # Windows
```

Opening the file directly works. If your browser is strict about local files, serve the folder instead:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

**Then:** drag a capture onto the page, or press **Open capture**, click a packet, expand a layer, click a field. Its bytes light up in the hex pane, and clicking a byte jumps back to its field.

**Prefer a window?** [TabShark-Desktop](https://github.com/khaledahmed34567/TabShark-Desktop) is the same dissector in an Electron shell, with a native Open dialog and file association.

## Try it for a week

<p align="center">
  <a href="https://api-v1.tabshark.cv/invite/d686c06ed6de66b3f0629405?lang=en"><img src="ticket.svg" alt="7 days of Plus, on us" width="100%"></a>
</p>

The invite above opens TabShark Plus for seven days: free, once, and it ends by itself. It covers 10 captures a day up to 10 MB each and 3 Layth answers a day. Use the address of your account, or the one you will sign up with.

## How it works

<p align="center">
  <img src="architecture.svg" alt="TabShark architecture: capture file, reader, decoder, packet model, views, all inside the browser tab" width="100%">
</p>

Five stages, all in the tab:

1. **Capture file.** A `.pcap` (microsecond or nanosecond timestamps, big or little endian) or a `.pcapng` file, from the file picker or a drop.
2. **Reader.** Walks the file's blocks and records and hands back one raw frame at a time, with its timestamp and its captured length.
3. **Decoder.** Walks the layers of that frame: link, network, transport, application. Each layer records where it starts and how long it is, which is what makes the field-to-byte link possible.
4. **Packet model.** One object per packet holding the layers, the fields, the offsets, the flags and the flow it belongs to. Everything above the reader works from this model, not from the file.
5. **Views.** The packet list, the protocol tree and the hex pane are three renderings of the same model, which is why a click in any of them lands in the other two.

The filters, findings, maps and reports all read the same packet model, so a filter field and a tree field are the same field. Outside the tab there is only what you ask for: an encrypted share link, an optional AI explanation of one finding, or an account.

## What it does

<p align="center">
  <img src="how-it-fits.svg" alt="How TabShark fits together: open, decode, see, work" width="100%">
</p>

| Area | What you get |
| --- | --- |
| **Read** | `.pcap` with microsecond or nanosecond timestamps, big or little endian; `.pcapng`; drag and drop or a file picker; a sample capture built into the app |
| **Decode** | Ethernet, ARP, IPv4, IPv6, TCP, UDP, ICMP, DNS, mDNS, HTTP and TLS handshakes including the server name |
| **Packet list** | Number, time, source, destination, protocol, length, info |
| **Protocol tree** | Every layer and field of the selected packet, with TCP flags, sequence numbers and window size |
| **Hex and ASCII** | The raw bytes, linked both ways: click a field to see its bytes, click a byte to find its field |
| **Filtering** | A display filter with autocomplete, quick chips, and a Find box that searches packet text and payload |
| **Findings** | Resets, retransmissions, DNS error replies, ICMP unreachable, malformed packets and wrong checksums, each with a severity, a plain explanation and a recommendation |
| **Threat hunt** | A set of checks over the decoded packets, each explained in plain words. A finding is a lead, not a verdict |
| **Conversation ladder** | A TCP conversation drawn as a sequence diagram, one arrow per packet, red for retransmission or reset, click to jump to the packet |
| **Top talkers** | The busiest addresses ranked by bytes or packets, split into sent and received, click a bar to filter to it |
| **Network map** | Who talks to whom, drawn from the packets: circle size is traffic, line weight is bytes between two hosts |
| **Capture story** | The whole capture in a few sentences, in English or Arabic, built from the same numbers the Insights window uses |
| **Toolbox** | Small tools that read the decoded packets, plus calculators that need no capture |
| **Saved captures** | Captures kept on the device, listed so they can be reopened. Switching language keeps the open capture, the filter and the selected packet |
| **Compare** | Two captures side by side |
| **Report** | A PDF report drawn on the device with the app's own fonts, in English or Arabic |
| **Sharing** | A security report of exposed credentials with the password masked, and a share link encrypted with AES-256-GCM where the key lives in the link fragment and never reaches a server |
| **Language** | English and Arabic, including right-to-left layout |

Every one of those runs on the device. The AI explanation is the exception, and it is off by default: when you turn it on, one finding at a time is sent to the TabShark Worker after you have seen the exact text, and that text carries no addresses, no names and no packets.

## A session, start to finish

1. **Load it.** Press **Load Sample Capture**, or drop your own file on the page. The packet list fills and the status line reports how many packets were read.
2. **Narrow it.** Type `tcp.flags.syn && !tcp.flags.ack` to see connection attempts only, or press the **Errors** chip for resets, retransmissions, malformed packets and DNS or ICMP errors.
3. **Read one packet.** Click it. The protocol tree shows each layer; expand TCP and the flags, sequence numbers and window size are there as fields.
4. **Check the bytes.** Click `tcp.flags` and the hex pane highlights the byte that holds it. Click any byte and the tree scrolls to the field that owns it.
5. **Ask what is wrong.** Open the findings list. Each entry says what it saw, why it matters and what to do, and jumps to the packet.
6. **Hand it on.** Export the PDF report, or create an encrypted share link that only the person holding the link can open.

## Filter reference

A filter is a field, an operator and a value, joined with `&&`, `||`, `!` and parentheses. A bare protocol name is a filter on its own, and a bare word searches the list text.

**Protocols:** `tcp`, `udp`, `dns`, `http`, `tls`, `icmp`, `arp`, `error`.

**Operators:** `==`, `!=`, `>`, `<`, `>=`, `<=`, `contains`.

**Logic:** `&&`, `||`, `!`, with parentheses. `and`, `or` and `not` work too.

| Filter | Shows |
| --- | --- |
| `tcp` | Every TCP packet |
| `error` | Resets, retransmissions, malformed packets, DNS and ICMP errors |
| `ip.addr == 192.168.1.10` | Packets to or from that address |
| `tcp.port == 80` | Packets on port 80 |
| `port == 443` | Packets on port 443, TCP or UDP |
| `tcp.flags.syn && !tcp.flags.ack` | Connection attempts |
| `tcp.analysis.retransmission` | Retransmitted segments |
| `frame.len > 200` | Packets longer than 200 bytes |
| `dns.qry.name contains "example"` | DNS queries by name |
| `http.request.method == "GET"` | HTTP requests by method |
| `http.response.code >= 400` | HTTP errors |
| `tls.handshake.extensions_server_name contains "bank"` | TLS handshakes by server name |
| `(tcp \|\| udp) && !dns` | Grouping and negation |
| `example.com` | Any bare word searches the packet list text |

## Field reference

These are the field names the filter box autocompletes, and the same names the protocol tree shows.

**Frame**

| Field | Meaning |
| --- | --- |
| `frame.number` | Packet number in the capture |
| `frame.len` | Length on the wire |
| `frame.cap_len` | Bytes actually captured |
| `frame.time_relative` | Seconds since the first packet |
| `frame.marked` | Whether the packet is marked |

**Ethernet**

| Field | Meaning |
| --- | --- |
| `eth.src`, `eth.dst` | Source and destination MAC address |
| `eth.addr` | Either of them |

**IPv4 and IPv6**

| Field | Meaning |
| --- | --- |
| `ip.src`, `ip.dst`, `ip.addr` | IPv4 addresses |
| `ip.ttl` | IPv4 time to live |
| `ipv6.src`, `ipv6.dst`, `ipv6.addr` | IPv6 addresses |

**TCP and UDP**

| Field | Meaning |
| --- | --- |
| `tcp.srcport`, `tcp.dstport`, `tcp.port` | TCP ports |
| `udp.srcport`, `udp.dstport`, `udp.port` | UDP ports |
| `port`, `srcport`, `dstport` | Ports on either transport |
| `tcp.len` | TCP payload length |
| `tcp.seq`, `tcp.ack` | Sequence and acknowledgement numbers |
| `tcp.window_size` | Advertised window |
| `tcp.flags.fin`, `.syn`, `.rst`, `.psh`, `.ack`, `.urg` | One flag each, true or false |
| `tcp.analysis.retransmission` | A segment seen again |

**DNS, HTTP and TLS**

| Field | Meaning |
| --- | --- |
| `dns.qry.name` | The name being asked for |
| `http.request.method` | `GET`, `POST`, `PUT`, `DELETE`, `HEAD` |
| `http.host` | The Host header |
| `http.response.code` | The status code |
| `tls.handshake.extensions_server_name` | The server name in the handshake |

## Limits and known issues

These are known and deliberate, not surprises:

- **No TCP stream reassembly.** A message or record split across segments is shown per segment.
- **TLS is summarised.** Versions, the server name and the cipher suites are decoded. Encrypted application data is not decrypted, and cannot be.
- **HTTP/2 and QUIC** are not decoded as such: they appear as plain TCP or UDP.
- **Files, not interfaces.** TabShark reads captures. It does not capture traffic itself; use `tcpdump`, `dumpcap` or Wireshark to record and TabShark to read.
- **Large captures are parsed in the main thread.** A very large file takes a moment and holds memory for the duration, so a browser tab is the practical ceiling rather than a file size limit.
- **Findings are leads.** The credential and threat checks look at what is visible in the capture; a clean result means nothing was found in this capture, not that the network is clean.
- **Server-backed features need the network.** Share links, accounts and the AI explanation talk to the TabShark Workers. The dissector itself does not.

## Project layout

| Path | What is in it |
| --- | --- |
| `index.html` | The standalone app: layout, no build step |
| `app.js` | Capture reader, packet decoder, flow analysis, sample generator, filter, packet list, protocol tree, hex viewer |
| `styles.css` | Styling for the standalone app |
| `web/` | The production site behind tabshark.cv |
| `web/index.html` | The site's landing page |
| `web/app/` | The app, split into modules: the dissector, the findings, the hunt, the maps, the reports, the sharing, the accounts, the language files |
| `web/app/pack*.js` | One file per analysis check, each self-contained |
| `docs/` | The banner and the screenshot used by this README |
| `how-it-fits.svg`, `architecture.svg` | The two diagrams in this README |
| `tests/` | Parser and analysis tests |

The root app is the readable single-file version of the dissector. `web/app/` is the same engine split apart and extended with the account, sharing and report features that the site offers. Both read the same file formats and answer the same filter fields.

## Development

No build step and no bundler: the browser runs the files as they are.

```bash
# unit and parser tests (node:test, with jsdom for the DOM parts)
npm install jsdom
node --test tests/*.test.js

# point the tests at another copy of the app
WEBAPP=/path/to/web/app node --test tests/*.test.js
```

The `.chrome.js` files drive a real browser instead of a simulated DOM, and they fail loudly when the browser is missing rather than skipping:

```bash
node tests/sni-extension-length.chrome.js
CHROME=/path/to/chrome WEBAPP=/path/to/web/app node tests/sni-extension-length.chrome.js
```

A parser bug deserves a test that fails without the fix. The tests in this repo are written that way: each one builds the capture that exposes the bug, pins the wrong behaviour, and then checks the fix.

## Contributing

- **Found a capture that breaks it?** Open an issue with the smallest capture that shows the problem, what you expected and what you got. A capture is worth a thousand words, and a packet number is worth ten.
- **Sending a fix?** Keep it to one behaviour. Parser changes need the test that fails without them, and a change to a check needs the capture it fires on.
- **Style.** Plain JavaScript in the existing shape: no framework, no build, no dependency added without a reason. One analysis check per file.
- **Not in scope.** Decrypting traffic, live capture, and anything that sends a capture off the device.

## Licence

**TabShark is proprietary software. It is not open source.**

The source is published so it can be read, not used. The [LICENSE](LICENSE) in this repository is the whole of the terms, and in short: all rights reserved, no copying, no modification, no redistribution or sublicensing, no selling, no commercial use, no derivative works, no removing notices, and no use of the name or the marks. Any other use needs Khaled's prior written permission.

Copyright (c) 2026 Khaled Ahmed Abd El Razek. All rights reserved.

## Author

Khaled Ahmed, cybersecurity and software developer.

[Portfolio](https://khaled3hmed.me) · [LinkedIn](https://www.linkedin.com/in/khaled-ahmed-abdelrazek)
