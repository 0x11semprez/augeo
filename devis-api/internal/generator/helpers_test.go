package generator

import (
	"strings"
	"testing"
)

func TestLabelValue(t *testing.T) {
	tests := []struct {
		label, value, want string
	}{
		{"Nom", "Dupont", "Nom : Dupont"},
		{"Nom", "", "Nom"},
		{"", "value", " : value"},
	}
	for _, tc := range tests {
		got := labelValue(tc.label, tc.value)
		if got != tc.want {
			t.Errorf("labelValue(%q, %q) = %q, want %q", tc.label, tc.value, got, tc.want)
		}
	}
}

func TestWithUnit(t *testing.T) {
	tests := []struct {
		value, unit, want string
	}{
		{"180", "CM", "180 CM"},
		{"", "CM", ""},
	}
	for _, tc := range tests {
		got := withUnit(tc.value, tc.unit)
		if got != tc.want {
			t.Errorf("withUnit(%q, %q) = %q, want %q", tc.value, tc.unit, got, tc.want)
		}
	}
}

func TestOrTiret(t *testing.T) {
	tests := []struct {
		input, want string
	}{
		{"something", "something"},
		{"", "….."},
	}
	for _, tc := range tests {
		got := orTiret(tc.input)
		if got != tc.want {
			t.Errorf("orTiret(%q) = %q, want %q", tc.input, got, tc.want)
		}
	}
}

func TestPrestationLabel(t *testing.T) {
	tests := []struct {
		input, want string
	}{
		{"Frais d'admission code 704NTR", "Frais d'admission"},
		{"Simple label", "Simple label"},
		{"Multiple words code 756NTR", "Multiple words"},
	}
	for _, tc := range tests {
		got := prestationLabel(tc.input)
		if got != tc.want {
			t.Errorf("prestationLabel(%q) = %q, want %q", tc.input, got, tc.want)
		}
	}
}

func TestHeaderRowHeight(t *testing.T) {
	h := headerRowHeight("short", 50)
	if h < 30 {
		t.Fatalf("expected min 30, got %.1f", h)
	}

	hLong := headerRowHeight("a very long value that should wrap over multiple lines when the chars per line is small", 10)
	if hLong <= h {
		t.Fatalf("expected long text height > short text height: %.1f vs %.1f", hLong, h)
	}

	hEmpty := headerRowHeight("", 10)
	if hEmpty < 30 {
		t.Fatalf("expected min 30 for empty, got %.1f", hEmpty)
	}
}

func TestListerPrestationsDisponibles(t *testing.T) {
	lignes, err := ListerPrestationsDisponibles(testTemplatePath)
	if err != nil {
		t.Fatalf("ListerPrestationsDisponibles: %v", err)
	}
	if len(lignes) == 0 {
		t.Fatal("expected at least one prestation")
	}
	for _, l := range lignes {
		if l.Code == "" {
			t.Fatal("prestation with empty code")
		}
		if l.Row == 0 {
			t.Fatal("prestation with row 0")
		}
	}
}

func TestListerPrestationsDisponibles_BadPath(t *testing.T) {
	_, err := ListerPrestationsDisponibles("/nonexistent/template.xlsx")
	if err == nil {
		t.Fatal("expected error for bad path")
	}
}

func TestGenerateXLSX_WithMentions(t *testing.T) {
	for _, tc := range []struct {
		name    string
		cheque  bool
		grand   bool
		nuit    bool
	}{
		{"no mentions", false, false, false},
		{"cheque only", true, false, false},
		{"all mentions", true, true, true},
		{"nuit only", false, false, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			d := baseTestDevis()
			d.PaiementChequeDepart = tc.cheque
			d.TresGrand = tc.grand
			d.ArriveeNuit = tc.nuit
			_ = generate(t, d)
		})
	}
}

func TestGenerateXLSX_WithPrestations(t *testing.T) {
	lignes, err := ListerPrestationsDisponibles(testTemplatePath)
	if err != nil {
		t.Fatalf("ListerPrestationsDisponibles: %v", err)
	}
	if len(lignes) == 0 {
		t.Skip("no prestations in template")
	}

	d := baseTestDevis()
	for _, l := range lignes {
		d.Prestations[l.Code] = 2
	}
	f := generate(t, d)

	total, err := f.GetCellValue(SheetName, "G26")
	if err != nil {
		t.Fatalf("GetCellValue G26: %v", err)
	}
	if total == "" || total == "0" {
		t.Fatal("expected non-zero total")
	}
}

func TestGenerateXLSX_UnknownPrestationCode(t *testing.T) {
	d := baseTestDevis()
	d.Prestations["UNKNOWN_CODE"] = 1
	out := t.TempDir() + "/bad.xlsx"
	err := GenerateXLSX(d, testTemplatePath, out)
	if err == nil {
		t.Fatal("expected error for unknown prestation code")
	}
}

func TestGenerateXLSX_AllFieldsFilled(t *testing.T) {
	d := baseTestDevis()
	d.NomNaissance = "Martin"
	d.TailleDefunt = "175"
	d.Epaulement = "45"
	d.CoudeACoude = "52"
	d.Epaisseur = "25"
	d.Initiales = "JD"
	d.PaiementChequeDepart = true
	d.TresGrand = true
	d.ArriveeNuit = true

	lignes, _ := ListerPrestationsDisponibles(testTemplatePath)
	if len(lignes) > 0 {
		d.Prestations[lignes[0].Code] = 1
	}

	f := generate(t, d)

	nom, _ := f.GetCellValue(SheetName, "A6")
	if nom == "" {
		t.Fatal("A6 (Nom) should not be empty")
	}
}

func TestGenerateXLSX_EmptyOptionalFields(t *testing.T) {
	d := baseTestDevis()
	d.TailleDefunt = ""
	d.Epaulement = ""
	d.CoudeACoude = ""
	d.Epaisseur = ""
	d.NomNaissance = ""
	d.Initiales = ""

	lignes, _ := ListerPrestationsDisponibles(testTemplatePath)
	if len(lignes) > 0 {
		d.Prestations[lignes[0].Code] = 1
	}

	_ = generate(t, d)
}

func TestGenerateXLSX_SecondaryFieldsAdapt(t *testing.T) {
	d := baseTestDevis()
	d.Operateur = longValue
	d.DateAdmission = "01/07/2026"
	d.HeureAdmission = "09h00"
	d.DateDepart = "03/07/2026"
	d.HeureDepart = "10h00"
	d.TailleDefunt = "175"
	d.Epaulement = "45"
	d.CoudeACoude = "52"
	d.Epaisseur = "25"

	lignes, _ := ListerPrestationsDisponibles(testTemplatePath)
	if len(lignes) > 0 {
		d.Prestations[lignes[0].Code] = 3
	}

	f := generate(t, d)

	for _, cell := range []string{"E6", "A12", "A13", "A14"} {
		styleID, err := f.GetCellStyle(SheetName, cell)
		if err != nil {
			t.Fatalf("GetCellStyle(%s): %v", cell, err)
		}
		style, err := f.GetStyle(styleID)
		if err != nil {
			t.Fatalf("GetStyle(%s): %v", cell, err)
		}
		if style.Alignment == nil || !style.Alignment.WrapText {
			t.Errorf("expected %s to have wrap enabled", cell)
		}
	}
}

func TestGenerateXLSX_CodeRepositioned(t *testing.T) {
	d := baseTestDevis()
	lignes, _ := ListerPrestationsDisponibles(testTemplatePath)
	if len(lignes) > 0 {
		d.Prestations[lignes[0].Code] = 1
	}

	f := generate(t, d)

	val, err := f.GetCellValue(SheetName, "E16")
	if err != nil {
		t.Fatalf("GetCellValue E16: %v", err)
	}
	if val != "DSPMFNTR" {
		t.Fatalf("expected E16 = DSPMFNTR, got %q", val)
	}
}

func TestGenerateXLSX_OnlyOneSheet(t *testing.T) {
	d := baseTestDevis()
	lignes, _ := ListerPrestationsDisponibles(testTemplatePath)
	if len(lignes) > 0 {
		d.Prestations[lignes[0].Code] = 1
	}

	f := generate(t, d)
	sheets := f.GetSheetList()
	if len(sheets) != 1 {
		t.Fatalf("expected 1 sheet, got %d: %v", len(sheets), sheets)
	}
	if sheets[0] != SheetName {
		t.Fatalf("expected sheet %q, got %q", SheetName, sheets[0])
	}
}

func TestGenerateXLSX_PrestationCodesInOutput(t *testing.T) {
	d := baseTestDevis()
	lignes, _ := ListerPrestationsDisponibles(testTemplatePath)
	if len(lignes) == 0 {
		t.Skip("no prestations")
	}
	d.Prestations[lignes[0].Code] = 2

	f := generate(t, d)

	found := false
	rows, err := f.GetRows(SheetName)
	if err != nil {
		t.Fatalf("GetRows: %v", err)
	}
	for _, row := range rows {
		for _, cell := range row {
			if strings.TrimSpace(cell) == lignes[0].Code {
				found = true
				break
			}
		}
		if found {
			break
		}
	}
	if !found {
		t.Fatalf("expected prestation code %q somewhere in generated sheet", lignes[0].Code)
	}
}

func TestGenerateXLSX_MentionsBannerContent(t *testing.T) {
	d := baseTestDevis()
	d.PaiementChequeDepart = true
	d.TresGrand = true
	lignes, _ := ListerPrestationsDisponibles(testTemplatePath)
	if len(lignes) > 0 {
		d.Prestations[lignes[0].Code] = 1
	}

	f := generate(t, d)
	val, _ := f.GetCellValue(SheetName, "A1")
	if !strings.Contains(val, "☒") {
		t.Fatalf("expected mentions with checkmarks, got %q", val)
	}
	if !strings.Contains(val, "Paiement par chèque") {
		t.Fatalf("expected cheque mention, got %q", val)
	}
}

func TestGenerateXLSX_PrintArea(t *testing.T) {
	d := baseTestDevis()
	lignes, _ := ListerPrestationsDisponibles(testTemplatePath)
	if len(lignes) > 0 {
		d.Prestations[lignes[0].Code] = 1
	}

	f := generate(t, d)
	names := f.GetDefinedName()
	found := false
	for _, n := range names {
		if n.Name == "_xlnm.Print_Area" {
			found = true
			if !strings.Contains(n.RefersTo, "$A$1") {
				t.Fatalf("print area should start at A1, got %s", n.RefersTo)
			}
		}
	}
	if !found {
		t.Fatal("no print area defined")
	}
}
