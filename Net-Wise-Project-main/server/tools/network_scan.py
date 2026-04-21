"""
NETWORK SCAN TOOL — The Code That Scans Your Home Network
==========================================================
This file does the actual scan: it finds devices on your Wi‑Fi,
checks which ports are open, and builds a report with recommendations.
It only scans your local network — no internet traffic or personal data.
"""
import ipaddress
import json
import os
import platform
import socket
import subprocess
import sys
from dataclasses import dataclass, asdict
from datetime import datetime
from typing import Dict, List, Optional, Tuple

# ----------------------------
# Settings — how many hosts to scan, which ports to check, timeouts
# ----------------------------
COMMON_PORTS = [22, 23, 53, 80, 135, 139, 443, 445, 3389]  # common service ports
PING_TIMEOUT_MS = 500
PORT_TIMEOUT_SEC = 0.35
MAX_HOSTS_TO_SCAN = 256  # safety cap for /24 networks
REPORT_DIR = "reports"


# ----------------------------
# Data structures — how we store info about each device and the full report
# ----------------------------
@dataclass
class Device:
    ip: str
    hostname: Optional[str]
    mac: Optional[str]
    open_ports: List[int]
    risk_level: str
    notes: List[str]


@dataclass
class ScanReport:
    timestamp: str
    local_ip: str
    network: str
    devices_found: int
    unknown_or_unresolved: int
    overall_risk: str
    devices: List[Device]
    recommendations: List[str]


# ----------------------------
# Helper functions — used when running the scan
# ----------------------------
def require_consent() -> None:
    print("\nNetWise Home Network Security Scanner")
    print("This tool scans ONLY your local network to list connected devices and check a small set of common ports.")
    print("It does NOT capture internet traffic, passwords, messages, or personal files.")
    print("\nType YES to confirm you have permission to scan this network (your own network): ", end="")
    answer = input().strip().upper()
    if answer != "YES":
        print("Consent not given. Exiting safely.")
        sys.exit(0)


def get_local_ip() -> str:
    """
    Find this computer's IP address on the local network.

    Original approach: create a UDP socket and "connect" to 8.8.8.8 to let the OS
    choose an outbound interface, then read the socket's local address.

    Some environments block outbound internet access and raise:
    `PermissionError: [Errno 1] Operation not permitted`.

    Fallback approach: parse `ifconfig` output and pick the first non-loopback
    private IPv4 address we can find.
    """
    # 1) Try the fast UDP-discovery method first.
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
            if ip and not ip.startswith("127."):
                return ip
        finally:
            s.close()
    except Exception:
        # We'll try a local-only discovery method next.
        pass

    # 2) Try hostname-based lookup (may still return a non-loopback IPv4 even
    # when interface enumeration commands are blocked).
    try:
        resolved = socket.gethostbyname(socket.gethostname())
        if resolved and resolved.count(".") == 3 and not resolved.startswith("127."):
            return resolved
    except Exception:
        pass

    # 3) Fallback: parse ifconfig without needing any network access.
    try:
        out = subprocess.check_output(["ifconfig"], text=True, errors="ignore")
    except Exception as e:
        raise RuntimeError("Could not determine local IP address") from e

    candidates: List[str] = []
    for line in out.splitlines():
        line = line.strip()
        # macOS example line: `inet 192.168.1.25 netmask ...`
        if line.startswith("inet "):
            parts = line.split()
            if len(parts) >= 2:
                ip = parts[1].split("%")[0]
                if ip.startswith("127."):
                    continue
                candidates.append(ip)

    # Prefer RFC1918 private ranges.
    private: List[str] = []
    for ip in candidates:
        if ip.startswith("10."):
            private.append(ip)
        elif ip.startswith("192.168."):
            private.append(ip)
        elif ip.startswith("172."):
            # 172.16.0.0 - 172.31.255.255
            try:
                second_octet = int(ip.split(".")[1])
                if 16 <= second_octet <= 31:
                    private.append(ip)
            except Exception:
                continue

    if private:
        return private[0]
    if candidates:
        return candidates[0]

    raise RuntimeError("Could not determine local IP address from network interfaces")


def get_network_cidr(local_ip: str) -> str:
    """Guess the network range (e.g. 192.168.1.0/24) from this computer's IP."""
    parts = local_ip.split(".")
    if len(parts) != 4:
        raise ValueError("Unexpected local IP format")
    return f"{parts[0]}.{parts[1]}.{parts[2]}.0/24"


def ping_host(ip: str) -> bool:
    """Check if a device at this IP is online (responds to ping)."""
    system = platform.system().lower()
    if system == "windows":
        cmd = ["ping", "-n", "1", "-w", str(PING_TIMEOUT_MS), ip]
    else:
        # Linux/macOS
        cmd = ["ping", "-c", "1", "-W", "1", ip]
    result = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return result.returncode == 0


def resolve_hostname(ip: str) -> Optional[str]:
    try:
        name, _, _ = socket.gethostbyaddr(ip)
        return name
    except Exception:
        return None


def arp_table() -> Dict[str, str]:
    """
    Parse ARP table to map IP -> MAC where available.
    Works on Windows/macOS/Linux using `arp -a`.
    Note: ARP table is most populated after ping sweep.
    """
    try:
        out = subprocess.check_output(["arp", "-a"], text=True, errors="ignore")
    except Exception:
        return {}

    mapping: Dict[str, str] = {}
    for line in out.splitlines():
        # Windows example:  192.168.1.1           00-11-22-33-44-55     dynamic
        # Linux example:    ? (192.168.1.1) at 00:11:22:33:44:55 [ether] on wlan0
        line = line.strip()
        if not line:
            continue

        # Try Windows style
        tokens = line.split()
        for token in tokens:
            if is_ipv4(token):
                ip = token
                mac = extract_mac_from_line(line)
                if mac:
                    mapping[ip] = mac
                break
        # Try Linux/mac style "(IP)"
        if "(" in line and ")" in line:
            ip_candidate = line.split("(")[1].split(")")[0]
            if is_ipv4(ip_candidate):
                mac = extract_mac_from_line(line)
                if mac:
                    mapping[ip_candidate] = mac
    return mapping


def is_ipv4(s: str) -> bool:
    try:
        ipaddress.IPv4Address(s)
        return True
    except Exception:
        return False


def extract_mac_from_line(line: str) -> Optional[str]:
    # Accepts xx-xx-xx-xx-xx-xx or xx:xx:xx:xx:xx:xx
    line = line.lower()
    # quick scan for mac-like tokens
    for part in line.replace("(", " ").replace(")", " ").replace(",", " ").split():
        if len(part) == 17 and all(c in "0123456789abcdef:-" for c in part):
            if part.count(":") == 5 or part.count("-") == 5:
                return part
    return None


def scan_ports(ip: str, ports: List[int]) -> List[int]:
    open_ports: List[int] = []
    for p in ports:
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
                sock.settimeout(PORT_TIMEOUT_SEC)
                res = sock.connect_ex((ip, p))
                if res == 0:
                    open_ports.append(p)
        except Exception:
            continue
    return open_ports


def classify_device(hostname: Optional[str], mac: Optional[str], open_ports: List[int]) -> Tuple[str, List[str]]:
    """
    Simple, user-friendly risk rules:
    - If no hostname and no MAC -> "Medium" (unknown device)
    - If risky ports open -> at least "Medium"
    - If multiple risky ports -> "High"
    """
    notes: List[str] = []
    risk = "Low"

    if not hostname and not mac:
        risk = "Medium"
        notes.append("Device details could not be identified (possible unknown device).")

    # Ports that are more sensitive on a home network
    sensitive = {23, 135, 139, 445, 3389}  # telnet, windows services, SMB, RDP
    sensitive_open = [p for p in open_ports if p in sensitive]

    if sensitive_open:
        risk = "Medium"
        notes.append(f"Sensitive service ports open: {', '.join(map(str, sensitive_open))}.")

    if len(sensitive_open) >= 2:
        risk = "High"
        notes.append("Multiple sensitive ports open; this increases exposure inside the network.")

    return risk, notes


def overall_risk(devices: List[Device]) -> str:
    if any(d.risk_level == "High" for d in devices):
        return "High"
    if any(d.risk_level == "Medium" for d in devices):
        return "Medium"
    return "Low"


def build_recommendations(devices: List[Device]) -> List[str]:
    recs: List[str] = []
    if any(d.risk_level in ("Medium", "High") for d in devices):
        recs.append("Log into your router and review the list of connected devices. Remove or block any device you do not recognise.")
        recs.append("Change your Wi-Fi password (use a strong, unique password) and ensure WPA2/WPA3 is enabled.")
        recs.append("Disable WPS on your router if it is turned on.")
        recs.append("Update router firmware and ensure automatic updates are enabled where possible.")
    if any(3389 in d.open_ports for d in devices):
        recs.append("If Remote Desktop (3389) is open on any device, disable it unless you specifically need it on your home network.")
    if any(p in d.open_ports for d in devices for p in (445, 139)):
        recs.append("If Windows file sharing ports (139/445) are open, restrict sharing and ensure devices are patched and protected.")
    if not recs:
        recs.append("No major risks detected. Continue updating devices and using strong Wi-Fi security settings.")
    return recs


# ----------------------------
# Reporting — save results to JSON or HTML files (used when run from command line)
# ----------------------------
def ensure_report_dir() -> str:
    os.makedirs(REPORT_DIR, exist_ok=True)
    return REPORT_DIR


def save_json_report(report: ScanReport) -> str:
    ensure_report_dir()
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    path = os.path.join(REPORT_DIR, f"netwise_scan_{ts}.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(asdict(report), f, indent=2)
    return path


def save_html_report(report: ScanReport) -> str:
    ensure_report_dir()
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    path = os.path.join(REPORT_DIR, f"netwise_scan_{ts}.html")

    def esc(s: str) -> str:
        return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))

    rows = []
    for d in report.devices:
        rows.append(
            "<tr>"
            f"<td>{esc(d.ip)}</td>"
            f"<td>{esc(d.hostname or 'Unknown')}</td>"
            f"<td>{esc(d.mac or 'Unknown')}</td>"
            f"<td>{esc(', '.join(map(str, d.open_ports)) if d.open_ports else 'None')}</td>"
            f"<td>{esc(d.risk_level)}</td>"
            f"<td>{esc(' '.join(d.notes) if d.notes else '')}</td>"
            "</tr>"
        )

    html = f"""<!doctype html>
<html>
<head>
<meta charset="utf-8"/>
<title>NetWise Home Network Scan Report</title>
<style>
body {{ font-family: Arial, sans-serif; margin: 24px; }}
h1 {{ margin-bottom: 0; }}
.small {{ color: #555; margin-top: 6px; }}
table {{ border-collapse: collapse; width: 100%; margin-top: 16px; }}
th, td {{ border: 1px solid #ccc; padding: 8px; text-align: left; vertical-align: top; }}
th {{ background: #f5f5f5; }}
.badge {{ display: inline-block; padding: 2px 8px; border-radius: 10px; border: 1px solid #999; }}
</style>
</head>
<body>
<h1>NetWise – Home Network Scan Report</h1>
<div class="small">Timestamp: {esc(report.timestamp)} | Local IP: {esc(report.local_ip)} | Network: {esc(report.network)}</div>

<h2>Summary</h2>
<p>Devices found: <b>{report.devices_found}</b><br/>
Unresolved/unknown devices: <b>{report.unknown_or_unresolved}</b><br/>
Overall risk level: <span class="badge"><b>{esc(report.overall_risk)}</b></span></p>

<h2>Devices</h2>
<table>
<thead>
<tr><th>IP</th><th>Hostname</th><th>MAC</th><th>Open Ports (limited)</th><th>Risk</th><th>Notes</th></tr>
</thead>
<tbody>
{''.join(rows)}
</tbody>
</table>

<h2>Recommendations</h2>
<ul>
{''.join(f"<li>{esc(r)}</li>" for r in report.recommendations)}
</ul>

<p class="small"><b>Privacy note:</b> This scan checks local devices only. It does not capture browsing traffic or personal content.</p>
</body>
</html>
"""
    with open(path, "w", encoding="utf-8") as f:
        f.write(html)
    return path


# ----------------------------
# Main scan flow — the function that runs the full scan
# ----------------------------
def run_scan(skip_consent: bool = False) -> ScanReport:
    """
    Run the full network scan. When called from the website, skip_consent=True
    because the user already clicked "Yes" in the popup.
    """
    if not skip_consent:
        require_consent()

    local_ip = get_local_ip()
    network_cidr = get_network_cidr(local_ip)
    net = ipaddress.IPv4Network(network_cidr, strict=False)

    # Safety cap (avoid huge scans)
    hosts = list(net.hosts())
    if len(hosts) > MAX_HOSTS_TO_SCAN:
        hosts = hosts[:MAX_HOSTS_TO_SCAN]

    print(f"\nScanning local network: {network_cidr} (up to {len(hosts)} hosts)")
    alive: List[str] = []

    # Ping sweep
    for host in hosts:
        ip = str(host)
        if ip == local_ip:
            continue
        if ping_host(ip):
            alive.append(ip)

    # Pull ARP table after pings
    mac_map = arp_table()

    devices: List[Device] = []
    unknown_count = 0

    print(f"Devices responding: {len(alive)}")
    for ip in alive:
        hostname = resolve_hostname(ip)
        mac = mac_map.get(ip)

        # Limited port scan
        open_ports = scan_ports(ip, COMMON_PORTS)

        risk, notes = classify_device(hostname, mac, open_ports)
        if (not hostname) and (not mac):
            unknown_count += 1

        devices.append(Device(
            ip=ip,
            hostname=hostname,
            mac=mac,
            open_ports=open_ports,
            risk_level=risk,
            notes=notes
        ))

    ov = overall_risk(devices)
    recs = build_recommendations(devices)

    report = ScanReport(
        timestamp=datetime.now().isoformat(timespec="seconds"),
        local_ip=local_ip,
        network=network_cidr,
        devices_found=len(devices),
        unknown_or_unresolved=unknown_count,
        overall_risk=ov,
        devices=devices,
        recommendations=recs
    )
    return report


def main():
    report = run_scan()

    # Save reports
    json_path = save_json_report(report)
    html_path = save_html_report(report)

    # Display simple summary
    print("\n--- NetWise Scan Summary ---")
    print(f"Devices found: {report.devices_found}")
    print(f"Unknown/unresolved devices: {report.unknown_or_unresolved}")
    print(f"Overall risk: {report.overall_risk}")
    print("\nRecommendations:")
    for r in report.recommendations:
        print(f"- {r}")

    print("\nReports saved:")
    print(f"- JSON: {json_path}")
    print(f"- HTML: {html_path}")
    print("\nDone.")


if __name__ == "__main__":
    main()