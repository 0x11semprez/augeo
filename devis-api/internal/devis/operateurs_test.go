package devis

import (
	"testing"
)

const testOperateursPath = "../../data/operateurs.xlsx"

func TestListerOperateurs(t *testing.T) {
	ops, err := ListerOperateurs(testOperateursPath)
	if err != nil {
		t.Fatalf("ListerOperateurs: %v", err)
	}
	if len(ops) == 0 {
		t.Fatal("expected at least one operator")
	}
	for _, op := range ops {
		if op.Nom == "" {
			t.Fatal("operator with empty name")
		}
	}
}

func TestListerOperateurs_BadPath(t *testing.T) {
	_, err := ListerOperateurs("/nonexistent/file.xlsx")
	if err == nil {
		t.Fatal("expected error for bad path")
	}
}

func TestChargerCommunesParCodePostal(t *testing.T) {
	communes, err := ChargerCommunesParCodePostal(testOperateursPath)
	if err != nil {
		t.Fatalf("ChargerCommunesParCodePostal: %v", err)
	}
	if len(communes) == 0 {
		t.Fatal("expected at least one postal code")
	}
	for cp, villes := range communes {
		if cp == "" {
			t.Fatal("empty postal code key")
		}
		if len(villes) == 0 {
			t.Fatalf("postal code %s has no communes", cp)
		}
	}
}

func TestChargerCommunesParCodePostal_BadPath(t *testing.T) {
	_, err := ChargerCommunesParCodePostal("/nonexistent/file.xlsx")
	if err == nil {
		t.Fatal("expected error for bad path")
	}
}

func TestEmailRegexp(t *testing.T) {
	tests := []struct {
		input string
		want  bool
	}{
		{"user@example.com", true},
		{"a@b.c", true},
		{"notanemail", false},
		{"@missing.com", false},
		{"", false},
	}
	for _, tc := range tests {
		got := emailRegexp.MatchString(tc.input)
		if got != tc.want {
			t.Errorf("emailRegexp(%q) = %v, want %v", tc.input, got, tc.want)
		}
	}
}

func TestPhoneRegexp(t *testing.T) {
	tests := []struct {
		input string
		want  bool
	}{
		{"01 23 45 67 89", true},
		{"0123456789", true},
		{"06.12.34.56.78", true},
		{"123456789", false},
		{"", false},
	}
	for _, tc := range tests {
		got := phoneRegexp.MatchString(tc.input)
		if got != tc.want {
			t.Errorf("phoneRegexp(%q) = %v, want %v", tc.input, got, tc.want)
		}
	}
}
