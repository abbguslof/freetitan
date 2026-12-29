// Package netblock keeps the TV from calling known TitanOS, Philips and
// ad-bidding telemetry hosts.
//
// We do not block the whole titanos.tv suffix: libnettvp uses app.titanos.tv
// for NetTV sign-on, and blocking it makes Wi-Fi setup spin on "signing up"
// and leaves the TV on the DP_201 offline error. FreeTitan's Home hook is what
// hides the cloud home; telemetry, ACR, EPG/portal and ad-auction names from
// the public smart-TV blocklist in philips-titan-tools are still rejected by
// DNS query and TLS ClientHello name. The TV's own apps and streaming services
// use their own hosts and are unaffected.
package netblock

import (
	"fmt"
	"os/exec"
	"strings"
)

const tag = "freetitan-block-titanos"

// blockedDomains are suffixes: blocking "titanos.tv" blocks api.titanos.tv,
// events.prod.titanos.tv and eu.app.titanos.tv too.
var blockedDomains = []string{
	"events-prod01.eu.prod.titanos.tv",
	"events.prod.titanos.tv",
	"tpv-analytics.com",
	"vewd.com",
	"nettvservices.com",
	"corio.com",
	"springserve.com",
	"wurl.tv",
	"bidtheatre.com",
	"samba.tv",
	"mediatailor.us-east-1.amazonaws.com",
	"adnxs.com",
	"rollbar.com",
	"viralize.tv",
}

// rules are OUTPUT rules without the -A/-C/-D verb; each is installed for
// both iptables and ip6tables.
var rules = buildRules()

func buildRules() [][]string {
	out := make([][]string, 0, len(blockedDomains)*5)
	for _, domain := range blockedDomains {
		wire := dnsSuffix(domain)
		out = append(out, dnsRule("udp", wire), dnsRule("tcp", wire), tlsRule(domain))
	}
	return out
}

// dnsSuffix builds the wire-format tail of a domain, label by label. Matching
// it anywhere in a DNS packet catches the name and every subdomain.
//
// No trailing root label (|00|) is appended: a resolver that uses a search
// domain sends e.g. tiles.springserve.com.home, so the name continues with
// the suffix label instead of the root label. The trade-off is that a name
// with the blocked domain as a middle part (corio.com.example) also matches.
func dnsSuffix(domain string) string {
	var b strings.Builder
	for _, label := range strings.Split(domain, ".") {
		fmt.Fprintf(&b, "|%02x|%s", len(label), label)
	}
	return b.String()
}

// dnsSuffixRoot is the 0.4 wire format with the trailing root label. It is
// used only to remove rules that earlier versions installed.
func dnsSuffixRoot(domain string) string {
	return dnsSuffix(domain) + "|00|"
}

func dnsRule(proto, hex string) []string {
	r := []string{"-p", proto, "--dport", "53", "-m", "string", "--algo", "bm", "--icase",
		"--hex-string", hex, "-m", "comment", "--comment", tag, "-j", "REJECT"}
	if proto == "tcp" {
		r = append(r, "--reject-with", "tcp-reset")
	}
	return r
}

func tlsRule(domain string) []string {
	return []string{"-p", "tcp", "--dport", "443", "-m", "string", "--algo", "bm", "--icase",
		"--string", domain, "-m", "comment", "--comment", tag, "-j", "REJECT", "--reject-with", "tcp-reset"}
}

// legacy are rules from earlier versions. Sync removes them whether on or off
// so an upgrade does not leave old rules behind.
var legacy = [][]string{
	// The 0.4 whole-suffix titanos.tv rules; they broke NetTV sign-on.
	dnsRule("udp", dnsSuffixRoot("titanos.tv")),
	dnsRule("tcp", dnsSuffixRoot("titanos.tv")),
	tlsRule("titanos.tv"),
	// The 0.2/0.3 exact app.titanos.tv rules.
	dnsRule("udp", "|00 03|app|07|titanos|02|tv|00|"),
	dnsRule("udp", "|01 03|app|07|titanos|02|tv|00|"),
	dnsRule("tcp", "|00 03|app|07|titanos|02|tv|00|"),
	dnsRule("tcp", "|01 03|app|07|titanos|02|tv|00|"),
	{"-p", "tcp", "--dport", "443", "-m", "string", "--algo", "bm", "--icase",
		"--hex-string", "|00 00 0e|app.titanos.tv", "-m", "comment", "--comment", tag, "-j", "REJECT", "--reject-with", "tcp-reset"},
	// The still older substring app rule.
	{"-p", "udp", "--dport", "53", "-m", "string", "--algo", "bm", "--icase",
		"--hex-string", "|03|app|07|titanos|02|tv|00|", "-m", "comment", "--comment", tag, "-j", "REJECT"},
	{"-p", "tcp", "--dport", "53", "-m", "string", "--algo", "bm", "--icase",
		"--hex-string", "|03|app|07|titanos|02|tv|00|", "-m", "comment", "--comment", tag, "-j", "REJECT", "--reject-with", "tcp-reset"},
	{"-p", "tcp", "--dport", "443", "-m", "string", "--algo", "bm", "--icase",
		"--string", "app.titanos.tv", "-m", "comment", "--comment", tag, "-j", "REJECT", "--reject-with", "tcp-reset"},
}

// The 0.4 per-domain DNS rules were installed with the root label. Keep their
// exact form so an upgrade can remove them.
func init() {
	for _, domain := range blockedDomains {
		wire := dnsSuffixRoot(domain)
		legacy = append(legacy, dnsRule("udp", wire), dnsRule("tcp", wire))
	}
}

var tools = []string{"iptables", "ip6tables"}

// run is replaced in tests.
var run = func(tool string, args ...string) error {
	out, err := exec.Command(tool, args...).CombinedOutput()
	if err != nil {
		return fmt.Errorf("%s %s: %v: %s", tool, strings.Join(args, " "), err, strings.TrimSpace(string(out)))
	}
	return nil
}

// Sync adds the rules when on and removes every copy of them when off. It is
// idempotent, so it runs at every start and on every settings change.
func Sync(on bool) error {
	var errs []string
	for _, tool := range tools {
		for _, r := range legacy {
			errs = remove(tool, r, errs)
		}
		for _, r := range rules {
			if !on {
				errs = remove(tool, r, errs)
				continue
			}
			if run(tool, append([]string{"-w", "5", "-C", "OUTPUT"}, r...)...) == nil {
				continue
			}
			if err := run(tool, append([]string{"-w", "5", "-A", "OUTPUT"}, r...)...); err != nil {
				errs = append(errs, err.Error())
			}
		}
	}
	if len(errs) > 0 {
		return fmt.Errorf("netblock: %s", strings.Join(errs, "; "))
	}
	return nil
}

// remove deletes every copy of r.
func remove(tool string, r []string, errs []string) []string {
	check := append([]string{"-w", "5", "-C", "OUTPUT"}, r...)
	for i := 0; i < 10 && run(tool, check...) == nil; i++ {
		if err := run(tool, append([]string{"-w", "5", "-D", "OUTPUT"}, r...)...); err != nil {
			return append(errs, err.Error())
		}
	}
	return errs
}
