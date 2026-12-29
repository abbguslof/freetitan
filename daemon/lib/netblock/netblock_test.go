package netblock

import (
	"encoding/hex"
	"strings"
	"testing"
)

func TestSync(t *testing.T) {
	installed := map[string]int{}
	var calls []string
	run = func(tool string, args ...string) error {
		key := tool + " " + strings.Join(args[3:], " ")
		calls = append(calls, args[2])
		switch args[2] {
		case "-C":
			if installed[key] > 0 {
				return nil
			}
			return errFake
		case "-A":
			installed[key]++
		case "-D":
			installed[key]--
		}
		return nil
	}
	for _, old := range legacy { // every rule left by an earlier version
		for _, tool := range tools {
			installed[tool+" OUTPUT "+strings.Join(old, " ")] = 1
		}
	}
	if err := Sync(true); err != nil {
		t.Fatal(err)
	}
	if err := Sync(true); err != nil { // idempotent
		t.Fatal(err)
	}
	positive := 0
	for k, n := range installed {
		if n == 0 {
			continue
		}
		if n != 1 {
			t.Fatalf("%s installed %d times", k, n)
		}
		if strings.Contains(k, "|00|") {
			t.Fatalf("legacy rule left installed: %s", k)
		}
		positive++
	}
	if positive != len(rules)*len(tools) {
		t.Fatalf("installed %d rules, want %d", positive, len(rules)*len(tools))
	}
	if err := Sync(false); err != nil {
		t.Fatal(err)
	}
	for k, n := range installed {
		if n != 0 {
			t.Fatalf("%s left %d", k, n)
		}
	}
}

type fakeErr struct{}

func (fakeErr) Error() string { return "no such rule" }

var errFake = fakeErr{}

func TestNoWholeTitanOSSuffix(t *testing.T) {
	for _, d := range blockedDomains {
		if d == "titanos.tv" {
			t.Fatal("blocking titanos.tv breaks NetTV sign-on")
		}
	}
	found := false
	for _, r := range legacy {
		if strings.Contains(strings.Join(r, " "), "|07|titanos|02|tv|00|") {
			found = true
		}
	}
	if !found {
		t.Fatal("legacy whole-suffix rules are not cleaned up")
	}
}

// wireName encodes a host name as it appears in a DNS query.
func wireName(host string) string {
	var b strings.Builder
	for _, label := range strings.Split(host, ".") {
		b.WriteByte(byte(len(label)))
		b.WriteString(label)
	}
	b.WriteByte(0)
	return b.String()
}

// decodeHexString decodes the iptables --hex-string syntax, in which hex bytes
// sit between pipes and the rest is literal text.
func decodeHexString(t *testing.T, pattern string) string {
	t.Helper()
	var b strings.Builder
	for i, part := range strings.Split(pattern, "|") {
		if i%2 == 0 {
			b.WriteString(part)
			continue
		}
		raw, err := hex.DecodeString(strings.ReplaceAll(part, " ", ""))
		if err != nil {
			t.Fatalf("bad hex string %q: %v", pattern, err)
		}
		b.Write(raw)
	}
	return b.String()
}

func TestDNSRuleMatchesQueryNames(t *testing.T) {
	for _, tc := range []struct {
		domain, host string
		want         bool
	}{
		{"springserve.com", "springserve.com", true},
		{"springserve.com", "tiles.springserve.com", true},
		{"springserve.com", "tiles.springserve.com.home", true},
		{"corio.com", "corio.com.example", true}, // accepted trade-off
		{"springserve.com", "xspringserve.com", false},
		{"springserve.com", "springserve.community", false},
		{"events.prod.titanos.tv", "app.titanos.tv", false},
	} {
		pattern := decodeHexString(t, dnsSuffix(tc.domain))
		if got := strings.Contains(wireName(tc.host), pattern); got != tc.want {
			t.Errorf("rule for %s matches %s = %v, want %v", tc.domain, tc.host, got, tc.want)
		}
	}
}

func TestLegacyRemovesRootLabelRules(t *testing.T) {
	// Literal rules as 0.4 installed them.
	for _, want := range []string{
		"-p udp --dport 53 -m string --algo bm --icase --hex-string |0b|springserve|03|com|00| -m comment --comment freetitan-block-titanos -j REJECT",
		"-p tcp --dport 53 -m string --algo bm --icase --hex-string |0b|springserve|03|com|00| -m comment --comment freetitan-block-titanos -j REJECT --reject-with tcp-reset",
	} {
		found := false
		for _, r := range legacy {
			found = found || strings.Join(r, " ") == want
		}
		if !found {
			t.Errorf("no cleanup for the 0.4 rule: %s", want)
		}
	}
}
